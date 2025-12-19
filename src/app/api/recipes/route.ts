import { NextRequest, NextResponse } from 'next/server'
import { upsertRecipeItem, listRecipeForMenuItem, removeRecipeItem, listAllRecipesForRestaurant } from '@/lib/inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const menuItemId = searchParams.get('menu_item_id')
    const restaurantId = searchParams.get('restaurant_id')
    const allRecipes = searchParams.get('all') === 'true'
    
    if (allRecipes) {
      if (!restaurantId) return NextResponse.json({ error: 'restaurant_id is required for all recipes' }, { status: 400 })
      const recipes = await listAllRecipesForRestaurant(restaurantId)
      return NextResponse.json({ success: true, recipes })
    }
    
    if (!menuItemId) return NextResponse.json({ error: 'menu_item_id is required' }, { status: 400 })
    const recipe = await listRecipeForMenuItem(menuItemId)
    return NextResponse.json({ success: true, recipe })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const body = await request.json()
    const required = ['restaurant_id', 'menu_item_id', 'ingredient_item_id', 'quantity_required']
    const missing = required.filter(k => !body[k])
    if (missing.length) return NextResponse.json({ error: `Missing: ${missing.join(', ')}` }, { status: 400 })
    const rec = await upsertRecipeItem({
      restaurant_id: body.restaurant_id,
      dish_id: body.menu_item_id,
      ingredient_id: body.ingredient_item_id,
      quantity_required: Number(body.quantity_required),
      recipe_id: body.id,
      base_portion_size: body.base_portion_size || 'Medium' // Add base portion support
    })
    return NextResponse.json({ success: true, recipe_item: rec })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const role = request.headers.get('x-role') || 'restaurant'
    if (!['owner','manager','admin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
    await removeRecipeItem(id)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Unknown error' }, { status: 500 })
  }
}


