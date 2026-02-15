<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cart extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'subtotal',
        'tax',
        'total',
        'currency',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'tax' => 'decimal:2',
        'total' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function getFormattedTotalAttribute(): string
    {
        return '₹' . number_format($this->total, 2);
    }

    public function getFormattedSubtotalAttribute(): string
    {
        return '₹' . number_format($this->subtotal, 2);
    }

    public function getFormattedTaxAttribute(): string
    {
        return '₹' . number_format($this->tax, 2);
    }

    public function getTotalItemsAttribute(): int
    {
        return $this->cartItems()->sum('quantity');
    }

    public function recalculate(): void
    {
        $this->load('cartItems');
        
        $subtotal = 0;
        foreach ($this->cartItems as $item) {
            $subtotal += $item->total;
        }

        $tax = $subtotal * 0.18; // 18% GST
        $total = $subtotal + $tax;

        $this->update([
            'subtotal' => $subtotal,
            'tax' => $tax,
            'total' => $total,
        ]);
    }

    public function addItem(Product $product, int $quantity = 1, array $attributes = []): CartItem
    {
        $cartItem = $this->cartItems()
            ->where('product_id', $product->id)
            ->first();

        if ($cartItem) {
            $cartItem->increment('quantity', $quantity);
            $cartItem->update([
                'total' => $cartItem->quantity * $cartItem->price,
                'attributes' => $attributes,
            ]);
        } else {
            $cartItem = $this->cartItems()->create([
                'product_id' => $product->id,
                'quantity' => $quantity,
                'price' => $product->price,
                'total' => $product->price * $quantity,
                'attributes' => $attributes,
            ]);
        }

        $this->recalculate();
        return $cartItem;
    }

    public function removeItem(Product $product): bool
    {
        $result = $this->cartItems()
            ->where('product_id', $product->id)
            ->delete();

        if ($result) {
            $this->recalculate();
        }

        return $result;
    }

    public function updateItemQuantity(Product $product, int $quantity): ?CartItem
    {
        $cartItem = $this->cartItems()
            ->where('product_id', $product->id)
            ->first();

        if ($cartItem) {
            if ($quantity <= 0) {
                return $this->removeItem($product) ? null : $cartItem;
            }

            $cartItem->update([
                'quantity' => $quantity,
                'total' => $quantity * $cartItem->price,
            ]);

            $this->recalculate();
        }

        return $cartItem;
    }

    public function clear(): void
    {
        $this->cartItems()->delete();
        $this->update([
            'subtotal' => 0,
            'tax' => 0,
            'total' => 0,
        ]);
    }

    public function isEmpty(): bool
    {
        return $this->cartItems()->count() === 0;
    }
}
