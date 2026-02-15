<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Facades\Image;

class AdminProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::with(['category']);

        // Search
        if ($request->has('search')) {
            $query->search($request->search);
        }

        // Filter by category
        if ($request->has('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        // Filter by status
        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        // Filter by featured
        if ($request->has('is_featured')) {
            $query->where('is_featured', $request->boolean('is_featured'));
        }

        // Sort
        $sort = $request->get('sort', 'created_at');
        $order = $request->get('order', 'desc');
        
        $allowedSorts = ['name', 'price', 'created_at', 'stock_quantity'];
        if (in_array($sort, $allowedSorts)) {
            $query->orderBy($sort, $order);
        }

        $products = $query->paginate($request->get('per_page', 15));

        return $this->successResponse($products);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'short_description' => 'nullable|string|max:500',
            'sku' => 'nullable|string|max:100|unique:products,sku',
            'price' => 'required|numeric|min:0',
            'compare_price' => 'nullable|numeric|min:0',
            'cost_price' => 'nullable|numeric|min:0',
            'stock_quantity' => 'required|integer|min:0',
            'track_quantity' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer|min:0',
            'category_id' => 'required|exists:categories,id',
            'images' => 'nullable|array|max:5',
            'images.*' => 'image|mimes:jpeg,jpg,png,gif|max:2048',
            'attributes' => 'nullable|array',
        ]);

        $productData = $request->except(['images']);

        // Handle images
        if ($request->hasFile('images')) {
            $images = [];
            foreach ($request->file('images') as $image) {
                $filename = $this->uploadProductImage($image);
                if ($filename) {
                    $images[] = $filename;
                }
            }
            $productData['images'] = $images;
        }

        $product = Product::create($productData);

        return $this->successResponse($product, 'Product created successfully');
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['category']);

        return $this->successResponse($product);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'required|string',
            'short_description' => 'nullable|string|max:500',
            'sku' => 'nullable|string|max:100|unique:products,sku,' . $product->id,
            'price' => 'required|numeric|min:0',
            'compare_price' => 'nullable|numeric|min:0',
            'cost_price' => 'nullable|numeric|min:0',
            'stock_quantity' => 'required|integer|min:0',
            'track_quantity' => 'boolean',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer|min:0',
            'category_id' => 'required|exists:categories,id',
            'attributes' => 'nullable|array',
        ]);

        $productData = $request->except(['images']);
        $product->update($productData);

        return $this->successResponse($product, 'Product updated successfully');
    }

    public function destroy(Product $product): JsonResponse
    {
        // Delete product images
        if ($product->images) {
            foreach ($product->images as $image) {
                Storage::disk('public')->delete('products/' . $image);
            }
        }

        $product->delete();

        return $this->successResponse(null, 'Product deleted successfully');
    }

    public function uploadImages(Request $request, Product $product): JsonResponse
    {
        $request->validate([
            'images' => 'required|array|max:5',
            'images.*' => 'required|image|mimes:jpeg,jpg,png,gif|max:2048',
        ]);

        $currentImages = $product->images ?? [];
        $newImages = [];

        foreach ($request->file('images') as $image) {
            $filename = $this->uploadProductImage($image);
            if ($filename) {
                $newImages[] = $filename;
            }
        }

        $allImages = array_merge($currentImages, $newImages);
        $product->update(['images' => $allImages]);

        return $this->successResponse($product, 'Images uploaded successfully');
    }

    public function deleteImage(Request $request, Product $product, string $image): JsonResponse
    {
        $images = $product->images ?? [];
        
        if (!in_array($image, $images)) {
            return $this->errorResponse('Image not found');
        }

        // Delete file from storage
        Storage::disk('public')->delete('products/' . $image);

        // Remove from images array
        $updatedImages = array_filter($images, function($img) use ($image) {
            return $img !== $image;
        });

        $product->update(['images' => array_values($updatedImages)]);

        return $this->successResponse(null, 'Image deleted successfully');
    }

    protected function uploadProductImage($image): ?string
    {
        try {
            $filename = Str::uuid() . '.' . $image->getClientOriginalExtension();
            
            // Resize and optimize image
            $resizedImage = Image::make($image)
                ->resize(800, 800, function ($constraint) {
                    $constraint->aspectRatio();
                    $constraint->upsize();
                })
                ->encode('jpg', 80);

            // Store image
            Storage::disk('public')->put('products/' . $filename, $resizedImage);

            return $filename;

        } catch (\Exception $e) {
            \Log::error('Image upload failed: ' . $e->getMessage());
            return null;
        }
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'exists:products,id',
            'action' => 'required|in:activate,deactivate,feature,unfeature,delete',
        ]);

        $productIds = $request->product_ids;
        $action = $request->action;

        switch ($action) {
            case 'activate':
                Product::whereIn('id', $productIds)->update(['is_active' => true]);
                $message = 'Products activated successfully';
                break;
            case 'deactivate':
                Product::whereIn('id', $productIds)->update(['is_active' => false]);
                $message = 'Products deactivated successfully';
                break;
            case 'feature':
                Product::whereIn('id', $productIds)->update(['is_featured' => true]);
                $message = 'Products featured successfully';
                break;
            case 'unfeature':
                Product::whereIn('id', $productIds)->update(['is_featured' => false]);
                $message = 'Products unfeatured successfully';
                break;
            case 'delete':
                $products = Product::whereIn('id', $productIds)->get();
                foreach ($products as $product) {
                    if ($product->images) {
                        foreach ($product->images as $image) {
                            Storage::disk('public')->delete('products/' . $image);
                        }
                    }
                    $product->delete();
                }
                $message = 'Products deleted successfully';
                break;
            default:
                return $this->errorResponse('Invalid action');
        }

        return $this->successResponse(null, $message);
    }
}
