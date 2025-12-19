'use client'

import { useState } from 'react'

interface QuantityOption {
  id: string
  label: string
  price: number
  is_default?: boolean
  sort_order?: number
}

interface DishDetailModalProps {
  dish: {
    id: string
    name: string
    description: string | null
    price: number
    image_url: string | null
    has_quantity_options: boolean
    quantity_options: QuantityOption[]
  }
  onClose: () => void
  onAddToCart: (dish: any, quantityOptionId?: string, optionPrice?: number, quantity?: number) => void
}

export default function DishDetailModal({ dish, onClose, onAddToCart }: DishDetailModalProps) {
  const [selectedOption, setSelectedOption] = useState<string | undefined>(() => {
    if (dish.has_quantity_options && dish.quantity_options.length > 0) {
      // Find the default option, or use the first one if no default is set
      const defaultOption = dish.quantity_options.find(opt => opt.is_default)
      return defaultOption ? defaultOption.id : dish.quantity_options[0].id
    }
    return undefined
  })
  const [quantity, setQuantity] = useState(1)

  const selectedOptionData = dish.quantity_options.find(opt => opt.id === selectedOption)
  const displayPrice = selectedOptionData ? selectedOptionData.price : dish.price

  const handleAddToCart = () => {
    onAddToCart(dish, selectedOption, selectedOptionData?.price, quantity)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <div className="sticky top-0 bg-white z-10 flex justify-end p-4 border-b border-gray-200">
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Dish Image */}
        {dish.image_url && (
          <div className="w-full bg-gray-100">
            <img
              src={dish.image_url}
              alt={dish.name}
              className="w-full h-auto object-contain"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Dish Name and Description */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{dish.name}</h2>
            {dish.description && dish.description !== 'Inventory-managed dish' && (
              <p className="text-gray-600 leading-relaxed">{dish.description}</p>
            )}
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-blue-600">₹{displayPrice}</span>
            {dish.has_quantity_options && (
              <span className="text-sm text-gray-500">per serving</span>
            )}
          </div>

          {/* Quantity Options */}
          {dish.has_quantity_options && dish.quantity_options.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold text-gray-900">Select Size</h3>
              <div className="space-y-2">
                {dish.quantity_options.map((option) => (
                  <label
                    key={option.id}
                    className={`flex items-center justify-between p-4 border-2 rounded-lg cursor-pointer transition ${
                      selectedOption === option.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="quantity-option"
                        value={option.id}
                        checked={selectedOption === option.id}
                        onChange={() => setSelectedOption(option.id)}
                        className="w-5 h-5 text-blue-600"
                      />
                      <span className="font-medium text-gray-900">{option.label}</span>
                    </div>
                    <span className="font-semibold text-gray-900">₹{option.price}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Quantity Selector */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Quantity</h3>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xl font-semibold transition"
              >
                -
              </button>
              <span className="text-2xl font-bold text-gray-900 w-12 text-center">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-xl font-semibold transition"
              >
                +
              </button>
            </div>
          </div>

          {/* Total Price */}
          <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
            <span className="text-lg font-semibold text-gray-900">Total</span>
            <span className="text-2xl font-bold text-blue-600">
              ₹{(displayPrice * quantity).toFixed(2)}
            </span>
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold rounded-lg transition"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  )
}
