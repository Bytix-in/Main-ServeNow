'use client'

import { X, TrendingDown, Package, ShoppingCart, DollarSign } from 'lucide-react'
import { useEffect, useState } from 'react'

interface MonthlyReportData {
  summary: {
    totalPurchases: number
    totalPurchaseValue: number
    totalConsumption: number
    totalConsumptionValue: number
  }
  batches: Array<{
    id: string
    purchase_date: string
    item_name: string
    quantity_purchased: number
    unit: string
    purchase_price_per_unit: number
    total_value: number
    quantity_remaining: number
    category: string
  }>
  itemSummary: Array<{
    item_id: string
    item_name: string
    category: string
    unit: string
    purchased: number
    consumed: number
    balance: number
    purchase_value: number
    average_price: number
  }>
  categoryBreakdown: Array<{
    category: string
    purchased: number
    consumed: number
    value: number
  }>
}

interface Props {
  isOpen: boolean
  onClose: () => void
  restaurantId: string
  month: number
  year: number
}

export default function MonthlyReportModal({ isOpen, onClose, restaurantId, month, year }: Props) {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<MonthlyReportData | null>(null)
  const [error, setError] = useState('')

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

  useEffect(() => {
    if (isOpen && restaurantId) {
      fetchReportData()
    }
  }, [isOpen, restaurantId, month, year])

  async function fetchReportData() {
    setLoading(true)
    setError('')
    
    try {
      const res = await fetch(`/api/inventory/report/monthly?restaurant_id=${restaurantId}&month=${month}&year=${year}`)
      
      if (!res.ok) {
        const data = await res.json()
        setError(data.error || 'Failed to load report')
        return
      }
      
      const result = await res.json()
      setData(result.data)
    } catch (e: any) {
      setError(e?.message || 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Monthly Inventory Report</h2>
            <p className="text-blue-100 mt-1">{monthNames[month - 1]} {year}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">Loading report data...</p>
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
              {error}
            </div>
          ) : data ? (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-green-600 text-white rounded-lg">
                      <ShoppingCart className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-green-700 font-medium">Total Purchases</p>
                      <p className="text-2xl font-bold text-green-900">{data.summary.totalPurchases}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-600 text-white rounded-lg">
                      <DollarSign className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-700 font-medium">Purchase Value</p>
                      <p className="text-2xl font-bold text-blue-900">₹{data.summary.totalPurchaseValue.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-orange-600 text-white rounded-lg">
                      <TrendingDown className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-orange-700 font-medium">Total Consumed</p>
                      <p className="text-2xl font-bold text-orange-900">{data.summary.totalConsumption.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-purple-600 text-white rounded-lg">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-purple-700 font-medium">Consumption Value</p>
                      <p className="text-2xl font-bold text-purple-900">₹{data.summary.totalConsumptionValue.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Category Breakdown Chart */}
              {data.categoryBreakdown && data.categoryBreakdown.length > 0 && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">Category Breakdown</h3>
                  <div className="space-y-3">
                    {data.categoryBreakdown.map((cat, idx) => {
                      const maxValue = Math.max(...data.categoryBreakdown.map(c => c.value))
                      const percentage = (cat.value / maxValue) * 100
                      
                      return (
                        <div key={idx}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-700">{cat.category}</span>
                            <span className="text-sm text-gray-600">₹{cat.value.toFixed(2)}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <div className="flex items-center justify-between mt-1 text-xs text-gray-500">
                            <span>Purchased: {cat.purchased.toFixed(2)}</span>
                            <span>Consumed: {cat.consumed.toFixed(2)}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Batch Purchases Table */}
              {data.batches && data.batches.length > 0 && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">Batch Purchases ({data.batches.length})</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Date</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Item</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Category</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Quantity</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Price/Unit</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Total Value</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {data.batches.map((batch, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-gray-600">
                              {new Date(batch.purchase_date).toLocaleDateString('en-GB')}
                            </td>
                            <td className="px-4 py-3 font-medium text-gray-900">{batch.item_name}</td>
                            <td className="px-4 py-3 text-gray-600">
                              <span className="px-2 py-1 bg-gray-100 rounded text-xs">{batch.category}</span>
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              {batch.quantity_purchased.toFixed(2)} {batch.unit}
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              ₹{batch.purchase_price_per_unit.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-gray-900">
                              ₹{batch.total_value.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`font-medium ${batch.quantity_remaining > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {batch.quantity_remaining.toFixed(2)} {batch.unit}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Item Summary Table */}
              {data.itemSummary && data.itemSummary.length > 0 && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">Item-wise Summary</h3>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Item</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Category</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Purchased</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Avg Price</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Consumed</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Balance</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Total Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {data.itemSummary.map((item, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">{item.item_name}</td>
                            <td className="px-4 py-3 text-gray-600">
                              <span className="px-2 py-1 bg-gray-100 rounded text-xs">{item.category}</span>
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              {item.purchased.toFixed(2)} {item.unit}
                            </td>
                            <td className="px-4 py-3 text-right text-blue-600 font-medium">
                              ₹{(item.average_price || 0).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right text-orange-600">
                              {item.consumed.toFixed(2)} {item.unit}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className={`font-medium ${item.balance > 0 ? 'text-green-600' : item.balance < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                                {item.balance.toFixed(2)} {item.unit}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-gray-900">
                              ₹{item.purchase_value.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
