<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Facades\Image;

class AdminCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Category::with(['parent', 'children']);

        // Search
        if ($request->has('search')) {
            $query->where('name', 'LIKE', '%' . $request->search . '%');
        }

        // Filter by status
        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        // Filter by parent
        if ($request->has('parent_id')) {
            if ($request->parent_id === 'null') {
                $query->whereNull('parent_id');
            } else {
                $query->where('parent_id', $request->parent_id);
            }
        }

        $categories = $query->orderBy('sort_order')->orderBy('name')->paginate($request->get('per_page', 15));

        return $this->successResponse($categories);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'description' => 'nullable|string',
            'image' => 'nullable|image|mimes:jpeg,jpg,png,gif|max:1024',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
            'parent_id' => 'nullable|exists:categories,id',
        ]);

        $categoryData = $request->except(['image']);

        // Handle image upload
        if ($request->hasFile('image')) {
            $filename = $this->uploadCategoryImage($request->file('image'));
            if ($filename) {
                $categoryData['image'] = $filename;
            }
        }

        $category = Category::create($categoryData);

        return $this->successResponse($category, 'Category created successfully');
    }

    public function show(Category $category): JsonResponse
    {
        $category->load(['parent', 'children']);

        return $this->successResponse($category);
    }

    public function update(Request $request, Category $category): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:categories,slug,' . $category->id,
            'description' => 'nullable|string',
            'image' => 'nullable|image|mimes:jpeg,jpg,png,gif|max:1024',
            'is_active' => 'boolean',
            'sort_order' => 'integer|min:0',
            'parent_id' => 'nullable|exists:categories,id',
        ]);

        $categoryData = $request->except(['image']);

        // Handle image upload
        if ($request->hasFile('image')) {
            // Delete old image
            if ($category->image) {
                Storage::disk('public')->delete('categories/' . $category->image);
            }

            $filename = $this->uploadCategoryImage($request->file('image'));
            if ($filename) {
                $categoryData['image'] = $filename;
            }
        }

        $category->update($categoryData);

        return $this->successResponse($category, 'Category updated successfully');
    }

    public function destroy(Category $category): JsonResponse
    {
        // Check if category has children
        if ($category->children()->count() > 0) {
            return $this->errorResponse('Cannot delete category with subcategories');
        }

        // Check if category has products
        if ($category->products()->count() > 0) {
            return $this->errorResponse('Cannot delete category with products');
        }

        // Delete category image
        if ($category->image) {
            Storage::disk('public')->delete('categories/' . $category->image);
        }

        $category->delete();

        return $this->successResponse(null, 'Category deleted successfully');
    }

    public function tree(): JsonResponse
    {
        $categories = Category::with(['children' => function ($query) {
                $query->where('is_active', true)->orderBy('sort_order');
            }])
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return $this->successResponse($categories);
    }

    protected function uploadCategoryImage($image): ?string
    {
        try {
            $filename = Str::uuid() . '.' . $image->getClientOriginalExtension();
            
            // Resize and optimize image
            $resizedImage = Image::make($image)
                ->resize(400, 300, function ($constraint) {
                    $constraint->aspectRatio();
                    $constraint->upsize();
                })
                ->encode('jpg', 80);

            // Store image
            Storage::disk('public')->put('categories/' . $filename, $resizedImage);

            return $filename;

        } catch (\Exception $e) {
            \Log::error('Category image upload failed: ' . $e->getMessage());
            return null;
        }
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $request->validate([
            'category_ids' => 'required|array',
            'category_ids.*' => 'exists:categories,id',
            'action' => 'required|in:activate,deactivate,delete',
        ]);

        $categoryIds = $request->category_ids;
        $action = $request->action;

        switch ($action) {
            case 'activate':
                Category::whereIn('id', $categoryIds)->update(['is_active' => true]);
                $message = 'Categories activated successfully';
                break;
            case 'deactivate':
                Category::whereIn('id', $categoryIds)->update(['is_active' => false]);
                $message = 'Categories deactivated successfully';
                break;
            case 'delete':
                $categories = Category::whereIn('id', $categoryIds)->get();
                foreach ($categories as $category) {
                    // Delete category image
                    if ($category->image) {
                        Storage::disk('public')->delete('categories/' . $category->image);
                    }
                    $category->delete();
                }
                $message = 'Categories deleted successfully';
                break;
            default:
                return $this->errorResponse('Invalid action');
        }

        return $this->successResponse(null, $message);
    }
}
