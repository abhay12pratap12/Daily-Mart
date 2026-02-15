<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Category;
use App\Models\AnalyticsLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::select('id', 'name', 'slug', 'price', 'compare_price', 'short_description', 'images', 'category_id', 'is_active', 'stock_quantity', 'track_quantity')
            ->with([
                'category' => function($query) {
                    $query->select('id', 'name', 'slug');
                }
            ])
            ->active()
            ->inStock();

        // Filter by category
        if ($request->has('category_id')) {
            $query->byCategory($request->category_id);
        }

        // Search
        if ($request->has('search')) {
            $query->search($request->search);
        }

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['name', 'price', 'created_at', 'sort_order'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        // Price range filter
        if ($request->has('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->has('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        // Featured products
        if ($request->boolean('featured')) {
            $query->featured();
        }
        
        $products = $query->paginate($request->get('per_page', 12));
        
        return $this->successResponse([
            'data' => $products,
            'pagination' => [
                'current_page' => $products->currentPage(),
                'total_pages' => $products->lastPage(),
                'total' => $products->total()
            ]
        ]);
    }

    public function featured(Request $request): JsonResponse
    {
        $products = Product::select('id', 'name', 'slug', 'price', 'compare_price', 'short_description', 'images', 'category_id')
            ->with([
                'category' => function($query) {
                    $query->select('id', 'name', 'slug');
                }
            ])
            ->active()
            ->inStock()
            ->featured()
            ->orderBy('sort_order')
            ->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }

    public function show(Product $product): JsonResponse
    {
        if (!$product->is_active) {
            return $this->notFoundResponse('Product not found');
        }

        if (!$product->isInStock()) {
            return $this->errorResponse('Product is out of stock', 200);
        }

        $product->load(['category']);

        // Log product view
        AnalyticsLog::logProductView($product, auth()->user());

        return $this->successResponse($product);
    }

    public function byCategory(Category $category, Request $request): JsonResponse
    {
        $query = $category->activeProducts()
            ->inStock()
            ->with('category');

        // Search within category
        if ($request->has('search')) {
            $query->search($request->search);
        }

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['name', 'price', 'created_at', 'sort_order'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        // Price range filter
        if ($request->has('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->has('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        $products = $query->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }

    public function search(Request $request): JsonResponse
    {
        $request->validate([
            'q' => 'required|string|min:2'
        ]);

        $query = Product::with('category')
            ->active()
            ->inStock()
            ->search($request->q);

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['name', 'price', 'created_at', 'sort_order'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        // Price range filter
        if ($request->has('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->has('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        $products = $query->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }

    public function related(Product $product): JsonResponse
    {
        $relatedProducts = Product::with('category')
            ->active()
            ->inStock()
            ->where('category_id', $product->category_id)
            ->where('id', '!=', $product->id)
            ->inRandomOrder()
            ->limit(8)
            ->get();

        return $this->successResponse($relatedProducts);
    }

    public function newArrivals(Request $request): JsonResponse
    {
        $products = Product::with('category')
            ->active()
            ->inStock()
            ->orderBy('created_at', 'desc')
            ->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }

    public function bestSellers(Request $request): JsonResponse
    {
        // Get products with most order items
        $products = Product::with(['category'])
            ->active()
            ->inStock()
            ->withCount(['orderItems' => function ($query) {
                $query->selectRaw('SUM(quantity) as total_quantity');
            }])
            ->orderBy('order_items_count', 'desc')
            ->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }

    public function deals(Request $request): JsonResponse
    {
        // Get products with discount
        $products = Product::with('category')
            ->active()
            ->inStock()
            ->whereNotNull('compare_price')
            ->where('compare_price', '>', 'price')
            ->orderByRaw('(compare_price - price) / compare_price DESC')
            ->paginate($request->get('per_page', 12));

        return $this->successResponse($products);
    }
}
