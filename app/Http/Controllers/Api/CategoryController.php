<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Category::with(['children', 'parent'])
            ->where('is_active', true)
            ->orderBy('sort_order');

        // Only get root categories
        if ($request->boolean('root_only')) {
            $query->whereNull('parent_id');
        }

        $categories = $query->get();

        return $this->successResponse($categories);
    }

    public function show(Category $category): JsonResponse
    {
        if (!$category->is_active) {
            return $this->notFoundResponse('Category not found');
        }

        $category->load(['children', 'parent', 'activeProducts']);

        return $this->successResponse($category);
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

    public function featured(): JsonResponse
    {
        $categories = Category::withCount('activeProducts')
            ->where('is_active', true)
            ->where('is_featured', true)
            ->orderBy('sort_order')
            ->get();

        return $this->successResponse($categories);
    }
}
