<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Address;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()
            ->addresses()
            ->select('id', 'user_id', 'type', 'name', 'mobile', 'address_line_1', 'address_line_2', 'city', 'state', 'postal_code', 'country', 'is_default', 'created_at')
            ->orderBy('is_default', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        return $this->successResponse($addresses);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'type' => 'required|in:home,office,other',
            'mobile' => 'required|string|regex:/^[6-9]\d{9}$/|digits:10',
            'address_line_1' => 'required|string|max:255',
            'address_line_2' => 'nullable|string|max:255',
            'city' => 'required|string|max:100',
            'state' => 'required|string|max:100',
            'postal_code' => 'required|string|max:10',
            'country' => 'nullable|string|max:100',
            'is_default' => 'boolean',
        ]);

        $user = $request->user();

        // If setting as default, unset other default addresses
        if ($request->boolean('is_default')) {
            $user->addresses()->update(['is_default' => false]);
        }

        $address = $user->addresses()->create($request->all());

        return $this->successResponse($address, 'Address added successfully');
    }

    public function show(Request $request, Address $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        return $this->successResponse($address);
    }

    public function update(Request $request, Address $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        $request->validate([
            'type' => 'required|in:home,office,other',
            'mobile' => 'required|string|regex:/^[6-9]\d{9}$/|digits:10',
            'address_line_1' => 'required|string|max:255',
            'address_line_2' => 'nullable|string|max:255',
            'city' => 'required|string|max:100',
            'state' => 'required|string|max:100',
            'postal_code' => 'required|string|max:10',
            'country' => 'nullable|string|max:100',
            'is_default' => 'boolean',
        ]);

        // If setting as default, unset other default addresses
        if ($request->boolean('is_default')) {
            $user->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
        }

        $address->update($request->all());

        return $this->successResponse($address, 'Address updated successfully');
    }

    public function destroy(Request $request, Address $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        $address->delete();

        return $this->successResponse(null, 'Address deleted successfully');
    }

    public function setDefault(Request $request, Address $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->unauthorizedResponse();
        }

        // Unset all other default addresses
        $user->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);

        // Set this as default
        $address->update(['is_default' => true]);

        return $this->successResponse($address, 'Default address updated successfully');
    }
}
