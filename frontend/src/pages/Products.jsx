import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { fetchProducts, setFilters } from '../store/productSlice'
import { addToCart, getCart } from '../store/cartSlice'
import { Search, Filter, ShoppingCart } from 'lucide-react'

const Products = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { products, isLoading, filters } = useSelector((state) => state.products)
  const { isAuthenticated } = useSelector((state) => state.auth)
  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    dispatch(fetchProducts())
  }, [dispatch])

  const handleSearch = (e) => {
    const term = e.target.value
    setSearchTerm(term)
    dispatch(setFilters({ search: term }))
  }

  const handleFilterChange = (filterType, value) => {
    dispatch(setFilters({ [filterType]: value }))
  }

  const applyFilters = () => {
    dispatch(fetchProducts(filters))
    setShowFilters(false)
  }

  const handleAddToCart = async (product) => {
    if (!isAuthenticated) {
      navigate('/auth/login')
      return
    }
    
    const result = await dispatch(addToCart({ 
      productId: product.id, 
      quantity: 1 
    }))
    
    if (result.meta.requestStatus === 'fulfilled') {
      // Refetch cart to get updated data with product details
      dispatch(getCart())
    }
  }

  const handleProductClick = (product) => {
    navigate(`/product/${product.id}`)
  }

  return (
    <div className="min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-6">Products</h1>
          
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={handleSearch}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-6 py-3 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Filter className="w-5 h-5" />
              Filters
            </button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="bg-white p-6 rounded-lg shadow-soft mb-6">
              <h3 className="font-semibold mb-4">Filters</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Sort By</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="created_at">Latest</option>
                    <option value="price">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="name">Name: A to Z</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Min Price</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={filters.minPrice || ''}
                    onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Max Price</label>
                  <input
                    type="number"
                    placeholder="10000"
                    value={filters.maxPrice || ''}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              
              <div className="flex justify-end mt-4">
                <button
                  onClick={applyFilters}
                  className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="loading-spinner"></div>
          </div>
        )}

        {/* Products Grid */}
        {!isLoading && products && Array.isArray(products) && (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <div key={product.id} className="bg-white rounded-lg shadow-soft overflow-hidden card-hover">
                <div 
                  className="aspect-square bg-gray-200 relative cursor-pointer"
                  onClick={() => handleProductClick(product)}
                >
                  {product.images && product.images.length > 0 && (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  {product.is_featured && (
                    <span className="absolute top-2 left-2 bg-warning-500 text-white px-2 py-1 rounded text-xs font-semibold">
                      Featured
                    </span>
                  )}
                </div>
                
                <div className="p-4">
                  <h3 
                    className="font-semibold text-lg mb-2 line-clamp-2 cursor-pointer hover:text-primary-600"
                    onClick={() => handleProductClick(product)}
                  >
                    {product.name}
                  </h3>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.short_description}</p>
                  
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-2xl font-bold text-primary-600">₹{product.price}</span>
                      {product.compare_price && (
                        <span className="text-sm text-gray-500 line-through ml-2">
                          ₹{product.compare_price}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <span className={`w-2 h-2 rounded-full mr-1 ${
                        product.stock_quantity > 0 ? 'bg-success-500' : 'bg-error-500'
                      }`}></span>
                      {product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => handleAddToCart(product)}
                    className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
                    disabled={product.stock_quantity <= 0}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && (!products || products.length === 0) && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📦</div>
            <h3 className="text-xl font-semibold mb-2">No products found</h3>
            <p className="text-gray-600">Try adjusting your filters or search terms</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Products
