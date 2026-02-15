import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { ShoppingBag, Package, Calendar, MapPin, DollarSign, X } from 'lucide-react'
import { toast } from 'sonner'
import { fetchOrders, cancelOrder } from '../store/orderSlice'

const Orders = () => {
  const dispatch = useDispatch()
  const { orders, isLoading } = useSelector((state) => state.orders)
  const [cancelingOrderId, setCancelingOrderId] = useState(null)

  useEffect(() => {
    dispatch(fetchOrders())
  }, [dispatch])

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

  if (isLoading && orders.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-8 h-8 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
            </div>
            <p className="text-sm text-gray-600">Total Orders: {orders.length}</p>
          </div>

          {/* Orders List */}
          {orders.length > 0 ? (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                  {/* Order Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Order #{order.id}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          ₹{parseFloat(order.total).toFixed(2)}
                        </div>
                      </div>
                    </div>
                    <div>
                      <span className={`px-4 py-2 rounded-full text-sm font-medium capitalize ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="mb-4 pl-4 border-l-2 border-gray-200">
                    {order.orderItems && order.orderItems.map((item) => (
                      <div key={item.id} className="flex justify-between items-center py-2">
                        <div>
                          <p className="font-medium text-gray-900">{item.product_name}</p>
                          <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-semibold text-gray-900">₹{parseFloat(item.total).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>

                  {/* Shipping Address */}
                  <div className="mb-4 flex items-start gap-2 bg-gray-50 p-3 rounded">
                    <MapPin className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-gray-700">
                      <p className="font-medium capitalize">{order.shipping_address?.type}</p>
                      <p>{order.shipping_address?.address_line_1}</p>
                      {order.shipping_address?.address_line_2 && (
                        <p>{order.shipping_address.address_line_2}</p>
                      )}
                      <p>
                        {order.shipping_address?.city}, {order.shipping_address?.state} {order.shipping_address?.postal_code}
                      </p>
                    </div>
                  </div>

                  {/* Order Footer */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex items-center gap-4">
                      <div className="text-sm">
                        <p className="text-gray-600">Payment Method</p>
                        <p className="font-medium text-gray-900 capitalize">{order.payment_method}</p>
                      </div>
                      <div className="text-sm">
                        <p className="text-gray-600">Payment Status</p>
                        <p className="font-medium text-gray-900 capitalize">{order.payment_status}</p>
                      </div>
                    </div>
                    {canCancelOrder(order.status) && (
                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        disabled={cancelingOrderId === order.id}
                        className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <X className="w-4 h-4" />
                        {cancelingOrderId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No Orders Yet</h3>
              <p className="text-gray-500">You haven't placed any orders yet. Start shopping now!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Orders

