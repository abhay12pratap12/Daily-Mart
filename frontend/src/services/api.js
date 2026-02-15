import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 45000, // Increased from 15s to 45s to handle slow initial requests
  withCredentials: true, // Send credentials (cookies, auth headers) with requests
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Attach token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log the error for debugging
    console.error('API Error:', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.response?.data?.message || error.message,
    })

    if (
      error.code === 'ERR_INSUFFICIENT_RESOURCES' ||
      error.code === 'ERR_NETWORK_CHANGED' ||
      error.code === 'ERR_CONNECTION_RESET'
    ) {
      console.log('Network error detected:', error.code)
      return Promise.reject(error)
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      const isAuthRoute =
        window.location.pathname.includes('/auth/') ||
        window.location.pathname.includes('/login') ||
        window.location.pathname.includes('/register')

      if (!isAuthRoute) {
        console.log('Unauthorized access, clearing token and redirecting to login')
        localStorage.removeItem('token')
        // Redirect to login
        setTimeout(() => {
          window.location.href = '/login'
        }, 500)
      }
    }

    return Promise.reject(error)
  }
)

export default api
