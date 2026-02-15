import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Reduced to 15 seconds
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    // Prevent infinite retry loops for network errors
    if (error.code === 'ERR_INSUFFICIENT_RESOURCES' || 
        error.code === 'ERR_NETWORK_CHANGED' ||
        error.code === 'ERR_CONNECTION_RESET') {
      console.log('Network error detected, stopping retries:', error.code)
      return Promise.reject(error)
    }
    
    if (error.response?.status === 401) {
      // Only clear token and redirect for actual authentication errors
      const isAuthRoute = window.location.pathname.includes('/auth/') || 
                        window.location.pathname.includes('/login') || 
                        window.location.pathname.includes('/register')
      
      if (!isAuthRoute) {
        localStorage.removeItem('token')
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
