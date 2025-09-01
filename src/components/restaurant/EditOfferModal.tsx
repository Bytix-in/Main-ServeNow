'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { X, Gift, Tag } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Textarea } from '@/components/ui/Textarea'
import { useAuth } from '@/contexts/AuthContext'
import type { Offer, UpdateOfferInput } from '@/types/offers'

interface MenuItem {
  id: string
  name: string
  price: number
  image_url?: string
}

interface EditOfferModalProps {
  isOpen: boolean
  onClose: () => void
  offer: Offer
  onSuccess: () => void
}

export default function EditOfferModal({ isOpen, onClose, offer, onSuccess }: EditOfferModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [formData, setFormData] = useState<UpdateOfferInput>({
    id: offer.id,
    type: offer.type,
    code: offer.code || '',
    title: offer.title,
    description: offer.description || '',
    discount_type: offer.discount_type,
    discount_value: offer.discount_value,
    minimum_order_value: offer.minimum_order_value,
    start_date: offer.start_date.split('T')[0], // Convert to date format
    end_date: offer.end_date.split('T')[0], // Convert to date format
    usage_limit: offer.usage_limit || undefined,
    per_user_limit: offer.per_user_limit,
    applies_to: offer.applies_to,
    status: (offer.status === 'active' || offer.status === 'inactive') ? offer.status : 'active',
    applicable_item_ids: offer.applicable_items?.map(item => item.menu_item_id) || []
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen && user?.restaurantId) {
      fetchMenuItems()
    }
  }, [isOpen, user?.restaurantId])

  useEffect(() => {
    // Update form data when offer changes
    if (offer) {
      setFormData({
        id: offer.id,
        type: offer.type,
        code: offer.code || '',
        title: offer.title,
        description: offer.description || '',
        discount_type: offer.discount_type,
        discount_value: offer.discount_value,
        minimum_order_value: offer.minimum_order_value,
        start_date: offer.start_date.split('T')[0],
        end_date: offer.end_date.split('T')[0],
        usage_limit: offer.usage_limit || undefined,
        per_user_limit: offer.per_user_limit,
        applies_to: offer.applies_to,
        status: (offer.status === 'active' || offer.status === 'inactive') ? offer.status : 'active',
        applicable_item_ids: offer.applicable_items?.map(item => item.menu_item_id) || []
      })
    }
  }, [offer])

  const fetchMenuItems = async () => {
    if (!user?.restaurantId) return

    try {
      const response = await fetch(`/api/menu?restaurant_id=${user.restaurantId}&available=true`)
      const data = await response.json()

      if (data.success) {
        setMenuItems(data.menuItems)
      }
    } catch (error) {
      console.error('Error fetching menu items:', error)
    }
  }

  const handleInputChange = (field: keyof UpdateOfferInput, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }))
    }
  }

  const handleItemSelection = (itemId: string, selected: boolean) => {
    const currentItems = formData.applicable_item_ids || []

    if (selected) {
      handleInputChange('applicable_item_ids', [...currentItems, itemId])
    } else {
      handleInputChange('applicable_item_ids', currentItems.filter(id => id !== itemId))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.title?.trim()) {
      newErrors.title = 'Title is required'
    }

    if (formData.type === 'coupon' && !formData.code?.trim()) {
      newErrors.code = 'Coupon code is required'
    }

    if (!formData.discount_value || formData.discount_value <= 0) {
      newErrors.discount_value = 'Discount value must be greater than 0'
    }

    if (formData.discount_type === 'percentage' && formData.discount_value && formData.discount_value > 100) {
      newErrors.discount_value = 'Percentage cannot exceed 100%'
    }

    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required'
    }

    if (!formData.end_date) {
      newErrors.end_date = 'End date is required'
    }

    if (formData.start_date && formData.end_date && formData.start_date >= formData.end_date) {
      newErrors.end_date = 'End date must be after start date'
    }

    if (formData.applies_to === 'items' && (!formData.applicable_item_ids || formData.applicable_item_ids.length === 0)) {
      newErrors.applicable_item_ids = 'Select at least one menu item'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)
    try {
      const response = await fetch('/api/offers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (response.ok) {
        onSuccess()
        onClose()
      } else {
        console.error('Offer update failed:', data)
        setErrors({ submit: data.error || 'Failed to update offer' })
      }
    } catch (error) {
      console.error('Error updating offer:', error)
      setErrors({ submit: 'Failed to update offer' })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setErrors({})
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Edit Offer</h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Offer Type */}
            <div>
              <Label>Offer Type</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="type"
                    value="offer"
                    checked={formData.type === 'offer'}
                    onChange={(e) => handleInputChange('type', e.target.value as 'offer' | 'coupon')}
                    className="mr-2"
                  />
                  <Gift className="w-4 h-4 mr-1" />
                  Automatic Offer
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="type"
                    value="coupon"
                    checked={formData.type === 'coupon'}
                    onChange={(e) => handleInputChange('type', e.target.value as 'offer' | 'coupon')}
                    className="mr-2"
                  />
                  <Tag className="w-4 h-4 mr-1" />
                  Coupon Code
                </label>
              </div>
            </div>

            {/* Coupon Code (only for coupons) */}
            {formData.type === 'coupon' && (
              <div>
                <Label htmlFor="code">Coupon Code</Label>
                <Input
                  id="code"
                  value={formData.code || ''}
                  onChange={(e) => handleInputChange('code', e.target.value.toUpperCase())}
                  placeholder="e.g., SAVE20"
                  className={errors.code ? 'border-red-500' : ''}
                />
                {errors.code && <p className="text-red-500 text-sm mt-1">{errors.code}</p>}
              </div>
            )}

            {/* Title */}
            <div>
              <Label htmlFor="title">Offer Title</Label>
              <Input
                id="title"
                value={formData.title || ''}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="e.g., Weekend Special"
                className={errors.title ? 'border-red-500' : ''}
              />
              {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe your offer..."
                rows={3}
              />
            </div>

            {/* Status */}
            <div>
              <Label>Status</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="status"
                    value="active"
                    checked={formData.status === 'active'}
                    onChange={(e) => handleInputChange('status', e.target.value as 'active' | 'inactive')}
                    className="mr-2"
                  />
                  Active
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="status"
                    value="inactive"
                    checked={formData.status === 'inactive'}
                    onChange={(e) => handleInputChange('status', e.target.value as 'active' | 'inactive')}
                    className="mr-2"
                  />
                  Inactive
                </label>
              </div>
            </div>

            {/* Discount Type and Value */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="discount_type">Discount Type</Label>
                <select
                  id="discount_type"
                  value={formData.discount_type}
                  onChange={(e) => handleInputChange('discount_type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="percentage">Percentage Off</option>
                  <option value="fixed_amount">Fixed Amount Off</option>
                  <option value="bogo">Buy 1 Get 1</option>
                  <option value="combo">Combo Deal</option>
                </select>
              </div>

              <div>
                <Label htmlFor="discount_value">
                  {formData.discount_type === 'percentage' ? 'Percentage (%)' :
                   formData.discount_type === 'fixed_amount' ? 'Amount (₹)' :
                   formData.discount_type === 'bogo' ? 'Free Items' :
                   'Combo Discount (%)'}
                </Label>
                <Input
                  id="discount_value"
                  type="number"
                  min="0"
                  max={formData.discount_type === 'percentage' ? "100" : undefined}
                  value={formData.discount_value || ''}
                  onChange={(e) => handleInputChange('discount_value', parseFloat(e.target.value) || 0)}
                  className={errors.discount_value ? 'border-red-500' : ''}
                />
                {errors.discount_value && <p className="text-red-500 text-sm mt-1">{errors.discount_value}</p>}
              </div>
            </div>

            {/* Applies To */}
            <div>
              <Label>Applies To</Label>
              <div className="flex gap-4 mt-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="applies_to"
                    value="order"
                    checked={formData.applies_to === 'order'}
                    onChange={(e) => handleInputChange('applies_to', e.target.value as 'order' | 'items')}
                    className="mr-2"
                  />
                  Entire Order
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="applies_to"
                    value="items"
                    checked={formData.applies_to === 'items'}
                    onChange={(e) => handleInputChange('applies_to', e.target.value as 'order' | 'items')}
                    className="mr-2"
                  />
                  Specific Items
                </label>
              </div>
            </div>

            {/* Menu Items Selection (only for specific items) */}
            {formData.applies_to === 'items' && (
              <div>
                <Label>Select Menu Items</Label>
                <div className="mt-2 max-h-48 overflow-y-auto border border-gray-300 rounded-md p-3">
                  {menuItems.length === 0 ? (
                    <p className="text-gray-500 text-sm">No menu items available</p>
                  ) : (
                    <div className="space-y-2">
                      {menuItems.map((item) => (
                        <label key={item.id} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={formData.applicable_item_ids?.includes(item.id) || false}
                            onChange={(e) => handleItemSelection(item.id, e.target.checked)}
                            className="mr-3"
                          />
                          <div className="flex-1">
                            <span className="font-medium">{item.name}</span>
                            <span className="text-gray-500 ml-2">₹{item.price}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                {errors.applicable_item_ids && (
                  <p className="text-red-500 text-sm mt-1">{errors.applicable_item_ids}</p>
                )}
              </div>
            )}

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date">Start Date</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={formData.start_date || ''}
                  onChange={(e) => handleInputChange('start_date', e.target.value)}
                  className={errors.start_date ? 'border-red-500' : ''}
                />
                {errors.start_date && <p className="text-red-500 text-sm mt-1">{errors.start_date}</p>}
              </div>

              <div>
                <Label htmlFor="end_date">End Date</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={formData.end_date || ''}
                  onChange={(e) => handleInputChange('end_date', e.target.value)}
                  className={errors.end_date ? 'border-red-500' : ''}
                />
                {errors.end_date && <p className="text-red-500 text-sm mt-1">{errors.end_date}</p>}
              </div>
            </div>

            {/* Additional Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minimum_order_value">Minimum Order Value (₹)</Label>
                <Input
                  id="minimum_order_value"
                  type="number"
                  min="0"
                  value={formData.minimum_order_value || ''}
                  onChange={(e) => handleInputChange('minimum_order_value', parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <Label htmlFor="per_user_limit">Uses Per Customer</Label>
                <Input
                  id="per_user_limit"
                  type="number"
                  min="1"
                  value={formData.per_user_limit || ''}
                  onChange={(e) => handleInputChange('per_user_limit', parseInt(e.target.value) || 1)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="usage_limit">Total Usage Limit (Optional)</Label>
              <Input
                id="usage_limit"
                type="number"
                min="1"
                value={formData.usage_limit || ''}
                onChange={(e) => handleInputChange('usage_limit', e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="Leave empty for unlimited"
              />
            </div>

            {errors.submit && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <p className="text-red-600 text-sm">{errors.submit}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? 'Updating...' : 'Update Offer'}
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  )
}