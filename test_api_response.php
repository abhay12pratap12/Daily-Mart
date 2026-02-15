<?php

require __DIR__.'/vendor/autoload.php';

use App\Models\User;
use App\Models\Order;

try {
    // Get first user
    $user = User::first();
    
    if (!$user) {
        echo "No users found\n";
        exit;
    }
    
    echo "User: " . $user->name . "\n\n";
    
    // Get user's orders with relationships
    $orders = $user->orders()
        ->with([
            'orderItems' => function($query) {
                $query->select('id', 'order_id', 'product_id', 'product_name', 'quantity', 'price', 'total');
                $query->with(['product' => function($q) {
                    $q->select('id', 'name', 'images', 'slug');
                }]);
            },
            'payment' => function($query) {
                $query->select('id', 'order_id', 'method', 'status', 'amount', 'transaction_id');
            }
        ])
        ->orderBy('created_at', 'desc')
        ->get();
    
    echo "Total Orders: " . count($orders) . "\n\n";
    
    foreach ($orders as $order) {
        echo "Order #" . $order->id . "\n";
        echo "Status: " . $order->status . "\n";
        echo "Total: ₹" . $order->total . "\n";
        echo "Order Items Count: " . count($order->orderItems) . "\n";
        
        if (count($order->orderItems) > 0) {
            echo "Items:\n";
            foreach ($order->orderItems as $item) {
                echo "  - " . $item->product_name . " (Qty: " . $item->quantity . ") - ₹" . $item->total . "\n";
                if ($item->product) {
                    echo "    Product ID: " . $item->product->id . ", Slug: " . $item->product->slug . "\n";
                }
            }
        } else {
            echo "NO ITEMS FOUND\n";
        }
        echo "\n";
    }
    
    // Also check raw database query
    echo "\n=== RAW DATABASE CHECK ===\n";
    $rawOrders = Order::whereUserId($user->id)->get();
    foreach ($rawOrders as $order) {
        $itemCount = $order->orderItems()->count();
        echo "Order #" . $order->id . " has " . $itemCount . " items in database\n";
    }
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . " Line: " . $e->getLine() . "\n";
}
