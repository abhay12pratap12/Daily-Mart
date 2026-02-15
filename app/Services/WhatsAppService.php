<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class WhatsAppService
{
    protected $phoneNumber;
    protected $apiKey;
    protected $version;

    public function __construct()
    {
        $this->phoneNumber = config('services.whatsapp.phone_number_id');
        $this->apiKey = config('services.whatsapp.api_key');
        $this->version = config('services.whatsapp.version', 'v18.0');
    }

    public function sendOrderNotification(Order $order): bool
    {
        try {
            $businessNumber = config('app.business_whatsapp_number', '8506874871');
            
            $message = $this->formatOrderMessage($order);
            
            return $this->sendMessage($businessNumber, $message);
            
        } catch (\Exception $e) {
            Log::error('WhatsApp order notification failed: ' . $e->getMessage());
            return false;
        }
    }

    protected function formatOrderMessage(Order $order): string
    {
        $message = "🛒 *NEW ORDER - CITY MALL*\n\n";
        $message .= "📋 *Order Details:*\n";
        $message .= "Order Number: {$order->order_number}\n";
        $message .= "Date: " . $order->created_at->format('d M Y, h:i A') . "\n";
        $message .= "Status: " . strtoupper($order->status) . "\n";
        $message .= "Payment: " . strtoupper($order->payment_method) . "\n\n";

        $message .= "👤 *Customer Information:*\n";
        $message .= "Name: {$order->user->name}\n";
        $message .= "Mobile: {$order->user->mobile}\n\n";

        $message .= "📍 *Shipping Address:*\n";
        $shippingAddress = $order->shipping_address;
        $message .= "{$shippingAddress['name']}\n";
        $message .= "{$shippingAddress['address_line_1']}\n";
        if (!empty($shippingAddress['address_line_2'])) {
            $message .= "{$shippingAddress['address_line_2']}\n";
        }
        $message .= "{$shippingAddress['city']}, {$shippingAddress['state']} - {$shippingAddress['postal_code']}\n\n";

        $message .= "🛍️ *Order Items:*\n";
        foreach ($order->orderItems as $index => $item) {
            $message .= ($index + 1) . ". {$item->product_name}\n";
            $message .= "   Qty: {$item->quantity} × ₹{$item->price} = ₹{$item->total}\n";
        }

        $message .= "\n💰 *Payment Summary:*\n";
        $message .= "Subtotal: ₹{$order->subtotal}\n";
        $message .= "Tax: ₹{$order->tax}\n";
        $message .= "Shipping: ₹{$order->shipping}\n";
        if ($order->discount > 0) {
            $message .= "Discount: -₹{$order->discount}\n";
        }
        $message .= "Total: *₹{$order->total}*\n\n";

        if ($order->notes) {
            $message .= "📝 *Notes:*\n{$order->notes}\n\n";
        }

        $message .= "🔔 *Please process this order immediately.*";

        return $message;
    }

    protected function sendMessage(string $recipient, string $message): bool
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $this->apiKey,
                'Content-Type' => 'application/json',
            ])->post("https://graph.facebook.com/{$this->version}/{$this->phoneNumber}/messages", [
                'messaging_product' => 'whatsapp',
                'to' => $recipient,
                'type' => 'text',
                'text' => [
                    'body' => $message
                ]
            ]);

            if ($response->successful()) {
                Log::info('WhatsApp message sent successfully', [
                    'recipient' => $recipient,
                    'message_id' => $response->json('messages.0.id')
                ]);
                return true;
            } else {
                Log::error('WhatsApp API error', [
                    'response' => $response->json(),
                    'status' => $response->status()
                ]);
                return false;
            }

        } catch (\Exception $e) {
            Log::error('WhatsApp API exception: ' . $e->getMessage());
            return false;
        }
    }

    public function sendOrderConfirmation(Order $order): bool
    {
        try {
            $message = $this->formatOrderConfirmationMessage($order);
            return $this->sendMessage($order->user->mobile, $message);
            
        } catch (\Exception $e) {
            Log::error('WhatsApp order confirmation failed: ' . $e->getMessage());
            return false;
        }
    }

    protected function formatOrderConfirmationMessage(Order $order): string
    {
        $message = "✅ *ORDER CONFIRMED - CITY MALL*\n\n";
        $message .= "Thank you for your order!\n\n";
        $message .= "📋 *Order Details:*\n";
        $message .= "Order Number: {$order->order_number}\n";
        $message .= "Total Amount: ₹{$order->total}\n";
        $message .= "Payment Method: " . strtoupper($order->payment_method) . "\n";
        $message .= "Status: " . strtoupper($order->status) . "\n\n";

        $message .= "📦 *Delivery Information:*\n";
        $message .= "Your order will be delivered to:\n";
        $shippingAddress = $order->shipping_address;
        $message .= "{$shippingAddress['name']}\n";
        $message .= "{$shippingAddress['address_line_1']}\n";
        if (!empty($shippingAddress['address_line_2'])) {
            $message .= "{$shippingAddress['address_line_2']}\n";
        }
        $message .= "{$shippingAddress['city']}, {$shippingAddress['state']} - {$shippingAddress['postal_code']}\n\n";

        $message .= "📞 *Need Help?*\n";
        $message .= "Call us at: 8506874871\n";
        $message .= "We're here to help! 🛍️";

        return $message;
    }
}
