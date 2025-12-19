'use client'

import { useState, useMemo } from 'react'
import { useWaiterAuth } from '@/contexts/WaiterAuthContext'
import { useWaiterMenu } from '@/hooks/useWaiterMenu'
import CartSheet from './CartSheet'
import DishDetailModal from './DishDetailModal'

interface CartItem {
  dish_id: string
  dish_name: string
  quantity: number
  price: number
  quantity_option_id?: string
}

export default function MenuTab() {
  const { waiter } = useWaiterAuth()
  const { menuItems, isLoading, error } = useWaiterMenu(waiter?.restaurant_id || '')
  
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [selectedDish, setSelectedDish] = useState<any>(null)

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set(menuItems.map(item => item.dish_type))
    return ['all', ...Array.from(cats)]
  }, [menuItems])

  // Filter menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || item.dish_type === selectedCategory
      return matchesSearch && matchesCategory && item.is_available
    })
  }, [menuItems, searchQuery, selectedCategory])

  // Calculate cart total
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  }, [cart])

  // Get default price for dishes with quantity options
  const getDefaultPrice = (item: any) => {
    if (item.has_quantity_options && item.quantity_options && item.quantity_options.length > 0) {
      const defaultOption = item.quantity_options.find((opt: any) => opt.is_default)
      const price = defaultOption ? defaultOption.price : item.quantity_options[0].price
      return price
    }
    
    return item.price
  }

  const addToCart = (item: any, quantityOptionId?: string, optionPrice?: number, quantity: number = 1) => {
    const price = optionPrice || item.price
    const dishName = quantityOptionId 
      ? `${item.name} (${item.quantity_options.find((o: any) => o.id === quantityOptionId)?.label})`
      : item.name

    const existingIndex = cart.findIndex(
      ci => ci.dish_id === item.id && ci.quantity_option_id === quantityOptionId
    )

    if (existingIndex >= 0) {
      const newCart = [...cart]
      newCart[existingIndex].quantity += quantity
      setCart(newCart)
    } else {
      setCart([...cart, {
        dish_id: item.id,
        dish_name: dishName,
        quantity,
        price,
        quantity_option_id: quantityOptionId
      }])
    }
  }

  const updateCartItem = (index: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(index)
      return
    }

    const newCart = [...cart]
    newCart[index].quantity = quantity
    setCart(newCart)
  }

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index))
  }

  const clearCart = () => {
    setCart([])
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading menu...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search dishes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
        />
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
              selectedCategory === category
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </div>

      {/* Menu Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filteredItems.map(item => (
          <div key={item.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div 
              onClick={() => setSelectedDish(item)}
              className="cursor-pointer"
            >
              {item.image_url && (
                <div className="h-32 bg-gray-200">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 pb-2">
                <h3 className="font-semibold text-gray-900 mb-1">{item.name}</h3>
                {item.description && item.description !== 'Inventory-managed dish' && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">{item.description}</p>
                )}
              </div>
            </div>
            <div className="px-4 pb-4 flex items-center justify-between">
              <span className="text-lg font-bold text-blue-600">
                {item.has_quantity_options && item.quantity_options && item.quantity_options.length > 0 ? `From ₹${getDefaultPrice(item)}` : `₹${item.price}`}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (item.has_quantity_options && item.quantity_options.length > 0) {
                    // Open detail modal to let user select quantity option
                    setSelectedDish(item)
                  } else {
                    // For regular dishes, add directly to cart
                    addToCart(item)
                  }
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition"
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No items found</p>
        </div>
      )}

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-20 right-4 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg px-6 py-4 flex items-center gap-3 transition z-20"
        >
          <div className="relative">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="absolute -top-2 -right-2 bg-white text-blue-600 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </div>
          <div className="text-left">
            <div className="text-sm font-medium">View Cart</div>
            <div className="text-xs">₹{cartTotal.toFixed(2)}</div>
          </div>
        </button>
      )}

      {/* Dish Detail Modal */}
      {selectedDish && (
        <DishDetailModal
          dish={selectedDish}
          onClose={() => setSelectedDish(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* Cart Sheet */}
      {showCart && (
        <CartSheet
          cart={cart}
          onClose={() => setShowCart(false)}
          onUpdateItem={updateCartItem}
          onRemoveItem={removeFromCart}
          onClearCart={clearCart}
        />
      )}
    </div>
  )
}
