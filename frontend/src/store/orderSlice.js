import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import orderService from '../services/orderService'

// Async thunks
export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async ({ page = 1, perPage = 10 } = {}, { rejectWithValue }) => {
    try {
      const response = await orderService.getOrders(page, perPage)
      return response
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to fetch orders' })
    }
  }
)

export const fetchOrder = createAsyncThunk(
  'orders/fetchOrder',
  async (id, { rejectWithValue }) => {
    try {
      const response = await orderService.getOrder(id)
      return response
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to fetch order' })
    }
  }
)

export const createOrder = createAsyncThunk(
  'orders/createOrder',
  async (orderData, { rejectWithValue }) => {
    try {
      const response = await orderService.createOrder(orderData)
      return response
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to create order' })
    }
  }
)

export const cancelOrder = createAsyncThunk(
  'orders/cancelOrder',
  async (id, { rejectWithValue }) => {
    try {
      const response = await orderService.cancelOrder(id)
      return response
    } catch (error) {
      return rejectWithValue(error.response?.data || { message: 'Failed to cancel order' })
    }
  }
)

const initialState = {
  orders: [],
  currentOrder: null,
  isLoading: false,
  error: null,
  pagination: {
    currentPage: 1,
    totalPages: 1,
    total: 0,
  },
}

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
    clearCurrentOrder: (state) => {
      state.currentOrder = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Orders
      .addCase(fetchOrders.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.isLoading = false
        const response = action.payload?.data || action.payload
        const data = response?.data || response
        
        if (data?.data) {
          state.orders = data.data
        } else if (Array.isArray(data)) {
          state.orders = data
        } else if (response?.data?.data) {
          state.orders = response.data.data
        }
        
        // Handle pagination
        if (data?.meta) {
          state.pagination = {
            currentPage: data.meta.current_page,
            totalPages: data.meta.last_page,
            total: data.meta.total,
          }
        }
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch orders'
      })

      // Fetch Single Order
      .addCase(fetchOrder.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchOrder.fulfilled, (state, action) => {
        state.isLoading = false
        const response = action.payload?.data || action.payload
        state.currentOrder = response?.data || response
      })
      .addCase(fetchOrder.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch order'
      })

      // Create Order
      .addCase(createOrder.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.isLoading = false
        const response = action.payload?.data || action.payload
        const newOrder = response?.data || response
        
        if (newOrder && newOrder.id) {
          state.orders.unshift(newOrder)
          state.currentOrder = newOrder
        }
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to create order'
      })

      // Cancel Order
      .addCase(cancelOrder.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.isLoading = false
        const response = action.payload?.data || action.payload
        const cancelledOrder = response?.data || response
        
        // Update order in list
        const index = state.orders.findIndex(o => o.id === cancelledOrder.id || (action.meta.arg && o.id === action.meta.arg))
        if (index !== -1 && cancelledOrder?.id) {
          state.orders[index].status = 'cancelled'
        }
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to cancel order'
      })
  },
})

export const { clearError, clearCurrentOrder } = orderSlice.actions
export default orderSlice.reducer
