<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Cart;
use App\Models\Payment;
use App\Models\Product;
use App\Models\AnalyticsLog;
use App\Services\WhatsAppService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OrderController extends Controller
{
    protected $whatsappService;

    public function __construct(WhatsAppService $whatsappService)
    {
        $this->whatsappService = $whatsappService;
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $ordersPaginated = $user->orders()
            ->with('orderItems.product', 'payment')
            ->orderBy('created_at', 'desc')
            ->paginate($request->get('per_page', 10));

        // Transform the orders while preserving pagination structure
        $ordersData = $ordersPaginated->getCollection()->map(function($order) {
            return [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'user_id' => $order->user_id,
                'status' => $order->status,
                'subtotal' => $order->subtotal,
                'tax' => $order->tax,
                'shipping' => $order->shipping,
                'discount' => $order->discount,
                'total' => $order->total,
                'currency' => $order->currency,
                'payment_status' => $order->payment_status,
                'billing_address' => $order->billing_address,
                'shipping_address' => $order->shipping_address,
                'notes' => $order->notes,
                'created_at' => $order->created_at,
                'updated_at' => $order->updated_at,
                'shipped_at' => $order->shipped_at,
                'delivered_at' => $order->delivered_at,
                'orderItems' => $order->orderItems->map(function($item) {
                    return [
                        'id' => $item->id,
                        'order_id' => $item->order_id,
                        'product_id' => $item->product_id,
                        'product_name' => $item->product_name,
                        'product_sku' => $item->product_sku,
                        'quantity' => $item->quantity,
                        'price' => $item->price,
                        'total' => $item->total,
                        'product_attributes' => $item->product_attributes,
                        'product' => $item->product ? [
                            'id' => $item->product->id,
                            'name' => $item->product->name,
                            'slug' => $item->product->slug,
                            'images' => $item->product->images,
                        ] : null,
                    ];
                })->toArray(),
                'payment' => $order->payment->map(function($p) {
                    return [
                        'id' => $p->id,
                        'order_id' => $p->order_id,
                        'method' => $p->method,
                        'status' => $p->status,
                        'amount' => $p->amount,
                        'transaction_id' => $p->transaction_id,
                    ];
                })->toArray(),
            ];
        });

        // Put the transformed collection back into pagination object
        $ordersPaginated->setCollection($ordersData);

        return $this->successResponse($ordersPaginated);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();

        if ($order->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        $order->load('orderItems.product', 'payment');

        $orderData = [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'user_id' => $order->user_id,
            'status' => $order->status,
            'subtotal' => $order->subtotal,
            'tax' => $order->tax,
            'shipping' => $order->shipping,
            'discount' => $order->discount,
            'total' => $order->total,
            'currency' => $order->currency,
            'payment_status' => $order->payment_status,
            'billing_address' => $order->billing_address,
            'shipping_address' => $order->shipping_address,
            'notes' => $order->notes,
            'created_at' => $order->created_at,
            'updated_at' => $order->updated_at,
            'shipped_at' => $order->shipped_at,
            'delivered_at' => $order->delivered_at,
            'orderItems' => $order->orderItems->map(function($item) {
                return [
                    'id' => $item->id,
                    'order_id' => $item->order_id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'product_sku' => $item->product_sku,
                    'quantity' => $item->quantity,
                    'price' => $item->price,
                    'total' => $item->total,
                    'product_attributes' => $item->product_attributes,
                    'product' => $item->product ? [
                        'id' => $item->product->id,
                        'name' => $item->product->name,
                        'slug' => $item->product->slug,
                        'images' => $item->product->images,
                    ] : null,
                ];
            })->toArray(),
            'payment' => $order->payment->map(function($p) {
                return [
                    'id' => $p->id,
                    'order_id' => $p->order_id,
                    'method' => $p->method,
                    'status' => $p->status,
                    'amount' => $p->amount,
                    'transaction_id' => $p->transaction_id,
                ];
            })->toArray(),
        ];

        return $this->successResponse($orderData);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'billing_address' => 'required|array',
            'shipping_address' => 'required|array',
            'payment_method' => 'required|in:razorpay,upi,cod',
            'notes' => 'nullable|string|max:500',
        ]);

        $user = $request->user();
        $cart = $user->cart;

        if (!$cart || $cart->isEmpty()) {
            return $this->errorResponse('Cart is empty');
        }

        try {
            DB::beginTransaction();

            // Create order
            $order = Order::create([
                'user_id' => $user->id,
                'status' => 'pending',
                'subtotal' => $cart->subtotal,
                'tax' => $cart->tax,
                'shipping' => 0, // Free shipping for now
                'discount' => 0,
                'total' => $cart->total,
                'currency' => 'INR',
                'payment_method' => $request->payment_method,
                'payment_status' => 'pending',
                'billing_address' => $request->billing_address,
                'shipping_address' => $request->shipping_address,
                'notes' => $request->notes,
            ]);

            // Create order items
            foreach ($cart->cartItems as $cartItem) {
                $product = $cartItem->product;
                
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_sku' => $product->sku,
                    'quantity' => $cartItem->quantity,
                    'price' => $cartItem->price,
                    'total' => $cartItem->total,
                    'product_attributes' => $cartItem->attributes,
                ]);

                // Update stock
                if ($product->track_quantity) {
                    $product->decrement('stock_quantity', $cartItem->quantity);
                }
            }

            // Create payment record
            $payment = Payment::create([
                'order_id' => $order->id,
                'payment_id' => 'PAY-' . uniqid(),
                'method' => $request->payment_method,
                'amount' => $order->total,
                'currency' => 'INR',
                'status' => $request->payment_method === 'cod' ? 'completed' : 'pending',
            ]);

            if ($request->payment_method === 'cod') {
                $payment->markAsCompleted();
                $order->update(['status' => 'confirmed']);
            }

            // Clear cart
            $cart->clear();

            // Log order creation
            AnalyticsLog::logOrderCreated($order);

            // Send WhatsApp notification
            try {
                $this->whatsappService->sendOrderNotification($order);
            } catch (\Exception $e) {
                Log::error('WhatsApp notification failed: ' . $e->getMessage());
            }

            DB::commit();

            $order->load(['orderItems.product', 'payment']);

            return $this->successResponse($order, 'Order placed successfully');

        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Order creation failed: ' . $e->getMessage());
            
            return $this->errorResponse('Failed to place order. Please try again.');
        }
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();

        if ($order->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        if (!$order->canBeCancelled()) {
            return $this->errorResponse('Order cannot be cancelled at this stage');
        }

        try {
            $order->cancel();

            return $this->successResponse(null, 'Order cancelled successfully');

        } catch (\Exception $e) {
            Log::error('Order cancellation failed: ' . $e->getMessage());
            
            return $this->errorResponse('Failed to cancel order. Please try again.');
        }
    }

    public function track(Request $request, string $orderNumber): JsonResponse
    {
        $order = Order::where('order_number', $orderNumber)
            ->with(['orderItems.product', 'payment'])
            ->first();

        if (!$order) {
            return $this->notFoundResponse('Order not found');
        }

        return $this->successResponse($order);
    }
}
