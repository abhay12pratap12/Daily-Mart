import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import cartService from '../services/cartService'

// Async thunks
export const getCart = createAsyncThunk(
  'cart/getCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await cartService.getCart()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      const response = await cartService.addToCart(productId, quantity)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      const response = await cartService.updateCartItem(productId, quantity)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (itemId, { rejectWithValue }) => {
    try {
      await cartService.removeFromCart(itemId)
      return itemId
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      await cartService.clearCart()
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

const initialState = {
  items: [],
  subtotal: 0,
  tax: 0,
  total: 0,
  isLoading: false,
  error: null,
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Get Cart
      .addCase(getCart.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getCart.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle different response structures
        const cart = action.payload.data || action.payload
        state.items = cart.cartItems || cart.items || cart.cart_items || []
        state.subtotal = cart.subtotal || 0
        state.tax = cart.tax || 0
        state.total = cart.total || 0
      })
      .addCase(getCart.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to get cart'
      })
      // Add to Cart
      .addCase(addToCart.fulfilled, (state, action) => {
        // After adding item, we need to refetch the cart to get complete data
        // This will be handled by the component calling getCart after successful add
        // For now, just show success indication
        state.error = null
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to add to cart'
      })
      // Update Cart Item
      .addCase(updateCartItem.fulfilled, (state, action) => {
        // After updating, we need to refetch the cart to get complete data
        // This will be handled by the component calling getCart after successful update
        state.error = null
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to update cart'
      })
      // Remove from Cart
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.items = state.items.filter(item => item.id !== action.payload)
        // Recalculate totals
        state.subtotal = state.items.reduce((sum, item) => sum + item.total, 0)
        state.tax = state.subtotal * 0.18 // 18% tax
        state.total = state.subtotal + state.tax
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to remove from cart'
      })
      // Clear Cart
      .addCase(clearCart.fulfilled, (state) => {
        state.items = []
        state.subtotal = 0
        state.tax = 0
        state.total = 0
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to clear cart'
      })
  },
})

export const { clearError } = cartSlice.actions
export default cartSlice.reducer
