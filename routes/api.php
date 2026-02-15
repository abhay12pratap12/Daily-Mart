<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Admin\AdminProductController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminOrderController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AdminAnalyticsController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Health check route
Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'timestamp' => now()->toISOString(),
        'version' => '1.0.0',
        'environment' => config('app.env')
    ]);
});

// Public routes
Route::prefix('auth')->group(function () {
    Route::post('/send-otp', [AuthController::class, 'sendOTP']);
    Route::post('/verify-otp', [AuthController::class, 'verifyOTP']);
});

// Public products routes (accessible without authentication)
Route::prefix('products')->group(function () {
    Route::get('/', [ProductController::class, 'index']);
    Route::get('/featured', [ProductController::class, 'featured']);
    Route::get('/search', [ProductController::class, 'search']);
    Route::get('/category/{category}', [ProductController::class, 'byCategory']);
});

Route::get('/products/{product}', [ProductController::class, 'show']);

// Categories
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/{category}', [CategoryController::class, 'show']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth routes
    Route::prefix('auth')->group(function () {
        Route::get('/profile', [AuthController::class, 'profile']);
        Route::put('/profile', [AuthController::class, 'updateProfile']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Cart
    Route::prefix('cart')->group(function () {
        Route::get('/', [CartController::class, 'index']);
        Route::post('/add', [CartController::class, 'add']);
        Route::put('/update', [CartController::class, 'update']);
        Route::delete('/remove/{product}', [CartController::class, 'remove']);
        Route::delete('/clear', [CartController::class, 'clear']);
    });

    // Addresses
    Route::prefix('addresses')->group(function () {
        Route::get('/', [AddressController::class, 'index']);
        Route::post('/', [AddressController::class, 'store']);
        Route::get('/{address}', [AddressController::class, 'show']);
        Route::put('/{address}', [AddressController::class, 'update']);
        Route::delete('/{address}', [AddressController::class, 'destroy']);
        Route::patch('/{address}/default', [AddressController::class, 'setDefault']);
    });

    // Orders
    Route::prefix('orders')->group(function () {
        Route::get('/', [OrderController::class, 'index']);
        Route::get('/{order}', [OrderController::class, 'show']);
        Route::post('/', [OrderController::class, 'store']);
        Route::patch('/{order}/cancel', [OrderController::class, 'cancel']);
    });

    // Payments
    Route::prefix('payments')->group(function () {
        Route::post('/razorpay/create-order', [PaymentController::class, 'createRazorpayOrder']);
        Route::post('/razorpay/verify', [PaymentController::class, 'verifyRazorpayPayment']);
        Route::post('/upi/initiate', [PaymentController::class, 'initiateUPIPayment']);
        Route::post('/cod/confirm', [PaymentController::class, 'confirmCODPayment']);
    });
});

// Admin routes
Route::prefix('admin')->group(function () {
    // Admin auth
    Route::post('/login', [AdminAuthController::class, 'login']);
    Route::post('/logout', [AdminAuthController::class, 'logout'])->middleware('auth:sanctum');

    // Protected admin routes
    Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {
        // Dashboard
        Route::get('/dashboard-stats', [AdminAnalyticsController::class, 'dashboardStats']);
        Route::get('/dashboard', [AdminAnalyticsController::class, 'dashboard']);
        Route::get('/analytics', [AdminAnalyticsController::class, 'analytics']);
        
        // Analytics sub-routes
        Route::get('/analytics/orders', [AdminAnalyticsController::class, 'orderStats']);
        Route::get('/analytics/best-selling', [AdminAnalyticsController::class, 'bestSelling']);

        // Categories
        Route::apiResource('categories', AdminCategoryController::class);

        // Products
        Route::apiResource('products', AdminProductController::class);
        Route::post('/products/{product}/images', [AdminProductController::class, 'uploadImages']);
        Route::delete('/products/{product}/images/{image}', [AdminProductController::class, 'deleteImage']);

        // Orders
        Route::apiResource('orders', AdminOrderController::class);
        Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus']);
        Route::get('/orders-export', [AdminOrderController::class, 'export']);

        // Users
        Route::apiResource('users', AdminUserController::class);
        Route::patch('/users/{user}/status', [AdminUserController::class, 'updateStatus']);
    });
});
