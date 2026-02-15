<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnalyticsLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_type',
        'user_id',
        'order_id',
        'product_id',
        'revenue',
        'metadata',
        'event_date',
    ];

    protected $casts = [
        'revenue' => 'decimal:2',
        'metadata' => 'array',
        'event_date' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public static function logEvent(string $eventType, array $data = []): self
    {
        return self::create([
            'event_type' => $eventType,
            'user_id' => $data['user_id'] ?? null,
            'order_id' => $data['order_id'] ?? null,
            'product_id' => $data['product_id'] ?? null,
            'revenue' => $data['revenue'] ?? null,
            'metadata' => $data['metadata'] ?? [],
            'event_date' => now(),
        ]);
    }

    public static function logOrderCreated(Order $order): void
    {
        self::logEvent('order_created', [
            'user_id' => $order->user_id,
            'order_id' => $order->id,
            'revenue' => $order->total,
            'metadata' => [
                'order_number' => $order->order_number,
                'payment_method' => $order->payment_method,
                'items_count' => $order->orderItems->count(),
            ],
        ]);
    }

    public static function logProductView(Product $product, ?User $user = null): void
    {
        self::logEvent('product_view', [
            'user_id' => $user?->id,
            'product_id' => $product->id,
            'metadata' => [
                'product_name' => $product->name,
                'product_sku' => $product->sku,
                'price' => $product->price,
                'category_id' => $product->category_id,
            ],
        ]);
    }

    public static function logCartUpdated(User $user, float $cartTotal): void
    {
        self::logEvent('cart_updated', [
            'user_id' => $user->id,
            'revenue' => $cartTotal,
            'metadata' => [
                'cart_total' => $cartTotal,
            ],
        ]);
    }
}
