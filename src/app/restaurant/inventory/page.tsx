'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, Download, Upload, Filter, AlertTriangle, CheckCircle2, XCircle, RefreshCw, Users, BookOpen, ListOrdered, HelpCircle, Edit, Trash2 } from 'lucide-react'
import { createClient } from '@supabase/supabase-js'
import { useAuth } from '@/contexts/AuthContext'
import RecipeSetupGuide from '@/components/inventory/RecipeSetupGuide'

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
  const [tab, setTab] = useState<'overview'|'items'|'recipes'|'history'>('overview')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [q, setQ] = useState<string>('')
  const [category, setCategory] = useState<string>('')
  const [showForm, setShowForm] = useState<boolean>(false)
  const [form, setForm] = useState<Partial<InventoryItem>>({})
  const [summary, setSummary] = useState<any>(null)

  // Recipes tab state
  const [dishes, setDishes] = useState<Array<{ id: string; name: string }>>([])
  const [selectedDishId, setSelectedDishId] = useState<string>('')
  const [recipeRows, setRecipeRows] = useState<Array<{ recipe_id?: string; ingredient_id: string; quantity_required: number }>>([])
  const [ingredients, setIngredients] = useState<Array<{ item_id: string; item_name: string; unit: string }>>([])
  const [recipeLoading, setRecipeLoading] = useState<boolean>(false)
  const [recipeError, setRecipeError] = useState<string>('')
  const [successMessage, setSuccessMessage] = useState<string>('')
  const [recipeViewMode, setRecipeViewMode] = useState<'single' | 'all'>('single')
  const [allRecipes, setAllRecipes] = useState<Array<{
    recipe_id: string
    dish_id: string
    ingredient_id: string
    quantity_required: number
    menu_items: { name: string }
    inventory_items: { item_name: string, unit: string }
  }>>([])
  const [showSetupGuide, setShowSetupGuide] = useState(false)

  // Inventory history state
  const [inventoryHistory, setInventoryHistory] = useState<Array<{
    log_id: string
    item_id: string
    item_name: string
    unit: string
    quantity_changed: number
    unit_price?: number
    value_deducted?: number
    change_type: string
    reason: string
    timestamp: string
    order_id?: string
    order_unique_id?: string
    customer_name?: string
    dish_name?: string
    portion_info?: string
  }>>([])
  const [historyLoading, setHistoryLoading] = useState<boolean>(false)
  const [historyDateRange, setHistoryDateRange] = useState<{from: string, to: string}>({
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days ago
    to: new Date().toISOString().split('T')[0] // today
  })
  const [historyItemFilter, setHistoryItemFilter] = useState<string>('')
  const [emailLoading, setEmailLoading] = useState<boolean>(false)
  const [emailMessage, setEmailMessage] = useState<string>('')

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
    if (!dishId) { setRecipeRows([]); return }
    setRecipeLoading(true)
    setRecipeError('')
    try {
      const params = new URLSearchParams({ menu_item_id: dishId })
      const res = await fetch(`/api/recipes?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setRecipeRows((data.recipe || []).map((r: any) => ({ recipe_id: r.recipe_id, ingredient_id: r.ingredient_id, quantity_required: Number(r.quantity_required) })))
      } else {
        setRecipeError(data.error || 'Failed to load recipe')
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

  // Get dishes that have recipes (for All Recipes mode)
  const dishesWithRecipes = useMemo(() => {
    if (recipeViewMode !== 'all') return dishes
    
    // Get unique dish IDs from allRecipes
    const dishIdsWithRecipes = new Set(allRecipes.map(r => r.dish_id))
    
    // Filter dishes to only include those with recipes
    return dishes.filter(dish => dishIdsWithRecipes.has(dish.id))
  }, [dishes, allRecipes, recipeViewMode])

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
    }
  }, [restaurantId, tab, recipeViewMode, historyDateRange, historyItemFilter])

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
          console.log('Inventory change detected:', payload)
          // Refresh items when any change occurs
          fetchItems()
          fetchSummary()
        }
      )
      .subscribe((status) => {
        console.log('Inventory subscription status:', status)
      })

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
          console.log('Stock log change detected:', payload)
          // Refresh history when new logs are added
          if (tab === 'history') {
            fetchInventoryHistory()
          }
        }
      )
      .subscribe((status) => {
        console.log('History subscription status:', status)
      })

    // Cleanup subscriptions on unmount
    return () => {
      supabase.removeChannel(inventoryChannel)
      supabase.removeChannel(historyChannel)
    }
  }, [restaurantId, tab])

  function resetForm() {
    setForm({ item_id: '', item_name: '', category: '', unit: '', quantity_available: 0, unit_price: 0, minimum_threshold: 0 })
  }

  async function saveItem() {
    if (!restaurantId) return
    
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
        alert(data.error || 'Failed to save item')
        return 
      }
      
      setShowForm(false)
      resetForm()
      fetchItems()
      
      // Show success message
      alert(isEditing ? 'Item updated successfully' : 'Item created successfully')
      
    } catch (error) {
      alert('Failed to save item. Please try again.')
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
    if (!confirm(`Are you sure you want to delete "${itemName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const res = await fetch(`/api/inventory/${itemId}?restaurant_id=${restaurantId}`, {
        method: 'DELETE',
        headers: {
          'x-role': 'owner'
        }
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        alert(data.error || 'Failed to delete item')
        return
      }
      
      // Refresh the items list
      fetchItems()
      
      // Show success message
      alert(`"${itemName}" has been deleted successfully`)
      
    } catch (error) {
      alert('Failed to delete item. Please try again.')
    }
  }

  return (
    <div className="space-y-4 p-2 sm:p-0">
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
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='items'?'border-b-2 border-black':''}`} onClick={()=>setTab('items')}>Items</button>
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='recipes'?'border-b-2 border-black':''}`} onClick={()=>setTab('recipes')}>Recipes</button>
        <button className={`px-3 py-2 whitespace-nowrap ${tab==='history'?'border-b-2 border-black':''}`} onClick={()=>setTab('history')}>History</button>
      </div>

      {tab==='items' && (
      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
        <button onClick={() => setShowForm(true)} className="px-3 py-2 bg-black text-white rounded-lg flex items-center justify-center gap-2 text-sm sm:w-auto">
          <Plus className="w-4 h-4"/> 
          <span>Add Item</span>
        </button>
        <div className="flex items-center gap-2 border rounded-lg px-3 py-2 min-w-0 flex-1 sm:flex-initial">
          <Filter className="w-4 h-4 text-gray-500 flex-shrink-0"/>
          <select value={category} onChange={e => setCategory(e.target.value)} className="outline-none min-w-0 flex-1">
            <option value="">All categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <input value={q} onChange={e => setQ(e.target.value)} className="border rounded-lg px-3 py-2 flex-1 min-w-0" placeholder="Search items..." />
      </div>
      )}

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

      {tab==='items' && (
      <div className="bg-white rounded-xl border">
        {/* Mobile Card View */}
        <div className="block sm:hidden">
          {loading ? (
            <div className="p-6 text-center">Loading...</div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No inventory items</div>
          ) : (
            <div className="divide-y">
              {items.map(it => (
                <div key={it.item_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-base">{it.item_name}</div>
                      <div className="text-sm text-gray-500">{it.category}</div>
                    </div>
                    <div className={`flex items-center gap-1 text-sm ${statusColor(it)}`}>
                      {statusIcon(it)}
                      <span className="text-xs">
                        {Number(it.quantity_available) <= 0 ? 'Out' : Number(it.quantity_available) <= Number(it.minimum_threshold) ? 'Low' : 'OK'}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Quantity:</span>
                      <span className="ml-1 font-medium">{it.quantity_available} {it.unit}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Rate:</span>
                      <span className="ml-1">₹{Number(it.unit_price || 0).toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Value:</span>
                      <span className="ml-1 font-medium text-green-600">₹{(Number(it.quantity_available) * Number(it.unit_price || 0)).toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Threshold:</span>
                      <span className="ml-1">{it.minimum_threshold}</span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">
                    Updated: {new Date(it.last_updated).toLocaleDateString()}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => editItem(it)}
                      className="flex-1 px-3 py-2 text-blue-600 bg-blue-50 rounded text-sm flex items-center justify-center gap-1"
                    >
                      <Edit className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => deleteItem(it.item_id, it.item_name)}
                      className="flex-1 px-3 py-2 text-red-600 bg-red-50 rounded text-sm flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Rate (₹)</th>
                <th className="px-4 py-3">Value (₹)</th>
                <th className="px-4 py-3">Threshold</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td className="px-4 py-6" colSpan={10}>Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td className="px-4 py-6" colSpan={10}>No inventory items</td></tr>
              ) : (
                items.map(it => (
                  <tr key={it.item_id} className="border-t">
                    <td className={`px-4 py-3 ${statusColor(it)}`}>
                      <div className="flex items-center gap-2">
                        {statusIcon(it)}
                        <span className="hidden lg:inline">
                          {Number(it.quantity_available) <= 0 ? 'Out of Stock' : Number(it.quantity_available) <= Number(it.minimum_threshold) ? 'Low' : 'Available'}
                        </span>
                        <span className="lg:hidden">
                          {Number(it.quantity_available) <= 0 ? 'Out' : Number(it.quantity_available) <= Number(it.minimum_threshold) ? 'Low' : 'OK'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{it.item_name}</td>
                    <td className="px-4 py-3">{it.category}</td>
                    <td className="px-4 py-3">{it.unit}</td>
                    <td className="px-4 py-3">{it.quantity_available}</td>
                    <td className="px-4 py-3">₹{Number(it.unit_price || 0).toFixed(2)}</td>
                    <td className="px-4 py-3 font-medium">₹{(Number(it.quantity_available) * Number(it.unit_price || 0)).toFixed(2)}</td>
                    <td className="px-4 py-3">{it.minimum_threshold}</td>
                    <td className="px-4 py-3 text-gray-500">{new Date(it.last_updated).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => editItem(it)}
                          className="px-2 py-1 text-blue-600 hover:bg-blue-50 rounded text-sm flex items-center gap-1"
                          title="Edit item"
                        >
                          <Edit className="w-3 h-3" />
                          <span className="hidden xl:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => deleteItem(it.item_id, it.item_name)}
                          className="px-2 py-1 text-red-600 hover:bg-red-50 rounded text-sm flex items-center gap-1"
                          title="Delete item"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span className="hidden xl:inline">Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>) }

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
                                  quantity_required: r.quantity_required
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
                  dishesWithRecipes.map(dish => (
                    <div key={dish.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{dish.name}</h4>
                      </div>
                      <button
                        onClick={() => { setSelectedDishId(dish.id); fetchRecipeForDish(dish.id); }}
                        className="px-4 py-2 bg-black text-white rounded-lg text-sm hover:bg-gray-800 transition-colors flex items-center gap-2"
                      >
                        <BookOpen className="w-4 h-4" />
                        View Recipe
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* All Recipes View - Selected Dish Recipe (Read-only) */}
          {recipeViewMode === 'all' && selectedDishId && (
            <div className="bg-white rounded-xl border">
              {/* Back Button and Dish Name */}
              <div className="flex items-center gap-3 mb-4 p-4 border-b">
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
                  quantity_required: r.quantity_required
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
                  {inventoryHistory.map((entry, idx) => (
                    <div key={entry.log_id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{entry.item_name}</div>
                          <div className="text-xs text-gray-500">
                            {new Date(entry.timestamp).toLocaleDateString()} {new Date(entry.timestamp).toLocaleTimeString()}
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
                            {Math.abs(entry.quantity_changed)} {entry.unit}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Value:</span>
                          {entry.value_deducted !== undefined && entry.value_deducted !== null ? (
                            <span className={`ml-1 font-medium ${
                              entry.change_type === 'used' || entry.change_type === 'wastage'
                                ? 'text-red-600'
                                : 'text-green-600'
                            }`}>
                              {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                              ₹{Math.abs(entry.value_deducted).toFixed(2)}
                            </span>
                          ) : (
                            <span className="ml-1 text-gray-400 text-xs">N/A</span>
                          )}
                        </div>
                        <div>
                          <span className="text-gray-500">Order:</span>
                          <span className="ml-1">
                            {entry.order_unique_id ? `#${entry.order_unique_id}` : 'Manual'}
                          </span>
                        </div>
                        {entry.unit_price !== undefined && entry.unit_price > 0 && (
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
                  <tr className="bg-gray-50 text-left">
                    <th className="px-2 sm:px-4 py-3">Date & Time</th>
                    <th className="px-2 sm:px-4 py-3">Item</th>
                    <th className="px-2 sm:px-4 py-3">Change Type</th>
                    <th className="px-2 sm:px-4 py-3">Quantity</th>
                    <th className="px-2 sm:px-4 py-3">Value (₹)</th>
                    <th className="px-2 sm:px-4 py-3">Order Details</th>
                    <th className="px-2 sm:px-4 py-3">Reason</th>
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
                    inventoryHistory.map((entry, idx) => (
                      <tr key={entry.log_id} className="border-t hover:bg-gray-50">
                        <td className="px-2 sm:px-4 py-3">
                          <div className="text-sm font-medium">
                            {new Date(entry.timestamp).toLocaleDateString()}
                          </div>
                          <div className="text-xs text-gray-500">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </div>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="font-medium text-sm">{entry.item_name}</div>
                          <div className="text-xs text-gray-500">{entry.unit}</div>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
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
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <span className={`font-medium text-sm ${
                            entry.change_type === 'used' || entry.change_type === 'wastage'
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}>
                            {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                            {Math.abs(entry.quantity_changed)} {entry.unit}
                          </span>
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          {entry.value_deducted !== undefined && entry.value_deducted !== null ? (
                            <div>
                              <span className={`font-medium text-sm ${
                                entry.change_type === 'used' || entry.change_type === 'wastage'
                                  ? 'text-red-600'
                                  : 'text-green-600'
                              }`}>
                                {entry.change_type === 'used' || entry.change_type === 'wastage' ? '-' : '+'}
                                ₹{Math.abs(entry.value_deducted).toFixed(2)}
                              </span>
                              {entry.unit_price !== undefined && entry.unit_price > 0 && (
                                <div className="text-xs text-gray-500 mt-0.5">
                                  @₹{entry.unit_price.toFixed(2)}/{entry.unit}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-xs">N/A</span>
                          )}
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          {entry.order_unique_id ? (
                            <div className="space-y-1">
                              <div className="text-sm font-medium">
                                Order #{entry.order_unique_id}
                              </div>
                              {entry.customer_name && (
                                <div className="text-xs text-gray-600">
                                  Customer: {entry.customer_name}
                                </div>
                              )}
                              {entry.dish_name && (
                                <div className="text-xs text-gray-600">
                                  Dish: {entry.dish_name}
                                  {entry.portion_info && ` (${entry.portion_info})`}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">Manual adjustment</span>
                          )}
                        </td>
                        <td className="px-2 sm:px-4 py-3">
                          <div className="text-sm text-gray-600 max-w-xs truncate">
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Used</div>
                <div className="text-xl sm:text-2xl font-bold text-red-600">
                  {inventoryHistory
                    .filter(e => e.change_type === 'used')
                    .reduce((sum, e) => sum + e.quantity_changed, 0)
                    .toFixed(2)}
                </div>
              </div>
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Purchased</div>
                <div className="text-xl sm:text-2xl font-bold text-green-600">
                  {inventoryHistory
                    .filter(e => e.change_type === 'purchase')
                    .reduce((sum, e) => sum + e.quantity_changed, 0)
                    .toFixed(2)}
                </div>
              </div>
              <div className="bg-white rounded-xl border p-3 sm:p-4">
                <div className="text-sm text-gray-600 mb-1">Total Wastage</div>
                <div className="text-xl sm:text-2xl font-bold text-orange-600">
                  {inventoryHistory
                    .filter(e => e.change_type === 'wastage')
                    .reduce((sum, e) => sum + e.quantity_changed, 0)
                    .toFixed(2)}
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
              <button className="px-3 py-2 rounded-lg border text-sm" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</button>
              <button className="px-3 py-2 rounded-lg bg-black text-white text-sm" onClick={saveItem}>
                {form.item_id ? 'Update' : 'Save'}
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


