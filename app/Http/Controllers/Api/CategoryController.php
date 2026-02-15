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
        $query = Category::select('id', 'name', 'slug', 'description', 'parent_id', 'sort_order', 'is_active')
            ->with([
                'children' => function($q) {
                    $q->select('id', 'name', 'slug', 'parent_id', 'sort_order');
                },
                'parent' => function($q) {
                    $q->select('id', 'name', 'slug');
                }
            ])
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

        $category->load([
            'children' => function($q) {
                $q->select('id', 'name', 'slug', 'parent_id', 'sort_order');
            },
            'parent' => function($q) {
                $q->select('id', 'name', 'slug');
            },
            'activeProducts' => function($q) {
                $q->select('id', 'name', 'slug', 'price', 'images');
            }
        ]);

        return $this->successResponse($category);
    }

    public function tree(): JsonResponse
    {
        $categories = Category::select('id', 'name', 'slug', 'parent_id', 'sort_order')
            ->with(['children' => function ($query) {
                $query->select('id', 'name', 'slug', 'parent_id', 'sort_order')
                      ->where('is_active', true)
                      ->orderBy('sort_order');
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
