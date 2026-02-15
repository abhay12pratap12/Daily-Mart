import api from './api'

const checkoutService = {
  // Create order
  createOrder: async (orderData) => {
    return await api.post('/checkout', orderData)
  },

  // Get user's orders
  getOrders: async () => {
    return await api.get('/orders')
  },

  // Get single order
  getOrder: async (id) => {
    return await api.get(`/orders/${id}`)
  },
}

export default checkoutService
