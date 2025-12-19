import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { MenuItem, MenuItemFormValues } from '@/schemas/menu'

export function useMenuItems(restaurantId?: string) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!restaurantId) {
      setLoading(false)
      return
    }

    // Set a timeout to prevent infinite loading
    const timeoutId = setTimeout(() => {
      if (loading) {
        setError('Request timeout - please try again')
        setLoading(false)
      }
    }, 10000) // 10 second timeout

    async function fetchMenuItems() {
      try {
        setLoading(true)
        setError(null)
        
        const { data, error: menuError } = await supabase
          .from('menu_items')
          .select(`
            *,
            quantity_options (
              id,
              label,
              price,
              sort_order,
              is_default
            )
          `)
          .eq('restaurant_id', restaurantId)
          .order('created_at', { ascending: false })
        
        if (menuError) {
          throw new Error(menuError.message)
        }
        let items = data || []

        // If relation is not configured in PostgREST, ensure quantity options are populated
        const itemsNeedingOptions = (items || [])
          .filter((it: any) => it.has_quantity_options && (!it.quantity_options || it.quantity_options.length === 0))
          .map((it: any) => it.id)

        if (itemsNeedingOptions.length > 0) {
          const { data: optionsData } = await supabase
            .from('quantity_options')
            .select('id, menu_item_id, label, price, sort_order, is_default')
            .in('menu_item_id', itemsNeedingOptions)
            .order('sort_order', { ascending: true })

          if (optionsData) {
            const byMenuId: Record<string, any[]> = {}
            for (const opt of optionsData) {
              if (!byMenuId[opt.menu_item_id]) byMenuId[opt.menu_item_id] = []
              byMenuId[opt.menu_item_id].push({
                id: opt.id,
                label: opt.label,
                price: opt.price,
                sort_order: opt.sort_order,
                is_default: opt.is_default
              })
            }

            items = items.map((it: any) => ({
              ...it,
              quantity_options: (it.quantity_options && it.quantity_options.length > 0)
                ? it.quantity_options
                : (byMenuId[it.id] || [])
            }))
          }
        }

        setMenuItems(items)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred')
      } finally {
        setLoading(false)
        clearTimeout(timeoutId)
      }
    }

    fetchMenuItems()

    return () => {
      clearTimeout(timeoutId)
    }
  }, [restaurantId])

  const addMenuItem = async (values: MenuItemFormValues & { 
    image_url?: string | null,
    storage_public_id?: string | null,
    dish_type?: string, 
    ingredients?: string, 
    tags?: string,
    has_quantity_options?: boolean,
    quantity_options?: Array<{
      label: string,
      price: number,
      sort_order: number,
      is_default: boolean
    }>
  }) => {
    if (!restaurantId) {
      setError('Restaurant ID is required')
      return null
    }

    try {
      const insertData = {
        restaurant_id: restaurantId,
        name: values.name,
        price: values.price,
        description: values.description || '', // Default to empty string if null/undefined
        preparation_time: values.preparation_time,
        image_url: values.image_url || null,
        storage_public_id: values.storage_public_id || null,
        dish_type: values.dish_type || 'Main Course',
        ingredients: values.ingredients || '',
        tags: values.tags || '',
        is_available: true, // Default to available when creating new items
        has_quantity_options: values.has_quantity_options || false
      }
      
      const { data, error: insertError } = await supabase
        .from('menu_items')
        .insert([insertData])
        .select('*')
      
      if (insertError) {
        throw new Error(insertError.message)
      }
      
      // Update the local state with the new menu item
      if (data && data.length > 0) {
        const newMenuItem = data[0]
        
        // If the dish has quantity options, insert them
        if (values.has_quantity_options && values.quantity_options && values.quantity_options.length > 0) {
          const quantityOptionsData = values.quantity_options.map(option => ({
            menu_item_id: newMenuItem.id,
            label: option.label,
            price: option.price,
            sort_order: option.sort_order,
            is_default: option.is_default
          }))
          
          const { error: optionsError } = await supabase
            .from('quantity_options')
            .insert(quantityOptionsData)
          
          if (optionsError) {
            console.error('Error inserting quantity options:', optionsError)
            // Don't fail the whole operation, just log the error
          }
        }

        // Fetch the just-created item with its quantity options to ensure UI renders them
        const { data: withOptions } = await supabase
          .from('menu_items')
          .select(`
            *,
            quantity_options (
              id,
              label,
              price,
              sort_order,
              is_default
            )
          `)
          .eq('id', newMenuItem.id)
          .single()

        const finalized = withOptions || newMenuItem

        // If relation not present, fetch options manually
        if (finalized && finalized.has_quantity_options && (!finalized.quantity_options || finalized.quantity_options.length === 0)) {
          const { data: opts } = await supabase
            .from('quantity_options')
            .select('id, menu_item_id, label, price, sort_order, is_default')
            .eq('menu_item_id', newMenuItem.id)
            .order('sort_order', { ascending: true })
          if (opts) {
            ;(finalized as any).quantity_options = opts
          }
        }

        setMenuItems(prev => [finalized as any, ...prev])
        return finalized
      }
      
      return null
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred'
      setError(errorMessage)
      return null
    }
  }

  const updateMenuItem = async (
    id: string,
    values: Partial<MenuItemFormValues> & {
      dish_type?: string
      ingredients?: string
      tags?: string
      has_quantity_options?: boolean
      quantity_options?: Array<{
        id?: string
        label: string
        price: number
        sort_order?: number
        is_default?: boolean
      }>
    }
  ) => {
    try {
      // Exclude nested quantity_options from base table update
      const { quantity_options, ...rest } = values as any
      const baseUpdate: any = { ...rest, updated_at: new Date().toISOString() }
      const { data, error: updateError } = await supabase
        .from('menu_items')
        .update(baseUpdate)
        .eq('id', id)
        .select('*')
      
      if (updateError) throw new Error(updateError.message)
      
      // Update the local state with the updated menu item
      if (data && data.length > 0) {
        let updated = data[0]

        // If quantity options are included in the payload, upsert them
        if (rest.has_quantity_options && quantity_options) {
          for (let i = 0; i < quantity_options.length; i++) {
            const opt = quantity_options[i]
            const row: any = {
              menu_item_id: id,
              label: opt.label,
              price: opt.price,
              sort_order: opt.sort_order ?? i,
              is_default: opt.is_default ?? false
            }

            if (opt.id) {
              await supabase.from('quantity_options').update(row).eq('id', opt.id)
            } else {
              await supabase.from('quantity_options').insert([row])
            }
          }
        }

        // Re-fetch with options so UI is accurate
        const { data: withOptions } = await supabase
          .from('menu_items')
          .select(`
            *,
            quantity_options (
              id,
              label,
              price,
              sort_order,
              is_default
            )
          `)
          .eq('id', id)
          .single()
        updated = withOptions || updated

        setMenuItems(prev => prev.map(item => item.id === id ? (updated as any) : item))
        return updated
      }
      
      return null
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return null
    }
  }

  const deleteMenuItem = async (id: string) => {
    try {
      // First, delete related inventory deduction logs
      const { error: deductionLogError } = await supabase
        .from('inventory_deduction_log')
        .delete()
        .eq('menu_item_id', id)
      
      if (deductionLogError) {
        console.error('Error deleting inventory deduction logs:', deductionLogError)
        // Continue anyway - the table might not exist or be empty
      }

      // Then delete related quantity options
      const { error: optionsError } = await supabase
        .from('quantity_options')
        .delete()
        .eq('menu_item_id', id)
      
      if (optionsError) {
        console.error('Error deleting quantity options:', optionsError)
        // Continue anyway
      }

      // Finally, delete the menu item itself
      const { error: deleteError } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', id)
      
      if (deleteError) throw new Error(deleteError.message)
      
      // Update the local state by removing the deleted item
      setMenuItems(prev => prev.filter(item => item.id !== id))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return false
    }
  }

  const toggleAvailability = async (id: string, isAvailable: boolean) => {
    try {
      const { data, error: updateError } = await supabase
        .from('menu_items')
        .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
      
      if (updateError) throw new Error(updateError.message)
      
      // Update the local state with the updated availability
      if (data && data.length > 0) {
        setMenuItems(prev => 
          prev.map(item => item.id === id ? { ...item, is_available: isAvailable } : item)
        )
        return true
      }
      
      return false
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return false
    }
  }

  return { 
    menuItems, 
    loading, 
    error, 
    addMenuItem, 
    updateMenuItem, 
    deleteMenuItem,
    toggleAvailability
  }
}