<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::with(['roles']);

        // Search
        if ($request->has('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'LIKE', '%' . $request->search . '%')
                  ->orWhere('mobile', 'LIKE', '%' . $request->search . '%')
                  ->orWhere('email', 'LIKE', '%' . $request->search . '%');
            });
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by role
        if ($request->has('role')) {
            $query->whereHas('roles', function ($roleQuery) use ($request) {
                $roleQuery->where('name', $request->role);
            });
        }

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['name', 'mobile', 'email', 'created_at', 'status'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        $users = $query->paginate($request->get('per_page', 15));

        return $this->successResponse($users);
    }

    public function show(User $user): JsonResponse
    {
        $user->load(['roles', 'addresses', 'orders']);

        return $this->successResponse($user);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|unique:users,email,' . $user->id,
            'mobile' => 'required|string|regex:/^[6-9]\d{9}$/|digits:10|unique:users,mobile,' . $user->id,
            'password' => 'nullable|string|min:6',
            'status' => 'required|in:active,inactive,banned',
        ]);

        $userData = $request->only(['name', 'email', 'mobile', 'status']);

        // Handle password update
        if ($request->filled('password')) {
            $userData['password'] = Hash::make($request->password);
        }

        $user->update($userData);

        return $this->successResponse($user, 'User updated successfully');
    }

    public function destroy(User $user): JsonResponse
    {
        // Don't allow deleting admin users through this method
        if ($user->hasRole('admin')) {
            return $this->errorResponse('Cannot delete admin user');
        }

        // Check if user has orders
        if ($user->orders()->count() > 0) {
            return $this->errorResponse('Cannot delete user with existing orders');
        }

        $user->delete();

        return $this->successResponse(null, 'User deleted successfully');
    }

    public function updateStatus(Request $request, User $user): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:active,inactive,banned',
            'reason' => 'required_if:status,banned|string|max:255',
        ]);

        $user->update([
            'status' => $request->status,
        ]);

        // If banning, revoke all tokens
        if ($request->status === 'banned') {
            $user->tokens()->delete();
        }

        $message = match($request->status) {
            'active' => 'User activated successfully',
            'inactive' => 'User deactivated successfully',
            'banned' => 'User banned successfully',
            default => 'User status updated successfully'
        };

        return $this->successResponse($user, $message);
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $request->validate([
            'user_ids' => 'required|array',
            'user_ids.*' => 'exists:users,id',
            'action' => 'required|in:activate,deactivate,ban,delete',
        ]);

        $userIds = $request->user_ids;
        $action = $request->action;

        try {
            DB::beginTransaction();

            switch ($action) {
                case 'activate':
                    User::whereIn('id', $userIds)->update(['status' => 'active']);
                    $message = 'Users activated successfully';
                    break;
                case 'deactivate':
                    User::whereIn('id', $userIds)->update(['status' => 'inactive']);
                    $message = 'Users deactivated successfully';
                    break;
                case 'ban':
                    $users = User::whereIn('id', $userIds)->get();
                    foreach ($users as $user) {
                        $user->update(['status' => 'banned']);
                        $user->tokens()->delete();
                    }
                    $message = 'Users banned successfully';
                    break;
                case 'delete':
                    // Check if any users have orders
                    $usersWithOrders = User::whereIn('id', $userIds)
                        ->whereHas('orders')
                        ->count();
                    
                    if ($usersWithOrders > 0) {
                        return $this->errorResponse('Cannot delete users with existing orders');
                    }

                    User::whereIn('id', $userIds)->delete();
                    $message = 'Users deleted successfully';
                    break;
                default:
                    return $this->errorResponse('Invalid action');
            }

            DB::commit();

            return $this->successResponse(null, $message);

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse('Failed to update users');
        }
    }

    public function statistics(): JsonResponse
    {
        $totalUsers = User::count();
        $activeUsers = User::where('status', 'active')->count();
        $inactiveUsers = User::where('status', 'inactive')->count();
        $bannedUsers = User::where('status', 'banned')->count();

        // Users registered in last 30 days
        $newUsers30Days = User::where('created_at', '>=', now()->subDays(30))->count();
        
        // Users registered in last 7 days
        $newUsers7Days = User::where('created_at', '>=', now()->subDays(7))->count();

        // Users by role
        $usersByRole = DB::table('model_has_roles')
            ->join('roles', 'roles.id', '=', 'model_has_roles.role_id')
            ->join('users', 'users.id', '=', 'model_has_roles.model_id')
            ->selectRaw('roles.name as role, COUNT(*) as count')
            ->groupBy('roles.name')
            ->get();

        return $this->successResponse([
            'total' => $totalUsers,
            'active' => $activeUsers,
            'inactive' => $inactiveUsers,
            'banned' => $bannedUsers,
            'new_users' => [
                'last_7_days' => $newUsers7Days,
                'last_30_days' => $newUsers30Days,
            ],
            'by_role' => $usersByRole,
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'format' => 'required|in:csv,xlsx',
            'status' => 'nullable|in:active,inactive,banned',
        ]);

        $startDate = $request->start_date;
        $endDate = $request->end_date;

        $query = User::with(['roles'])
            ->whereBetween('created_at', [$startDate, $endDate]);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $users = $query->get();

        $filename = 'users_' . $startDate . '_to_' . $endDate;

        return $this->successResponse([
            'download_url' => route('admin.users.download', [
                'filename' => $filename,
                'format' => $request->format
            ])
        ], 'Users ready for export');
    }

    public function download(Request $request, string $filename, string $format)
    {
        $users = User::with(['roles'])->get();

        // This would typically use a queued job for large exports
        // For simplicity, we'll generate on the fly
        $data = $users->map(function ($user) {
            return [
                'ID' => $user->id,
                'Name' => $user->name,
                'Mobile' => $user->mobile,
                'Email' => $user->email,
                'Status' => $user->status,
                'Roles' => $user->roles->pluck('name')->implode(', '),
                'Created At' => $user->created_at->format('Y-m-d H:i:s'),
            ];
        })->toArray();

        if ($format === 'csv') {
            $headers = ['ID', 'Name', 'Mobile', 'Email', 'Status', 'Roles', 'Created At'];
            $callback = function () use ($data, $headers) {
                $file = fopen('php://output', 'w');
                fputcsv($file, $headers);

                foreach ($data as $row) {
                    fputcsv($file, $row);
                }

                fclose($file);
            };

            return response()->stream($callback, 200, [
                'Content-Type' => 'text/csv',
                'Content-Disposition' => 'attachment; filename="' . $filename . '.csv"',
            ]);
        } else {
            // For XLSX, you would typically use a library like Laravel Excel
            return response()->json(['message' => 'XLSX export not implemented in this demo']);
        }
    }
}
