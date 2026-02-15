import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingCart, Minus, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { getCart, updateCartItem, removeFromCart, clearCart } from '../store/cartSlice'

const Cart = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { items, total } = useSelector((state) => state.cart)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    dispatch(getCart())
  }, [dispatch])

  const updateQuantity = async (productId, quantity) => {
    const result = await dispatch(updateCartItem({ productId, quantity }))
    if (result.meta.requestStatus === 'fulfilled') {
      // Refetch cart to get updated data
      dispatch(getCart())
    }
  }

  const removeFromCartHandler = async (productId) => {
    const result = await dispatch(removeFromCart(productId))
    if (result.meta.requestStatus === 'fulfilled') {
      // Refetch cart to get updated data
      dispatch(getCart())
    }
  }

  const clearCartHandler = () => {
    dispatch(clearCart())
  }

  const handleCheckout = () => {
    navigate('/checkout')
  }

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  if (isLoading) {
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
          <p className="text-gray-500 mb-6">Looks like you haven't added anything to your cart yet.</p>
          <Link 
            to="/products" 
            className="inline-flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Continue Shopping
          </Link>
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
            <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
            <button
              onClick={clearCartHandler}
              className="text-red-600 hover:text-red-800 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear Cart
            </button>
          </div>

          {/* Cart Items */}
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-center space-x-4 p-4 border-b">
                <img 
                  src={item.image} 
                  alt={item.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{item.name}</h3>
                    <p className="text-gray-600 text-sm">{item.short_description}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-gray-900">
                      <span className="text-2xl font-bold">₹{item.price}</span>
                      <span className="text-sm text-gray-500 line-through ml-2">
                        ₹{item.compare_price}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                        className="p-1 rounded-md bg-gray-200 hover:bg-gray-300 transition-colors"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-gray-700 font-medium w-12 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                        className="p-1 rounded-md bg-gray-200 hover:bg-gray-300 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeFromCartHandler(item.product_id)}
                        className="p-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Cart Summary */}
          <div className="border-t pt-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <span className="text-gray-600">Subtotal ({getTotalItems()} items):</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">₹{total}</div>
            </div>
            
            {/* Payment Method */}
            <div className="mb-6">
              <div className="text-sm text-gray-600 mb-2">Payment Method</div>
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

            {/* Checkout Button */}
            <div className="text-center">
              <button 
                onClick={handleCheckout}
                className="w-full bg-primary-600 text-white py-3 rounded-lg hover:bg-primary-700 transition-colors font-semibold"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Cart
