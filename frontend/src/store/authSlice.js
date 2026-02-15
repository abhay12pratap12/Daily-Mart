import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authService from '../services/authService'

/* ============================
   ASYNC THUNKS
============================ */

export const sendOTP = createAsyncThunk(
  'auth/sendOTP',
  async ({ mobile, type = 'login' }, { rejectWithValue }) => {
    try {
      const response = await authService.sendOTP(mobile, type)
      return response
    } catch (error) {
      return rejectWithValue(
        error.response?.data || { message: 'Failed to send OTP' }
      )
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
      return rejectWithValue(
        error.response?.data || { message: 'Failed to send OTP' }
      )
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
      return rejectWithValue(
        error.response?.data || { message: 'Invalid OTP' }
      )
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
      return rejectWithValue(
        error.response?.data || { message: 'Invalid token' }
      )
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
      return rejectWithValue(
        error.response?.data || { message: 'Failed to update profile' }
      )
    }
  }
)

export const initializeAuth = createAsyncThunk(
  'auth/initializeAuth',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token')

    if (!token) {
      return rejectWithValue('No token found')
    }

    try {
      const response = await authService.getProfile()
      return response
    } catch (error) {
      localStorage.removeItem('token')
      return rejectWithValue(
        error.response?.data || { message: 'Invalid token' }
      )
    }
  }
)

/* ============================
   INITIAL STATE
============================ */

const token = localStorage.getItem('token')

const initialState = {
  user: null,
  token: token,
  isLoading: false,
  error: null,
  isAuthenticated: !!token,
}

/* ============================
   SLICE
============================ */

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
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

      /* ========= SEND OTP ========= */
      .addCase(sendOTP.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(sendOTP.fulfilled, (state, action) => {
        state.isLoading = false
        if (action.payload?.success) {
          state.error = null
        } else {
          state.error = action.payload?.message || 'Failed to send OTP'
        }
      })
      .addCase(sendOTP.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to send OTP'
      })

      /* ========= SEND REGISTRATION OTP ========= */
      .addCase(sendRegistrationOTP.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(sendRegistrationOTP.fulfilled, (state, action) => {
        state.isLoading = false
        if (action.payload?.success) {
          state.error = null
        } else {
          state.error = action.payload?.message || 'Failed to send OTP'
        }
      })
      .addCase(sendRegistrationOTP.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to send OTP'
      })

      /* ========= VERIFY OTP ========= */
      .addCase(verifyOTP.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.isLoading = false

        const response = action.payload?.data || action.payload

        if (response?.success) {
          state.user = response.user
          state.token = response.token
          state.isAuthenticated = true
          localStorage.setItem('token', response.token)
        } else {
          state.error = response?.message || 'Login failed'
        }
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Invalid OTP'
      })

      /* ========= GET PROFILE ========= */
      .addCase(getProfile.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.isLoading = false

        const response = action.payload?.data || action.payload

        if (response?.success) {
          // Extract user and token from data object if present
          state.user = response.data?.user || response.user
          state.token = response.data?.token || response.token || state.token
          state.isAuthenticated = true
          // Only update token if it's a new one
          if (response.data?.token) {
            localStorage.setItem('token', response.data.token)
          }
        } else {
          state.error = response?.message || 'Failed to get profile'
        }
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.isLoading = false
        state.token = null
        state.user = null
        state.isAuthenticated = false
        state.error = action.payload?.message || 'Session expired'
      })

      /* ========= UPDATE PROFILE ========= */
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false

        const response = action.payload?.data || action.payload

        // Merge instead of overwrite (IMPORTANT FIX)
        const userData = response.data?.user || response.user
        if (userData) {
          state.user = {
            ...state.user,
            ...userData,
          }
        }
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload?.message || 'Failed to update profile'
      })
  },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
