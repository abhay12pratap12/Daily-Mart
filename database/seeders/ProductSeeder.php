<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Product;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'name' => 'Premium Wireless Headphones',
                'short_description' => 'High-quality wireless headphones with noise cancellation and premium sound quality.',
                'description' => 'Experience crystal-clear audio with our premium wireless headphones. Features include active noise cancellation, 30-hour battery life, and comfortable over-ear design perfect for long listening sessions.',
                'price' => 2999.00,
                'compare_price' => 3999.00,
                'stock_quantity' => 50,
                'category_id' => 1, // Electronics category
                'is_featured' => true,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1505740420928-5e511c2f9781?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Smart Watch Pro',
                'short_description' => 'Advanced smartwatch with health tracking and GPS.',
                'description' => 'Stay connected and track your fitness goals with our advanced smartwatch. Features heart rate monitoring, GPS tracking, water resistance, and 7-day battery life.',
                'price' => 12999.00,
                'compare_price' => 15999.00,
                'stock_quantity' => 30,
                'category_id' => 1, // Electronics category
                'is_featured' => true,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1523275335884-adf9f561a30?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Laptop Backpack',
                'short_description' => 'Durable laptop backpack with multiple compartments.',
                'description' => 'Protect your laptop in style with our premium backpack. Features padded laptop sleeve, multiple organizer pockets, water-resistant material, and comfortable shoulder straps.',
                'price' => 2499.00,
                'compare_price' => 2999.00,
                'stock_quantity' => 75,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1553062407-8ee5392573e4?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Wireless Mouse',
                'short_description' => 'Ergonomic wireless mouse with precision tracking.',
                'description' => 'Work comfortably with our ergonomic wireless mouse. Features precision tracking, customizable buttons, and long battery life.',
                'price' => 899.00,
                'compare_price' => 1199.00,
                'stock_quantity' => 100,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1527864052637-4d2542a8f8ea?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Bluetooth Speaker',
                'short_description' => 'Portable Bluetooth speaker with amazing sound quality.',
                'description' => 'Enjoy your music anywhere with our portable Bluetooth speaker. Features 360-degree sound, waterproof design, and 12-hour battery life.',
                'price' => 3999.00,
                'compare_price' => 4999.00,
                'stock_quantity' => 60,
                'category_id' => 1, // Electronics category
                'is_featured' => true,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1608043152269-d8c9bdc97f0?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'USB-C Hub',
                'short_description' => 'Multi-port USB-C hub for all your devices.',
                'description' => 'Connect all your devices with our versatile USB-C hub. Features 7 ports including HDMI, USB 3.0, and SD card reader.',
                'price' => 1999.00,
                'compare_price' => 2499.00,
                'stock_quantity' => 85,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1526170336561-f3daf976d58c?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Phone Stand',
                'short_description' => 'Adjustable phone stand for desk use.',
                'description' => 'Keep your phone at the perfect viewing angle with our adjustable stand. Compatible with all phone sizes and features cable management.',
                'price' => 699.00,
                'compare_price' => 899.00,
                'stock_quantity' => 120,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1586950982066-b3c703ea371b?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Wireless Charger',
                'short_description' => 'Fast wireless charger for multiple devices.',
                'description' => 'Charge your devices quickly with our fast wireless charger. Supports 3 devices simultaneously and includes safety features.',
                'price' => 1499.00,
                'compare_price' => 1999.00,
                'stock_quantity' => 95,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1587032470765-3a404e92a3d1?w=800&h=800&fit=crop'],
            ],
            [
                'name' => 'Tablet Case',
                'short_description' => 'Protective tablet case with stand functionality.',
                'description' => 'Protect your tablet and use it hands-free with our premium case. Features built-in stand, pencil holder, and precise cutouts.',
                'price' => 1199.00,
                'compare_price' => 1599.00,
                'stock_quantity' => 65,
                'category_id' => 1, // Electronics category
                'is_featured' => false,
                'status' => 'active',
                'images' => ['https://images.unsplash.com/photo-1544244015-0d4b366f6d9d?w=800&h=800&fit=crop'],
            ],
        ];

        foreach ($products as $product) {
            Product::create($product);
        }
    }
}
