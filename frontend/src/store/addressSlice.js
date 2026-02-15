import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import addressService from '../services/addressService'

// Async thunks
export const fetchAddresses = createAsyncThunk(
  'addresses/fetchAddresses',
  async (_, { rejectWithValue }) => {
    try {
      const response = await addressService.getAddresses()
      return response
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const createAddress = createAsyncThunk(
  'addresses/createAddress',
  async (addressData, { rejectWithValue }) => {
    try {
      const response = await addressService.createAddress(addressData)
      return response
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const updateAddress = createAsyncThunk(
  'addresses/updateAddress',
  async ({ id, addressData }, { rejectWithValue }) => {
    try {
      const response = await addressService.updateAddress(id, addressData)
      return response
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const deleteAddress = createAsyncThunk(
  'addresses/deleteAddress',
  async (id, { rejectWithValue }) => {
    try {
      await addressService.deleteAddress(id)
      return id
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const setDefaultAddress = createAsyncThunk(
  'addresses/setDefaultAddress',
  async (id, { rejectWithValue }) => {
    try {
      const response = await addressService.setDefaultAddress(id)
      return response
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

const initialState = {
  addresses: [],
  isLoading: false,
  error: null,
}

const addressSlice = createSlice({
  name: 'addresses',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Addresses
      .addCase(fetchAddresses.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(fetchAddresses.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle different response structures
        const response = action.payload?.data || action.payload
        // Extract addresses from nested data structure
        state.addresses = Array.isArray(response?.data) ? response.data : (Array.isArray(response) ? response : [])
      })
      .addCase(fetchAddresses.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to fetch addresses'
      })
      // Create Address
      .addCase(createAddress.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(createAddress.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle different response structures
        const response = action.payload?.data || action.payload
        const newAddress = response?.data || response
        if (newAddress && newAddress.id) {
          state.addresses.push(newAddress)
        }
      })
      .addCase(createAddress.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to create address'
      })
      // Update Address
      .addCase(updateAddress.fulfilled, (state, action) => {
        const response = action.payload?.data || action.payload
        const updatedAddress = response?.data || response
        const index = state.addresses.findIndex(addr => addr.id === updatedAddress.id)
        if (index !== -1) {
          state.addresses[index] = updatedAddress
        }
      })
      .addCase(updateAddress.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to update address'
      })
      // Delete Address
      .addCase(deleteAddress.fulfilled, (state, action) => {
        state.addresses = state.addresses.filter(addr => addr.id !== action.payload)
      })
      .addCase(deleteAddress.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to delete address'
      })
      // Set Default Address
      .addCase(setDefaultAddress.fulfilled, (state, action) => {
        const response = action.payload?.data || action.payload
        const updatedAddress = response?.data || response
        // Update all addresses to remove default flag
        state.addresses.forEach(addr => {
          addr.is_default = false
        })
        // Set new default
        const index = state.addresses.findIndex(addr => addr.id === updatedAddress.id)
        if (index !== -1) {
          state.addresses[index].is_default = true
        }
      })
      .addCase(setDefaultAddress.rejected, (state, action) => {
        state.error = action.payload?.message || 'Failed to set default address'
      })
  },
})

export const { clearError } = addressSlice.actions
export default addressSlice
