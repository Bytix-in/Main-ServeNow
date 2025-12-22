import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Create a Supabase client with service role key for admin operations
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
)

// Get all menu items
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurant_id')
    const category = searchParams.get('category')
    const available = searchParams.get('available')

    if (!restaurantId) {
      return NextResponse.json(
        { error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

    let query = supabaseAdmin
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

    if (category) {
      query = query.eq('dish_type', category)
    }

    const { data: menuItems, error } = await query

    if (error) {
      console.error('Error fetching menu items:', error)
      return NextResponse.json(
        { error: 'Failed to fetch menu items' },
        { status: 500 }
      )
    }

    // Filter by availability if requested
    let filteredItems = menuItems || []
    if (available === 'true') {
      filteredItems = filteredItems.filter(item => item.is_available === true)
    } else if (available === 'false') {
      filteredItems = filteredItems.filter(item => item.is_available === false)
    }

    return NextResponse.json({ 
      success: true,
      menuItems: filteredItems 
    })
  } catch (error) {
    console.error('Error in GET /api/menu:', error)
    return NextResponse.json(
      { error: 'Failed to fetch menu items' },
      { status: 500 }
    )
  }
}

// Create new menu item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate required fields
    const requiredFields = ['restaurant_id', 'name', 'description', 'price', 'preparation_time']
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `${field} is required` },
          { status: 400 }
        )
      }
    }

    // Validate price and preparation_time are numbers
    const price = parseFloat(body.price)
    const hasQuantityOptions = body.has_quantity_options || false
    
    if (isNaN(price)) {
      return NextResponse.json(
        { error: 'Price must be a valid number' },
        { status: 400 }
      )
    }
    
    // For dishes with quantity options, price can be 0, otherwise it must be positive
    if (!hasQuantityOptions && price <= 0) {
      return NextResponse.json(
        { error: 'Price must be a positive number for regular dishes' },
        { status: 400 }
      )
    }
    
    if (hasQuantityOptions && price < 0) {
      return NextResponse.json(
        { error: 'Price cannot be negative' },
        { status: 400 }
      )
    }

    if (isNaN(parseInt(body.preparation_time)) || parseInt(body.preparation_time) <= 0) {
      return NextResponse.json(
        { error: 'Preparation time must be a positive number' },
        { status: 400 }
      )
    }

    // Prepare menu item data for database
    const menuItemData = {
      restaurant_id: body.restaurant_id,
      name: body.name.trim(),
      description: body.description.trim(),
      price: hasQuantityOptions ? 0.01 : parseFloat(body.price), // Use minimal price for quantity option dishes
      preparation_time: parseInt(body.preparation_time),
      dish_type: body.dish_type || body.category || 'Main Course',
      ingredients: body.ingredients || '',
      tags: body.tags || '',
      image_url: body.image_url || null,
      cloudinary_public_id: body.cloudinary_public_id || null,
      is_available: body.is_available !== undefined ? body.is_available : true,
      has_quantity_options: hasQuantityOptions
      // Note: image_data (base64) field removed - using Cloudinary URLs only
    }

    // Insert into database
    const { data: menuItem, error } = await supabaseAdmin
      .from('menu_items')
      .insert([menuItemData])
      .select()
      .single()

    if (error) {
      console.error('Error creating menu item:', error)
      return NextResponse.json(
        { error: 'Failed to create menu item' },
        { status: 500 }
      )
    }

    // If the dish has quantity options, insert them
    if (body.has_quantity_options && body.quantity_options && body.quantity_options.length > 0) {
      const quantityOptionsData = body.quantity_options.map((option: any) => ({
        menu_item_id: menuItem.id,
        label: option.label,
        price: parseFloat(option.price),
        sort_order: option.sort_order || 0,
        is_default: option.is_default || false
      }))

      const { error: optionsError } = await supabaseAdmin
        .from('quantity_options')
        .insert(quantityOptionsData)

      if (optionsError) {
        console.error('Error creating quantity options:', optionsError)
        // Don't fail the whole operation, just log the error
      }
    }

    return NextResponse.json({ 
      success: true,
      menuItem,
      message: 'Menu item created successfully'
    }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/menu:', error)
    return NextResponse.json(
      { error: 'Failed to create menu item' },
      { status: 500 }
    )
  }
}

// Update menu item
export async function PUT(request: NextRequest) {
  try {
    const { id, ...updates } = await request.json()
    
    if (!id) {
      return NextResponse.json(
        { error: 'Menu item ID is required' },
        { status: 400 }
      )
    }

    // Prepare update data
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    }

    // Remove any undefined or null values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined || updateData[key] === null) {
        delete updateData[key]
      }
    })

    const { data: menuItem, error } = await supabaseAdmin
      .from('menu_items')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating menu item:', error)
      return NextResponse.json(
        { error: 'Failed to update menu item' },
        { status: 500 }
      )
    }

    return NextResponse.json({ 
      success: true,
      menuItem,
      message: 'Menu item updated successfully'
    })
  } catch (error) {
    console.error('Error in PUT /api/menu:', error)
    return NextResponse.json(
      { error: 'Failed to update menu item' },
      { status: 500 }
    )
  }
}

// Delete menu item
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Menu item ID is required' },
        { status: 400 }
      )
    }

    // Delete related records first to avoid foreign key constraint violations

    // 1. Delete inventory deduction logs
    const { error: deductionLogError } = await supabaseAdmin
      .from('inventory_deduction_log')
      .delete()
      .eq('menu_item_id', id)

    if (deductionLogError) {
      console.error('Error deleting inventory deduction logs:', deductionLogError)
      return NextResponse.json(
        {
          error: 'Failed to delete related inventory records',
          details: deductionLogError.message
        },
        { status: 500 }
      )
    }

    // 2. Delete quantity options
    const { error: quantityOptionsError } = await supabaseAdmin
      .from('quantity_options')
      .delete()
      .eq('menu_item_id', id)

    if (quantityOptionsError) {
      console.error('Error deleting quantity options:', quantityOptionsError)
      return NextResponse.json(
        {
          error: 'Failed to delete quantity options',
          details: quantityOptionsError.message
        },
        { status: 500 }
      )
    }

    // 3. Finally delete the menu item
    const { error } = await supabaseAdmin
      .from('menu_items')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting menu item:', error)
      return NextResponse.json(
        {
          error: 'Failed to delete menu item',
          details: error.message
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Menu item deleted successfully'
    })
  } catch (error) {
    console.error('Error in DELETE /api/menu:', error)
    return NextResponse.json(
      { error: 'Failed to delete menu item' },
      { status: 500 }
    )
  }
}