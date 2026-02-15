<?php

require __DIR__.'/vendor/autoload.php';

use App\Models\Product;

echo "Testing Products API...\n";

try {
    $products = Product::with('category')
        ->active()
        ->inStock()
        ->paginate(12);
    
    echo "Found " . $products->count() . " products\n";
    echo "First product: " . $products->first()->name . "\n";
    
    echo "API Response Structure:\n";
    echo json_encode([
        'success' => true,
        'data' => [
            'data' => $products->items(),
            'pagination' => [
                'current_page' => $products->currentPage(),
                'total_pages' => $products->lastPage(),
                'total' => $products->total()
            ]
        ]
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
