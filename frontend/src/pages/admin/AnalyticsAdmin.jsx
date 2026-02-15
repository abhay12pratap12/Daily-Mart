import React, { useEffect, useState } from 'react'
import { Calendar, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

const AdminAnalyticsPage = () => {
  const [analyticsData, setAnalyticsData] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    averageOrderValue: 0
  })

  const [orderStats, setOrderStats] = useState([])
  const [bestSellingProducts, setBestSellingProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')

  const authToken = localStorage.getItem('auth_token')

  useEffect(() => {
    fetchAnalytics()
  }, [period])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      // Fetch main analytics stats
      const statsResponse = await fetch(`http://localhost:8000/api/admin/dashboard-stats`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Accept': 'application/json'
        }
      })

      if (statsResponse.ok) {
        const data = await statsResponse.json()
        setAnalyticsData(data)
      }

      // Fetch order statistics (status distribution)
      const ordersResponse = await fetch(`http://localhost:8000/api/admin/analytics/orders?period=${period}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Accept': 'application/json'
        }
      })

      if (ordersResponse.ok) {
        const data = await ordersResponse.json()
        setOrderStats(data.data || [])
      }

      // Fetch best selling products
      const productsResponse = await fetch(`http://localhost:8000/api/admin/analytics/best-selling?period=${period}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Accept': 'application/json'
        }
      })

      if (productsResponse.ok) {
        const data = await productsResponse.json()
        setBestSellingProducts(data.data || [])
      }
    } catch (error) {
      toast.error('Failed to fetch analytics')
    } finally {
      setLoading(false)
    }
  }

  // Calculate status distribution for pie chart data
  const statusLabels = orderStats.map(stat => stat.status || 'Unknown')
  const statusData = orderStats.map(stat => stat.count || 0)

  const statusColors = {
    pending: '#FCD34D',
    confirmed: '#60A5FA',
    processing: '#818CF8',
    shipped: '#C084FC',
    delivered: '#34D399',
    cancelled: '#F87171',
    refunded: '#D1D5DB'
  }

  const getStatusColor = (status) => statusColors[status] || '#6B7280'

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900">Analytics & Reports</h1>
              <p className="text-gray-600 mt-2">Track your store performance</p>
            </div>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Revenue</p>
                    <h3 className="text-3xl font-bold text-gray-900 mt-2">
                      ₹{Math.round(analyticsData.totalRevenue).toLocaleString()}
                    </h3>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Orders</p>
                    <h3 className="text-3xl font-bold text-gray-900 mt-2">
                      {analyticsData.totalOrders.toLocaleString()}
                    </h3>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <Calendar className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Average Order Value</p>
                    <h3 className="text-3xl font-bold text-gray-900 mt-2">
                      ₹{Math.round(analyticsData.averageOrderValue || 0).toLocaleString()}
                    </h3>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <TrendingUp className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Secondary Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Products & Users</h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Products</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {analyticsData.totalProducts}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Total Customers</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {analyticsData.totalUsers}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Status Distribution */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Order Status Distribution</h2>
                <div className="space-y-3">
                  {orderStats.length > 0 ? (
                    orderStats.map((stat, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: getStatusColor(stat.status) }}
                          />
                          <span className="text-gray-600 capitalize">{stat.status}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div
                              className="h-2 rounded-full transition-all"
                              style={{
                                backgroundColor: getStatusColor(stat.status),
                                width: `${(stat.count / Math.max(...orderStats.map(s => s.count))) * 100}%`
                              }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-900 w-8">
                            {stat.count}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-600 text-sm">No order data available</p>
                  )}
                </div>
              </div>
            </div>

            {/* Best Selling Products */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Top 10 Best Selling Products</h2>
              {bestSellingProducts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Product Name</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Units Sold</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Revenue</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">% of Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bestSellingProducts.map((product, index) => {
                        const percentage = analyticsData.totalRevenue > 0
                          ? ((product.total_revenue / analyticsData.totalRevenue) * 100).toFixed(1)
                          : 0
                        return (
                          <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">{product.product_name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{product.total_quantity}</td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                              ₹{Math.round(product.total_revenue).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <div className="flex items-center gap-2">
                                <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                  <div
                                    className="h-1.5 rounded-full bg-blue-500"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                                <span className="text-gray-600 text-xs w-10">{percentage}%</span>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-600 text-sm">No product data available</p>
              )}
            </div>

            {/* Quick Stats Section */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
                <p className="text-sm text-blue-900">Total Pages</p>
                <p className="text-2xl font-bold text-blue-900 mt-2">4</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4">
                <p className="text-sm text-green-900">Success Rate</p>
                <p className="text-2xl font-bold text-green-900 mt-2">98%</p>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
                <p className="text-sm text-purple-900">Conversion</p>
                <p className="text-2xl font-bold text-purple-900 mt-2">3.2%</p>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4">
                <p className="text-sm text-orange-900">Pending Orders</p>
                <p className="text-2xl font-bold text-orange-900 mt-2">
                  {orderStats.find(s => s.status === 'pending')?.count || 0}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminAnalyticsPage
