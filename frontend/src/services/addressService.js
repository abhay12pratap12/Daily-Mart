import api from './api'

const addressService = {
  // Get all addresses for the user
  getAddresses: async () => {
    return await api.get('/addresses')
  },

  // Create a new address
  createAddress: async (addressData) => {
    return await api.post('/addresses', addressData)
  },

  // Update an existing address
  updateAddress: async (id, addressData) => {
    return await api.put(`/addresses/${id}`, addressData)
  },

  // Delete an address
  deleteAddress: async (id) => {
    return await api.delete(`/addresses/${id}`)
  },

  // Set address as default
  setDefaultAddress: async (id) => {
    return await api.patch(`/addresses/${id}/default`)
  },
}

export default addressService
