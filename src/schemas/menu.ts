import { z } from 'zod'

export const menuItemSchema = z.object({
  name: z.string().min(1, 'Dish name is required').max(100, 'Dish name must be less than 100 characters'),
  price: z.coerce.number().min(0.01, 'Price must be greater than ₹0').max(10000, 'Price must be less than ₹10,000'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional().nullable(),
  preparation_time: z.coerce.number().min(1, 'Preparation time must be at least 1 minute').max(300, 'Preparation time must be less than 300 minutes')
})

export type MenuItemFormValues = z.infer<typeof menuItemSchema>

export const quantityOptionSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1, 'Quantity label is required').max(100, 'Label must be less than 100 characters'),
  price: z.coerce.number().min(0.01, 'Price must be greater than ₹0').max(10000, 'Price must be less than ₹10,000'),
  sort_order: z.number().optional(),
  is_default: z.boolean().optional()
})

export type QuantityOption = z.infer<typeof quantityOptionSchema>

export type MenuItem = MenuItemFormValues & {
  id: string
  restaurant_id: string
  description?: string | null
  image_url?: string | null
  image_data?: string | null
  dish_type?: string | null
  ingredients?: string | null
  tags?: string | null
  is_available: boolean
  has_quantity_options: boolean
  quantity_options?: QuantityOption[]
  selectedOption?: QuantityOption
  created_at: string
  updated_at: string
}