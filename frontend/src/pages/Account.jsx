import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { User, MapPin, ShoppingBag, Settings, LogOut, Package, ChevronRight, Mail, Lock, Calendar, DollarSign, X } from 'lucide-react'
import { toast } from 'sonner'
import { getProfile, updateProfile, logout } from '../store/authSlice'
import { createAddress, fetchAddresses } from '../store/addressSlice'
import { fetchOrders, cancelOrder } from '../store/orderSlice'

const Account = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useSelector((state) => state.auth)
  const addressesState = useSelector((state) => state.addresses || {})
  const { addresses = [], isLoading: addressesLoading } = addressesState
  const ordersState = useSelector((state) => state.orders || {})
  const { orders = [], isLoading: ordersLoading } = ordersState
  const [activeTab, setActiveTab] = useState('profile')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [cancelingOrderId, setCancelingOrderId] = useState(null)
  const [formData, setFormData] = useState({
    type: 'home',
    mobile: '',
    address_line_1: '',
    address_line_2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: false,
  })
  const [searchParams] = useSearchParams()

  useEffect(() => {
    dispatch(getProfile())
  }, [dispatch])

  useEffect(() => {
    // Fetch addresses only when switching to addresses tab and user is authenticated
    if (isAuthenticated && activeTab === 'addresses') {
      dispatch(fetchAddresses())
    }
  }, [activeTab, isAuthenticated, dispatch])

  useEffect(() => {
    // Fetch orders only when switching to orders tab and user is authenticated
    if (isAuthenticated && activeTab === 'orders') {
      dispatch(fetchOrders())
    }
  }, [activeTab, isAuthenticated, dispatch])

  // Set active tab from URL parameter
  useEffect(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam && ['profile', 'addresses', 'orders'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  const handleUpdateProfile = async (e) => {
    e.preventDefault()

    const formData = new FormData()
    const elements = e.target.elements

    for (let i = 0; i < elements.length; i++) {
      const element = elements[i]

      if (!element.name) continue

      if (element.type === 'file') {
        if (element.files && element.files[0]) {
          formData.append(element.name, element.files[0])
        }
      } else {
        formData.append(element.name, element.value)
      }
    }

    try {
      await dispatch(updateProfile(formData)).unwrap()
      toast.success('Profile updated successfully')
    } catch (error) {
      toast.error(error.message || 'Failed to update profile')
    }
  }

  const handleAddAddress = async (e) => {
    e.preventDefault()
    
    const addressData = {}
    const elements = e.target.elements
    for (let i = 0; i < elements.length; i++) {
      const element = elements[i]
      if (element.name) {
        if (element.type === 'checkbox') {
          addressData[element.name] = element.checked
        } else if (element.value) {
          addressData[element.name] = element.value
        }
      }
    }

    try {
      await dispatch(createAddress(addressData)).unwrap()
      toast.success('Address added successfully')
      setShowAddressForm(false)
      e.target.reset()
      
      // Refresh addresses to get updated list
      try {
        dispatch(fetchAddresses())
      } catch (error) {
        console.log('Error refreshing addresses:', error)
      }
    } catch (error) {
      toast.error(error.message || 'Failed to add address')
    }
  }

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return
    }

    setCancelingOrderId(orderId)
    try {
      await dispatch(cancelOrder(orderId)).unwrap()
      toast.success('Order cancelled successfully')
      // Refresh orders list
      dispatch(fetchOrders())
    } catch (error) {
      toast.error(error?.message || 'Failed to cancel order')
    } finally {
      setCancelingOrderId(null)
    }
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      failed: 'bg-red-100 text-red-800',
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const canCancelOrder = (status) => {
    return ['pending', 'confirmed'].includes(status)
  }

  const downloadReceipt = async () => {
    try {
      toast.success('Receipt downloaded successfully!')
    } catch {
      toast.error('Failed to download receipt')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6">
          
          {/* Header */}
          <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
            <h1 className="text-2xl font-bold text-gray-900">My Account</h1>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-4 py-2 text-sm font-medium rounded ${
                  activeTab === 'profile'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <User className="w-4 h-4 inline mr-1" />
                Profile
              </button>

              <button
                onClick={() => setActiveTab('addresses')}
                className={`px-4 py-2 text-sm font-medium rounded ${
                  activeTab === 'addresses'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <MapPin className="w-4 h-4 inline mr-1" />
                Addresses
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className={`px-4 py-2 text-sm font-medium rounded ${
                  activeTab === 'orders'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <ShoppingBag className="w-4 h-4 inline mr-1" />
                Orders
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`px-4 py-2 text-sm font-medium rounded ${
                  activeTab === 'settings'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Settings className="w-4 h-4 inline mr-1" />
                Settings
              </button>

              <button
                onClick={() => {
                  dispatch(logout())
                  navigate('/')
                }}
                className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700"
              >
                <LogOut className="w-4 h-4 inline mr-1" />
                Logout
              </button>
            </div>
          </div>

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  defaultValue={user?.name || ''}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  defaultValue={user?.email || ''}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  name="mobile"
                  defaultValue={user?.mobile || ''}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700"
              >
                Update Profile
              </button>
            </form>
          )}

          {/* Addresses Tab */}
          {activeTab === 'addresses' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">My Addresses</h2>
                <button
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  className="px-4 py-2 bg-primary-600 text-white rounded-md"
                >
                  {showAddressForm ? 'Cancel' : 'Add Address'}
                </button>
              </div>

              {/* Address Form */}
              {showAddressForm && (
                <div className="border p-4 rounded-lg bg-gray-50">
                  <h3 className="text-lg font-semibold mb-4">Add New Address</h3>
                  <form onSubmit={handleAddAddress} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Address Type</label>
                        <select
                          name="type"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                          required
                        >
                          <option value="">Select Type</option>
                          <option value="home">Home</option>
                          <option value="office">Office</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                        <input
                          type="tel"
                          name="mobile"
                          placeholder="10-digit mobile number"
                          pattern="[6-9][0-9]{9}"
                          maxLength="10"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Name</label>
                      <input
                        type="text"
                        name="name"
                        placeholder="Full name"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1</label>
                      <input
                        type="text"
                        name="address_line_1"
                        placeholder="Street address"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 2</label>
                      <input
                        type="text"
                        name="address_line_2"
                        placeholder="Apartment, suite, etc. (optional)"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                        <input
                          type="text"
                          name="city"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                        <input
                          type="text"
                          name="state"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                          required
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
                        <input
                          type="text"
                          name="postal_code"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                        <input
                          type="text"
                          name="country"
                          placeholder="India"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        name="is_default"
                        className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <label className="ml-2 text-sm text-gray-700">
                        Set as default address
                      </label>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                      >
                        Save Address
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddressForm(false)}
                        className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {addresses?.length ? (
                addresses.map((address) => (
                  <div key={address.id} className="border p-4 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-medium capitalize">{address.type}</p>
                          <p className="text-sm text-gray-600">• {address.mobile}</p>
                        </div>
                        <p className="text-sm text-gray-600">
                          {address.address_line_1}
                          {address.address_line_2 && `, ${address.address_line_2}`}
                        </p>
                        <p className="text-sm text-gray-600">
                          {address.city}, {address.state} {address.postal_code}
                        </p>
                        {address.country && (
                          <p className="text-sm text-gray-600">{address.country}</p>
                        )}
                      </div>
                      {address.is_default && (
                        <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                          Default
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                // Fallback to user addresses if Redux is empty
                user?.addresses?.length ? (
                  user.addresses.map((address) => (
                    <div key={address.id} className="border p-4 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <p className="font-medium capitalize">{address.type}</p>
                            <p className="text-sm text-gray-600">• {address.mobile}</p>
                          </div>
                          <p className="text-sm text-gray-600">
                            {address.address_line_1}
                            {address.address_line_2 && `, ${address.address_line_2}`}
                          </p>
                          <p className="text-sm text-gray-600">
                            {address.city}, {address.state} {address.postal_code}
                          </p>
                          {address.country && (
                            <p className="text-sm text-gray-600">{address.country}</p>
                          )}
                        </div>
                        {address.is_default && (
                          <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                            Default
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">No addresses added yet.</p>
                )
              )}
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">My Orders</h2>

              {ordersLoading && orders.length === 0 ? (
                <div className="flex items-center justify-center py-8">
                  <div className="loading-spinner"></div>
                </div>
              ) : orders?.length ? (
                orders.map((order) => {
                  const orderItems = order.orderItems || [];
                  const hasItems = Array.isArray(orderItems) && orderItems.length > 0;
                  
                  return (
                    <div key={order.id} className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                      {/* Order Header */}
                      <div className="bg-gradient-to-r from-gray-50 to-white p-4 border-b">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">Order #{order.id}</h3>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {new Date(order.created_at).toLocaleDateString('en-IN', { 
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })}
                              </div>
                              <div className="flex items-center gap-1">
                                <DollarSign className="w-4 h-4" />
                                <span className="font-semibold text-gray-900">₹{parseFloat(order.total).toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                          <span className={`px-4 py-2 rounded-full text-sm font-medium capitalize ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      {/* Order Items */}
                      <div className="p-4">
                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Order Items ({hasItems ? orderItems.length : 0})</h4>
                        {hasItems ? (
                          <div className="space-y-3 mb-4">
                            {orderItems.map((item) => (
                              <div key={item.id} className="flex gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                {/* Product Image */}
                                <div className="flex-shrink-0">
                                  {item.product?.images ? (
                                    <img 
                                      src={typeof item.product.images === 'string' ? JSON.parse(item.product.images)[0] : item.product.images[0]} 
                                      alt={item.product_name}
                                      className="w-16 h-16 object-cover rounded border"
                                      onError={(e) => {
                                        e.target.style.display = 'none'
                                      }}
                                    />
                                  ) : (
                                    <div className="w-16 h-16 bg-gray-300 rounded flex items-center justify-center">
                                      <Package className="w-8 h-8 text-gray-500" />
                                    </div>
                                  )}
                                </div>
                                
                                {/* Product Details */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900 truncate">{item.product_name || 'Product'}</p>
                                  <p className="text-sm text-gray-600">SKU: {item.product_sku || 'N/A'}</p>
                                  <div className="flex items-center gap-2 mt-2">
                                    <span className="text-sm bg-primary-50 text-primary-700 px-2 py-1 rounded">
                                      Qty: {item.quantity}
                                    </span>
                                    <span className="text-sm text-gray-600">@</span>
                                    <span className="text-sm font-medium text-gray-900">₹{parseFloat(item.price).toFixed(2)} each</span>
                                  </div>
                                </div>
                                
                                {/* Price */}
                                <div className="flex-shrink-0 text-right">
                                  <p className="font-semibold text-gray-900">₹{parseFloat(item.total).toFixed(2)}</p>
                                  <a 
                                    href={`/product/${item.product_id}`}
                                    className="text-xs text-primary-600 hover:text-primary-700 hover:underline mt-2 block"
                                  >
                                    View Product →
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                            <p className="text-sm text-yellow-800">
                              <strong>No items found in this order.</strong> This may be a legacy order. 
                              <a href="/shop" className="underline ml-1 font-medium">Continue Shopping →</a>
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Shipping Address */}
                      {order.shipping_address && (
                        <div className="px-4 py-3 bg-blue-50 border-t">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                            <MapPin className="w-4 h-4" />
                            Shipping Address
                          </h4>
                          <p className="text-sm text-gray-700">
                            {typeof order.shipping_address === 'string' 
                              ? (() => {
                                  try {
                                    const addr = JSON.parse(order.shipping_address);
                                    return `${addr.address_line_1}${addr.address_line_2 ? ', ' + addr.address_line_2 : ''}, ${addr.city}, ${addr.state} ${addr.postal_code}`;
                                  } catch {
                                    return order.shipping_address;
                                  }
                                })()
                              : `${order.shipping_address.address_line_1}${order.shipping_address.address_line_2 ? ', ' + order.shipping_address.address_line_2 : ''}, ${order.shipping_address.city}, ${order.shipping_address.state} ${order.shipping_address.postal_code}`
                            }
                          </p>
                        </div>
                      )}

                      {/* Order Footer */}
                      <div className="px-4 py-3 bg-gray-50 border-t flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-6 text-sm">
                          <div>
                            <p className="text-gray-600">Payment</p>
                            <p className="font-medium text-gray-900 capitalize">{order.payment?.[0]?.method || order.payment_method || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Payment Status</p>
                            <p className={`font-medium capitalize ${order.payment?.[0]?.status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>
                              {order.payment?.[0]?.status || order.payment_status || 'N/A'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {canCancelOrder(order.status) && (
                            <button
                              onClick={() => handleCancelOrder(order.id)}
                              disabled={cancelingOrderId === order.id}
                              className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                            >
                              <X className="w-4 h-4" />
                              {cancelingOrderId === order.id ? 'Cancelling...' : 'Cancel Order'}
                            </button>
                          )}
                          <a
                            href="/shop"
                            className="px-3 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors text-sm font-medium"
                          >
                            Shop More
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No orders found. Start shopping now!</p>
                </div>
              )}
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Change Password</h3>
                <button className="w-full bg-primary-600 text-white py-2 rounded-md">
                  Change Password
                </button>
              </div>

              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Email Preferences</h3>
                <button className="w-full bg-primary-600 text-white py-2 rounded-md">
                  Manage Preferences
                </button>
              </div>

              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Privacy Settings</h3>
                <button className="w-full bg-primary-600 text-white py-2 rounded-md">
                  Manage Privacy
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}

export default Account
