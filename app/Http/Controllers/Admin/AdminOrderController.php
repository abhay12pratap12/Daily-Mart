<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\OrdersExport;

class AdminOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['user', 'orderItems.product', 'payment']);

        // Search
        if ($request->has('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('order_number', 'LIKE', '%' . $request->search . '%')
                  ->orWhereHas('user', function ($userQuery) use ($request) {
                      $userQuery->where('name', 'LIKE', '%' . $request->search . '%')
                               ->orWhere('mobile', 'LIKE', '%' . $request->search . '%');
                  });
            });
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by payment status
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }

        // Filter by payment method
        if ($request->has('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }

        // Filter by date range
        if ($request->has('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }
        if ($request->has('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['created_at', 'total', 'order_number'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        $orders = $query->paginate($request->get('per_page', 15));

        return $this->successResponse($orders);
    }

    public function show(Order $order): JsonResponse
    {
        $order->load(['user', 'orderItems.product', 'payment']);

        return $this->successResponse($order);
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:pending,confirmed,processing,shipped,delivered,cancelled,refunded',
            'notes' => 'nullable|string|max:500',
        ]);

        try {
            DB::beginTransaction();

            $oldStatus = $order->status;
            $order->update([
                'status' => $request->status,
                'notes' => $request->notes,
            ]);

            // Update timestamps based on status
            if ($request->status === 'shipped' && $oldStatus !== 'shipped') {
                $order->markAsShipped();
            } elseif ($request->status === 'delivered' && $oldStatus !== 'delivered') {
                $order->markAsDelivered();
            }

            DB::commit();

            return $this->successResponse($order, 'Order status updated successfully');

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse('Failed to update order status');
        }
    }

    public function destroy(Order $order): JsonResponse
    {
        try {
            DB::beginTransaction();

            // Restore stock if order is cancelled
            if ($order->status !== 'cancelled' && $order->status !== 'delivered') {
                foreach ($order->orderItems as $item) {
                    $product = $item->product;
                    if ($product->track_quantity) {
                        $product->increment('stock_quantity', $item->quantity);
                    }
                }
            }

            $order->delete();

            DB::commit();

            return $this->successResponse(null, 'Order deleted successfully');

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse('Failed to delete order');
        }
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $request->validate([
            'order_ids' => 'required|array',
            'order_ids.*' => 'exists:orders,id',
            'action' => 'required|in:confirm,process,ship,deliver,cancel',
        ]);

        $orderIds = $request->order_ids;
        $action = $request->action;

        try {
            DB::beginTransaction();

            switch ($action) {
                case 'confirm':
                    Order::whereIn('id', $orderIds)->update(['status' => 'confirmed']);
                    $message = 'Orders confirmed successfully';
                    break;
                case 'process':
                    Order::whereIn('id', $orderIds)->update(['status' => 'processing']);
                    $message = 'Orders marked as processing successfully';
                    break;
                case 'ship':
                    $orders = Order::whereIn('id', $orderIds)->get();
                    foreach ($orders as $order) {
                        $order->markAsShipped();
                    }
                    $message = 'Orders marked as shipped successfully';
                    break;
                case 'deliver':
                    $orders = Order::whereIn('id', $orderIds)->get();
                    foreach ($orders as $order) {
                        $order->markAsDelivered();
                    }
                    $message = 'Orders marked as delivered successfully';
                    break;
                case 'cancel':
                    $orders = Order::whereIn('id', $orderIds)->get();
                    foreach ($orders as $order) {
                        $order->cancel();
                    }
                    $message = 'Orders cancelled successfully';
                    break;
                default:
                    return $this->errorResponse('Invalid action');
            }

            DB::commit();

            return $this->successResponse(null, $message);

        } catch (\Exception $e) {
            DB::rollBack();
            return $this->errorResponse('Failed to update orders');
        }
    }

    public function export(Request $request)
    {
        // Get all orders or filter based on status
        $query = Order::with(['user', 'orderItems.product', 'payment']);

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        if ($request->has('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }

        if ($request->has('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        $orders = $query->get();

        // Generate CSV
        $headers = [
            'Order ID', 'Order Number', 'Customer Name', 'Email', 'Phone', 
            'Total Amount', 'Status', 'Payment Status', 'Items Count', 'Created Date'
        ];

        $callback = function () use ($orders, $headers) {
            $file = fopen('php://output', 'w');
            fputcsv($file, $headers);

            foreach ($orders as $order) {
                fputcsv($file, [
                    $order->id,
                    $order->order_number,
                    $order->user->name ?? 'N/A',
                    $order->user->email ?? 'N/A',
                    $order->user->phone ?? 'N/A',
                    number_format($order->total, 2),
                    $order->status,
                    $order->payment_status ?? 'N/A',
                    $order->orderItems->count(),
                    $order->created_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, [
            'Content-Type' => 'text/csv; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="orders-' . date('Y-m-d') . '.csv"',
        ]);
    }

    public function statistics(Request $request): JsonResponse
    {
        $startDate = $request->get('start_date', now()->subDays(30)->toDateString());
        $endDate = $request->get('end_date', now()->toDateString());

        // Order statistics
        $totalOrders = Order::whereBetween('created_at', [$startDate, $endDate])->count();
        $completedOrders = Order::whereBetween('created_at', [$startDate, $endDate])
            ->whereIn('status', ['delivered', 'shipped'])
            ->count();
        $pendingOrders = Order::whereBetween('created_at', [$startDate, $endDate])
            ->where('status', 'pending')
            ->count();

        // Revenue statistics
        $totalRevenue = Order::whereBetween('created_at', [$startDate, $endDate])
            ->where('payment_status', 'paid')
            ->sum('total');

        // Average order value
        $avgOrderValue = $completedOrders > 0 ? $totalRevenue / $completedOrders : 0;

        // Top products
        $topProducts = OrderItem::selectRaw('product_id, SUM(quantity) as total_sold, SUM(total) as total_revenue')
            ->whereHas('order', function ($query) use ($startDate, $endDate) {
                $query->whereBetween('created_at', [$startDate, $endDate]);
            })
            ->with('product')
            ->groupBy('product_id')
            ->orderBy('total_sold', 'desc')
            ->limit(10)
            ->get();

        return $this->successResponse([
            'orders' => [
                'total' => $totalOrders,
                'completed' => $completedOrders,
                'pending' => $pendingOrders,
                'completion_rate' => $totalOrders > 0 ? ($completedOrders / $totalOrders) * 100 : 0,
            ],
            'revenue' => [
                'total' => $totalRevenue,
                'average_order_value' => $avgOrderValue,
            ],
            'top_products' => $topProducts,
            'period' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]
        ]);
    }
}
