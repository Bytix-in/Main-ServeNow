'use client'

import { useState } from 'react'
import { Pencil, Trash2, Clock, IndianRupee, Utensils, Check, ChevronDown, Eye, EyeOff, Plus, X, Package, Link as LinkIcon, ExternalLink, AlertTriangle, Loader2 } from 'lucide-react'
import { Combobox } from '@headlessui/react'
import { Button } from '@/components/ui/Button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/Dialog'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useMenuItems } from '@/hooks/useMenuItems'
import Link from 'next/link'

const dishTypes = [
  'Starter',
  'Main Course',
  'Ice Cream',
  'Biscuits',
  'Biryani',
  'Bread',
  'Snacks',
  'Pizza',
  'Burger',
  'Wraps',
  'South Indian',
  'Chinese',
  'Grill',
  'Seafood',
  'Egg',
  'Salad',
  'Dessert',
  'Beverage',
  'Cold Drink',
  'Combo',
  'Breakfast',
  'Kids',
  'Healthy'
]

export default function DishManagementPage() {
  const [form, setForm] = useState({
    name: '',
    image: null as string | null,
    imagePublicId: null as string | null,
    description: '',
    type: '',
    price: '',
    ingredients: '',
    prepTime: '',
    tags: '',
    hasQuantityOptions: false,
    quantityOptions: [{ label: '', price: '', isDefault: false }],
    useInventoryDeduction: false
  })
  
  const [query, setQuery] = useState('')
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingDish, setEditingDish] = useState<any | null>(null)
  
  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string>('')
  const [toastType, setToastType] = useState<'success' | 'error' | 'warning'>('success')
  
  // Delete loading state
  const [deletingDishId, setDeletingDishId] = useState<string | null>(null)
  
  // Add dish loading state
  const [isAddingDish, setIsAddingDish] = useState<boolean>(false)

  // Use the custom hooks
  const { restaurant, loading: restaurantLoading, error: restaurantError } = useRestaurant()
  const { 
    menuItems, 
    loading: menuLoading, 
    error: menuError,
    addMenuItem, 
    deleteMenuItem,
    toggleAvailability
  } = useMenuItems(restaurant?.id)

  const filteredDishTypes =
    query === ''
      ? dishTypes
      : dishTypes.filter((dishType) =>
          dishType
            .toLowerCase()
            .replace(/\s+/g, '')
            .includes(query.toLowerCase().replace(/\s+/g, ''))
        )

  // Helper function to show toast notifications
  function showToast(message: string, type: 'success' | 'error' | 'warning' = 'success') {
    setToastMessage(message)
    setToastType(type)
    setTimeout(() => setToastMessage(''), 4000)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleDishTypeChange = (value: string) => {
    setForm({ ...form, type: value })
    setQuery('') // Clear the search query when a selection is made
  }

  const handleImageChange = (imageUrl: string | null, publicId?: string) => {
    setForm({ 
      ...form, 
      image: imageUrl,
      imagePublicId: publicId || null
    })
  }

  const handleQuantityOptionsToggle = (enabled: boolean) => {
    setForm({
      ...form,
      hasQuantityOptions: enabled,
      quantityOptions: enabled ? [{ label: '', price: '', isDefault: true }] : []
    })
  }

  const addQuantityOption = () => {
    setForm({
      ...form,
      quantityOptions: [...form.quantityOptions, { label: '', price: '', isDefault: false }]
    })
  }

  const removeQuantityOption = (index: number) => {
    const newOptions = form.quantityOptions.filter((_, i) => i !== index)
    setForm({
      ...form,
      quantityOptions: newOptions.length > 0 ? newOptions : [{ label: '', price: '', isDefault: true }]
    })
  }

  const updateQuantityOption = (index: number, field: string, value: string | boolean) => {
    const newOptions = [...form.quantityOptions]
    if (field === 'isDefault' && value === true) {
      // Only one option can be default
      newOptions.forEach((option, i) => {
        option.isDefault = i === index
      })
    } else {
      newOptions[index] = { ...newOptions[index], [field]: value }
    }
    setForm({
      ...form,
      quantityOptions: newOptions
    })
  }

  const handleAddDish = async () => {
    if (isAddingDish) return // Prevent multiple clicks
    
    if (!restaurant) {
      showToast('Restaurant not found. Please try again.', 'error')
      return
    }

    // Validate required fields
    if (!form.name || !form.type || !form.prepTime) {
      showToast('Please fill in all required fields.', 'error')
      return
    }

    // Validate pricing based on quantity options
    if (form.hasQuantityOptions) {
      const validOptions = form.quantityOptions.filter(opt => opt.label && opt.price)
      if (validOptions.length === 0) {
        showToast('Please add at least one quantity option with label and price.', 'error')
        return
      }
      
      const hasDefault = validOptions.some(opt => opt.isDefault)
      if (!hasDefault) {
        showToast('Please mark one quantity option as default.', 'error')
        return
      }
    } else {
      if (!form.price) {
        showToast('Please enter a price for the dish.', 'error')
        return
      }
    }
    
    setIsAddingDish(true)

    try {
      const dishData = {
        name: form.name,
        price: form.hasQuantityOptions ? 0.01 : parseFloat(form.price), // Use minimal price for dishes with quantity options
        description: form.description || null, // Use the dedicated description field
        preparation_time: parseInt(form.prepTime),
        image_url: form.image || undefined,
        cloudinary_public_id: form.imagePublicId || undefined,
        dish_type: form.type || undefined,
        ingredients: form.useInventoryDeduction ? undefined : (form.ingredients || undefined),
        tags: form.tags || undefined,
        has_quantity_options: form.hasQuantityOptions,
        use_inventory_deduction: form.useInventoryDeduction,
        quantity_options: form.hasQuantityOptions ? form.quantityOptions
          .filter(opt => opt.label && opt.price)
          .map((opt, index) => ({
            label: opt.label,
            price: parseFloat(opt.price),
            sort_order: index,
            is_default: opt.isDefault
          })) : undefined
      }

      const result = await addMenuItem(dishData)
      
      if (result) {
        setForm({
          name: '',
          image: null,
          imagePublicId: null,
          description: '',
          type: '',
          price: '',
          ingredients: '',
          prepTime: '',
          tags: '',
          hasQuantityOptions: false,
          quantityOptions: [{ label: '', price: '', isDefault: false }],
          useInventoryDeduction: false
        })
        setQuery('') // Clear the search query when form is reset
        showToast('Dish added successfully!', 'success')
      } else {
        showToast('Failed to save dish. Please try again.', 'error')
      }
    } catch (error) {
      console.error('Error saving dish:', error)
      showToast('Failed to save dish. Please try again.', 'error')
    } finally {
      setIsAddingDish(false)
    }
  }

  const handleEdit = (dish: any) => {
    setEditingDish(dish)
    setIsEditOpen(true)
  }

  const [editForm, setEditForm] = useState({
    name: '',
    type: '',
    price: '',
    ingredients: '',
    prepTime: '',
    tags: '',
    hasQuantityOptions: false,
    quantityOptions: [] as Array<{ id?: string; label: string; price: string; isDefault?: boolean }>
  })

  const openWithDish = (dish: any) => {
    setEditForm({
      name: dish.name || '',
      type: dish.dish_type || '',
      price: dish.price ? String(dish.price) : '',
      ingredients: dish.ingredients || '',
      prepTime: dish.preparation_time ? String(dish.preparation_time) : '',
      tags: dish.tags || '',
      hasQuantityOptions: !!dish.has_quantity_options,
      quantityOptions: (dish.quantity_options || []).map((o: any) => ({ id: o.id, label: o.label, price: String(o.price), isDefault: o.is_default }))
    })
  }

  const { updateMenuItem } = useMenuItems(restaurant?.id)

  const saveEdit = async () => {
    if (!editingDish) return
    const payload: any = {
      name: editForm.name,
      dish_type: editForm.type,
      ingredients: editForm.ingredients,
      tags: editForm.tags,
      preparation_time: editForm.prepTime ? parseInt(editForm.prepTime) : undefined,
      has_quantity_options: editForm.hasQuantityOptions,
    }
    if (!editForm.hasQuantityOptions) {
      payload.price = editForm.price ? parseFloat(editForm.price) : undefined
    }
    if (editForm.hasQuantityOptions) {
      payload.quantity_options = editForm.quantityOptions.filter(o => o.label && o.price).map((o, idx) => ({
        id: o.id,
        label: o.label,
        price: parseFloat(o.price),
        sort_order: idx,
        is_default: !!o.isDefault
      }))
    }
    const updated = await updateMenuItem(editingDish.id, payload)
    if (updated) {
      setIsEditOpen(false)
      setEditingDish(null)
      showToast('Dish updated successfully!', 'success')
    } else {
      showToast('Failed to update dish. Please check required fields and try again.', 'error')
    }
  }

  const handleDelete = async (dishId: string) => {
    if (deletingDishId) return // Prevent multiple clicks
    
    setDeletingDishId(dishId)
    
    try {
      const success = await deleteMenuItem(dishId)
      
      if (success) {
        showToast('Dish deleted successfully!', 'success')
      } else {
        showToast('Failed to delete dish. Please try again.', 'error')
      }
    } catch (error) {
      console.error('Error deleting dish:', error)
      showToast('Failed to delete dish. Please try again.', 'error')
    } finally {
      setDeletingDishId(null)
    }
  }

  const handleToggleAvailability = async (dishId: string, currentAvailability: boolean) => {
    try {
      const success = await toggleAvailability(dishId, !currentAvailability)
      
      if (success) {
        const status = !currentAvailability ? 'available' : 'unavailable'
        showToast(`Dish marked as ${status} successfully!`, 'success')
      } else {
        showToast('Failed to update dish availability. Please try again.', 'error')
      }
    } catch (error) {
      console.error('Error updating availability:', error)
      showToast('Failed to update dish availability. Please try again.', 'error')
    }
  }

  // Loading state
  if (restaurantLoading || menuLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (restaurantError || menuError) {
    const error = restaurantError || menuError
    const isAuthError = error?.includes('logged in') || error?.includes('session')
    
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">
            {isAuthError ? 'Authentication Required' : 'Error'}
          </h1>
          <p className="text-gray-600">{error}</p>
          <div className="mt-4 space-x-4">
            {isAuthError ? (
              <Button onClick={() => window.location.href = '/auth/restaurant-login'}>
                Go to Login
              </Button>
            ) : (
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in max-w-md ${
          toastType === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
          toastType === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
          'bg-yellow-50 border border-yellow-200 text-yellow-800'
        }`}>
          {toastType === 'success' && <Check className="w-5 h-5 flex-shrink-0" />}
          {toastType === 'error' && <X className="w-5 h-5 flex-shrink-0" />}
          {toastType === 'warning' && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <span className="flex-1">{toastMessage}</span>
          <button onClick={() => setToastMessage('')} className="p-1 hover:bg-black/5 rounded">
            ✕
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Utensils className="w-7 h-7 text-gray-700" />
          <h1 className="text-2xl font-bold">Dish Management</h1>
        </div>
        <p className="text-gray-500 mb-8">Add and manage your restaurant's menu items</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Add New Dish Form */}
          <div className="bg-white rounded-xl shadow p-8 border">
            <h2 className="text-lg font-semibold mb-6">Add New Dish</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Dish Name <span className="text-red-500">*</span>
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
                placeholder="Enter dish name"
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Dish Image (optional)</label>
              <ImageUpload
                value={form.image}
                onChange={handleImageChange}
                placeholder="Click to upload dish image"
                className="w-full"
                disabled={false}
                onUploadStart={() => console.log('Upload started')}
                onUploadComplete={(result) => {
                  console.log('Upload completed:', result);
                }}
                onUploadError={(error) => {
                  console.error('Upload error:', error);
                  showToast(`Upload failed: ${error}`, 'error');
                }}
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Description (optional)</label>
              <textarea
                name="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black resize-none"
                placeholder="Enter a brief description of the dish"
                rows={3}
              />
              <p className="text-xs text-gray-500 mt-1">This description will be shown to customers in the menu</p>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Dish Type <span className="text-red-500">*</span>
              </label>
              <Combobox value={form.type} onChange={handleDishTypeChange}>
                <div className="relative">
                  <div className="relative w-full cursor-default overflow-hidden rounded border bg-white text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-opacity-75 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-300 sm:text-sm">
                    <Combobox.Input
                      className="w-full border-none py-2 pl-3 pr-10 text-sm leading-5 text-gray-900 focus:ring-0 focus:outline-none"
                      displayValue={(dishType: string) => dishType}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search or select dish type..."
                    />
                    <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-2">
                      <ChevronDown
                        className="h-5 w-5 text-gray-400"
                        aria-hidden="true"
                      />
                    </Combobox.Button>
                  </div>
                  <Combobox.Options className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                    {filteredDishTypes.length === 0 && query !== '' ? (
                      <div className="relative cursor-default select-none py-2 px-4 text-gray-700">
                        Nothing found.
                      </div>
                    ) : (
                      filteredDishTypes.map((dishType) => (
                        <Combobox.Option
                          key={dishType}
                          className={({ active }) =>
                            `relative cursor-default select-none py-2 pl-10 pr-4 ${
                              active ? 'bg-black text-white' : 'text-gray-900'
                            }`
                          }
                          value={dishType}
                        >
                          {({ selected, active }) => (
                            <>
                              <span
                                className={`block truncate ${
                                  selected ? 'font-medium' : 'font-normal'
                                }`}
                              >
                                {dishType}
                              </span>
                              {selected ? (
                                <span
                                  className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                                    active ? 'text-white' : 'text-black'
                                  }`}
                                >
                                  <Check className="h-5 w-5" aria-hidden="true" />
                                </span>
                              ) : null}
                            </>
                          )}
                        </Combobox.Option>
                      ))
                    )}
                  </Combobox.Options>
                </div>
              </Combobox>
            </div>
            
            {/* Quantity Options Toggle */}
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="hasQuantityOptions"
                  checked={form.hasQuantityOptions}
                  onChange={(e) => handleQuantityOptionsToggle(e.target.checked)}
                  className="w-4 h-4 text-black bg-gray-100 border-gray-300 rounded focus:ring-black focus:ring-2"
                />
                <label htmlFor="hasQuantityOptions" className="text-sm font-medium text-gray-700">
                  This dish has multiple quantity options
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Enable this to offer different portion sizes (e.g., Half/Full, 500gm/1kg)
              </p>
            </div>

            {/* Conditional Price or Quantity Options */}
            {!form.hasQuantityOptions ? (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">
                  Price (₹) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">₹</span>
                  <input
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full border rounded px-3 py-2 pl-8 focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="0.00"
                  />
                </div>
              </div>
            ) : (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-3">
                  Quantity Options <span className="text-red-500">*</span>
                </label>
                <div className="space-y-3">
                  {form.quantityOptions.map((option, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50">
                      <div className="flex-1">
                        <select
                          value={option.label}
                          onChange={(e) => updateQuantityOption(index, 'label', e.target.value)}
                          className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                        >
                          <option value="">Select portion size</option>
                          <option value="Small">Small (0.6x)</option>
                          <option value="Medium">Medium (1.0x)</option>
                          <option value="Large">Large (1.4x)</option>
                          <option value="XL">XL (1.8x)</option>
                          <option value="Family">Family (2.5x)</option>
                          <option value="Quarter">Quarter (0.5x)</option>
                          <option value="Half">Half (0.5x)</option>
                          <option value="Full">Full (1.0x)</option>
                          <option value="Custom">Custom (type below)</option>
                        </select>
                        {option.label === 'Custom' && (
                          <input
                            type="text"
                            placeholder="Enter custom portion name"
                            onChange={(e) => updateQuantityOption(index, 'label', e.target.value)}
                            className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black mt-2"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">₹</span>
                          <input
                            type="number"
                            placeholder="0.00"
                            value={option.price}
                            onChange={(e) => updateQuantityOption(index, 'price', e.target.value)}
                            min="0"
                            step="0.01"
                            className="w-full border rounded px-3 py-2 pl-8 text-sm focus:outline-none focus:ring-2 focus:ring-black"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="defaultOption"
                          checked={option.isDefault}
                          onChange={() => updateQuantityOption(index, 'isDefault', true)}
                          className="w-4 h-4 text-black bg-gray-100 border-gray-300 focus:ring-black focus:ring-2"
                        />
                        <span className="text-xs text-gray-600">Default</span>
                      </div>
                      {form.quantityOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuantityOption(index)}
                          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={addQuantityOption}
                    className="flex items-center gap-2 text-sm text-black hover:text-gray-700 font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Add Another Option
                  </button>
                  <span className="text-gray-300">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        quantityOptions: [
                          { label: 'Small', price: '', isDefault: false },
                          { label: 'Medium', price: '', isDefault: true },
                          { label: 'Large', price: '', isDefault: false }
                        ]
                      })
                    }}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Quick Add: S/M/L
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        quantityOptions: [
                          { label: 'Half', price: '', isDefault: false },
                          { label: 'Full', price: '', isDefault: true }
                        ]
                      })
                    }}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Quick Add: Half/Full
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Select portion sizes from dropdown or use Quick Add buttons. Mark one as default.
                </p>
              </div>
            )}
            
            {/* Inventory Integration Section */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium">Automatic Inventory Deduction</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, useInventoryDeduction: !form.useInventoryDeduction })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      form.useInventoryDeduction ? 'bg-black' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        form.useInventoryDeduction ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
              
              {form.useInventoryDeduction ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <Package className="w-4 h-4 text-green-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-green-800 font-medium">Inventory Integration Enabled</p>
                      <p className="text-xs text-green-600 mt-1">
                        This dish will automatically deduct ingredients from inventory when ordered.
                      </p>
                      <div className="mt-2">
                        <Link 
                          href="/restaurant/inventory?tab=recipes" 
                          className="inline-flex items-center gap-1 text-xs text-green-700 hover:text-green-800 underline"
                        >
                          <LinkIcon className="w-3 h-3" />
                          Set up ingredient mapping
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <Package className="w-4 h-4 text-gray-500 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-gray-700 font-medium">Manual Ingredient Management</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Ingredients will be listed for display only. No automatic inventory deduction.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fallback ingredients field for non-inventory dishes */}
            {!form.useInventoryDeduction && (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Ingredients (optional)</label>
                <input
                  name="ingredients"
                  value={form.ingredients}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
                  placeholder="List ingredients for display"
                />
                <p className="text-xs text-gray-500 mt-1">These ingredients will be shown to customers but won't affect inventory</p>
              </div>
            )}
            
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Prep Time (minutes) <span className="text-red-500">*</span>
              </label>
              <input
                name="prepTime"
                value={form.prepTime}
                onChange={handleChange}
                type="number"
                min="0"
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
                placeholder="0"
              />
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium mb-1">Tags (optional)</label>
              <input
                name="tags"
                value={form.tags}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black"
                placeholder="Special Today, Most Ordered"
              />
              <p className="text-xs text-gray-400 mt-1">Separate multiple tags with commas</p>
            </div>
            
            <button
              onClick={handleAddDish}
              disabled={isAddingDish}
              className="w-full bg-black text-white py-2 rounded hover:bg-gray-900 transition font-semibold text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              type="button"
            >
              {isAddingDish ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Adding Dish...
                </>
              ) : (
                '+ Add Dish'
              )}
            </button>
          </div>
          
          {/* Menu Items Section */}
          <div className="bg-white rounded-xl shadow p-8 border">
            <h2 className="text-lg font-semibold mb-6">Menu Items ({menuItems.length})</h2>
            
            {menuItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[400px]">
                <Utensils className="w-16 h-16 text-gray-200 mb-4" />
                <p className="text-gray-400 text-lg mb-2">No dishes added yet</p>
                <p className="text-gray-400 mb-2">Add your first menu item to get started</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {menuItems.map((dish) => (
                  <div 
                    key={dish.id} 
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                  >
                    <div className="flex gap-4">
                      {/* Dish Image */}
                      {(dish.image_url || dish.image_data) && (
                        <div className="flex-shrink-0">
                          <img
                            src={dish.image_url || dish.image_data || ''}
                            alt={dish.name}
                            className="w-20 h-20 object-cover rounded-lg border"
                          />
                        </div>
                      )}
                      
                      {/* Dish Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-semibold text-gray-900">{dish.name}</h3>
                          {dish.dish_type && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                              {dish.dish_type}
                            </span>
                          )}
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            dish.is_available 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {dish.is_available ? 'Available' : 'Not Available'}
                          </span>
                          {(dish as any).use_inventory_deduction && (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full flex items-center gap-1">
                              <Package className="w-3 h-3" />
                              Auto Inventory
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 mt-2">
                          {dish.has_quantity_options ? (
                            <div className="flex flex-col">
                              <span className="text-sm text-gray-600 mb-1">Multiple options:</span>
                              <div className="flex flex-wrap gap-1">
                                {dish.quantity_options?.map((option: any, idx: number) => (
                                  <span key={idx} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                    {option.label}: ₹{option.price.toFixed(2)}
                                    {option.is_default && ' (Default)'}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center text-green-600 font-medium">
                              <IndianRupee className="w-4 h-4" />
                              <span>{dish.price.toFixed(2)}</span>
                            </div>
                          )}
                          
                          <div className="flex items-center text-gray-500 text-sm">
                            <Clock className="w-4 h-4 mr-1" />
                            <span>{dish.preparation_time} min</span>
                          </div>
                        </div>
                        
                        <div className="mt-2">
                          {(dish as any).use_inventory_deduction ? (
                            <div className="flex items-center gap-2 text-sm">
                              <Package className="w-4 h-4 text-purple-600" />
                              <span className="text-purple-700 font-medium">Inventory-managed dish</span>
                              <Link 
                                href="/restaurant/inventory?tab=recipes" 
                                className="text-xs text-purple-600 hover:text-purple-800 underline"
                              >
                                Manage ingredients
                              </Link>
                            </div>
                          ) : (
                            <p className="text-gray-600 text-sm">
                              {dish.ingredients || dish.description}
                            </p>
                          )}
                        </div>
                        
                        {dish.tags && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {dish.tags.split(',').map((tag: string, index: number) => (
                              <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                                {tag.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex flex-col gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAvailability(dish.id, dish.is_available)}
                          className={`p-2 ${
                            dish.is_available 
                              ? 'text-orange-600 hover:text-orange-700 hover:border-orange-300' 
                              : 'text-green-600 hover:text-green-700 hover:border-green-300'
                          }`}
                          title={dish.is_available ? 'Mark as unavailable' : 'Mark as available'}
                        >
                          {dish.is_available ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => { handleEdit(dish); openWithDish(dish) }}
                          className="p-2"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(dish.id)}
                          disabled={deletingDishId === dish.id}
                          className="p-2 text-red-600 hover:text-red-700 hover:border-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingDishId === dish.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Dish Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Dish</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input className="w-full border rounded px-3 py-2" value={editForm.name} onChange={(e)=>setEditForm({...editForm,name:e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Type</label>
              <input className="w-full border rounded px-3 py-2" value={editForm.type} onChange={(e)=>setEditForm({...editForm,type:e.target.value})} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={editForm.hasQuantityOptions} onChange={(e)=>setEditForm({...editForm,hasQuantityOptions:e.target.checked})} />
              <span className="text-sm">Has quantity options</span>
            </div>
            {!editForm.hasQuantityOptions && (
              <div>
                <label className="block text-sm font-medium mb-1">Price (₹)</label>
                <input type="number" className="w-full border rounded px-3 py-2" value={editForm.price} onChange={(e)=>setEditForm({...editForm,price:e.target.value})} />
              </div>
            )}
            {editForm.hasQuantityOptions && (
              <div className="space-y-2">
                <label className="block text-sm font-medium">Quantity options</label>
                {editForm.quantityOptions.map((o, idx)=> (
                  <div key={o.id || idx} className="flex gap-2">
                    <input className="flex-1 border rounded px-2 py-1" placeholder="Label" value={o.label} onChange={(e)=>{
                      const arr=[...editForm.quantityOptions]; arr[idx]={...o,label:e.target.value}; setEditForm({...editForm,quantityOptions:arr})
                    }} />
                    <input type="number" className="w-32 border rounded px-2 py-1" placeholder="Price" value={o.price} onChange={(e)=>{
                      const arr=[...editForm.quantityOptions]; arr[idx]={...o,price:e.target.value}; setEditForm({...editForm,quantityOptions:arr})
                    }} />
                    <label className="flex items-center gap-1 text-xs"><input type="radio" name="defaultQty" checked={!!o.isDefault} onChange={()=>{
                      const arr=editForm.quantityOptions.map((q,i)=>({...q,isDefault:i===idx})); setEditForm({...editForm,quantityOptions:arr})
                    }} /> Default</label>
                  </div>
                ))}
                <button className="text-sm text-black" onClick={()=> setEditForm({...editForm, quantityOptions:[...editForm.quantityOptions, { label:'', price:'', isDefault:false }]})}>+ Add option</button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Prep Time (min)</label>
                <input type="number" className="w-full border rounded px-3 py-2" value={editForm.prepTime} onChange={(e)=>setEditForm({...editForm,prepTime:e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tags</label>
                <input className="w-full border rounded px-3 py-2" value={editForm.tags} onChange={(e)=>setEditForm({...editForm,tags:e.target.value})} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ingredients</label>
              <input className="w-full border rounded px-3 py-2" value={editForm.ingredients} onChange={(e)=>setEditForm({...editForm,ingredients:e.target.value})} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={()=>setIsEditOpen(false)}>Cancel</Button>
              <Button onClick={saveEdit}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 
