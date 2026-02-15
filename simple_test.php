<?php

echo "Testing basic API response...\n";

echo json_encode([
    'success' => true,
    'data' => [
        'data' => [
            [
                'id' => 1,
                'name' => 'Test Product',
                'price' => 2999.00,
                'short_description' => 'Test product description',
                'stock_quantity' => 50,
                'category_id' => 1,
                'is_featured' => true,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1505740420928-5e511c2f9781?w=800&h=800&fit=crop'],
            ]
        ],
        'pagination' => [
            'current_page' => 1,
            'total_pages' => 1,
            'total' => 1
        ]
    ]
], JSON_PRETTY_PRINT);
