import api from './api'

const cartService = {
  // Get user's cart
  getCart: async () => {
    return await api.get('/cart')
  },

  // Add item to cart
  addToCart: async (productId, quantity = 1) => {
    return await api.post('/cart/add', {
      product_id: productId,
      quantity: quantity
    })
  },

  // Update cart item quantity
  updateCartItem: async (productId, quantity) => {
    return await api.put('/cart/update', {
      product_id: productId,
      quantity: quantity
    })
  },

  // Remove item from cart
  removeFromCart: async (productId) => {
    return await api.delete(`/cart/remove/${productId}`)
  },

  // Clear entire cart
  clearCart: async () => {
    return await api.delete('/cart/clear')
  },

  // Get cart count
  getCartCount: async () => {
    return await api.get('/cart/count')
  },
}

export default cartService
