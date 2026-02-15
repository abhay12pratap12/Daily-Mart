import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authService from '../services/authService'

// Async thunks
export const sendOTP = createAsyncThunk(
  'auth/sendOTP',
  async ({ mobile, type = 'login' }, { rejectWithValue }) => {
    try {
      const response = await authService.sendOTP(mobile, type)
      return response
    } catch (error) {
      // Handle network errors where response is undefined
      if (!error.response) {
        return rejectWithValue({ message: 'Network error. Please check your connection.' })
      }
      return rejectWithValue(error.response.data || { message: 'Failed to send OTP' })
    }
  }
)

export const sendRegistrationOTP = createAsyncThunk(
  'auth/sendRegistrationOTP',
  async ({ mobile }, { rejectWithValue }) => {
    try {
      const response = await authService.sendOTP(mobile, 'registration')
      return response
    } catch (error) {
      // Handle network errors where response is undefined
      if (!error.response) {
        return rejectWithValue({ message: 'Network error. Please check your connection.' })
      }
      return rejectWithValue(error.response.data || { message: 'Failed to send OTP' })
    }
  }
)

export const verifyOTP = createAsyncThunk(
  'auth/verifyOTP',
  async ({ mobile, otp, type = 'login' }, { rejectWithValue }) => {
    try {
      const response = await authService.verifyOTP(mobile, otp, type)
      return response
    } catch (error) {
      // Handle network errors where response is undefined
      if (!error.response) {
        return rejectWithValue({ message: 'Network error. Please check your connection.' })
      }
      return rejectWithValue(error.response.data || { message: 'Invalid OTP' })
    }
  }
)

export const getProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile()
      return response
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Invalid token')
    }
  }
)

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (profileData, { rejectWithValue }) => {
    try {
      const response = await authService.updateProfile(profileData)
      return response
    } catch (error) {
      return rejectWithValue(error.response.data)
    }
  }
)

export const initializeAuth = createAsyncThunk(
  'auth/initializeAuth',
  async (_, { rejectWithValue, dispatch }) => {
    const token = localStorage.getItem('token')
    if (!token) {
      return rejectWithValue('No token found')
    }
    
    try {
      const response = await authService.getProfile()
      return response.data
    } catch (error) {
      // If token is invalid, clear it
      localStorage.removeItem('token')
      return rejectWithValue(error.response?.data || 'Invalid token')
    }
  }
)

const token = localStorage.getItem('token')

const initialState = {
  user: null,
  token: token,
  isLoading: false,
  error: null,
  isAuthenticated: !!token,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      console.log('Logout reducer called, current token:', localStorage.getItem('token'))
      state.user = null
      state.token = null
      state.isAuthenticated = false
      localStorage.removeItem('token')
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Initialize Auth
      .addCase(initializeAuth.pending, (state) => {
        state.isLoading = true
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload.user
        state.isAuthenticated = true
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.isLoading = false
        state.token = null
        state.isAuthenticated = false
      })
      // Send OTP
      .addCase(sendOTP.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(sendOTP.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle OTP sending response: {success, message}
        if (action.payload.success) {
          state.error = null
        } else {
          state.error = action.payload.message || 'Failed to send OTP'
        }
      }, { serialize: false })
      .addCase(sendOTP.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to send OTP'
      })
      // Verify OTP
      .addCase(verifyOTP.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.isLoading = false
        
        console.log('=== VERIFY OTP REDUCER DEBUG ===')
        console.log('Action payload:', action.payload)
        
        // Handle response structure - API returns nested data
        const response = action.payload.data || action.payload
        console.log('Processed response:', response)
        
        if (response && response.success) {
          console.log('=== LOGIN SUCCESS ===')
          state.user = response.user
          state.token = response.token
          state.isAuthenticated = true
          localStorage.setItem('token', response.token)
        } else {
          console.log('=== LOGIN FAILED ===')
          state.error = response?.message || 'Login failed'
        }
      }, { serialize: false })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Invalid OTP'
      })
      // Get Profile
      .addCase(getProfile.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.isLoading = false
        // Handle response structure: {success, message, user}
        if (action.payload.success) {
          state.user = action.payload.user
          state.token = action.payload.token
          state.isAuthenticated = true
          localStorage.setItem('token', action.payload.token)
        } else {
          state.error = action.payload.message || 'Failed to get profile'
        }
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to get profile'
      })
      // Update Profile
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload.user
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to update profile'
      })
  },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
