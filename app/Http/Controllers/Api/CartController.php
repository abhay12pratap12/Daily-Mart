<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\AnalyticsLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $cart = $user->cart ?? $user->cart()->create();

        // Use with() for eager loading instead of load() to avoid N+1 queries
        $cart = Cart::with(['cartItems' => function($query) {
            $query->with(['product' => function($q) {
                $q->select('id', 'name', 'price', 'images', 'category_id');
                $q->with(['category' => function($c) {
                    $c->select('id', 'name');
                }]);
            }]);
        }])->find($cart->id);

        return $this->successResponse($cart);
    }

    public function add(Request $request): JsonResponse
    {
        $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1|max:10',
            'attributes' => 'nullable|array',
        ]);

        $user = $request->user();
        $product = Product::findOrFail($request->product_id);

        if (!$product->is_active) {
            return $this->errorResponse('Product is not available');
        }

        if (!$product->isInStock()) {
            return $this->errorResponse('Product is out of stock');
        }

        if ($product->track_quantity && $product->stock_quantity < $request->quantity) {
            return $this->errorResponse('Only ' . $product->stock_quantity . ' items available in stock');
        }

        $cart = $user->cart ?? $user->cart()->create();
        $cartItem = $cart->addItem($product, $request->quantity, $request->input('attributes', []));

        // Log cart update
        AnalyticsLog::logCartUpdated($user, $cart->total);

        return $this->successResponse($cartItem, 'Product added to cart successfully');
    }

    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|integer|min:1|max:10',
        ]);

        $user = $request->user();
        $cart = $user->cart;

        if (!$cart) {
            return $this->errorResponse('Cart is empty');
        }

        $product = Product::findOrFail($request->product_id);
        $cartItem = $cart->cartItems()->where('product_id', $product->id)->first();

        if (!$cartItem) {
            return $this->errorResponse('Product not found in cart');
        }

        if ($product->track_quantity && $product->stock_quantity < $request->quantity) {
            return $this->errorResponse('Only ' . $product->stock_quantity . ' items available in stock');
        }

        $cart->updateItemQuantity($product, $request->quantity);

        // Log cart update
        AnalyticsLog::logCartUpdated($user, $cart->total);

        return $this->successResponse($cart->load(['cartItems.product']), 'Cart updated successfully');
    }

    public function remove(Request $request, Product $product): JsonResponse
    {
        $user = $request->user();
        $cart = $user->cart;

        if (!$cart) {
            return $this->errorResponse('Cart is empty');
        }

        $success = $cart->removeItem($product);

        if (!$success) {
            return $this->errorResponse('Product not found in cart');
        }

        // Log cart update
        AnalyticsLog::logCartUpdated($user, $cart->total);

        return $this->successResponse(null, 'Product removed from cart successfully');
    }

    public function clear(Request $request): JsonResponse
    {
        $user = $request->user();
        $cart = $user->cart;

        if (!$cart) {
            return $this->successResponse(null, 'Cart is already empty');
        }

        $cart->clear();

        // Log cart update
        AnalyticsLog::logCartUpdated($user, 0);

        return $this->successResponse(null, 'Cart cleared successfully');
    }

    public function count(Request $request): JsonResponse
    {
        $user = $request->user();
        $cart = $user->cart;

        if (!$cart) {
            return $this->successResponse(['count' => 0, 'total' => 0]);
        }

        return $this->successResponse([
            'count' => $cart->total_items,
            'total' => $cart->formatted_total
        ]);
    }
}
