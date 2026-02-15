<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Models\AnalyticsLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AdminAnalyticsController extends Controller
{
    public function dashboard(Request $request): JsonResponse
    {
        $today = Carbon::today();
        $thisMonth = Carbon::now()->startOfMonth();
        $lastMonth = Carbon::now()->subMonth()->startOfMonth();
        $thisYear = Carbon::now()->startOfYear();

        // Total Revenue
        $totalRevenue = Order::where('payment_status', 'paid')->sum('total');
        
        // Today's Revenue
        $todayRevenue = Order::where('payment_status', 'paid')
            ->whereDate('created_at', $today)
            ->sum('total');

        // This Month Revenue
        $thisMonthRevenue = Order::where('payment_status', 'paid')
            ->where('created_at', '>=', $thisMonth)
            ->sum('total');

        // Last Month Revenue
        $lastMonthRevenue = Order::where('payment_status', 'paid')
            ->where('created_at', '>=', $lastMonth)
            ->where('created_at', '<', $thisMonth)
            ->sum('total');

        // Total Orders
        $totalOrders = Order::count();

        // Today's Orders
        $todayOrders = Order::whereDate('created_at', $today)->count();

        // This Month Orders
        $thisMonthOrders = Order::where('created_at', '>=', $thisMonth)->count();

        // Pending Orders
        $pendingOrders = Order::where('status', 'pending')->count();

        // Total Products
        $totalProducts = Product::count();

        // Active Products
        $activeProducts = Product::where('is_active', true)->count();

        // Out of Stock Products
        $outOfStockProducts = Product::where('track_quantity', true)
            ->where('stock_quantity', '<=', 0)
            ->count();

        // Total Users
        $totalUsers = User::count();

        // New Users This Month
        $newUsersThisMonth = User::where('created_at', '>=', $thisMonth)->count();

        // Best Selling Products
        $bestSellingProducts = Product::withCount(['orderItems' => function ($query) {
                $query->selectRaw('SUM(quantity) as total_quantity');
            }])
            ->orderBy('order_items_count', 'desc')
            ->limit(5)
            ->get(['id', 'name', 'price', 'order_items_count']);

        // Recent Orders
        $recentOrders = Order::with(['user'])
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get(['id', 'order_number', 'total', 'status', 'created_at']);

        return $this->successResponse([
            'revenue' => [
                'total' => $totalRevenue,
                'today' => $todayRevenue,
                'this_month' => $thisMonthRevenue,
                'last_month' => $lastMonthRevenue,
                'growth' => $lastMonthRevenue > 0 ? (($thisMonthRevenue - $lastMonthRevenue) / $lastMonthRevenue) * 100 : 0,
            ],
            'orders' => [
                'total' => $totalOrders,
                'today' => $todayOrders,
                'this_month' => $thisMonthOrders,
                'pending' => $pendingOrders,
            ],
            'products' => [
                'total' => $totalProducts,
                'active' => $activeProducts,
                'out_of_stock' => $outOfStockProducts,
            ],
            'users' => [
                'total' => $totalUsers,
                'new_this_month' => $newUsersThisMonth,
            ],
            'best_selling_products' => $bestSellingProducts,
            'recent_orders' => $recentOrders,
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $request->validate([
            'period' => 'required|in:today,week,month,year,custom',
            'start_date' => 'required_if:period,custom|date',
            'end_date' => 'required_if:period,custom|date|after_or_equal:start_date',
        ]);

        $period = $request->period;
        $startDate = null;
        $endDate = Carbon::now();

        switch ($period) {
            case 'today':
                $startDate = Carbon::today();
                break;
            case 'week':
                $startDate = Carbon::now()->subDays(7);
                break;
            case 'month':
                $startDate = Carbon::now()->startOfMonth();
                break;
            case 'year':
                $startDate = Carbon::now()->startOfYear();
                break;
            case 'custom':
                $startDate = Carbon::parse($request->start_date);
                $endDate = Carbon::parse($request->end_date);
                break;
        }

        // Revenue Analytics
        $revenueData = $this->getRevenueAnalytics($startDate, $endDate);
        
        // Order Analytics
        $orderData = $this->getOrderAnalytics($startDate, $endDate);
        
        // Product Performance
        $productData = $this->getProductAnalytics($startDate, $endDate);
        
        // Order Status Distribution
        $statusData = $this->getOrderStatusAnalytics($startDate, $endDate);

        return $this->successResponse([
            'revenue' => $revenueData,
            'orders' => $orderData,
            'products' => $productData,
            'status_distribution' => $statusData,
            'period' => [
                'start_date' => $startDate->toDateString(),
                'end_date' => $endDate->toDateString(),
                'type' => $period,
            ]
        ]);
    }

    protected function getRevenueAnalytics(Carbon $startDate, Carbon $endDate): array
    {
        $revenue = Order::where('payment_status', 'paid')
            ->whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw('DATE(created_at) as date, SUM(total) as revenue')
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        $totalRevenue = $revenue->sum('revenue');
        $averageRevenue = $revenue->count() > 0 ? $revenue->avg('revenue') : 0;

        return [
            'total' => $totalRevenue,
            'average' => $averageRevenue,
            'daily' => $revenue,
            'chart_data' => $revenue->map(function ($item) {
                return [
                    'date' => $item->date,
                    'revenue' => (float) $item->revenue,
                ];
            }),
        ];
    }

    protected function getOrderAnalytics(Carbon $startDate, Carbon $endDate): array
    {
        $orders = Order::whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw('DATE(created_at) as date, COUNT(*) as orders')
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        $totalOrders = $orders->sum('orders');
        $averageOrders = $orders->count() > 0 ? $orders->avg('orders') : 0;

        return [
            'total' => $totalOrders,
            'average' => $averageOrders,
            'daily' => $orders,
            'chart_data' => $orders->map(function ($item) {
                return [
                    'date' => $item->date,
                    'orders' => (int) $item->orders,
                ];
            }),
        ];
    }

    protected function getProductAnalytics(Carbon $startDate, Carbon $endDate): array
    {
        $products = Product::withCount(['orderItems' => function ($query) use ($startDate, $endDate) {
                $query->whereHas('order', function ($orderQuery) use ($startDate, $endDate) {
                    $orderQuery->whereBetween('created_at', [$startDate, $endDate]);
                });
            }])
            ->orderBy('order_items_count', 'desc')
            ->limit(10)
            ->get(['id', 'name', 'price', 'order_items_count']);

        return [
            'top_selling' => $products->map(function ($product) {
                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'price' => (float) $product->price,
                    'orders_count' => (int) $product->order_items_count,
                ];
            }),
        ];
    }

    protected function getOrderStatusAnalytics(Carbon $startDate, Carbon $endDate): array
    {
        $statusData = Order::whereBetween('created_at', [$startDate, $endDate])
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get();

        return [
            'data' => $statusData->map(function ($item) {
                return [
                    'status' => $item->status,
                    'count' => (int) $item->count,
                    'percentage' => 0, // Will be calculated in frontend
                ];
            }),
        ];
    }

    public function exportOrders(Request $request): JsonResponse
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'format' => 'required|in:csv,xlsx',
        ]);

        $startDate = Carbon::parse($request->start_date);
        $endDate = Carbon::parse($request->end_date);

        $orders = Order::with(['user', 'orderItems.product'])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->get();

        $filename = 'orders_' . $startDate->format('Y-m-d') . '_to_' . $endDate->format('Y-m-d');

        if ($request->input('format') === 'csv') {
            $this->exportCSV($orders, $filename);
        } else {
            $this->exportXLSX($orders, $filename);
        }

        return $this->successResponse(null, 'Orders exported successfully');
    }

    protected function exportCSV($orders, string $filename)
    {
        $headers = [
            'Order Number', 'Customer Name', 'Mobile', 'Email', 'Total Amount', 
            'Payment Method', 'Status', 'Created At'
        ];

        $callback = function () use ($orders, $headers) {
            $file = fopen('php://output', 'w');
            fputcsv($file, $headers);

            foreach ($orders as $order) {
                fputcsv($file, [
                    $order->order_number,
                    $order->user->name,
                    $order->user->mobile,
                    $order->user->email,
                    $order->total,
                    $order->payment_method,
                    $order->status,
                    $order->created_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="' . $filename . '.csv"',
        ]);
    }
}
