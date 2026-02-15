import api from './api'

const productService = {
  // Get all products with filters
  getProducts: async (params = {}) => {
    const queryParams = new URLSearchParams()
    
    if (params.category) queryParams.append('category_id', params.category)
    if (params.search) queryParams.append('search', params.search)
    if (params.minPrice) queryParams.append('min_price', params.minPrice)
    if (params.maxPrice) queryParams.append('max_price', params.maxPrice)
    if (params.sortBy) queryParams.append('sort', params.sortBy)
    if (params.sortOrder) queryParams.append('order', params.sortOrder)
    if (params.page) queryParams.append('page', params.page)
    if (params.perPage) queryParams.append('per_page', params.perPage)

    const url = `/products${queryParams.toString() ? '?' + queryParams.toString() : ''}`
    return await api.get(url)
  },

  // Get single product
  getProduct: async (id) => {
    return await api.get(`/products/${id}`)
  },

  // Get featured products
  getFeaturedProducts: async () => {
    return await api.get('/products/featured')
  },

  // Get new arrivals
  getNewArrivals: async () => {
    return await api.get('/products/new-arrivals')
  },

  // Get best sellers
  getBestSellers: async () => {
    return await api.get('/products/best-sellers')
  },

  // Get deals
  getDeals: async () => {
    return await api.get('/products/deals')
  },

  // Search products
  searchProducts: async (query) => {
    return await api.get('/products/search', { params: { q: query } })
  },

  // Get related products
  getRelatedProducts: async (productId) => {
    return await api.get(`/products/${productId}/related`)
  },
}

export default productService
