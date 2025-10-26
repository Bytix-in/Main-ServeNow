/**
 * RECIPES API ENDPOINTS
 * GET    /api/inventory/recipes - Get recipe for dish
 * POST   /api/inventory/recipes - Create recipe
 * PUT    /api/inventory/recipes - Update recipe ingredient
 * DELETE /api/inventory/recipes - Delete recipe
 */

import { NextRequest, NextResponse } from 'next/server'
import { enhancedInventoryService } from '@/lib/enhanced-inventory-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dishId = searchParams.get('dish_id')
    const portion = searchParams.get('portion')

    if (!dishId) {
      return NextResponse.json(
        { success: false, error: 'dish_id is required', code: 'MISSING_DISH_ID' },
        { status: 400 }
      )
    }

    if (portion) {
      const recipe = await enhancedInventoryService.getRecipeForPortion(dishId, portion)
      return NextResponse.json({ success: true, data: { dish_id: dishId, portion, ingredients: recipe } })
    } else {
      const recipe = await enhancedInventoryService.getRecipe(dishId)
      if (!recipe) {
        return NextResponse.json(
          { success: false, error: 'Recipe not found for this dish', code: 'RECIPE_NOT_FOUND' },
          { status: 404 }
        )
      }
      return NextResponse.json({ success: true, data: recipe })
    }
  } catch (error) {
    console.error('Error fetching recipe:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'FETCH_RECIPE_ERROR' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { restaurant_id, dish_id, base_portion_label = 'Medium', servings = 1, notes, ingredients = [] } = body

    if (!restaurant_id || !dish_id) {
      return NextResponse.json(
        { success: false, error: 'restaurant_id and dish_id are required', code: 'MISSING_REQUIRED_FIELDS' },
        { status: 400 }
      )
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return NextResponse.json(
        { success: false, error: 'ingredients array is required and must not be empty', code: 'MISSING_INGREDIENTS' },
        { status: 400 }
      )
    }

    for (const ingredient of ingredients) {
      if (!ingredient.ingredient_id || !ingredient.quantity || !ingredient.unit) {
        return NextResponse.json(
          { success: false, error: 'Each ingredient must have ingredient_id, quantity, and unit', code: 'INVALID_INGREDIENT_DATA' },
          { status: 400 }
        )
      }
    }

    const recipe = await enhancedInventoryService.createRecipeBase(restaurant_id, dish_id, base_portion_label, servings, notes)

    const addedIngredients = []
    for (const ingredient of ingredients) {
      const addedIngredient = await enhancedInventoryService.addRecipeIngredient(
        recipe.id,
        ingredient.ingredient_id,
        Number(ingredient.quantity),
        ingredient.unit,
        ingredient.is_critical !== false
      )
      addedIngredients.push(addedIngredient)
    }

    return NextResponse.json({
      success: true,
      data: { recipe, ingredients: addedIngredients },
      message: 'Recipe created successfully'
    })
  } catch (error) {
    console.error('Error creating recipe:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'CREATE_RECIPE_ERROR' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { recipe_ingredient_id, quantity } = body

    if (!recipe_ingredient_id || quantity === undefined) {
      return NextResponse.json(
        { success: false, error: 'recipe_ingredient_id and quantity are required', code: 'MISSING_REQUIRED_FIELDS' },
        { status: 400 }
      )
    }

    if (typeof quantity !== 'number' || quantity <= 0) {
      return NextResponse.json(
        { success: false, error: 'quantity must be a positive number', code: 'INVALID_QUANTITY' },
        { status: 400 }
      )
    }

    await enhancedInventoryService.updateRecipeIngredient(recipe_ingredient_id, Number(quantity))
    return NextResponse.json({ success: true, message: 'Recipe ingredient updated successfully' })
  } catch (error) {
    console.error('Error updating recipe ingredient:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'UPDATE_RECIPE_ERROR' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const recipeId = searchParams.get('recipe_id')
    const ingredientId = searchParams.get('ingredient_id')

    if (ingredientId) {
      await enhancedInventoryService.deleteRecipeIngredient(ingredientId)
      return NextResponse.json({ success: true, message: 'Recipe ingredient deleted successfully' })
    } else if (recipeId) {
      await enhancedInventoryService.deleteRecipe(recipeId)
      return NextResponse.json({ success: true, message: 'Recipe deleted successfully' })
    } else {
      return NextResponse.json(
        { success: false, error: 'recipe_id or ingredient_id is required', code: 'MISSING_REQUIRED_PARAMS' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Error deleting recipe/ingredient:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error', code: 'DELETE_RECIPE_ERROR' },
      { status: 500 }
    )
  }
}
