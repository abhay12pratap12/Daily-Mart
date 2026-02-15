<?php

require __DIR__.'/vendor/autoload.php';

use App\Models\User;

try {
    $user = User::first();
    if ($user) {
        $token = $user->createToken('test-token')->plainTextToken;
        echo "Token: " . $token . "\n";
        echo "User: " . $user->name . "\n";
        
        // Test orders
        $orders = $user->orders()
            ->with([
                'orderItems' => function($query) {
                    $query->select('id', 'order_id', 'product_id', 'product_name', 'quantity', 'price', 'total');
                },
                'payment' => function($query) {
                    $query->select('id', 'order_id', 'method', 'status', 'amount', 'transaction_id');
                }
            ])
            ->orderBy('created_at', 'desc')
            ->paginate(10);
        
        echo "Total Orders: " . count($orders) . "\n";
        echo "Response: " . json_encode($orders, JSON_PRETTY_PRINT) . "\n";
    } else {
        echo "No users found\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    echo "File: " . $e->getFile() . "\n";
    echo "Line: " . $e->getLine() . "\n";
}
