import React, { useState, useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { ShoppingCart, MapPin, CreditCard, User, Phone, Home, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { fetchAddresses } from '../store/addressSlice'
import { createOrder } from '../store/orderSlice'
import { clearCart } from '../store/cartSlice'

const Checkout = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { items, total } = useSelector((state) => state.cart)
  const { user } = useSelector((state) => state.auth)
  const addressesState = useSelector((state) => state.addresses || {})
  const { addresses = [] } = addressesState
  
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const addressInitializedRef = useRef(false)

  useEffect(() => {
    // Fetch addresses from Redux only once on mount
    dispatch(fetchAddresses())
  }, [dispatch])

  useEffect(() => {
    // Set default address only once when addresses first load
    if (!addressInitializedRef.current && addresses.length > 0) {
      const defaultAddress = addresses.find(addr => addr.is_default) || addresses[0]
      setSelectedAddress(defaultAddress)
      addressInitializedRef.current = true
    }
  }, [addresses])

  const handleAddressSelect = (address) => {
    setSelectedAddress(address)
  }

  const handleCheckout = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address')
      return
    }

    if (!user) {
      toast.error('Please login to continue')
      navigate('/login')
      return
    }

    setIsProcessing(true)
    try {
      // Format address data for the API
      const addressData = {
        type: selectedAddress.type,
        name: selectedAddress.name || user.name,
        mobile: selectedAddress.mobile,
        address_line_1: selectedAddress.address_line_1,
        address_line_2: selectedAddress.address_line_2,
        city: selectedAddress.city,
        state: selectedAddress.state,
        postal_code: selectedAddress.postal_code,
        country: selectedAddress.country || 'India',
      }

      const orderData = {
        billing_address: addressData,
        shipping_address: addressData,
        payment_method: 'cod', // Cash on delivery
        notes: `Order placed for ${user.name}`,
      }

      const result = await dispatch(createOrder(orderData)).unwrap()
      
      // Clear cart after successful order
      dispatch(clearCart())
      
      const orderId = result?.data?.id || result?.id
      toast.success(`Order placed successfully! Order ID: ${orderId}`)
      
      // Navigate to orders page
      setTimeout(() => {
        navigate('/account?tab=orders')
      }, 1500)
      
    } catch (error) {
      toast.error(error?.message || 'Failed to place order')
      console.error('Order error:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12">
        <div className="text-center">
          <ShoppingCart className="w-16 h-16 text-gray-400 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-600 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 mb-6">Add some items to your cart to checkout.</p>
          <button
            onClick={() => navigate('/products')}
            className="inline-flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Continue Shopping
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => navigate('/cart')}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Cart
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
          </div>

          {/* Order Summary */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
            <div className="bg-gray-50 p-4 rounded-lg">
              {items.map((item, index) => (
                <div key={item.id} className="flex items-center justify-between py-3 border-b">
                  <div className="flex items-center space-x-4">
                    <img 
                      src={item.image} 
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div>
                      <h4 className="font-medium text-gray-900">{item.name}</h4>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-semibold">₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="flex justify-between items-center pt-4 border-t">
              <div>
                <span className="text-gray-600">Subtotal:</span>
                <span className="text-2xl font-bold text-gray-900">₹{parseFloat(total).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Delivery Address</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Address Selection */}
              <div className="space-y-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Delivery Address</label>
                <div className="space-y-2">
                  {(addresses.length > 0 ? addresses : (user?.addresses || [])).map((address) => (
                    <div key={address.id} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                      <input
                        type="radio"
                        name="delivery_address"
                        value={address.id}
                        checked={selectedAddress?.id === address.id}
                        onChange={() => handleAddressSelect(address)}
                        className="h-4 w-4 text-primary-600"
                      />
                      <div className="ml-3">
                        <div>
                          <p className="font-medium text-gray-900 capitalize">{address.type}</p>
                          <p className="text-sm text-gray-600">
                            {address.address_line_1}, {address.city}, {address.state} {address.postal_code}
                          </p>
                          {address.is_default && (
                            <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Address */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => navigate('/account?tab=addresses')}
                  className="text-primary-600 hover:text-primary-800 transition-colors"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Add New Address
                </button>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Method</h2>
            <div className="bg-gray-100 p-4 rounded-lg">
              <div className="flex items-center">
                <input
                  type="radio"
                  id="cod"
                  name="payment_method"
                  value="cod"
                  defaultChecked
                  className="h-4 w-4 text-primary-600"
                  readOnly
                />
                <label htmlFor="cod" className="ml-3 text-gray-700">
                  Cash on Delivery (COD)
                </label>
              </div>
            </div>
          </div>

          {/* Place Order Button */}
          <div className="text-center">
            <button
              onClick={handleCheckout}
              disabled={!selectedAddress || isProcessing}
              className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold"
            >
              {isProcessing ? (
                <>
                  <div className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-transparent border-r-current border-t-current"></div>
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="inline-block mr-2" />
                  Place Order
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout
