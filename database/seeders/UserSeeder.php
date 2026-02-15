<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create admin role if it doesn't exist
        if (!Role::where('name', 'admin')->exists()) {
            Role::create(['name' => 'admin', 'guard_name' => 'api']);
        }

        // Create user role if it doesn't exist
        if (!Role::where('name', 'user')->exists()) {
            Role::create(['name' => 'user', 'guard_name' => 'api']);
        }

        // Create default admin user
        $admin = User::firstOrCreate(
            ['mobile' => '9876543210'],
            [
                'name' => 'Admin User',
                'email' => 'admin@dailymall.com',
                'password' => Hash::make('admin123456'),
                'status' => 'active',
            ]
        );

        // Assign admin role
        $admin->assignRole('admin');

        $this->command->info('Admin user created successfully');
        $this->command->info('Mobile: 9876543210');
        $this->command->info('Password: admin123456');

        // Create sample regular user
        $user = User::firstOrCreate(
            ['mobile' => '9123456789'],
            [
                'name' => 'Sample User',
                'email' => 'user@example.com',
                'password' => Hash::make('user123456'),
                'status' => 'active',
            ]
        );

        // Assign user role
        $user->assignRole('user');

        $this->command->info('Sample user created successfully');
        $this->command->info('Mobile: 9123456789');
        $this->command->info('Password: user123456');
    }
}
