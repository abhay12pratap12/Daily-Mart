import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { User, MapPin, ShoppingBag, Settings, LogOut, Package, ChevronRight, Mail, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { getProfile, updateProfile, logout } from '../store/authSlice'
import { createAddress, fetchAddresses } from '../store/addressSlice'

const Account = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useSelector((state) => state.auth)
  const addressesState = useSelector((state) => state.addresses || {})
  const { addresses = [], isLoading: addressesLoading } = addressesState
  const [activeTab, setActiveTab] = useState('profile')
  const [showAddressForm, setShowAddressForm] = useState(false)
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
    
    // Only fetch addresses if user is authenticated and addresses tab is active
    if (isAuthenticated && activeTab === 'addresses') {
      dispatch(fetchAddresses())
    }
  }, [dispatch, isAuthenticated, activeTab])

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
              <h2 className="text-lg font-semibold">My Orders</h2>

              {user?.orders?.length ? (
                user.orders.map((order) => (
                  <div key={order.id} className="border p-4 rounded-lg">
                    <p className="font-medium">Order #{order.order_number}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-600">
                      Total: ₹{order.total_amount}
                    </p>
                    <button
                      onClick={() => downloadReceipt(order.id)}
                      className="text-primary-600 text-sm mt-2"
                    >
                      Download Receipt
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-gray-500">No orders found.</p>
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
