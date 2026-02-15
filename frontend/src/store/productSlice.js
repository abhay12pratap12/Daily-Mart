import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import productService from '../services/productService'

// Async thunks
export const fetchProducts = createAsyncThunk(
  'products/fetchProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await productService.getProducts(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const fetchProduct = createAsyncThunk(
  'products/fetchProduct',
  async (id, { rejectWithValue }) => {
    try {
      const response = await productService.getProduct(id)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const fetchFeaturedProducts = createAsyncThunk(
  'products/fetchFeaturedProducts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await productService.getFeaturedProducts()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const searchProducts = createAsyncThunk(
  'products/searchProducts',
  async (query, { rejectWithValue }) => {
    try {
      const response = await productService.searchProducts(query)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

const initialState = {
  products: [],
  currentProduct: null,
  featuredProducts: [],
  categories: [],
  isLoading: false,
  error: null,
  pagination: {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  },
  filters: {
    category: null,
    priceRange: null,
    sortBy: 'created_at',
    sortOrder: 'desc',
    search: '',
    minPrice: null,
    maxPrice: null,
  },
}

const productSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
    },
    clearError: (state) => {
      state.error = null
    },
    clearCurrentProduct: (state) => {
      state.currentProduct = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Products
      .addCase(fetchProducts.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle the correct response structure from backend
        const response = action.payload
        
        // Try to find the products array in different possible locations
        let productsArray = []
        
        if (response.data && response.data.data) {
          if (Array.isArray(response.data.data)) {
            productsArray = response.data.data
          } else if (response.data.data.data && Array.isArray(response.data.data.data)) {
            productsArray = response.data.data.data
          } else if (response.data.data.data && response.data.data.data.data && Array.isArray(response.data.data.data.data)) {
            productsArray = response.data.data.data.data
          } else {
            // Try to find any array in the nested structure
            const findArray = (obj) => {
              if (Array.isArray(obj)) return obj
              if (typeof obj === 'object' && obj !== null) {
                for (let key in obj) {
                  const result = findArray(obj[key])
                  if (result) return result
                }
              }
              return null
            }
            productsArray = findArray(response.data.data) || []
          }
        }
        
        state.products = productsArray
        state.pagination = response.data?.pagination || state.pagination
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch products'
      })
      // Fetch Product
      .addCase(fetchProduct.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchProduct.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle different response structures
        const response = action.payload
        if (response.data) {
          state.currentProduct = response.data.product || response.data
        } else {
          state.currentProduct = action.payload
        }
      })
      .addCase(fetchProduct.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch product'
      })
      // Fetch Featured Products
      .addCase(fetchFeaturedProducts.pending, (state) => {
        state.isLoading = true
      })
      .addCase(fetchFeaturedProducts.fulfilled, (state, action) => {
        state.isLoading = false
        state.featuredProducts = action.payload.data || []
      })
      .addCase(fetchFeaturedProducts.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch featured products'
      })
      // Search Products
      .addCase(searchProducts.pending, (state) => {
        state.isLoading = true
      })
      .addCase(searchProducts.fulfilled, (state, action) => {
        state.isLoading = false
        state.products = action.payload.data || []
      })
      .addCase(searchProducts.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to search products'
      })
  },
})

export const { setFilters, clearError, clearCurrentProduct } = productSlice.actions
export default productSlice.reducer
