'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, Download, Upload, Filter, AlertTriangle, CheckCircle2, XCircle, RefreshCw, Users, BookOpen, ListOrdered, HelpCircle, Edit, Trash2, BarChart3 } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'
import { useAuth } from '@/contexts/AuthContext'
import RecipeSetupGuide from '@/components/inventory/RecipeSetupGuide'
import MonthlyReportModal from '@/components/inventory/MonthlyReportModal'

// Helper function to convert UTC timestamp from database to IST
function parseISTTimestamp(timestamp: string): Date {
  // Database stores in UTC, we need to convert to IST by adding 5.5 hours
  const utcDate = new Date(timestamp)
  const istOffset = 5.5 * 60 * 60 * 1000 // 5.5 hours in milliseconds
  const istDate = new Date(utcDate.getTime() + istOffset)
  return istDate
}

type InventoryItem = {
  item_id: string
  restaurant_id: string
  item_name: string
  category: string
  unit: string
  quantity_available: number
  unit_price: number
  minimum_threshold: number
  last_updated: string
}

export default function InventoryPage() {
  const { user } = useAuth()
  const [restaurantId, setRestaurantId] = useState<string>('')
  const [items, setItems] = useState<InventoryItem[]>([])
  const [tab, setTab] = useState<'overview'|'batches'|'recipes'|'history'>('overview')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [q, setQ] = useState<string>('')
  const [category, setCategory] = useState<string>('')
  const [showForm, setShowForm] = useState<boolean>(false)
  const [form, setForm] = useState<Partial<InventoryItem>>({})
  const [summary, setSummary] = useState<any>(null)
  const [saveLoading, setSaveLoading] = useState<boolean>(false)

  // Recipes tab state
  const [dishes, setDishes] = useState<Array<{ id: string; name: string }>>([])
  const [selectedDishId, setSelectedDishId] = useState<string>('')
  const [recipeRows, setRecipeRows] = useState<Array<{ recipe_id?: string; ingredient_id: string; quantity_required: number }>>([])
  const [ingredients, setIngredients] = useState<Array<{ item_id: string; item_name: string; unit: string }>>([])
  const [recipeLoading, setRecipeLoading] = useState<boolean>(false)
  const [recipeError, setRecipeError] = useState<string>('')
  const [successMessage, setSuccessMessage] = useState<string>('')
  const [recipeViewMode, setRecipeViewMode] = useState<'single' | 'all'>('single')
  const [recipeBasePortion, setRecipeBasePortion] = useState<string>('Medium')
  const [dishPortions, setDishPortions] = useState<Array<{ label: string; multiplier: number }>>([])
  const [allRecipes, setAllRecipes] = useState<Array<{
    recipe_id: string
    dish_id: string
    ingredient_id: string
    quantity_required: number
    base_portion_size?: string
    menu_items: { name: string }
    inventory_items: { item_name: string, unit: string }
  }>>([])
  const [showSetupGuide, setShowSetupGuide] = useState(false)

  // Batch management state
  const [showBatchForm, setShowBatchForm] = useState(false)
  const [batchForm, setBatchForm] = useState<{
    item_id: string
    quantity_purchased: number
    purchase_price_per_unit: number
    purchase_date: string
    batch_number: string
    notes: string
  }>({
    item_id: '',
    quantity_purchased: 0,
    purchase_price_per_unit: 0,
    purchase_date: new Date().toISOString().split('T')[0], // Today's date
    batch_number: '',
    notes: ''
  })
  const [activeBatches, setActiveBatches] = useState<any[]>([])
  const [selectedItemForBatches, setSelectedItemForBatches] = useState<string>('')
  const [batchLoading, setBatchLoading] = useState(false)
  const [batchSaveLoading, setBatchSaveLoading] = useState(false)
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1)
  const [reportYear, setReportYear] = useState(new Date().getFullYear())
  const [useFIFO, setUseFIFO] = useState(false)
  const [showMonthlyReport, setShowMonthlyReport] = useState(false)

  // Inventory history state
  const [inventoryHistory, setInventoryHistory] = useState<Array<{
    id: string
    timestamp: string
    item_id: string
    item_name: string
    unit: string
    change_type: string
    quantity_changed: number
    unit_price: number
    value_changed: number
    order_id?: string
    order_unique_id?: string
    customer_name?: string
    dish_name?: string
    portion_size?: string
    quantity_ordered?: number
    reason: string
    source: string
  }>>([])
  const [historyLoading, setHistoryLoading] = useState<boolean>(false)
  const [historyDateRange, setHistoryDateRange] = useState<{from: string, to: string}>({
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days ago
    to: new Date().toISOString().split('T')[0] // today
  })
  const [historyItemFilter, setHistoryItemFilter] = useState<string>('')
  const [emailLoading, setEmailLoading] = useState<boolean>(false)
  const [emailMessage, setEmailMessage] = useState<string>('')
  
  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string>('')
  const [toastType, setToastType] = useState<'success' | 'error' | 'warning'>('success')

  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string
    return createClient(url, key)
  }, [])

  useEffect(() => {
    // Prefer context user if available
    if (user?.restaurantId) {
      setRestaurantId(user.restaurantId)
      return
    }
    // Fallback to restaurant_session in localStorage
    try {
      const sessionRaw = localStorage.getItem('restaurant_session')
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw)
        if (session?.restaurantId) {
          setRestaurantId(session.restaurantId)
          return
        }
      }
    } catch {}
    // Final fallback (legacy key)
    const rid = localStorage.getItem('restaurant_id') || ''
    setRestaurantId(rid)
  }, [user?.restaurantId])

  useEffect(() => {
    if (!restaurantId) return
    fetchItems(); fetchSummary()
    // Realtime updates
    const channel = supabase
      .channel('inventory-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_items', filter: `restaurant_id=eq.${restaurantId}` }, fetchItems)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_logs', filter: `restaurant_id=eq.${restaurantId}` }, () => { fetchItems(); fetchSummary() })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, q, category])

  async function fetchItems() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ restaurant_id: restaurantId })
      if (q) params.set('q', q)
      if (category) params.set('category', category)
      const res = await fetch(`/api/inventory?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load inventory')
      setItems(data.items || [])
    } catch (e: any) {
      setError(e?.message || 'Failed to load inventory')
    } finally {
      setLoading(false)
    }
  }

  async function fetchSummary() {
    try {
      const params = new URLSearchParams({ restaurant_id: restaurantId })
      const res = await fetch(`/api/inventory/summary?${params.toString()}`)
      const data = await res.json()
      if (res.ok) setSummary(data.summary)
    } catch {}
  }

  // Load dishes and ingredients for recipes tab
  async function fetchDishes() {
    if (!restaurantId) return
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name')
        .eq('restaurant_id', restaurantId)
        .order('name')
      if (!error && data) setDishes(data as any)
    } catch {}
  }

  async function fetchIngredients() {
    try {
      const params = new URLSearchParams({ restaurant_id: restaurantId })
      const res = await fetch(`/api/inventory?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        const mapped = (data.items || []).map((i: any) => ({ item_id: i.item_id, item_name: i.item_name, unit: i.unit }))
        setIngredients(mapped)
      }
    } catch {}
  }

  async function fetchRecipeForDish(dishId: string) {
    if (!dishId) { 
      setRecipeRows([])
      setRecipeBasePortion('Medium')
      setDishPortions([])
      return 
    }
    setRecipeLoading(true)
    setRecipeError('')
    try {
      // Fetch recipe
      const params = new URLSearchParams({ menu_item_id: dishId })
      const res = await fetch(`/api/recipes?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        const recipes = data.recipe || []
        setRecipeRows(recipes.map((r: any) => ({ 
          recipe_id: r.recipe_id, 
          ingredient_id: r.ingredient_id, 
          quantity_required: Number(r.quantity_required) 
        })))
        // Set base portion from first recipe item
        if (recipes.length > 0 && recipes[0].base_portion_size) {
          setRecipeBasePortion(recipes[0].base_portion_size)
        } else {
          setRecipeBasePortion('Medium')
        }
      } else {
        setRecipeError(data.error || 'Failed to load recipe')
      }

      // Fetch dish's available portions from quantity_options
      const { data: quantityOptions, error: optionsError } = await supabase
        .from('quantity_options')
        .select('label, portion_sizes(label, multiplier)')
        .eq('menu_item_id', dishId)
        .order('sort_order')

      if (!optionsError && quantityOptions && quantityOptions.length > 0) {
        // Map to get unique portion labels
        const portions = quantityOptions.map((opt: any) => ({
          label: opt.label,
          multiplier: opt.portion_sizes?.multiplier || 1.0
        }))
        setDishPortions(portions)
      } else {
        // If no quantity options, default to all portions
        setDishPortions([
          { label: 'Small', multiplier: 0.6 },
          { label: 'Medium', multiplier: 1.0 },
          { label: 'Large', multiplier: 1.4 },
          { label: 'XL', multiplier: 1.8 },
          { label: 'Family', multiplier: 2.5 }
        ])
      }
    } catch (e: any) {
      setRecipeError(e?.message || 'Failed to load recipe')
    } finally {
      setRecipeLoading(false)
    }
  }

  async function fetchAllRecipes() {
    if (!restaurantId) return
    setRecipeLoading(true)
    setRecipeError('')
    try {
      const params = new URLSearchParams({ 
        restaurant_id: restaurantId,
        all: 'true'
      })
      const res = await fetch(`/api/recipes?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setAllRecipes(data.recipes || [])
      } else {
        setRecipeError(data.error || 'Failed to load all recipes')
      }
    } catch (e: any) {
      setRecipeError(e?.message || 'Failed to load all recipes')
    } finally {
      setRecipeLoading(false)
    }
  }

  async function fetchInventoryHistory() {
    if (!restaurantId) return
    setHistoryLoading(true)
    try {
      const params = new URLSearchParams({
        restaurant_id: restaurantId,
        from_date: historyDateRange.from,
        to_date: historyDateRange.to,
        item_filter: historyItemFilter
      })
      const res = await fetch(`/api/inventory/history?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setInventoryHistory(data.history || [])
      } else {
        setError(data.error || 'Failed to load inventory history')
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load inventory history')
    } finally {
      setHistoryLoading(false)
    }
  }

  const checkLowStock = async () => {
    if (!restaurantId) return
    
    setEmailLoading(true)
    setEmailMessage('')
    
    try {
      const response = await fetch('/api/inventory/check-low-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurant_id: restaurantId })
      })
      
      const data = await response.json()
      
      if (data.success) {
        if (data.lowStockCount > 0) {
          setEmailMessage(`✅ Low stock notification sent! ${data.lowStockCount} items are running low.`)
        } else {
          setEmailMessage('✅ No low stock items found. All inventory levels are good!')
        }
      } else {
        setEmailMessage(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      setEmailMessage(`❌ Error checking low stock: ${error}`)
    } finally {
      setEmailLoading(false)
    }
  }

  const sendTestEmail = async () => {
    if (!restaurantId) return
    
    setEmailLoading(true)
    setEmailMessage('')
    
    try {
      const response = await fetch(`/api/test-email?restaurant_id=${restaurantId}`, {
        method: 'POST'
      })
      
      const data = await response.json()
      
      if (data.success) {
        setEmailMessage('✅ Test email sent successfully! Check your inbox.')
      } else {
        setEmailMessage(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      setEmailMessage(`❌ Error sending test email: ${error}`)
    } finally {
      setEmailLoading(false)
    }
  }

  const testStockLogging = async () => {
    if (!restaurantId || items.length === 0) {
      setEmailMessage('❌ No inventory items found to test with')
      return
    }
    
    setEmailLoading(true)
    setEmailMessage('')
    
    try {
      // Use the first inventory item for testing
      const testItem = items[0]
      
      // Make a small adjustment (+1) to test logging
      const response = await fetch(`/api/inventory/${testItem.item_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-role': 'owner'
        },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          quantity_change: 1,
          reason: 'Test stock logging functionality'
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setEmailMessage('✅ Stock logging test completed! Check History tab to see the entry.')
        fetchItems() // Refresh inventory
        if (tab === 'history') {
          fetchInventoryHistory() // Refresh history if on that tab
        }
      } else {
        setEmailMessage(`❌ Error: ${data.error}`)
      }
    } catch (error) {
      setEmailMessage(`❌ Error testing stock logging: ${error}`)
    } finally {
      setEmailLoading(false)
    }
  }





  // Helper function to show success message
  function showSuccess(message: string) {
    setSuccessMessage(message)
    setTimeout(() => setSuccessMessage(''), 3000)
  }

  // Helper function to show error message
  function showError(message: string) {
    setRecipeError(message)
    setTimeout(() => setRecipeError(''), 5000)
  }

  // Helper function to show toast notifications
  function showToast(message: string, type: 'success' | 'error' | 'warning' = 'success') {
    setToastMessage(message)
    setToastType(type)
    setTimeout(() => setToastMessage(''), 4000)
  }

  // Helper function to convert number to ordinal (1st, 2nd, 3rd, etc.)
  function getOrdinal(n: number): string {
    const s = ['th', 'st', 'nd', 'rd']
    const v = n % 100
    return n + (s[(v - 20) % 10] || s[v] || s[0])
  }

  // Get dishes that have recipes (for All Recipes mode)
  const dishesWithRecipes = useMemo(() => {
    if (recipeViewMode !== 'all') return dishes
    
    // Get unique dish IDs from allRecipes
    const dishIdsWithRecipes = new Set(allRecipes.map(r => r.dish_id))
    
    // Filter dishes to only include those with recipes
    return dishes.filter(dish => dishIdsWithRecipes.has(dish.id))
  }, [dishes, allRecipes, recipeViewMode])

  useEffect(() => {
    // Check if FIFO is enabled
    const fifoEnabled = process.env.NEXT_PUBLIC_USE_FIFO_INVENTORY === 'true'
    setUseFIFO(fifoEnabled)
  }, [])

  useEffect(() => {
    if (!restaurantId) return
    if (tab === 'recipes') { 
      fetchDishes(); 
      fetchIngredients()
      if (recipeViewMode === 'all') {
        fetchAllRecipes()
      }
    } else if (tab === 'history') {
      fetchInventoryHistory()
    } else if (tab === 'batches') {
      if (selectedItemForBatches) {
        fetchActiveBatches(selectedItemForBatches)
      }
    }
  }, [restaurantId, tab, recipeViewMode, historyDateRange, historyItemFilter, selectedItemForBatches])

  useEffect(() => { 
    if (recipeViewMode === 'single') {
      fetchRecipeForDish(selectedDishId) 
    }
  }, [selectedDishId, recipeViewMode])

  // Realtime subscriptions for inventory updates
  useEffect(() => {
    if (!restaurantId) return

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    // Subscribe to inventory_items changes
    const inventoryChannel = supabase
      .channel('inventory-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'inventory_items',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        (payload) => {
          // Refresh items when any change occurs
          fetchItems()
          fetchSummary()
        }
      )
      .subscribe()

    // Subscribe to stock_logs changes for history
    const historyChannel = supabase
      .channel('history-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'stock_logs',
          filter: `restaurant_id=eq.${restaurantId}`
        },
        (payload) => {
          // Refresh history when new logs are added
          if (tab === 'history') {
            fetchInventoryHistory()
          }
        }
      )
      .subscribe()

    // Cleanup subscriptions on unmount
    return () => {
      supabase.removeChannel(inventoryChannel)
      supabase.removeChannel(historyChannel)
    }
  }, [restaurantId, tab])

  function resetForm() {
    setForm({ item_id: '', item_name: '', category: '', unit: '', quantity_available: 0, unit_price: 0, minimum_threshold: 0 })
  }

  function resetBatchForm() {
    setBatchForm({
      item_id: '',
      quantity_purchased: 0,
      purchase_price_per_unit: 0,
      purchase_date: new Date().toISOString().split('T')[0], // Reset to today
      batch_number: '',
      notes: ''
    })
    setEditingBatchId(null)
  }

  async function fetchActiveBatches(itemId: string) {
    if (!itemId) return
    setBatchLoading(true)
    try {
      const res = await fetch(`/api/inventory/batch/active/${itemId}?restaurant_id=${restaurantId}`)
      const data = await res.json()
      if (res.ok) {
        setActiveBatches(data.batches || [])
      } else {
        setError(data.error || 'Failed to load batches')
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load batches')
    } finally {
      setBatchLoading(false)
    }
  }

  async function saveBatch() {
    if (!restaurantId || !batchForm.item_id || batchSaveLoading) return
    
    if (batchForm.quantity_purchased <= 0) {
      showToast('Quantity must be greater than 0', 'error')
      return
    }

    if (batchForm.purchase_price_per_unit < 0) {
      showToast('Price cannot be negative', 'error')
      return
    }

    setBatchSaveLoading(true)

    try {
      const isEditing = !!editingBatchId
      const url = isEditing ? `/api/inventory/batch/${editingBatchId}` : '/api/inventory/batch/purchase'
      const method = isEditing ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'x-role': 'owner'
        },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          item_id: batchForm.item_id,
          quantity_purchased: batchForm.quantity_purchased,
          purchase_price_per_unit: batchForm.purchase_price_per_unit,
          purchase_date: batchForm.purchase_date,
          batch_number: batchForm.batch_number,
          notes: batchForm.notes
        })
      })

      const data = await res.json()

      if (!res.ok) {
        showToast(data.error || `Failed to ${isEditing ? 'update' : 'add'} batch`, 'error')
        setBatchSaveLoading(false)
        return
      }

      setShowBatchForm(false)
      resetBatchForm()
      setEditingBatchId(null)
      fetchItems()
      if (selectedItemForBatches) {
        fetchActiveBatches(selectedItemForBatches)
      }
      showToast(`Stock batch ${isEditing ? 'updated' : 'added'} successfully!`, 'success')
    } catch (error) {
      showToast(`Failed to ${editingBatchId ? 'update' : 'add'} batch. Please try again.`, 'error')
    } finally {
      setBatchSaveLoading(false)
    }
  }

  async function editBatch(batch: any) {
    setBatchForm({
      item_id: batch.item_id,
      quantity_purchased: Number(batch.quantity_purchased),
      purchase_price_per_unit: Number(batch.purchase_price_per_unit),
      purchase_date: new Date(batch.purchase_date).toISOString().split('T')[0],
      batch_number: batch.batch_number || '',
      notes: batch.notes || ''
    })
    setEditingBatchId(batch.id)
    setShowBatchForm(true)
  }

  async function deleteBatch(batchId: string, batchNumber: string) {
    try {
      const res = await fetch(`/api/inventory/batch/${batchId}?restaurant_id=${restaurantId}`, {
        method: 'DELETE',
        headers: {
          'x-role': 'owner'
        }
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        showToast(data.error || 'Failed to delete batch', 'error')
        return
      }
      
      // Refresh batches and items
      fetchItems()
      if (selectedItemForBatches) {
        fetchActiveBatches(selectedItemForBatches)
      }
      
      showToast('Batch deleted successfully', 'success')
      
    } catch (error) {
      showToast('Failed to delete batch. Please try again.', 'error')
    }
  }

  function openMonthlyReport() {
    setShowMonthlyReport(true)
  }

  async function saveItem() {
    if (!restaurantId || saveLoading) return
    
    setSaveLoading(true)
    
    const payload = {
      restaurant_id: restaurantId,
      item_name: form.item_name,
      category: form.category,
      unit: form.unit,
      quantity_available: Number(form.quantity_available || 0),
      unit_price: Number(form.unit_price || 0),
      minimum_threshold: Number(form.minimum_threshold || 0)
    }

    // Determine if we're editing or creating
    const isEditing = !!form.item_id
    const url = isEditing ? `/api/inventory/${form.item_id}` : '/api/inventory'
    const method = isEditing ? 'PUT' : 'POST'

    try {
      const res = await fetch(url, { 
        method, 
        headers: { 
          'Content-Type': 'application/json',
          'x-role': 'owner'
        }, 
        body: JSON.stringify(payload) 
      })
      
      const data = await res.json()
      
      if (!res.ok) { 
        showToast(data.error || 'Failed to save item', 'error')
        setSaveLoading(false)
        return 
      }
      
      const newItemId = data.item.item_id
      
      // If creating a new item with FIFO enabled and has initial quantity, create first batch
      if (!isEditing && useFIFO && Number(form.quantity_available || 0) > 0 && Number(form.unit_price || 0) > 0) {
        try {
          const batchRes = await fetch('/api/inventory/batch/purchase', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'x-role': 'owner'
            },
            body: JSON.stringify({
              restaurant_id: restaurantId,
              item_id: newItemId,
              quantity_purchased: Number(form.quantity_available),
              purchase_price_per_unit: Number(form.unit_price),
              purchase_date: new Date().toISOString().split('T')[0],
              batch_number: 'INITIAL',
              notes: 'Initial stock entry'
            })
          })
          
          if (!batchRes.ok) {
            console.error('Failed to create initial batch')
          } else {
            // Automatically select the newly created item and fetch its batches
            setSelectedItemForBatches(newItemId)
            // Fetch batches after a short delay to ensure database has updated
            setTimeout(() => {
              fetchActiveBatches(newItemId)
            }, 500)
          }
        } catch (batchError) {
          console.error('Error creating initial batch:', batchError)
        }
      }
      
      setShowForm(false)
      resetForm()
      fetchItems()
      
      // Show success message
      showToast(isEditing ? 'Item updated successfully' : 'Item created successfully', 'success')
      
    } catch (error) {
      showToast('Failed to save item. Please try again.', 'error')
    } finally {
      setSaveLoading(false)
    }
  }

  // Predefined categories for dropdown
  const predefinedCategories = [
    'Vegetables',
    'Fruits', 
    'Meat & Poultry',
    'Seafood',
    'Dairy & Eggs',
    'Grains & Cereals',
    'Spices & Herbs',
    'Oils & Fats',
    'Beverages',
    'Condiments & Sauces',
    'Baking Ingredients',
    'Frozen Items',
    'Canned Goods',
    'Snacks',
    'Packaging Materials',
    'Cleaning Supplies',
    'Other'
  ]

  const categories = useMemo(() => {
    const set = new Set<string>()
    items.forEach(i => set.add(i.category))
    return Array.from(set)
  }, [items])

  function statusColor(it: InventoryItem) {
    if (Number(it.quantity_available) <= 0) return 'text-red-600'
    if (Number(it.quantity_available) <= Number(it.minimum_threshold)) return 'text-yellow-600'
    return 'text-green-600'
  }

  function statusIcon(it: InventoryItem) {
    if (Number(it.quantity_available) <= 0) return <XCircle className="w-5 h-5" />
    if (Number(it.quantity_available) <= Number(it.minimum_threshold)) return <AlertTriangle className="w-5 h-5" />
    return <CheckCircle2 className="w-5 h-5" />
  }

  async function exportCSV() {
    const rows = [
      ['Item Name', 'Category', 'Unit', 'Quantity', 'Rate (₹)', 'Value (₹)', 'Threshold', 'Last Updated'],
      ...items.map(i => [
        i.item_name, 
        i.category, 
        i.unit, 
        String(i.quantity_available), 
        String(Number(i.unit_price || 0).toFixed(2)),
        String((Number(i.quantity_available) * Number(i.unit_price || 0)).toFixed(2)),
        String(i.minimum_threshold), 
        i.last_updated
      ])
    ]
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'inventory.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function editItem(item: InventoryItem) {
    setForm({
      item_id: item.item_id,
      item_name: item.item_name,
      category: item.category,
      unit: item.unit,
      quantity_available: item.quantity_available,
      unit_price: item.unit_price || 0,
      minimum_threshold: item.minimum_threshold
    })
    setShowForm(true)
  }

  async function deleteItem(itemId: string, itemName: string) {
    if (deleteLoading) return
    
    setDeleteLoading(true)
    
    try {
      const res = await fetch(`/api/inventory/${itemId}?restaurant_id=${restaurantId}`, {
        method: 'DELETE',
        headers: {
          'x-role': 'owner'
        }
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        showToast(data.error || 'Failed to delete item', 'error')
        setDeleteLoading(false)
        return
      }
      
      // Clear selection if the deleted item was selected
      if (selectedItemForBatches === itemId) {
        setSelectedItemForBatches('')
        setActiveBatches([])
      }
      
      // Refresh the items list
      fetchItems()
      
      // Show success message
      showToast(`"${itemName}" deleted successfully`, 'success')
      
    } catch (error) {
      showToast('Failed to delete item. Please try again.', 'error')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="space-y-4 p-2 sm:p-0">
      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in max-w-md ${
          toastType === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
          toastType === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
          'bg-yellow-50 border border-yellow-200 text-yellow-800'
        }`}>
          {toastType === 'success' && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
          {toastType === 'error' && <XCircle className="w-5 h-5 flex-shrink-0" />}
          {toastType === 'warning' && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
          <span className="flex-1">{toastMessage}</span>
          <button onClick={() => setToastMessage('')} className="p-1 hover:bg-black/5 rounded">
            ✕
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-semibold">Inventory Management</h1>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button onClick={sendTestEmail} disabled={emailLoading} className="px-2 sm:px-3 py-2 bg-blue-500 text-white rounded-lg flex items-center gap-1 sm:gap-2 disabled:opacity-50 text-sm"><RefreshCw className={`w-4 h-4 ${emailLoading ? 'animate-spin' : ''}`}/> <span className="hidden sm:inline">Test Email</span><span className="sm:hidden">Test</span></button>
          <button onClick={() => { fetchItems(); fetchSummary() }} className="px-2 sm:px-3 py-2 border rounded-lg flex items-center gap-1 sm:gap-2 text-sm"><RefreshCw className="w-4 h-4"/> <span className="hidden sm:inline">Refresh</span></button>
        </div>
      </div>

      {/* Email notification messages */}
      {emailMessage && (
        <div className={`p-3 rounded-lg ${emailMessage.includes('✅') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
          {emailMessage}
        </div>
      )}

      <div className="flex gap-2 border-b overflow-x-auto">
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='overview'?'border-b-2 border-black':''}`} onClick={()=>setTab('overview')}>Overview</button>
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='batches'?'border-b-2 border-black':''}`} onClick={()=>setTab('batches')}>
          Inventory {useFIFO && <span className="ml-1 px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded">FIFO</span>}
        </button>
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='recipes'?'border-b-2 border-black':''}`} onClick={()=>setTab('recipes')}>Recipes</button>
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='history'?'border-b-2 border-black':''}`} onClick={()=>setTab('history')}>History</button>
      </div>



      {(tab==='recipes' || tab==='history') && (
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <div className="flex items-center gap-2 border rounded-lg px-3 py-2 min-w-0">
          <Filter className="w-4 h-4 text-gray-500 flex-shrink-0"/>
          <select value={category} onChange={e => setCategory(e.target.value)} className="outline-none min-w-0 flex-1">
            <option value="">All categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <input value={q} onChange={e => setQ(e.target.value)} className="border rounded-lg px-3 py-2 flex-1 min-w-0" placeholder="Search items..." />
      </div>
      )}

      {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg">{error}</div>}

      {tab==='overview' && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 sm:p-4 bg-white rounded-xl border"><div className="text-xs text-gray-500">Total SKUs</div><div className="text-xl sm:text-2xl font-semibold">{summary?.total_skus ?? '-'}</div></div>
        <div className="p-3 sm:p-4 bg-white rounded-xl border"><div className="text-xs text-gray-500">Inventory Value</div><div className="text-xl sm:text-2xl font-semibold">₹{summary?.total_value ?? '-'}</div></div>
        <div className="p-3 sm:p-4 bg-white rounded-xl border"><div className="text-xs text-gray-500">Low Stock</div><div className="text-xl sm:text-2xl font-semibold">{summary?.low_stock_count ?? '-'}</div></div>
        <div className="p-3 sm:p-4 bg-white rounded-xl border"><div className="text-xs text-gray-500">Out of Stock</div><div className="text-xl sm:text-2xl font-semibold">{summary?.out_of_stock_count ?? '-'}</div></div>
      </div>
      )}

      {tab==='batches' && (
        <div className="space-y-4">
          {/* Item Selector and Actions */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex-1">
              <label className="block text-xs text-gray-600 mb-1">Select Item to Manage</label>
              <select 
                className="border rounded-lg px-3 py-2 w-full text-sm" 
                value={selectedItemForBatches} 
                onChange={e => setSelectedItemForBatches(e.target.value)}
              >
                <option value="">-- Choose an item --</option>
                {items.map(item => (
                  <option key={item.item_id} value={item.item_id}>
                    {item.item_name} - {item.quantity_available} {item.unit} ({item.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  resetForm()
                  setShowForm(true)
                }}
                className="px-3 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2 text-sm hover:bg-green-700"
              >
                <Plus className="w-4 h-4" />
                New Item
              </button>
              <button
                onClick={() => {
                  if (!selectedItemForBatches) {
                    showToast('Please select an item first', 'warning')
                    return
                  }
                  const selectedItem = items.find(i => i.item_id === selectedItemForBatches)
                  if (selectedItem) {
                    deleteItem(selectedItem.item_id, selectedItem.item_name)
                  }
                }}
                disabled={!selectedItemForBatches || deleteLoading}
                className="px-3 py-2 border border-red-300 text-red-600 rounded-lg flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-50"
              >
                {deleteLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Delete Item
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  if (!selectedItemForBatches) {
                    showToast('Please select an item first', 'warning')
                    return
                  }
                  setBatchForm(f => ({ ...f, item_id: selectedItemForBatches }))
                  setShowBatchForm(true)
                }}
                disabled={!selectedItemForBatches}
                className="px-3 py-2 bg-black text-white rounded-lg flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                Add Purchase
              </button>
              <button
                onClick={() => selectedItemForBatches && fetchActiveBatches(selectedItemForBatches)}
                disabled={!selectedItemForBatches || batchLoading}
                className="px-3 py-2 border rounded-lg flex items-center gap-2 text-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${batchLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Active Batches Display */}
          {selectedItemForBatches && (
            <div className="bg-white rounded-xl border">
              <div className="p-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold">Active Batches (FIFO Order)</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Oldest batches are consumed first automatically
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select 
                    value={reportMonth} 
                    onChange={(e) => setReportMonth(Number(e.target.value))}
                    className="border rounded px-2 py-1.5 text-sm"
                  >
                    <option value="1">January</option>
                    <option value="2">February</option>
                    <option value="3">March</option>
                    <option value="4">April</option>
                    <option value="5">May</option>
                    <option value="6">June</option>
                    <option value="7">July</option>
                    <option value="8">August</option>
                    <option value="9">September</option>
                    <option value="10">October</option>
                    <option value="11">November</option>
                    <option value="12">December</option>
                  </select>
                  <select 
                    value={reportYear} 
                    onChange={(e) => setReportYear(Number(e.target.value))}
                    className="border rounded px-2 py-1.5 text-sm"
                  >
                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <button
                    onClick={openMonthlyReport}
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm flex items-center gap-2 hover:bg-green-700 transition whitespace-nowrap"
                  >
                    <BarChart3 className="w-4 h-4" />
                    Monthly Report
                  </button>
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="block sm:hidden">
                {batchLoading ? (
                  <div className="p-6 text-center">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                    Loading batches...
                  </div>
                ) : activeBatches.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No active batches found. Add a purchase to get started.
                  </div>
                ) : (
                  <div className="divide-y">
                    {activeBatches.map((batch, idx) => {
                      const isExhausted = Number(batch.quantity_remaining) === 0
                      return (
                      <div key={batch.id} className={`p-4 space-y-3 ${isExhausted ? 'bg-gray-50 opacity-75' : ''}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 text-xs rounded-full font-medium ${isExhausted ? 'bg-gray-200 text-gray-600' : 'bg-blue-100 text-blue-800'}`}>
                                {getOrdinal(idx + 1)} Batch
                              </span>
                              {isExhausted && (
                                <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full font-medium">
                                  Empty
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {new Date(batch.purchase_date).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => editBatch(batch)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              title="Edit batch"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteBatch(batch.id, batch.batch_number || getOrdinal(idx + 1))}
                              className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                              title="Delete batch"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Remaining:</span>
                            <span className={`ml-1 font-medium ${isExhausted ? 'text-red-600' : 'text-green-600'}`}>
                              {Number(batch.quantity_remaining).toFixed(2)} {items.find(i => i.item_id === selectedItemForBatches)?.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Price:</span>
                            <span className="ml-1">₹{Number(batch.purchase_price_per_unit).toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Purchased:</span>
                            <span className="ml-1">{Number(batch.quantity_purchased).toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Value:</span>
                            <span className="ml-1 font-medium">
                              ₹{(Number(batch.quantity_remaining) * Number(batch.purchase_price_per_unit)).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Desktop Table View */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-4 py-3">FIFO Order</th>
                      <th className="px-4 py-3">Purchase Date</th>
                      <th className="px-4 py-3">Batch #</th>
                      <th className="px-4 py-3">Quantity Purchased</th>
                      <th className="px-4 py-3">Remaining</th>
                      <th className="px-4 py-3">Price/Unit</th>
                      <th className="px-4 py-3">Batch Value</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchLoading ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-6 text-center">
                          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                          Loading batches...
                        </td>
                      </tr>
                    ) : activeBatches.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                          No active batches found. Add a purchase to get started.
                        </td>
                      </tr>
                    ) : (
                      activeBatches.map((batch, idx) => (
                        <tr key={batch.id} className="border-t hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                              {getOrdinal(idx + 1)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {new Date(batch.purchase_date).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {batch.batch_number || '-'}
                          </td>
                          <td className="px-4 py-3">
                            {Number(batch.quantity_purchased).toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-medium text-green-600">
                              {Number(batch.quantity_remaining).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            ₹{Number(batch.purchase_price_per_unit).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            ₹{(Number(batch.quantity_remaining) * Number(batch.purchase_price_per_unit)).toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => editBatch(batch)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Edit batch"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => deleteBatch(batch.id, batch.batch_number || getOrdinal(idx + 1))}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete batch"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Batch Summary */}
              {activeBatches.length > 0 && (
                <div className="p-4 border-t bg-gray-50">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Total Batches</div>
                      <div className="text-lg font-semibold">{activeBatches.length}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Total Stock</div>
                      <div className="text-lg font-semibold text-green-600">
                        {activeBatches.reduce((sum, b) => sum + Number(b.quantity_remaining), 0).toFixed(2)} {items.find(i => i.item_id === selectedItemForBatches)?.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Total Value</div>
                      <div className="text-lg font-semibold text-blue-600">
                        ₹{activeBatches.reduce((sum, b) => sum + (Number(b.quantity_remaining) * Number(b.purchase_price_per_unit)), 0).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Weighted Avg Cost</div>
                      <div className="text-lg font-semibold text-purple-600">
                        ₹{(() => {
                          const totalValue = activeBatches.reduce((sum, b) => sum + (Number(b.quantity_remaining) * Number(b.purchase_price_per_unit)), 0)
                          const totalQty = activeBatches.reduce((sum, b) => sum + Number(b.quantity_remaining), 0)
                          return totalQty > 0 ? (totalValue / totalQty).toFixed(2) : '0.00'
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}


        </div>
      )}

      {tab==='recipes' && (
        <div className="space-y-3">
          {/* View Mode Toggle */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">View Mode:</label>
              <div className="flex border rounded-lg">
                <button
                  className={`px-2 sm:px-3 py-2 text-sm rounded-l-lg ${
                    recipeViewMode === 'single' 
                      ? 'bg-black text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => {
                    setRecipeViewMode('single')
                    setSelectedDishId('')
                  }}
                >
                  Single Dish
                </button>
                <button
                  className={`px-2 sm:px-3 py-2 text-sm rounded-r-lg ${
                    recipeViewMode === 'all' 
                      ? 'bg-black text-white' 
                      : 'bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => {
                    setRecipeViewMode('all')
                    setSelectedDishId('')
                  }}
                >
                  All Recipes
                </button>
              </div>
            </div>
            <button 
              className="px-2 sm:px-3 py-2 border rounded-lg flex items-center gap-2 disabled:opacity-50 text-sm" 
              onClick={() => recipeViewMode === 'single' ? fetchRecipeForDish(selectedDishId) : fetchAllRecipes()}
              disabled={recipeLoading || (recipeViewMode === 'single' && !selectedDishId)}
            >
              <RefreshCw className={`w-4 h-4 ${recipeLoading ? 'animate-spin' : ''}`} />
              {recipeLoading ? 'Loading...' : 'Reload'}
            </button>
          </div>

          {/* Single Dish View */}
          {recipeViewMode === 'single' && (
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="flex-1">
              <label className="block text-xs text-gray-600 mb-1">Select Dish</label>
              <select className="border rounded-lg px-3 py-2 w-full text-sm" value={selectedDishId} onChange={e=> setSelectedDishId(e.target.value)}>
                <option value="">-- Choose a dish --</option>
                {dishes.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          )}

          {/* Success and Error Messages */}
          {successMessage && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {successMessage}
            </div>
          )}
          {recipeError && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              {recipeError}
          </div>
          )}

          {/* Single Dish View */}
          {recipeViewMode === 'single' && (
            <>
          {selectedDishId ? (
            <>
              {/* Base Portion Selector */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  📏 This recipe is for which portion size?
                  {/* Debug info */}
                  <span className="ml-2 text-xs text-gray-500">
                    (Found {dishPortions.length} portions)
                  </span>
                </label>
                <select 
                  className="border rounded-lg px-3 py-2 w-full sm:w-64 text-sm bg-white"
                  value={recipeBasePortion}
                  onChange={(e) => setRecipeBasePortion(e.target.value)}
                >
                  {dishPortions.length > 0 ? (
                    dishPortions.map((portion) => (
                      <option key={portion.label} value={portion.label}>
                        {portion.label} ({portion.multiplier}x)
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Small">Small (0.6x)</option>
                      <option value="Medium">Medium (1.0x) - Standard</option>
                      <option value="Large">Large (1.4x)</option>
                      <option value="XL">Extra Large (1.8x)</option>
                      <option value="Family">Family (2.5x)</option>
                    </>
                  )}
                </select>
                <p className="text-xs text-gray-600 mt-2">
                  💡 Enter ingredient quantities for <strong>{recipeBasePortion}</strong> portion. 
                  {dishPortions.length > 0 && (
                    <span className="block mt-1 text-blue-600">
                      This dish has {dishPortions.length} portion{dishPortions.length > 1 ? 's' : ''}: {dishPortions.map(p => p.label).join(', ')}
                    </span>
                  )}
                </p>
              </div>

              <div className="bg-white rounded-xl border">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-2 sm:px-4 py-3">Ingredient</th>
                      <th className="px-2 sm:px-4 py-3">Qty Required</th>
                      <th className="px-2 sm:px-4 py-3">Unit</th>
                      <th className="px-2 sm:px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                <tbody>
                  {recipeRows.length === 0 && (
                    <tr><td className="px-2 sm:px-4 py-6" colSpan={4}>No ingredients mapped yet</td></tr>
                  )}
                  {recipeRows.map((r, idx) => {
                    const ing = ingredients.find(i => i.item_id === r.ingredient_id)
                    return (
                      <tr key={(r.recipe_id||'new')+idx} className="border-t">
                        <td className="px-2 sm:px-4 py-3">
                          <select className="border rounded-lg px-2 py-1 w-full min-w-0 text-sm" value={r.ingredient_id} onChange={e=> setRecipeRows(rows => rows.map((row, i)=> i===idx? { ...row, ingredient_id: e.target.value }: row))}>
                            <option value="">-- Select ingredient --</option>
                            {ingredients.map(i => <option key={i.item_id} value={i.item_id}>{i.item_name}</option>)}
                          </select>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <input type="number" className="border rounded-lg px-2 py-1 w-full sm:w-28 text-sm" value={r.quantity_required} onChange={e=> setRecipeRows(rows => rows.map((row, i)=> i===idx? { ...row, quantity_required: Number(e.target.value) }: row))} />
                        </td>
                        <td className="px-2 sm:px-4 py-3 text-gray-500 text-sm">{ing?.unit || '-'}</td>
                        <td className="px-2 sm:px-4 py-3">
                              <div className="flex flex-col sm:flex-row gap-1">
                                <button 
                                  className="px-2 py-1 border rounded disabled:opacity-50 text-xs sm:text-sm" 
                                  onClick={async () => {
                                    if (!r.ingredient_id || !r.quantity_required) {
                                      showError('Please select an ingredient and enter quantity')
                                      return
                                    }
                                    try {
                                      const res = await fetch('/api/recipes', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'x-role': 'owner' },
                                body: JSON.stringify({
                                  id: r.recipe_id,
                                  restaurant_id: restaurantId,
                                  menu_item_id: selectedDishId,
                                  ingredient_item_id: r.ingredient_id,
                                  quantity_required: r.quantity_required,
                                  base_portion_size: recipeBasePortion
                                })
                              })
                                      const data = await res.json()
                                      if (res.ok) {
                                        showSuccess('Recipe saved successfully!')
                              await fetchRecipeForDish(selectedDishId)
                                      } else {
                                        showError(data.error || 'Failed to save recipe')
                                      }
                                    } catch (e: any) {
                                      showError(e?.message || 'Failed to save recipe')
                                    }
                                  }}
                                  disabled={recipeLoading}
                                >
                                  Save
                                </button>
                                <button 
                                  className="px-2 py-1 border rounded disabled:opacity-50 text-xs sm:text-sm text-red-600" 
                                  onClick={async () => {
                                    if (!r.recipe_id) {
                                      showError('No recipe to delete')
                                      return
                                    }
                                    try {
                                      const res = await fetch(`/api/recipes?id=${encodeURIComponent(r.recipe_id)}`, { 
                                        method: 'DELETE', 
                                        headers: { 'x-role': 'owner' } 
                                      })
                                      const data = await res.json()
                                      if (res.ok) {
                                        showSuccess('Recipe deleted successfully!')
                              await fetchRecipeForDish(selectedDishId)
                                      } else {
                                        showError(data.error || 'Failed to delete recipe')
                                      }
                                    } catch (e: any) {
                                      showError(e?.message || 'Failed to delete recipe')
                                    }
                                  }}
                                  disabled={recipeLoading}
                                >
                                  Delete
                                </button>
                              </div>
                        </td>
                      </tr>
                    )
                  })}
                  </tbody>
                </table>
              </div>
            </div>
            </>
          ) : (
            <div className="p-4 text-gray-600">Choose a dish to manage its recipe.</div>
          )}
            </>
          )}

          {/* All Recipes View */}
          {recipeViewMode === 'all' && !selectedDishId && (
            <div className="bg-white rounded-xl border">
              <div className="p-4 border-b">
                <h3 className="font-semibold">Dishes with Recipes</h3>
                <p className="text-sm text-gray-500 mt-1">Click on any dish to view its recipe ingredients (read-only)</p>
              </div>
              <div className="divide-y">
                {dishesWithRecipes.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No recipes found. Add recipes in Single Dish mode first.
                  </div>
                ) : (
                  dishesWithRecipes.map(dish => {
                    // Get base portion for this dish from allRecipes
                    const dishRecipes = allRecipes.filter(r => r.dish_id === dish.id)
                    const basePortion = dishRecipes[0]?.base_portion_size || 'Medium'
                    
                    return (
                    <div key={dish.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{dish.name}</h4>
                        <p className="text-xs text-gray-500 mt-1">
                          📏 Recipe for: <span className="font-medium text-blue-600">{basePortion}</span> portion
                        </p>
                      </div>
                      <button
                        onClick={() => { setSelectedDishId(dish.id); fetchRecipeForDish(dish.id); }}
                        className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800 transition-colors flex items-center gap-2"
                      >
                        <BookOpen className="w-4 h-4" />
                        View Recipe
                      </button>
                    </div>
                    )
                  })
                )}
              </div>
            </div>
          )}

          {/* All Recipes View - Selected Dish Recipe (Read-only) */}
          {recipeViewMode === 'all' && selectedDishId && (
            <div className="bg-white rounded-xl border">
              {/* Back Button and Dish Name */}
              <div className="p-4 border-b space-y-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedDishId('')}
                    className="px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Dishes
                  </button>
                  <h3 className="text-lg font-semibold">
                    Recipe for: {dishes.find(d => d.id === selectedDishId)?.name}
                  </h3>
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    Read-only
                  </span>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg px-3 py-2 flex items-center gap-2">
                  <span className="text-sm text-gray-700">
                    📏 This recipe is designed for:
                  </span>
                  <span className="px-2 py-1 bg-purple-600 text-white text-sm font-medium rounded">
                    {recipeBasePortion}
                  </span>
                  <span className="text-xs text-gray-600">
                    portion (quantities shown below are for {recipeBasePortion})
                  </span>
                </div>
              </div>

              {/* Recipe Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="px-2 sm:px-4 py-3">Ingredient</th>
                      <th className="px-2 sm:px-4 py-3">Qty Required</th>
                      <th className="px-2 sm:px-4 py-3">Unit</th>
                      <th className="px-2 sm:px-4 py-3">Available Stock</th>
                      <th className="px-2 sm:px-4 py-3">Unit Price</th>
                      <th className="px-2 sm:px-4 py-3">Cost per Dish</th>
                      <th className="px-2 sm:px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recipeRows.length === 0 && (
                      <tr><td className="px-2 sm:px-4 py-6" colSpan={7}>No ingredients mapped yet</td></tr>
                    )}
                    {recipeRows.map((r, idx) => {
                      const ing = ingredients.find(i => i.item_id === r.ingredient_id)
                      const inventoryItem = items.find(item => item.item_id === r.ingredient_id)
                      const availableStock = inventoryItem?.quantity_available || 0
                      const unitPrice = inventoryItem?.unit_price || 0
                      const costPerDish = r.quantity_required * unitPrice
                      const canMake = availableStock >= r.quantity_required
                      const possiblePortions = r.quantity_required > 0 ? Math.floor(availableStock / r.quantity_required) : 0
                      
                      return (
                        <tr key={(r.recipe_id||'new')+idx} className="border-t">
                          <td className="px-2 sm:px-4 py-3 font-medium">{ing?.item_name || '-'}</td>
                          <td className="px-2 sm:px-4 py-3">{r.quantity_required}</td>
                          <td className="px-2 sm:px-4 py-3 text-gray-500">{ing?.unit || '-'}</td>
                          <td className="px-2 sm:px-4 py-3">
                            <span className={availableStock <= 0 ? 'text-red-600 font-medium' : availableStock < r.quantity_required ? 'text-orange-600 font-medium' : 'text-green-600'}>
                              {availableStock} {ing?.unit || ''}
                            </span>
                          </td>
                          <td className="px-2 sm:px-4 py-3">
                            {unitPrice > 0 ? `₹${unitPrice.toFixed(2)}` : '-'}
                          </td>
                          <td className="px-2 sm:px-4 py-3 font-medium text-green-600">
                            {unitPrice > 0 ? `₹${costPerDish.toFixed(2)}` : '-'}
                          </td>
                          <td className="px-2 sm:px-4 py-3">
                            {canMake ? (
                              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full flex items-center gap-1 w-fit">
                                <CheckCircle2 className="w-3 h-3" />
                                Can make {possiblePortions}x
                              </span>
                            ) : availableStock > 0 ? (
                              <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full flex items-center gap-1 w-fit">
                                <AlertTriangle className="w-3 h-3" />
                                Low stock
                              </span>
                            ) : (
                              <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full flex items-center gap-1 w-fit">
                                <XCircle className="w-3 h-3" />
                                Out of stock
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Recipe Summary */}
              {recipeRows.length > 0 && (
                <div className="p-4 border-t bg-gray-50">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Total Ingredients</div>
                      <div className="text-lg font-semibold">{recipeRows.length}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Total Cost per Dish</div>
                      <div className="text-lg font-semibold text-green-600">
                        ₹{recipeRows.reduce((sum, r) => {
                          const inventoryItem = items.find(item => item.item_id === r.ingredient_id)
                          const unitPrice = inventoryItem?.unit_price || 0
                          return sum + (r.quantity_required * unitPrice)
                        }, 0).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Max Portions Available</div>
                      <div className="text-lg font-semibold text-blue-600">
                        {Math.min(...recipeRows.map(r => {
                          const inventoryItem = items.find(item => item.item_id === r.ingredient_id)
                          const availableStock = inventoryItem?.quantity_available || 0
                          return r.quantity_required > 0 ? Math.floor(availableStock / r.quantity_required) : 0
                        }))}x
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action buttons for single dish view only */}
          {recipeViewMode === 'single' && (
            <>
          <div className="flex flex-col sm:flex-row gap-2">
            <button className="px-3 py-2 border rounded-lg text-sm" onClick={()=> setRecipeRows(rows => [...rows, { ingredient_id: '', quantity_required: 1 }])}>Add Ingredient</button>
            {selectedDishId && (
              <button 
                className="px-3 py-2 bg-black text-white rounded-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm" 
                onClick={async () => {
                  setRecipeLoading(true)
                  try {
                    let savedCount = 0
                    let errorCount = 0
                    
            for (const r of recipeRows) {
              if (!r.ingredient_id || !r.quantity_required) continue
                      
                      try {
                        const res = await fetch('/api/recipes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-role': 'owner' },
                body: JSON.stringify({
                  id: r.recipe_id,
                  restaurant_id: restaurantId,
                  menu_item_id: selectedDishId,
                  ingredient_item_id: r.ingredient_id,
                  quantity_required: r.quantity_required,
                  base_portion_size: recipeBasePortion
                })
              })
                        
                        if (res.ok) {
                          savedCount++
                        } else {
                          errorCount++
                        }
                      } catch (e) {
                        errorCount++
                      }
                    }
                    
                    if (savedCount > 0) {
                      showSuccess(`Successfully saved ${savedCount} recipe${savedCount > 1 ? 's' : ''}!`)
                    }
                    if (errorCount > 0) {
                      showError(`Failed to save ${errorCount} recipe${errorCount > 1 ? 's' : ''}`)
                    }
                    
            await fetchRecipeForDish(selectedDishId)
                  } catch (e: any) {
                    showError(e?.message || 'Failed to save recipes')
                  } finally {
                    setRecipeLoading(false)
                  }
                }}
                disabled={recipeLoading}
              >
                {recipeLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save All'
                )}
              </button>
            )}
          </div>
            </>
          )}
        </div>
      )}

      {/* Inventory History Tab */}
      {tab === 'history' && (
        <div className="space-y-4">
          {/* History Filters */}
          <div className="bg-white rounded-xl border p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-end">
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium mb-2">Date Range</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="date"
                    value={historyDateRange.from}
                    onChange={(e) => setHistoryDateRange(prev => ({ ...prev, from: e.target.value }))}
                    className="border rounded-lg px-3 py-2 flex-1 text-sm"
                  />
                  <span className="flex items-center justify-center text-gray-500 text-sm">to</span>
                  <input
                    type="date"
                    value={historyDateRange.to}
                    onChange={(e) => setHistoryDateRange(prev => ({ ...prev, to: e.target.value }))}
                    className="border rounded-lg px-3 py-2 flex-1 text-sm"
                  />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium mb-2">Filter by Item</label>
                <input
                  type="text"
                  value={historyItemFilter}
                  onChange={(e) => setHistoryItemFilter(e.target.value)}
                  placeholder="Search by item name..."
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                />
              </div>
              <button
                onClick={fetchInventoryHistory}
                disabled={historyLoading}
                className="px-3 sm:px-4 py-2 bg-black text-white rounded-lg disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                <RefreshCw className={`w-4 h-4 ${historyLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{historyLoading ? 'Loading...' : 'Refresh'}</span>
                <span className="sm:hidden">Refresh</span>
              </button>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white rounded-xl border">
            {/* Mobile Card View */}
            <div className="block sm:hidden">
              {historyLoading ? (
                <div className="p-6 text-center text-gray-500">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                  Loading inventory history...
                </div>
              ) : inventoryHistory.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  No inventory history found for the selected period.
                </div>
              ) : (
                <div className="divide-y">
                  {inventoryHistory.map((entry) => (
                    <div key={entry.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{entry.item_name}</div>
                          <div className="text-xs text-gray-500">
                            {parseISTTimestamp(entry.timestamp).toLocaleDateString('en-IN', { 
                              day: '2-digit', 
                              month: '2-digit', 
                              year: 'numeric'
                            })} {parseISTTimestamp(entry.timestamp).toLocaleTimeString('en-IN', { 
                              hour: '2-digit', 
                              minute: '2-digit',
                              hour12: true
                            })}
                          </div>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          entry.change_type === 'used' 
                            ? 'bg-red-100 text-red-800'
                            : entry.change_type === 'purchase'
                            ? 'bg-green-100 text-green-800'
                            : entry.change_type === 'wastage'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {entry.change_type.charAt(0).toUpperCase() + entry.change_type.slice(1)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Quantity:</span>
                          <span className={`ml-1 font-medium ${
                            entry.change_type === 'used' || entry.change_type === 'wastage'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                            {entry.quantity_changed.toFixed(2)} {entry.unit}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Value:</span>
                          <span className={`ml-1 font-medium ${
                            entry.change_type === 'used' || entry.change_type === 'wastage'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                            ₹{entry.value_changed.toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Order:</span>
                          <span className="ml-1">
                            {entry.order_unique_id ? `#${entry.order_unique_id}` : 'Manual'}
                          </span>
                        </div>
                        {entry.unit_price > 0 && (
                          <div>
                            <span className="text-gray-500">Rate:</span>
                            <span className="ml-1">₹{entry.unit_price.toFixed(2)}/{entry.unit}</span>
                          </div>
                        )}
                      </div>
                      {entry.reason && (
                        <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                          {entry.reason}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs sm:text-sm">
                    <th className="px-2 sm:px-4 py-3 font-semibold">Date & Time</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Item</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Change Type</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Quantity</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Value (₹)</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Order Details</th>
                    <th className="px-2 sm:px-4 py-3 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {historyLoading ? (
                    <tr>
                      <td colSpan={7} className="px-2 sm:px-4 py-8 text-center text-gray-500">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
                        Loading inventory history...
                      </td>
                    </tr>
                  ) : inventoryHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-2 sm:px-4 py-8 text-center text-gray-500">
                        No inventory history found for the selected period.
                      </td>
                    </tr>
                  ) : (
                    inventoryHistory.map((entry) => (
                      <tr key={entry.id} className="border-t hover:bg-gray-50">
                        <td className="px-2 sm:px-4 py-3">
                          <div className="text-sm font-medium">
                            {parseISTTimestamp(entry.timestamp).toLocaleDateString('en-IN', { 
                              day: '2-digit', 
                              month: '2-digit', 
                              year: 'numeric'
                            })}
                          </div>
                          <div className="text-xs text-gray-500">
                            {parseISTTimestamp(entry.timestamp).toLocaleTimeString('en-IN', { 
                              hour: '2-digit', 
                              minute: '2-digit',
                              hour12: true
                            })}
                          </div>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="font-medium text-sm">{entry.item_name}</div>
                          <div className="text-xs text-gray-500">{entry.unit}</div>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                            entry.change_type === 'used' 
                              ? 'bg-red-100 text-red-800'
                              : entry.change_type === 'purchase'
                              ? 'bg-green-100 text-green-800'
                              : entry.change_type === 'wastage'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {entry.change_type.charAt(0).toUpperCase() + entry.change_type.slice(1)}
                          </span>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <span className={`font-medium text-sm ${
                            entry.change_type === 'used' || entry.change_type === 'wastage'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                            {entry.quantity_changed.toFixed(2)} {entry.unit}
                          </span>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div>
                            <span className={`font-medium text-sm ${
                              entry.change_type === 'used' || entry.change_type === 'wastage'
                                ? 'text-red-600'
                                : 'text-green-600'
                            }`}>
                              {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                              ₹{entry.value_changed.toFixed(2)}
                            </span>
                            {entry.unit_price > 0 && (
                              <div className="text-xs text-gray-500 mt-0.5">
                                @₹{entry.unit_price.toFixed(2)}/{entry.unit}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          {entry.order_unique_id ? (
                            <div className="space-y-1">
                              <div className="text-sm font-medium text-blue-600">
                                Order #{entry.order_unique_id}
                              </div>
                              {entry.customer_name && (
                                <div className="text-xs text-gray-600">
                                  <span className="font-medium">Customer:</span> {entry.customer_name}
                                </div>
                              )}
                              {entry.dish_name && (
                                <div className="text-xs text-gray-600">
                                  <span className="font-medium">Dish:</span> {entry.dish_name}
                                  {entry.portion_size && (
                                    <span className="ml-1 px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                                      {entry.portion_size}
                                    </span>
                                  )}
                                </div>
                              )}
                              {entry.quantity_ordered && (
                                <div className="text-xs text-gray-600">
                                  <span className="font-medium">Qty:</span> {entry.quantity_ordered}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">—</span>
                          )}
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="text-sm text-gray-600 max-w-xs">
                            {entry.reason}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Stats */}
          {inventoryHistory.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Used</div>
                <div className="text-xl sm:text-2xl font-bold text-red-600">
                  ₹{inventoryHistory
                    .filter(e => e.change_type === 'used')
                    .reduce((sum, e) => sum + e.value_changed, 0)
                    .toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {inventoryHistory.filter(e => e.change_type === 'used').length} transactions
                </div>
              </div>
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Purchased</div>
                <div className="text-xl sm:text-2xl font-bold text-green-600">
                  ₹{inventoryHistory
                    .filter(e => e.change_type === 'purchase')
                    .reduce((sum, e) => sum + e.value_changed, 0)
                    .toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {inventoryHistory.filter(e => e.change_type === 'purchase').length} transactions
                </div>
              </div>
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Wastage</div>
                <div className="text-xl sm:text-2xl font-bold text-orange-600">
                  ₹{inventoryHistory
                    .filter(e => e.change_type === 'wastage')
                    .reduce((sum, e) => sum + e.value_changed, 0)
                    .toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {inventoryHistory.filter(e => e.change_type === 'wastage').length} transactions
                </div>
              </div>
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Net Change</div>
                <div className={`text-xl sm:text-2xl font-bold ${
                  inventoryHistory.reduce((sum, e) => 
                    sum + (e.change_type === 'purchase' ? e.value_changed : -e.value_changed), 0
                  ) >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  ₹{Math.abs(inventoryHistory.reduce((sum, e) => 
                    sum + (e.change_type === 'purchase' ? e.value_changed : -e.value_changed), 0
                  )).toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {inventoryHistory.length} total transactions
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {form.item_id ? 'Edit Inventory Item' : 'Add Inventory Item'}
              </h2>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="p-2 rounded-lg hover:bg-gray-100">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Item name</label>
                <input placeholder="e.g., Wheat Flour" className="border rounded-lg px-3 py-2 w-full text-sm" value={form.item_name || ''} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Category</label>
                <select 
                  className="border rounded-lg px-3 py-2 w-full text-sm" 
                  value={form.category || ''} 
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                >
                  <option value="">Select a category</option>
                  {predefinedCategories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Unit</label>
                <select 
                  className="border rounded-lg px-3 py-2 w-full text-sm" 
                  value={form.unit || ''} 
                  onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                >
                  <option value="">Select a unit</option>
                  <option value="kg">kg (Kilograms)</option>
                  <option value="g">g (Grams)</option>
                  <option value="liter">liter (Liters)</option>
                  <option value="ml">ml (Milliliters)</option>
                  <option value="pcs">pcs (Pieces)</option>
                  <option value="dozen">dozen (Dozen)</option>
                  <option value="box">box (Box)</option>
                  <option value="packet">packet (Packet)</option>
                  <option value="bottle">bottle (Bottle)</option>
                  <option value="can">can (Can)</option>
                  <option value="bag">bag (Bag)</option>
                  <option value="cup">cup (Cup)</option>
                  <option value="tbsp">tbsp (Tablespoon)</option>
                  <option value="tsp">tsp (Teaspoon)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Rate (₹ per unit)</label>
                <input 
                  placeholder="e.g., 50" 
                  type="number" 
                  step="0.01"
                  min="0"
                  className="border rounded-lg px-3 py-2 w-full text-sm" 
                  value={Number(form.unit_price || 0)} 
                  onChange={e => setForm(f => ({ ...f, unit_price: Number(e.target.value) }))} 
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Quantity available</label>
                <input placeholder="Current stock" type="number" className="border rounded-lg px-3 py-2 w-full text-sm" value={Number(form.quantity_available || 0)} onChange={e => setForm(f => ({ ...f, quantity_available: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Minimum threshold</label>
                <input placeholder="Alert level (low stock)" type="number" className="border rounded-lg px-3 py-2 w-full text-sm" value={Number(form.minimum_threshold || 0)} onChange={e => setForm(f => ({ ...f, minimum_threshold: Number(e.target.value) }))} />
              </div>
              <div className="sm:col-span-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-blue-900">Total Value:</span>
                  <span className="text-lg font-bold text-blue-900">
                    ₹{((Number(form.quantity_available || 0) * Number(form.unit_price || 0)).toFixed(2))}
                  </span>
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  {Number(form.quantity_available || 0)} {form.unit || 'units'} × ₹{Number(form.unit_price || 0).toFixed(2)} per unit
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button 
                className="px-3 py-2 rounded-lg border text-sm" 
                onClick={() => { setShowForm(false); resetForm(); }}
                disabled={saveLoading}
              >
                Cancel
              </button>
              <button 
                className="px-3 py-2 rounded-lg bg-black text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
                onClick={saveItem}
                disabled={saveLoading}
              >
                {saveLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  form.item_id ? 'Update' : 'Save'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recipe Setup Guide Modal */}
      {showSetupGuide && (
        <RecipeSetupGuide
          restaurantId={restaurantId}
          onClose={() => setShowSetupGuide(false)}
        />
      )}

      {/* Batch Purchase Form Modal */}
      {showBatchForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">
                  {editingBatchId ? 'Edit Stock Batch' : 'Add Stock Purchase (Batch)'}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {editingBatchId ? 'Update batch details' : 'Record a new purchase with batch-level pricing'}
                </p>
              </div>
              <button 
                onClick={() => { setShowBatchForm(false); resetBatchForm(); }} 
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Item *</label>
                <select
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  value={batchForm.item_id}
                  onChange={e => setBatchForm(f => ({ ...f, item_id: e.target.value }))}
                  disabled={!!selectedItemForBatches}
                >
                  <option value="">Select an item</option>
                  {items.map(item => (
                    <option key={item.item_id} value={item.item_id}>
                      {item.item_name} ({item.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">Quantity Purchased *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 50"
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  value={batchForm.quantity_purchased || ''}
                  onChange={e => setBatchForm(f => ({ ...f, quantity_purchased: Number(e.target.value) }))}
                />
                <div className="text-xs text-gray-500 mt-1">
                  Unit: {items.find(i => i.item_id === batchForm.item_id)?.unit || '-'}
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">Purchase Price per Unit *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g., 50.00"
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  value={batchForm.purchase_price_per_unit || ''}
                  onChange={e => setBatchForm(f => ({ ...f, purchase_price_per_unit: Number(e.target.value) }))}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Purchase Date *</label>
                <input
                  type="date"
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  value={batchForm.purchase_date}
                  onChange={e => setBatchForm(f => ({ ...f, purchase_date: e.target.value }))}
                  max={new Date().toISOString().split('T')[0]} // Can't select future dates
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Batch Number (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., BATCH-001"
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  value={batchForm.batch_number}
                  onChange={e => setBatchForm(f => ({ ...f, batch_number: e.target.value }))}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Notes</label>
                <textarea
                  placeholder="Additional notes about this purchase..."
                  className="border rounded-lg px-3 py-2 w-full text-sm"
                  rows={2}
                  value={batchForm.notes}
                  onChange={e => setBatchForm(f => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div className="sm:col-span-2 bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-green-900">Total Purchase Value:</span>
                  <span className="text-xl font-bold text-green-900">
                    ₹{(batchForm.quantity_purchased * batchForm.purchase_price_per_unit).toFixed(2)}
                  </span>
                </div>
                <div className="text-xs text-green-700 mt-1">
                  {batchForm.quantity_purchased} {items.find(i => i.item_id === batchForm.item_id)?.unit || 'units'} × ₹{batchForm.purchase_price_per_unit.toFixed(2)} per unit
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button 
                className="px-4 py-2 rounded-lg border text-sm" 
                onClick={() => { setShowBatchForm(false); resetBatchForm(); }}
                disabled={batchSaveLoading}
              >
                Cancel
              </button>
              <button 
                className="px-4 py-2 rounded-lg bg-black text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" 
                onClick={saveBatch}
                disabled={batchSaveLoading || !batchForm.item_id || batchForm.quantity_purchased <= 0 || batchForm.purchase_price_per_unit < 0}
              >
                {batchSaveLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  editingBatchId ? 'Update Batch' : 'Add Purchase Batch'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Report Modal */}
      <MonthlyReportModal
        isOpen={showMonthlyReport}
        onClose={() => setShowMonthlyReport(false)}
        restaurantId={restaurantId}
        month={reportMonth}
        year={reportYear}
      />
    </div>
  )
}

// Local helpers for recipe API actions (scoped inside module)
async function handleSaveRecipeRow(row: { recipe_id?: string; ingredient_id: string; quantity_required: number }) {
  // We need current restaurant and dish from DOM state; pass via closures in calls above
  // This function will be called inside component with correct state bound
  const state: any = (window as any).__inv_state__
  if (!state?.restaurantId || !state?.selectedDishId) return
  if (!row.ingredient_id || !row.quantity_required) return
  await fetch('/api/recipes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-role': 'owner' },
    body: JSON.stringify({
      id: row.recipe_id,
      restaurant_id: state.restaurantId,
      menu_item_id: state.selectedDishId,
      ingredient_item_id: row.ingredient_id,
      quantity_required: row.quantity_required
    })
  })
}

async function deleteRecipeRow(row: { recipe_id?: string; ingredient_id: string; quantity_required: number }) {
  if (!row.recipe_id) return
  await fetch(`/api/recipes?id=${encodeURIComponent(row.recipe_id)}`, { method: 'DELETE', headers: { 'x-role': 'owner' } })
}


