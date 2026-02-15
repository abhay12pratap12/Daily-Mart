<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\OTP;
use App\Services\SmsService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function sendOTP(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'mobile' => 'required|regex:/^[6-9]\d{9}$/|digits:10',
            'type' => 'required|in:registration,login,password_reset',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $mobile = $request->mobile;
        $type = $request->type;

        // For registration, check if user already exists
        if ($type === 'registration') {
            // For development, allow registration even if user exists
            // In production, you should uncomment the check below
            /*
            $existingUser = User::where('mobile', $mobile)->first();
            if ($existingUser) {
                return response()->json([
                    'success' => false,
                    'message' => 'User with this mobile number already exists'
                ], 409);
            }
            */
        }

        // For login, check if user exists
        if ($type === 'login') {
            $user = User::where('mobile', $mobile)->first();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found. Please register first.'
                ], 404);
            }
        }

        // Clean up old OTPs
        OTP::where('mobile', $mobile)
            ->where('is_used', false)
            ->where('expires_at', '<', now())
            ->delete();

        // Check if there's already a valid OTP
        $existingOTP = OTP::where('mobile', $mobile)
            ->where('type', $type)
            ->where('is_used', false)
            ->where('expires_at', '>', now())
            ->first();

        if ($existingOTP) {
            return response()->json([
                'success' => true,
                'message' => 'OTP already sent. Please wait before requesting again.',
                'otp_id' => $existingOTP->id,
                'expires_at' => $existingOTP->expires_at
            ]);
        }

        // Generate and send new OTP
        $otp = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        
        OTP::create([
            'mobile' => $mobile,
            'otp' => $otp,
            'type' => $type,
            'expires_at' => now()->addMinutes(10),
        ]);

        // Send SMS via Twilio
        $this->sendSMS($mobile, $otp, $type);

        return response()->json([
            'success' => true,
            'message' => 'OTP sent successfully',
            'expires_in' => 600 // 10 minutes in seconds
        ]);
    }

    public function verifyOTP(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'mobile' => 'required|regex:/^[6-9]\d{9}$/|digits:10',
            'otp' => 'required|digits:6',
            'type' => 'required|in:registration,login,password_reset',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $mobile = $request->mobile;
        $otp = $request->otp;
        $type = $request->type;

        $otpRecord = OTP::where('mobile', $mobile)
            ->where('otp', $otp)
            ->where('type', $type)
            ->where('is_used', false)
            ->where('expires_at', '>', now())
            ->first();

        if (!$otpRecord) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid or expired OTP'
            ], 400);
        }

        // Mark OTP as used
        $otpRecord->update(['is_used' => true]);

        if ($type === 'registration') {
            // For registration, create user
            $user = User::create([
                'mobile' => $mobile,
                'name' => 'User ' . substr($mobile, -4), // Generate default name from mobile
                'mobile_verified_at' => now(),
                'status' => 'active',
            ]);

            $user->assignRole('user');

            return response()->json([
                'success' => true,
                'message' => 'Registration successful',
                'user' => $user,
                'token' => $user->createToken('auth_token')->plainTextToken
            ]);

        } elseif ($type === 'login') {
            // For login, authenticate user
            $user = User::where('mobile', $mobile)->first();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'User not found'
                ], 404);
            }

            if ($user->status !== 'active') {
                return response()->json([
                    'success' => false,
                    'message' => 'Account is ' . $user->status
                ], 403);
            }

            return response()->json([
                'success' => true,
                'message' => 'Login successful',
                'user' => $user,
                'token' => $user->createToken('auth_token')->plainTextToken
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'OTP verified successfully'
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully',
            'data' => null
        ]);
    }

    public function profile(Request $request)
    {
        // Use with() to avoid N+1 queries
        $user = $request->user();
        $user->load([
            'addresses' => function($query) {
                $query->select('id', 'user_id', 'type', 'mobile', 'address_line_1', 'address_line_2', 'city', 'state', 'postal_code', 'country', 'is_default')
                       ->orderBy('is_default', 'desc')
                       ->orderBy('created_at', 'desc');
            },
            'defaultAddress' => function($query) {
                $query->select('id', 'user_id', 'type', 'mobile', 'address_line_1', 'address_line_2', 'city', 'state', 'postal_code', 'country', 'is_default');
            }
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Profile retrieved successfully',
            'data' => [
                'user' => $user,
                'token' => $request->bearerToken()
            ]
        ]);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|unique:users,email,' . $user->id,
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $user->update($request->only(['name', 'email']));

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'data' => [
                'user' => $user
            ]
        ]);
    }

    private function sendSMS(string $mobile, string $otp, string $type): void
    {
        $message = match($type) {
            'registration' => "Welcome to City Mall! Your OTP is: {$otp}. Valid for 10 minutes.",
            'login' => "Your City Mall login OTP is: {$otp}. Valid for 10 minutes.",
            'password_reset' => "Your City Mall password reset OTP is: {$otp}. Valid for 10 minutes.",
            default => "Your City Mall OTP is: {$otp}. Valid for 10 minutes."
        };

        // Log the OTP for development
        \Log::info("OTP for {$mobile}: {$otp} (Type: {$type})");
        \Log::info("Message: {$message}");

        // Send SMS using the SMS service
        SmsService::sendSMS($mobile, $message);
    }
}
