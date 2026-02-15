<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    protected $razorpay;

    public function __construct()
    {
        // Razorpay integration commented out for now
        // $this->razorpay = new RazorpayApi(
        //     config('services.razorpay.key_id'),
        //     config('services.razorpay.key_secret')
        // );
    }

    public function createRazorpayOrder(Request $request): JsonResponse
    {
        $request->validate([
            'amount' => 'required|numeric|min:1',
            'currency' => 'required|string|size:3',
            'receipt' => 'nullable|string|max:40',
        ]);

        try {
            $razorpayOrder = $this->razorpay->order->create([
                'receipt' => $request->receipt ?? 'receipt_' . uniqid(),
                'amount' => $request->amount * 100, // Convert to paise
                'currency' => $request->currency,
                'payment_capture' => 1
            ]);

            return $this->successResponse([
                'order_id' => $razorpayOrder['id'],
                'amount' => $razorpayOrder['amount'],
                'currency' => $razorpayOrder['currency'],
                'key' => config('services.razorpay.key_id'),
            ]);

        } catch (\Exception $e) {
            Log::error('Razorpay order creation failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to create payment order');
        }
    }

    public function verifyRazorpayPayment(Request $request): JsonResponse
    {
        $request->validate([
            'razorpay_order_id' => 'required|string',
            'razorpay_payment_id' => 'required|string',
            'razorpay_signature' => 'required|string',
            'order_id' => 'required|exists:orders,id',
        ]);

        try {
            $order = Order::findOrFail($request->order_id);
            
            // Verify signature
            $signature = hash_hmac('sha256', 
                $request->razorpay_order_id . "|" . $request->razorpay_payment_id,
                config('services.razorpay.key_secret')
            );

            if ($signature !== $request->razorpay_signature) {
                return $this->errorResponse('Invalid payment signature');
            }

            // Fetch payment details from Razorpay
            $payment = $this->razorpay->payment->fetch($request->razorpay_payment_id);

            if ($payment['status'] === 'captured') {
                // Update payment record
                $paymentRecord = $order->payment()->first();
                $paymentRecord->update([
                    'transaction_id' => $request->razorpay_payment_id,
                    'gateway_response' => $payment->toArray(),
                ]);
                $paymentRecord->markAsCompleted();

                // Update order status
                $order->update(['status' => 'confirmed']);

                return $this->successResponse(null, 'Payment verified successfully');

            } else {
                // Mark payment as failed
                $paymentRecord = $order->payment()->first();
                $paymentRecord->update([
                    'transaction_id' => $request->razorpay_payment_id,
                    'gateway_response' => $payment->toArray(),
                ]);
                $paymentRecord->markAsFailed();

                return $this->errorResponse('Payment failed');
            }

        } catch (\Exception $e) {
            Log::error('Razorpay payment verification failed: ' . $e->getMessage());
            return $this->errorResponse('Payment verification failed');
        }
    }

    public function initiateUPIPayment(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
            'upi_id' => 'required|string|max:50',
        ]);

        try {
            $order = Order::findOrFail($request->order_id);

            // Create UPI payment record
            $payment = Payment::create([
                'order_id' => $order->id,
                'payment_id' => 'UPI-' . uniqid(),
                'method' => 'upi',
                'amount' => $order->total,
                'currency' => 'INR',
                'status' => 'pending',
                'gateway_response' => [
                    'upi_id' => $request->upi_id,
                    'initiated_at' => now()->toISOString()
                ]
            ]);

            return $this->successResponse([
                'payment_id' => $payment->payment_id,
                'upi_id' => $request->upi_id,
                'amount' => $order->total,
                'message' => 'Please complete the UPI payment using your UPI app'
            ]);

        } catch (\Exception $e) {
            Log::error('UPI payment initiation failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to initiate UPI payment');
        }
    }

    public function confirmCODPayment(Request $request): JsonResponse
    {
        $request->validate([
            'order_id' => 'required|exists:orders,id',
        ]);

        try {
            $order = Order::findOrFail($request->order_id);

            if ($order->payment_method !== 'cod') {
                return $this->errorResponse('Invalid payment method for COD confirmation');
            }

            // Update payment status
            $payment = $order->payment()->first();
            $payment->markAsCompleted();

            // Update order status
            $order->update(['status' => 'confirmed']);

            return $this->successResponse(null, 'Cash on Delivery order confirmed');

        } catch (\Exception $e) {
            Log::error('COD payment confirmation failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to confirm COD order');
        }
    }

    public function paymentStatus(Request $request, string $paymentId): JsonResponse
    {
        try {
            $payment = Payment::where('payment_id', $paymentId)
                ->with('order')
                ->first();

            if (!$payment) {
                return $this->notFoundResponse('Payment not found');
            }

            return $this->successResponse($payment);

        } catch (\Exception $e) {
            Log::error('Payment status check failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to check payment status');
        }
    }

    public function refundPayment(Request $request): JsonResponse
    {
        $request->validate([
            'payment_id' => 'required|exists:payments,payment_id',
            'reason' => 'required|string|max:255',
        ]);

        try {
            $payment = Payment::where('payment_id', $request->payment_id)
                ->with('order')
                ->first();

            if (!$payment) {
                return $this->notFoundResponse('Payment not found');
            }

            if ($payment->status !== 'completed') {
                return $this->errorResponse('Payment cannot be refunded');
            }

            // Process refund based on payment method
            if ($payment->method === 'razorpay') {
                $this->processRazorpayRefund($payment);
            } else {
                // For UPI and COD, mark as refunded manually
                $payment->refund();
            }

            return $this->successResponse(null, 'Refund processed successfully');

        } catch (\Exception $e) {
            Log::error('Refund processing failed: ' . $e->getMessage());
            return $this->errorResponse('Failed to process refund');
        }
    }

    protected function processRazorpayRefund(Payment $payment): void
    {
        try {
            $refund = $this->razorpay->refund->create([
                'payment_id' => $payment->transaction_id,
                'amount' => $payment->amount * 100, // Convert to paise
            ]);

            $payment->update([
                'gateway_response' => array_merge(
                    $payment->gateway_response ?? [],
                    ['refund' => $refund->toArray()]
                )
            ]);

            $payment->refund();

        } catch (\Exception $e) {
            Log::error('Razorpay refund failed: ' . $e->getMessage());
            throw $e;
        }
    }
}
