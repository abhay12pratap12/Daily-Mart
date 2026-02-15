<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Electronics', 'description' => 'Electronic devices and accessories'],
            ['name' => 'Accessories', 'description' => 'Phone and computer accessories'],
            ['name' => 'Audio', 'description' => 'Headphones, speakers, and audio equipment'],
        ];

        foreach ($categories as $category) {
            Category::create($category);
        }
    }
}
