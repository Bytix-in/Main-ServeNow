'use client'

import { useState } from 'react'
import { X, Plus, Minus, Trash2, ShoppingCart, AlertCircle } from 'lucide-react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { useWaiterMenu } from '@/hooks/useWaiterMenu'

interface OrderItem {
  dish_id: string
  dish_name: string
  quantity: number
  price: number
  total: number
  quantity_option_id?: string
  quantity_option_label?: string
}

interface Order {
  id: string
  unique_order_id: string
  customer_name: string
  customer_phone: string
  table_number: string
  items: OrderItem[]
  total_amount: number
  status: string
  is_locked?: boolean
  locked_at?: string
  version?: number
}

interface MenuItem {
  id: string
  name: string
  price: number
  description?: string
  is_available: boolean
  dish_type?: string
  preparation_time?: number
  has_quantity_options?: boolean
  image_url?: string | null
  quantity_options?: Array<{
    id: string
    label: string
    price: number
  }>
}

interface EditOrderModalProps {
  order: Order
  onClose: () => void
  onSuccess: () => void
}

export default function EditOrderModal({ order, onClose, onSuccess }: EditOrderModalProps) {
  const { sessionToken, waiter } = useWaiterAuth()
  const [editedItems, setEditedItems] = useState<OrderItem[]>([...order.items])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [showPortionSelector, setShowPortionSelector] = useState(false)
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null)
  
  // Use the waiter menu hook
  const { menuItems, isLoading: menuLoading } = useWaiterMenu(waiter?.restaurant_id || '')

  // Calculate total
  const calculateTotal = () => {
    return editedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }

  // Add item
  const addItem = (menuItem: MenuItem) => {
    // Check if item has quantity options
    if (menuItem.has_quantity_options && menuItem.quantity_options && menuItem.quantity_options.length > 0) {
      // Show portion selector
      setSelectedMenuItem(menuItem)
      setShowPortionSelector(true)
      return
    }

    const existingItem = editedItems.find(item => item.dish_id === menuItem.id)
    
    if (existingItem) {
      // Increase quantity
      setEditedItems(editedItems.map(item =>
        item.dish_id === menuItem.id
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
          : item
      ))
    } else {
      // Add new item
      setEditedItems([
        ...editedItems,
        {
          dish_id: menuItem.id,
          dish_name: menuItem.name,
          quantity: 1,
          price: menuItem.price,
          total: menuItem.price
        }
      ])
    }
  }

  // Add item with specific portion
  const addItemWithPortion = (menuItem: MenuItem, quantityOption: { id: string; label: string; price: number }) => {
    const existingItem = editedItems.find(
      item => item.dish_id === menuItem.id && item.quantity_option_id === quantityOption.id
    )
    
    if (existingItem) {
      // Increase quantity
      setEditedItems(editedItems.map(item =>
        item.dish_id === menuItem.id && item.quantity_option_id === quantityOption.id
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
          : item
      ))
    } else {
      // Add new item with portion
      setEditedItems([
        ...editedItems,
        {
          dish_id: menuItem.id,
          dish_name: menuItem.name,
          quantity: 1,
          price: quantityOption.price,
          total: quantityOption.price,
          quantity_option_id: quantityOption.id,
          quantity_option_label: quantityOption.label
        }
      ])
    }
    
    // Close portion selector
    setShowPortionSelector(false)
    setSelectedMenuItem(null)
  }

  // Increase quantity
  const increaseQuantity = (dishId: string) => {
    setEditedItems(editedItems.map(item =>
      item.dish_id === dishId
        ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
        : item
    ))
  }

  // Decrease quantity
  const decreaseQuantity = (dishId: string) => {
    setEditedItems(editedItems.map(item =>
      item.dish_id === dishId && item.quantity > 1
        ? { ...item, quantity: item.quantity - 1, total: (item.quantity - 1) * item.price }
        : item
    ))
  }

  // Remove item
  const removeItem = (dishId: string) => {
    if (editedItems.length === 1) {
      setError('Order must have at least one item')
      return
    }
    setEditedItems(editedItems.filter(item => item.dish_id !== dishId))
  }

  // Save changes
  const saveChanges = async () => {
    try {
      setIsLoading(true)
      setError('')

      const response = await fetch(`/api/waiter/orders/${order.id}/edit`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${sessionToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          items: editedItems,
          total_amount: calculateTotal(),
          version: order.version
        })
      })

      const data = await response.json()

      if (data.success) {
        onSuccess()
        onClose()
      } else {
        setError(data.error || 'Failed to update order')
      }
    } catch (error) {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Check if order is locked
  if (order.is_locked) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-md w-full p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Order Locked</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900">This order is locked</p>
                <p className="text-sm text-red-700 mt-1">
                  The restaurant owner has completed this order. No further edits are allowed.
                </p>
                {order.locked_at && (
                  <p className="text-xs text-red-600 mt-2">
                    Locked at: {new Date(order.locked_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Edit Order</h2>
            <p className="text-sm text-gray-600">#{order.unique_order_id} - Table {order.table_number}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-3">
            {editedItems.map((item) => (
              <div key={item.dish_id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.dish_name || 'Unnamed Item'}</p>
                  {item.quantity_option_label && (
                    <p className="text-xs text-gray-500">{item.quantity_option_label}</p>
                  )}
                  <p className="text-sm text-gray-600">₹{item.price} each</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => decreaseQuantity(item.dish_id)}
                    className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded-lg hover:bg-gray-100"
                    disabled={item.quantity === 1}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => increaseQuantity(item.dish_id)}
                    className="w-8 h-8 flex items-center justify-center bg-white border border-gray-300 rounded-lg hover:bg-gray-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="w-24 text-right">
                  <p className="font-medium text-gray-900">₹{(item.price * item.quantity).toFixed(2)}</p>
                </div>

                <button
                  onClick={() => removeItem(item.dish_id)}
                  className="text-red-600 hover:text-red-700"
                  disabled={editedItems.length === 1}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add Item Button */}
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="w-full mt-4 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            <span>Add More Items</span>
          </button>


        </div>

        {/* Footer */}
        <div className="border-t p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-lg font-medium text-gray-700">Total Amount:</span>
            <span className="text-2xl font-bold text-blue-600">₹{calculateTotal().toFixed(2)}</span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              onClick={saveChanges}
              className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Menu Overlay */}
      {showAddMenu && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Menu Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Add Items to Order</h3>
                <p className="text-sm text-gray-600">Select items from the menu</p>
              </div>
              <button 
                onClick={() => setShowAddMenu(false)} 
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b">
              <input
                type="text"
                placeholder="Search menu items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>

            {/* Category Filter */}
            <div className="p-4 border-b">
              <div className="flex flex-wrap gap-2">
                {['all', ...Array.from(new Set(menuItems.map(item => item.dish_type).filter(Boolean)))].map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                      selectedCategory === category
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {category === 'all' ? 'All Items' : category}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* Loading state */}
              {menuLoading && (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
                  <p className="text-gray-500">Loading menu items...</p>
                </div>
              )}
              
              {/* Empty state */}
              {!menuLoading && menuItems.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500">No menu items available</p>
                </div>
              )}
              
              {!menuLoading && menuItems.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menuItems
                    .filter(item => selectedCategory === 'all' || item.dish_type === selectedCategory)
                    .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((menuItem) => {
                    const isInOrder = editedItems.some(item => item.dish_id === menuItem.id)
                    const orderItem = editedItems.find(item => item.dish_id === menuItem.id)
                    
                    return (
                      <div
                        key={menuItem.id}
                        className={`border rounded-lg p-4 hover:shadow-md transition cursor-pointer ${
                          isInOrder ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                        }`}
                        onClick={() => addItem(menuItem)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{menuItem.name}</h4>
                            {menuItem.dish_type && (
                              <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full mt-1">
                                {menuItem.dish_type}
                              </span>
                            )}
                          </div>
                          {isInOrder && (
                            <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                              {orderItem?.quantity}
                            </span>
                          )}
                        </div>
                        
                        {menuItem.description && (
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {menuItem.description}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between mt-3">
                          {menuItem.has_quantity_options && menuItem.quantity_options && menuItem.quantity_options.length > 0 ? (
                            <div className="flex flex-col">
                              <span className="text-xs text-gray-500">Multiple portions</span>
                              <span className="text-sm font-bold text-blue-600">
                                ₹{Math.min(...menuItem.quantity_options.map(opt => opt.price))} - 
                                ₹{Math.max(...menuItem.quantity_options.map(opt => opt.price))}
                              </span>
                            </div>
                          ) : (
                            <span className="text-lg font-bold text-blue-600">₹{menuItem.price}</span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              addItem(menuItem)
                            }}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition flex items-center gap-1"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                      )
                    })}
                </div>
              )}

              {!menuLoading && menuItems.length > 0 && menuItems.filter(item => 
                (selectedCategory === 'all' || item.dish_type === selectedCategory) &&
                item.name.toLowerCase().includes(searchQuery.toLowerCase())
              ).length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-500">No items found matching your search</p>
                  <p className="text-sm text-gray-400 mt-2">Try a different search term or category</p>
                </div>
              )}
            </div>

            {/* Menu Footer */}
            <div className="border-t p-4">
              <button
                onClick={() => setShowAddMenu(false)}
                className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
              >
                Done Adding Items
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Portion Selector Modal */}
      {showPortionSelector && selectedMenuItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Select Portion Size</h3>
                <p className="text-sm text-gray-600">{selectedMenuItem.name}</p>
              </div>
              <button 
                onClick={() => {
                  setShowPortionSelector(false)
                  setSelectedMenuItem(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Portion Options */}
            <div className="p-6 space-y-3">
              {selectedMenuItem.quantity_options?.map((option) => (
                <button
                  key={option.id}
                  onClick={() => addItemWithPortion(selectedMenuItem, option)}
                  className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
                >
                  <div className="text-left">
                    <p className="font-medium text-gray-900">{option.label}</p>
                    <p className="text-sm text-gray-500">{selectedMenuItem.name}</p>
                  </div>
                  <span className="text-lg font-bold text-blue-600">₹{option.price}</span>
                </button>
              ))}
            </div>

            {/* Footer */}
            <div className="border-t p-4">
              <button
                onClick={() => {
                  setShowPortionSelector(false)
                  setSelectedMenuItem(null)
                }}
                className="w-full px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
