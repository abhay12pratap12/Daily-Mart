<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'mobile' => 'required|string|regex:/^[6-9]\d{9}$/|digits:10',
            'password' => 'required|string|min:6',
        ]);

        $user = User::where('mobile', $request->mobile)->first();

        if (!$user || !$user->hasRole('admin')) {
            throw ValidationException::withMessages([
                'mobile' => ['Invalid credentials or insufficient permissions']
            ]);
        }

        if (!Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'mobile' => ['Invalid credentials']
            ]);
        }

        if ($user->status !== 'active') {
            return $this->errorResponse('Account is ' . $user->status);
        }

        return $this->successResponse([
            'user' => $user,
            'token' => $user->createToken('admin_token', ['admin'])->plainTextToken
        ], 'Admin login successful');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return $this->successResponse(null, 'Logged out successfully');
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user()->load(['addresses', 'roles']);

        return $this->successResponse($user);
    }
}
