import api from './api'

const orderService = {
  // Get all orders for the user
  getOrders: async (page = 1, perPage = 10) => {
    return await api.get('/orders', {
      params: { page, per_page: perPage }
    })
  },

  // Get a specific order
  getOrder: async (id) => {
    return await api.get(`/orders/${id}`)
  },

  // Create a new order
  createOrder: async (orderData) => {
    return await api.post('/orders', orderData)
  },

  // Cancel an order
  cancelOrder: async (id) => {
    return await api.patch(`/orders/${id}/cancel`)
  },

  // Track order by order number
  trackOrder: async (orderNumber) => {
    return await api.get(`/orders/track/${orderNumber}`)
  },
}

export default orderService
