import api from './api'

const authService = {
  // Send OTP
  sendOTP: async (mobile, type = 'login') => {
    return await api.post('/auth/send-otp', { mobile, type })
  },

  // Verify OTP and login
  verifyOTP: async (mobile, otp, type = 'login') => {
    return await api.post('/auth/verify-otp', { mobile, otp, type })
  },

  // Get user profile
  getProfile: async () => {
    return await api.get('/auth/profile')
  },

  // Update profile
  updateProfile: async (userData) => {
    return await api.put('/auth/profile', userData)
  },

  // Logout
  logout: async () => {
    return await api.post('/auth/logout')
  },
}

export default authService
