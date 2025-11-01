'use client'



import { useState, useEffect } from 'react'

import { useParams, useRouter } from 'next/navigation'

import { motion, AnimatePresence } from 'framer-motion'

import WelcomeScreen from '@/components/customer/WelcomeScreen'

import {

  Clock,

  IndianRupee,

  Utensils,

  Plus,

  Minus,

  ShoppingCart,

  X,

  User,

  Star,

  Search,

  Home,

  Bell,

  CreditCard,

  ChevronDown,

  Store

} from 'lucide-react'

import { Button } from '@/components/ui/Button'

import { Input } from '@/components/ui/Input'

import { Label } from '@/components/ui/Label'

import { supabase } from '@/lib/supabase'

import type { MenuItem } from '@/schemas/menu'

import type { Offer } from '@/types/offers'



type Restaurant = {

  id: string

  name: string

  slug: string

  online_ordering_enabled: boolean | null

  restaurant_is_active: boolean | null

}



type CartItem = {

  dish: MenuItem

  quantity: number

}



type CustomerInfo = {

  name: string

  phone: string

  tableNumber: string

  address: string

  note: string

}



export default function PublicMenuPage() {

  const params = useParams()

  const router = useRouter()

  const restaurantSlug = params.restaurant as string



  const [showWelcome, setShowWelcome] = useState(false)

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)

  const [dishes, setDishes] = useState<MenuItem[]>([])

  const [filteredDishes, setFilteredDishes] = useState<MenuItem[]>([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')

  const [selectedCategory, setSelectedCategory] = useState('all')

  const [orderType, setOrderType] = useState<'dine_in' | 'online'>('dine_in')



  // Modal state

  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null)

  const [showDishDetails, setShowDishDetails] = useState(false)

  const [showQuantityModal, setShowQuantityModal] = useState(false)

  const [dishForQuantitySelection, setDishForQuantitySelection] = useState<MenuItem | null>(null)

  const [selectedQuantityOption, setSelectedQuantityOption] = useState<any>(null)



  // Cart state

  const [cart, setCart] = useState<CartItem[]>([])

  const [showCart, setShowCart] = useState(false)

  const [showCheckout, setShowCheckout] = useState(false)

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({

    name: '',

    phone: '',

    tableNumber: '',

    address: '',

    note: ''

  })

  const [orderLoading, setOrderLoading] = useState(false)

  const [cashPaymentEnabled, setCashPaymentEnabled] = useState(true) // Default to true

  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('cash') // Default to cash



  // Waiter call state

  const [isCallingWaiter, setIsCallingWaiter] = useState(false)

  const [showWaiterCallModal, setShowWaiterCallModal] = useState(false)

  const [waiterCallInfo, setWaiterCallInfo] = useState({

    customerName: '',

    tableNumber: '',

    customerPhone: '',

    message: 'Customer is requesting assistance'

  })



  // Offers state

  const [offers, setOffers] = useState<Offer[]>([])

  const [offersLoading, setOffersLoading] = useState(false)

  const [showOffers, setShowOffers] = useState(false)

  const [promoCode, setPromoCode] = useState('')

  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)

  const [couponLoading, setCouponLoading] = useState(false)

  const [couponError, setCouponError] = useState('')

  const [userRemovedAutoOffer, setUserRemovedAutoOffer] = useState(false)

  // Scroll state for collapsing promotions
  const [isPromotionsCollapsed, setIsPromotionsCollapsed] = useState(false)

  // Cart jiggle animation state
  const [cartJiggle, setCartJiggle] = useState(false)

  // Offers modal state
  const [showOffersModal, setShowOffersModal] = useState(false)

  // Dedicated menu view state
  const [showDedicatedMenu, setShowDedicatedMenu] = useState(false)

  // Rotating fun text state
  const [currentTextIndex, setCurrentTextIndex] = useState(0)

  const funTexts = [
    "🍽️ Ready to satisfy those taste buds?",
    "🌟 Craving something delicious today?",
    "🔥 Let's turn hunger into happiness!",
    "✨ Your next favorite dish awaits!"
  ]







  // Discount calculation functions

  const getDiscountAmount = () => {

    if (!appliedCoupon) return 0

    const subtotal = getCartSubtotal()



    if (appliedCoupon.type === 'percentage') {

      return (subtotal * appliedCoupon.value) / 100

    } else if (appliedCoupon.type === 'fixed' || appliedCoupon.type === 'fixed_amount') {

      return Math.min(appliedCoupon.value, subtotal)

    }

    return 0

  }



  const getFinalTotalWithDiscount = () => {

    const subtotal = getCartSubtotal()

    const discount = getDiscountAmount()

    const subtotalAfterDiscount = subtotal - discount

    const handlingCharge = getHandlingCharge()



    if (paymentMethod === 'online') {

      return subtotalAfterDiscount + handlingCharge + (subtotalAfterDiscount * 0.02)

    }

    return subtotalAfterDiscount + handlingCharge

  }



  // Coupon functions

  const applyCoupon = async () => {

    if (!promoCode.trim()) return



    // Check if phone number is provided

    if (!customerInfo.phone || customerInfo.phone.length < 10) {

      setCouponError('Please enter your phone number to apply coupon')

      return

    }



    setCouponLoading(true)

    setCouponError('')



    try {

      if (!restaurant?.id) {

        setCouponError('Restaurant not found')

        return

      }



      const response = await fetch('/api/offers/validate', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        body: JSON.stringify({

          restaurant_id: restaurant.id,

          coupon_code: promoCode,

          customer_phone: customerInfo.phone,

          cart_items: cart.map(item => ({

            menu_item_id: item.dish.id,

            name: item.dish.name,

            price: item.dish.price,

            quantity: item.quantity,

            total: item.dish.price * item.quantity

          })),

          subtotal: getCartSubtotal()

        })

      })



      const result = await response.json()

      console.log('Coupon validation response:', result)



      if (!response.ok || !result.valid) {

        setCouponError(result.error || result.details?.[0]?.message || 'Invalid promo code')

        return

      }



      // Convert API response to our local format

      const coupon = {

        code: result.offer.code,

        type: result.offer.discount_type === 'percentage' ? 'percentage' : 'fixed',

        value: result.offer.discount_value,

        minOrder: result.offer.minimum_order_value,

        description: result.offer.description || result.offer.title,

        offer_id: result.offer.id

      }



      setAppliedCoupon(coupon)

      setCouponError('')

      setUserRemovedAutoOffer(false) // Reset flag when manual coupon applied



    } catch (error) {

      setCouponError('Failed to apply coupon')

    } finally {

      setCouponLoading(false)

    }

  }



  const applyCouponWithCode = async (code: string) => {

    // Check if phone number and name are provided

    if (!customerInfo.phone || customerInfo.phone.length < 10) {

      setCouponError('Please enter your phone number to apply coupon')

      return

    }







    setPromoCode(code)

    setCouponLoading(true)

    setCouponError('')



    try {

      if (!restaurant?.id) {

        setCouponError('Restaurant not found')

        return

      }



      const response = await fetch('/api/offers/validate', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        body: JSON.stringify({

          restaurant_id: restaurant.id,

          coupon_code: code,

          customer_phone: customerInfo.phone,

          cart_items: cart.map(item => ({

            menu_item_id: item.dish.id,

            name: item.dish.name,

            price: item.dish.price,

            quantity: item.quantity,

            total: item.dish.price * item.quantity

          })),

          subtotal: getCartSubtotal()

        })

      })



      const result = await response.json()

      console.log('Coupon validation response (with code):', result)



      if (!response.ok || !result.valid) {

        setCouponError(result.error || result.details?.[0]?.message || 'Invalid promo code')

        return

      }



      // Convert API response to our local format

      const coupon = {

        code: result.offer.code,

        type: result.offer.discount_type === 'percentage' ? 'percentage' : 'fixed',

        value: result.offer.discount_value,

        minOrder: result.offer.minimum_order_value,

        description: result.offer.description || result.offer.title,

        offer_id: result.offer.id

      }



      setAppliedCoupon(coupon)

      setCouponError('')

      setUserRemovedAutoOffer(false) // Reset flag when manual coupon applied



    } catch (error) {

      setCouponError('Failed to apply coupon')

    } finally {

      setCouponLoading(false)

    }

  }







  // Fetch restaurant and menu data

  useEffect(() => {

    const fetchRestaurantAndMenu = async () => {

      try {

        setLoading(true)

        setError(null)



        console.log('Looking for restaurant with slug:', restaurantSlug)



        // First, fetch the restaurant by slug

        // Try with restaurant_is_active column first, fallback if column doesn't exist

        let restaurantData, restaurantError



        try {

          const result = await supabase

            .from('restaurants')

            .select('id, name, slug, online_ordering_enabled, restaurant_is_active')

            .eq('slug', restaurantSlug)

            .single()



          restaurantData = result.data

          restaurantError = result.error

        } catch (error) {

          // If restaurant_is_active column doesn't exist, try without it

          console.log('Trying without restaurant_is_active column...')

          const fallbackResult = await supabase

            .from('restaurants')

            .select('id, name, slug, online_ordering_enabled')

            .eq('slug', restaurantSlug)

            .single()



          restaurantData = fallbackResult.data ? {

            ...fallbackResult.data,

            restaurant_is_active: true // Default to active when column doesn't exist

          } : null

          restaurantError = fallbackResult.error

        }



        console.log('Restaurant query result:', { restaurantData, restaurantError })



        if (restaurantError) {

          throw new Error(`Database error: ${restaurantError.message}`)

        }



        if (!restaurantData) {

          throw new Error('Restaurant not found')

        }



        setRestaurant(restaurantData)



        // Check if restaurant is active (open)

        console.log('Restaurant status check:', {

          restaurant_is_active: restaurantData.restaurant_is_active,

          type: typeof restaurantData.restaurant_is_active,

          condition: restaurantData.restaurant_is_active === false

        })



        if (restaurantData.restaurant_is_active === false) {

          // Restaurant is closed, but we still set the restaurant data

          // The UI will handle showing the closed message

          console.log('Restaurant is closed, showing closed screen')

          setDishes([])

          setFilteredDishes([])

          setLoading(false)

          return

        }



        // Then, fetch the menu items for this restaurant

        console.log('Fetching menu items for restaurant:', restaurantData.id)



        const { data: menuData, error: menuError } = await supabase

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

          .eq('restaurant_id', restaurantData.id)

          .order('name')



        console.log('Menu items query result:', { menuData, menuError })



        if (menuError) {

          console.error('Menu error details:', menuError)

          throw new Error('Failed to load menu items')

        }



        // Debug: Log the structure of menu items

        if (menuData && menuData.length > 0) {

          console.log('First menu item structure:', menuData[0])

          console.log('Menu items count:', menuData.length)

          console.log('All menu items:', menuData)

        } else {

          console.log('No menu data found')

        }



        setDishes(menuData || [])

        setFilteredDishes(menuData || [])

      } catch (err) {

        setError(err instanceof Error ? err.message : 'An error occurred')

        console.error('Error fetching restaurant data:', err)

      } finally {

        setLoading(false)

      }

    }



    if (restaurantSlug) {

      fetchRestaurantAndMenu()

    }

  }, [restaurantSlug])



  // Fetch cash payment setting

  useEffect(() => {

    const fetchCashPaymentSetting = async () => {

      if (!restaurant?.id) return



      try {

        const { data: paymentSettings, error } = await supabase

          .from('payment_settings')

          .select('cash_payment_enabled')

          .eq('restaurant_id', restaurant.id)

          .maybeSingle() // Use maybeSingle to avoid error when no settings exist



        if (error) {

          console.error('Error fetching payment settings:', error)

          // Default to enabled if there's an error

          setCashPaymentEnabled(true)

          return

        }



        // Default to true if no payment settings exist or if cash_payment_enabled is null

        setCashPaymentEnabled(paymentSettings?.cash_payment_enabled ?? true)

      } catch (err) {

        console.error('Error fetching cash payment setting:', err)

        // Default to enabled on error

        setCashPaymentEnabled(true)

      }

    }



    fetchCashPaymentSetting()

  }, [restaurant?.id])



  // Fetch offers

  useEffect(() => {

    const fetchOffers = async () => {

      if (!restaurant?.id) return



      try {

        setOffersLoading(true)

        const response = await fetch(`/api/offers?restaurant_id=${restaurant.id}&status=active`)



        if (response.ok) {

          const data = await response.json()

          setOffers(data.offers || [])

        } else {

          console.error('Failed to fetch offers')

        }

      } catch (err) {

        console.error('Error fetching offers:', err)

      } finally {

        setOffersLoading(false)

      }

    }



    fetchOffers()

  }, [restaurant?.id])







  // Scroll detection for permanently hiding promotions

  useEffect(() => {

    let ticking = false



    const handleScroll = () => {

      if (!ticking) {

        requestAnimationFrame(() => {

          const scrollY = window.scrollY

          const threshold = 100 // Threshold for hiding offers



          // Once scrolled past threshold, hide permanently

          if (scrollY > threshold && !isPromotionsCollapsed) {

            setIsPromotionsCollapsed(true)

          }



          ticking = false

        })

        ticking = true

      }

    }



    window.addEventListener('scroll', handleScroll, { passive: true })



    return () => {

      window.removeEventListener('scroll', handleScroll)

    }

  }, [isPromotionsCollapsed])

  // Rotate fun text every 3.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTextIndex((prevIndex) => (prevIndex + 1) % funTexts.length)
    }, 3500)

    return () => clearInterval(interval)
  }, [])



  // Auto-apply best offer when cart changes

  useEffect(() => {

    const autoApplyBestOffer = async () => {

      // Don't auto-apply if no restaurant, empty cart, or no phone

      if (!restaurant?.id || cart.length === 0 || !customerInfo.phone || customerInfo.phone.length < 10) {

        return

      }



      // Don't auto-apply if user already has a manually applied coupon

      if (appliedCoupon && !appliedCoupon.is_auto_applied) {

        return

      }



      // Don't auto-apply if user manually removed the auto-offer

      if (userRemovedAutoOffer) {

        return

      }



      // Find best qualifying offer (type: 'offer', not 'coupon')

      const subtotal = getCartSubtotal()

      const qualifyingOffers = offers.filter(offer => {

        // Must be type 'offer' (automatic), not 'coupon' (manual)

        if (offer.type !== 'offer') return false



        // Must meet minimum order value

        if (subtotal < offer.minimum_order_value) return false



        // If applies to specific items, check if cart has them

        if (offer.applies_to === 'items') {

          const offerItemIds = offer.applicable_items?.map(i => i.menu_item_id) || []

          const hasMatchingItems = cart.some(item => offerItemIds.includes(item.dish.id))

          if (!hasMatchingItems) return false

        }



        return true

      })



      if (qualifyingOffers.length === 0) {

        // No qualifying offers, remove auto-applied coupon if any

        if (appliedCoupon?.is_auto_applied) {

          setAppliedCoupon(null)

        }

        return

      }



      // Sort by discount amount (highest first)

      qualifyingOffers.sort((a, b) => {

        const discountA = a.discount_type === 'percentage'

          ? (subtotal * a.discount_value) / 100

          : a.discount_value

        const discountB = b.discount_type === 'percentage'

          ? (subtotal * b.discount_value) / 100

          : b.discount_value

        return discountB - discountA

      })



      const bestOffer = qualifyingOffers[0]



      // Check if this is already applied

      if (appliedCoupon?.offer_id === bestOffer.id) {

        return

      }



      // Auto-apply the best offer

      try {

        const response = await fetch('/api/offers/validate', {

          method: 'POST',

          headers: { 'Content-Type': 'application/json' },

          body: JSON.stringify({

            restaurant_id: restaurant.id,

            offer_id: bestOffer.id,

            customer_phone: customerInfo.phone,

            cart_items: cart.map(item => ({

              menu_item_id: item.dish.id,

              name: item.dish.name,

              price: item.dish.price,

              quantity: item.quantity,

              total: item.dish.price * item.quantity

            })),

            subtotal

          })

        })



        const result = await response.json()



        if (result.valid) {

          setAppliedCoupon({

            code: bestOffer.code || 'AUTO',

            type: bestOffer.discount_type === 'percentage' ? 'percentage' : 'fixed',

            value: bestOffer.discount_value,

            minOrder: bestOffer.minimum_order_value,

            description: bestOffer.title,

            offer_id: bestOffer.id,

            is_auto_applied: true

          })

          setCouponError('')

        }

      } catch (error) {

        console.error('Failed to auto-apply offer:', error)

      }

    }



    autoApplyBestOffer()

  }, [cart, customerInfo.phone, restaurant?.id, offers, appliedCoupon])



  // Filter dishes based on search and category

  useEffect(() => {

    let filtered = dishes



    // Filter by search query

    if (searchQuery) {

      filtered = filtered.filter(dish =>

        dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||

        dish.description.toLowerCase().includes(searchQuery.toLowerCase())

      )

    }



    // Filter by category

    if (selectedCategory !== 'all') {

      filtered = filtered.filter(dish =>

        dish.dish_type?.toLowerCase() === selectedCategory.toLowerCase()

      )

    }



    setFilteredDishes(filtered)

  }, [dishes, searchQuery, selectedCategory])



  // Get unique categories

  const getCategories = (): string[] => {

    const categories = dishes

      .map(dish => dish.dish_type)

      .filter((type): type is string => Boolean(type))

    return ['all', ...Array.from(new Set(categories))]

  }



  // Get icon for category based on dish type

  const getCategoryIcon = (category: string): string => {

    const categoryLower = category.toLowerCase();



    // Common food category icons

    const iconMap: { [key: string]: string } = {

      // Main dishes

      'main': '🍽️',

      'mains': '🍽️',

      'main course': '🍽️',

      'entree': '🍽️',

      'entrees': '🍽️',



      // Appetizers

      'appetizer': '🥗',

      'appetizers': '🥗',

      'starter': '🥗',

      'starters': '🥗',

      'snacks': '🥨',

      'snack': '🥨',



      // Beverages

      'beverage': '🥤',

      'beverages': '🥤',

      'drinks': '🥤',

      'drink': '🥤',

      'juice': '🧃',

      'juices': '🧃',

      'coffee': '☕',

      'tea': '🍵',

      'smoothie': '🥤',

      'smoothies': '🥤',



      // Desserts

      'dessert': '🍰',

      'desserts': '🍰',

      'sweet': '🍭',

      'sweets': '🍭',

      'cake': '🎂',

      'cakes': '🎂',

      'ice cream': '🍦',

      'pastry': '🥧',

      'pastries': '🥧',



      // Specific foods

      'pizza': '🍕',

      'pizzas': '🍕',

      'burger': '🍔',

      'burgers': '🍔',

      'pasta': '🍝',

      'noodles': '🍜',

      'rice': '🍚',

      'biryani': '🍛',

      'curry': '🍛',

      'curries': '🍛',

      'soup': '🍲',

      'soups': '🍲',

      'salad': '🥗',

      'salads': '🥗',

      'sandwich': '🥪',

      'sandwiches': '🥪',

      'wrap': '🌯',

      'wraps': '🌯',

      'taco': '🌮',

      'tacos': '🌮',

      'sushi': '🍣',

      'ramen': '🍜',

      'dumplings': '🥟',

      'bread': '🍞',

      'eggs': '🥚',

      'egg': '🥚',

      'chicken': '🍗',

      'meat': '🥩',

      'seafood': '🦐',

      'fish': '🐟',

      'vegetarian': '🥬',

      'vegan': '🌱',

      'healthy': '🥗',

      'spicy': '🌶️',

      'chinese': '🥢',

      'indian': '🍛',

      'italian': '🍝',

      'mexican': '🌮',

      'japanese': '🍣',

      'thai': '🍜',

      'continental': '🍽️',

      'fast food': '🍔',

      'street food': '🌭',

      'breakfast': '🍳',

      'lunch': '🍽️',

      'dinner': '🍽️'

    };



    // Return specific icon if found, otherwise return a generic food icon

    return iconMap[categoryLower] || '🍴';

  };







  // Cart functions

  const addToCart = (dish: MenuItem) => {

    setCart(prevCart => {

      const existingItem = prevCart.find(item => item.dish.id === dish.id)

      if (existingItem) {

        return prevCart.map(item =>

          item.dish.id === dish.id

            ? { ...item, quantity: item.quantity + 1 }

            : item

        )

      }

      return [...prevCart, { dish, quantity: 1 }]

    })



    // Trigger cart jiggle animation

    setCartJiggle(true)

    setTimeout(() => setCartJiggle(false), 600)



    // Reset the flag when cart changes - allow auto-apply again

    setUserRemovedAutoOffer(false)

  }



  const handleAddToCartClick = (dish: MenuItem) => {

    // Debug logging

    console.log('handleAddToCartClick called with dish:', dish)

    console.log('has_quantity_options:', dish.has_quantity_options)

    console.log('quantity_options:', dish.quantity_options)



    // If dish has quantity options, show selection modal

    if (dish.has_quantity_options && dish.quantity_options && dish.quantity_options.length > 0) {

      console.log('Showing quantity modal')

      setDishForQuantitySelection(dish)

      setShowQuantityModal(true)

    } else {

      console.log('Adding regular dish to cart')

      // For dishes that should have quantity options but don't have them loaded,

      // create a dish with the default price instead of 0.01

      const dishToAdd = {

        ...dish,

        price: getDefaultPrice(dish)

      }

      addToCart(dishToAdd)

    }

  }



  const addToCartWithQuantity = (dish: MenuItem, selectedOption: any) => {

    console.log('addToCartWithQuantity called with:', dish.name, selectedOption)



    // Create a modified dish object with the selected option

    const dishWithOption = {

      ...dish,

      price: selectedOption.price,

      selectedOption: selectedOption,

      displayName: `${dish.name} (${selectedOption.label})`,

      // Use a unique ID that includes the option to treat different quantities as separate items

      id: `${dish.id}_${selectedOption.id || selectedOption.label}`

    }



    addToCart(dishWithOption)

    setShowQuantityModal(false)

    setDishForQuantitySelection(null)

  }







  const getDefaultPrice = (dish: MenuItem) => {

    console.log('getDefaultPrice called for dish:', dish.name, 'has_quantity_options:', dish.has_quantity_options, 'quantity_options:', dish.quantity_options)



    if (dish.has_quantity_options && dish.quantity_options && dish.quantity_options.length > 0) {

      const defaultOption = dish.quantity_options.find((opt: any) => opt.is_default)

      const price = defaultOption ? defaultOption.price : dish.quantity_options[0].price

      console.log('Using quantity option price:', price)

      return price

    }



    // For dishes without quantity options or if quantity options failed to load, use the base price

    // But if the base price is 0.01 (our placeholder), we need to handle this differently

    if (dish.price === 0.01 && dish.has_quantity_options) {

      console.log('Dish has placeholder price but no quantity options loaded, returning fallback')

      return 100 // Fallback price - you might want to handle this differently

    }



    console.log('Using base price:', dish.price)

    return dish.price

  }



  const removeFromCart = (dishId: string) => {

    setCart(prevCart => {

      const existingItem = prevCart.find(item => item.dish.id === dishId)

      if (existingItem && existingItem.quantity > 1) {

        return prevCart.map(item =>

          item.dish.id === dishId

            ? { ...item, quantity: item.quantity - 1 }

            : item

        )

      }

      return prevCart.filter(item => item.dish.id !== dishId)

    })

    // Reset the flag when cart changes - allow auto-apply again

    setUserRemovedAutoOffer(false)

  }



  const getCartItemQuantity = (dishId: string) => {

    const item = cart.find(item => item.dish.id === dishId)

    return item ? item.quantity : 0

  }



  const getCartTotal = () => {

    return cart.reduce((total, item) => total + (item.dish.price * item.quantity), 0)

  }



  const getCartSubtotal = () => {

    return cart.reduce((total, item) => total + (item.dish.price * item.quantity), 0)

  }



  const getHandlingCharge = () => {

    return 5 // ₹5 handling charge for all orders

  }



  const getPaymentGatewayCharge = () => {

    const subtotalAfterDiscount = getCartSubtotal() - getDiscountAmount()

    return subtotalAfterDiscount * 0.02

  }



  const getFinalTotal = () => {

    return getCartSubtotal() + getHandlingCharge() + getPaymentGatewayCharge()

  }



  const getCartItemCount = () => {

    return cart.reduce((total, item) => total + item.quantity, 0)

  }



  const clearCart = () => {

    setCart([])

    setShowCart(false)

    setShowCheckout(false)

  }



  // Call waiter function

  const callWaiter = async () => {

    if (!restaurant || !waiterCallInfo.customerName || !waiterCallInfo.tableNumber) {

      alert('Please fill in your name and table number to call the waiter.')

      return

    }



    try {

      setIsCallingWaiter(true)



      const response = await fetch('/api/call-waiter', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        body: JSON.stringify({

          restaurant_id: restaurant.id,

          customer_name: waiterCallInfo.customerName,

          table_number: waiterCallInfo.tableNumber,

          customer_phone: waiterCallInfo.customerPhone,

          message: waiterCallInfo.message

        })

      })



      if (!response.ok) {

        throw new Error('Failed to call waiter')

      }



      const result = await response.json()



      if (result.success) {

        alert('Waiter has been notified! They will be with you shortly.')

        setShowWaiterCallModal(false)

        setWaiterCallInfo({

          customerName: '',

          tableNumber: '',

          customerPhone: '',

          message: 'Customer is requesting assistance'

        })

      } else {

        throw new Error(result.error || 'Failed to call waiter')

      }

    } catch (error) {

      console.error('Error calling waiter:', error)

      alert(error instanceof Error ? error.message : 'Failed to call waiter. Please try again.')

    } finally {

      setIsCallingWaiter(false)

    }

  }







  const handleGetStarted = () => {

    setShowWelcome(false)

  }



  // Function to wait for Razorpay SDK to load (optimized)
  const waitForRazorpaySDK = (): Promise<boolean> => {
    // Use the global promise if available
    if (typeof window !== 'undefined' && (window as any).razorpayLoadPromise) {
      return (window as any).razorpayLoadPromise;
    }

    // Fallback: check if already loaded
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
        return;
      }

      let attempts = 0;
      const maxAttempts = 30; // 3 seconds max wait (reduced from 5)

      const checkSDK = () => {
        attempts++;
        if (typeof window !== 'undefined' && (window as any).Razorpay) {
          resolve(true);
        } else if (attempts >= maxAttempts) {
          console.error('Razorpay SDK failed to load after 3 seconds');
          resolve(false);
        } else {
          setTimeout(checkSDK, 100);
        }
      };

      checkSDK();
    });
  };

  // Order placement function with payment integration

  const placeOrder = async () => {

    if (!restaurant || cart.length === 0) return



    try {

      setOrderLoading(true)



      // For cash payments, place order directly without payment processing

      if (paymentMethod === 'cash') {

        const response = await fetch('/api/create-cash-order', {

          method: 'POST',

          headers: {

            'Content-Type': 'application/json',

          },

          body: JSON.stringify({

            restaurant_id: restaurant.id,

            customer_name: customerInfo.name,

            customer_phone: customerInfo.phone,

            table_number: orderType === 'dine_in' ? customerInfo.tableNumber : null,

            customer_address: orderType === 'online' ? customerInfo.address : null,

            customer_note: customerInfo.note,

            order_type: orderType,

            payment_method: 'cash',

            items: cart.map(item => ({

              dish_id: item.dish.id,

              menu_item_id: item.dish.id,

              dish_name: item.dish.name,

              quantity: item.quantity,

              price: item.dish.price,

              total: item.dish.price * item.quantity,

              selected_option: item.dish.selectedOption ? {

                label: item.dish.selectedOption.label,

                price: item.dish.selectedOption.price

              } : undefined

            })),

            subtotal: getCartSubtotal(),

            discount_amount: getDiscountAmount(),

            discount_code: appliedCoupon?.code || null,

            offer_id: appliedCoupon?.offer_id || null,

            total_amount: getFinalTotalWithDiscount() // No gateway charges for cash

          })

        })



        if (!response.ok) {

          const errorData = await response.json()

          throw new Error(errorData.error || 'Failed to place order')

        }



        const orderData = await response.json()



        // Clear cart and redirect to success page

        clearCart()

        setCustomerInfo({ name: '', phone: '', tableNumber: '', address: '', note: '' })

        setAppliedCoupon(null)

        setPromoCode('')



        alert('Order placed successfully! Please have exact change ready.')

        window.location.href = `/payment/success?order_id=${orderData.order_id}&payment_method=cash`

        return

      }



      // For online payments, create payment order

      const response = await fetch('/api/create-payment', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        body: JSON.stringify({

          restaurant_id: restaurant.id,

          customer_name: customerInfo.name,

          customer_phone: customerInfo.phone,

          table_number: orderType === 'dine_in' ? customerInfo.tableNumber : null,

          customer_address: orderType === 'online' ? customerInfo.address : null,

          customer_note: customerInfo.note,

          order_type: orderType,

          payment_method: 'online',

          items: cart.map(item => ({

            dish_id: item.dish.id,

            dish_name: item.dish.name,

            quantity: item.quantity,

            price: item.dish.price,

            total: item.dish.price * item.quantity

          })),

          subtotal: getCartSubtotal(),

          discount_amount: getDiscountAmount(),

          discount_code: appliedCoupon?.code || null,

          offer_id: appliedCoupon?.offer_id || null,

          total_amount: getFinalTotalWithDiscount()

        })

      })



      if (!response.ok) {

        const errorData = await response.json()

        console.error('Payment creation failed:', errorData)



        // Show more specific error messages

        if (errorData.error?.includes('Payment not configured')) {

          throw new Error('Payment system is not set up for this restaurant. Please contact the restaurant.')

        } else if (errorData.error?.includes('credentials')) {

          throw new Error('Payment processing is temporarily unavailable. Please try again later.')

        } else {

          throw new Error(errorData.error || errorData.details || 'Failed to create payment')

        }

      }



      const paymentData = await response.json()



      // Check if payment processing is configured

      if (paymentData.payment_configured === false) {

        // No payment processing - show success message and redirect

        alert(paymentData.message || 'Order placed successfully! The restaurant will contact you for payment.')

        window.location.href = paymentData.redirect_url

        return

      } else if (paymentData.razorpay_order_id) {

        console.log('✅ Payment data received:', paymentData);
        console.log('✅ Razorpay Order ID:', paymentData.razorpay_order_id);
        console.log('✅ Razorpay Key ID:', paymentData.razorpay_key_id);

        // Check if Razorpay is already loaded (instant check)
        if (typeof window !== 'undefined' && (window as any).Razorpay) {
          console.log('✅ Razorpay SDK already loaded - opening payment immediately');
          initializeRazorpayPayment(paymentData);
        } else {
          // Wait for Razorpay SDK to load
          console.log('⏳ Waiting for Razorpay SDK...');
          const sdkLoaded = await waitForRazorpaySDK();
          console.log('✅ Razorpay SDK loaded:', sdkLoaded);

          if (sdkLoaded) {
            initializeRazorpayPayment(paymentData);
          } else {
            console.log('🔍 Razorpay SDK not loaded');
            alert('Payment system is loading. Please try again in a moment.');
            setOrderLoading(false);
            return;
          }
        }

        // Helper function to initialize Razorpay payment
        function initializeRazorpayPayment(paymentData: any) {
          console.log('🚀 Initializing Razorpay checkout...');

          try {
            const options = {
              key: paymentData.razorpay_key_id,
              amount: paymentData.amount,
              currency: paymentData.currency || 'INR',
              name: restaurant?.name || 'Restaurant',
              description: 'Order Payment',
              order_id: paymentData.razorpay_order_id,
              handler: function (response: any) {
                console.log('✅ Payment successful:', response);
                window.location.href = `/payment/success?order_id=${paymentData.order_id}&payment_id=${response.razorpay_payment_id}`;
              },
              prefill: {
                name: customerInfo.name,
                contact: customerInfo.phone
              },
              theme: {
                color: '#3B82F6'
              },
              modal: {
                ondismiss: async function () {
                  console.log('❌ Payment cancelled by user');

                  // Mark payment as failed in the database
                  try {
                    await fetch('/api/update-payment-status', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        order_id: paymentData.order_id,
                        payment_status: 'failed',
                        reason: 'Payment cancelled by user'
                      })
                    });
                  } catch (error) {
                    console.error('Failed to update payment status:', error);
                  }

                  // Redirect to failure page
                  window.location.href = `/payment/failure?order_id=${paymentData.order_id}&error=Payment was cancelled`;
                }
              }
            };

            const razorpay = new (window as any).Razorpay(options);

            razorpay.on('payment.failed', async function (response: any) {
              console.error('Payment failed:', response.error);
              const errorMsg = response.error?.description || 'Payment could not be completed';

              // Mark payment as failed in the database
              try {
                await fetch('/api/update-payment-status', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    order_id: paymentData.order_id,
                    payment_status: 'failed',
                    reason: errorMsg
                  })
                });
              } catch (error) {
                console.error('Failed to update payment status:', error);
              }

              // Redirect to failure page
              window.location.href = `/payment/failure?order_id=${paymentData.order_id}&error=${encodeURIComponent(errorMsg)}`;
            });

            // Open payment modal immediately
            razorpay.open();
            console.log('✅ Razorpay modal opened');

          } catch (error) {
            console.error('🔍 Razorpay initialization error:', error);
            alert('Failed to initialize payment. Please try again.');
            setOrderLoading(false);
            return;
          }
        }

      } else if (paymentData.redirect_url) {

        // No payment processing configured - redirect to success page

        alert(paymentData.message || 'Order placed successfully!')

        window.location.href = paymentData.redirect_url

      } else {

        // Standard success case

        alert('Order placed successfully!')

        window.location.href = `/payment/success?order_id=${paymentData.order_id}`

      }



      // Clear cart after initiating payment

      clearCart()

      setCustomerInfo({ name: '', phone: '', tableNumber: '', address: '', note: '' })

      setAppliedCoupon(null)

      setPromoCode('')



    } catch (err) {

      console.error('Error placing order:', err)

      alert(err instanceof Error ? err.message : 'Failed to place order. Please try again.')

    } finally {

      setOrderLoading(false)

    }

  }



  // Loading state

  if (loading) {

    return (

      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-red-50 flex items-center justify-center relative">

        <div className="text-center relative z-10">

          <motion.div

            className="w-20 h-20 mx-auto mb-6"

            animate={{ rotate: 360 }}

            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}

          >

            <div className="w-full h-full border-4 border-orange-200 border-t-orange-500 rounded-full"></div>

          </motion.div>

          <motion.div

            initial={{ opacity: 0, y: 10 }}

            animate={{ opacity: 1, y: 0 }}

            transition={{ delay: 0.2 }}

          >

            <p className="text-orange-600 text-xl font-semibold mb-2">Preparing your menu...</p>

            <p className="text-gray-600">Just a moment while we set things up</p>

          </motion.div>

        </div>

      </div>

    )

  }



  // Show welcome screen first

  if (showWelcome && restaurant) {

    return (

      <WelcomeScreen

        restaurantName={restaurant.name}

        restaurantSlug={restaurantSlug}

        onGetStarted={handleGetStarted}

      />

    )

  }



  // Error state

  if (error || !restaurant) {

    return (

      <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 flex items-center justify-center relative">

        <div className="text-center relative z-10">

          <div className="text-6xl mb-4">🍽️</div>

          <h1 className="text-2xl font-bold text-red-600 mb-2">Restaurant Not Found</h1>

          <p className="text-gray-600 mb-4">

            {error || 'The restaurant you are looking for does not exist.'}

          </p>

          <p className="text-sm text-gray-500">

            Please check the URL and try again.

          </p>

        </div>

      </div>

    )

  }



  // Restaurant closed state

  console.log('Checking restaurant closed state:', {

    restaurant: !!restaurant,

    restaurant_is_active: restaurant?.restaurant_is_active,

    condition: restaurant && restaurant.restaurant_is_active === false

  })



  if (restaurant && restaurant.restaurant_is_active === false) {

    return (

      <div className="min-h-screen bg-gradient-to-br from-red-900 via-orange-900 to-yellow-900 flex items-center justify-center relative">

        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-red-900/30"></div>

        <div className="text-center relative z-10 max-w-md mx-auto px-6">

          <div className="text-8xl mb-6">🔒</div>

          <h1 className="text-3xl font-bold text-white mb-4 drop-shadow-lg">Restaurant Closed</h1>

          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">

            <h2 className="text-xl font-semibold text-white mb-2">{restaurant.name}</h2>

            <p className="text-white/90 mb-4">

              We're currently closed and not accepting orders at the moment.

            </p>

            <p className="text-white/80 text-sm mb-4">

              Please check back later or contact us directly for more information.

            </p>

            <div className="flex items-center justify-center gap-2 text-red-300">

              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>

              <span className="text-sm font-medium">Currently Closed</span>

            </div>

          </div>

          <p className="text-white/60 text-sm mt-6">

            Thank you for your understanding

          </p>

        </div>

      </div>

    )

  }



  return (

    <div className="min-h-screen bg-purple-50 relative pb-20">

      {/* Modern Header Section */}

      <div className="bg-white/90 backdrop-blur-sm px-4 lg:px-8 py-3 sticky top-0 z-40 border-b border-purple-200 shadow-sm">

        {/* Top Row - ServeNow and Call Waiter */}

        <div className="flex items-center justify-between mb-3 lg:mb-4">

          {/* ServeNow Branding - Left */}

          <motion.div

            initial={{ opacity: 0, x: -20 }}

            animate={{ opacity: 1, x: 0 }}

            className="flex items-center lg:justify-start"

          >

            <span className="font-semibold text-sm lg:text-lg">

              <span className="text-black">Serve</span>

              <span className="text-blue-800">Now</span>

            </span>

          </motion.div>



          {/* Call Waiter Button - Right */}

          <motion.button

            className="flex items-center gap-1 lg:gap-2 bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 lg:px-4 lg:py-3 rounded-lg shadow-md transition-all text-xs lg:text-sm lg:ml-auto"

            whileTap={{ scale: 0.95 }}

            whileHover={{ scale: 1.02 }}

            onClick={() => setShowWaiterCallModal(true)}

            initial={{ opacity: 0, x: 20 }}

            animate={{ opacity: 1, x: 0 }}

          >

            <Bell className="w-3 h-3 lg:w-4 lg:h-4" />

            <span className="font-medium">Call Waiter</span>

          </motion.button>

        </div>



        {/* Second Row - Fun Text and Restaurant Name - Left Aligned */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2">

          <div className="flex flex-col">

            {/* Fun Text - Left */}

            <motion.div

              className="text-gray-600 text-xs lg:text-sm font-medium mb-0.5 h-4 lg:h-5 flex items-center relative w-full lg:w-auto"

              initial={{ opacity: 0, y: 10 }}

              animate={{ opacity: 1, y: 0 }}

              transition={{ delay: 0.2 }}

            >

              <AnimatePresence mode="wait">

                <motion.p

                  key={currentTextIndex}

                  initial={{ opacity: 0, y: 10 }}

                  animate={{ opacity: 1, y: 0 }}

                  exit={{ opacity: 0, y: -10 }}

                  transition={{

                    duration: 0.4,

                    ease: [0.25, 0.46, 0.45, 0.94]

                  }}

                  className="absolute whitespace-nowrap"

                >

                  {funTexts[currentTextIndex]}

                </motion.p>

              </AnimatePresence>

            </motion.div>



            {/* Restaurant Name - Left */}

            <motion.h1

              className="text-lg sm:text-xl lg:text-2xl font-bold text-purple-700"

              initial={{ opacity: 0, scale: 0.9 }}

              animate={{ opacity: 1, scale: 1 }}

              transition={{ delay: 0.3 }}

            >

              {restaurant?.name}

            </motion.h1>

          </div>





        </div>

      </div>



      {/* Main Content Container */}

      <div className="px-4 lg:px-8">

        {/* Promotions Section - Scroll-based hiding */}

        <AnimatePresence>

          {offers.length > 0 && !isPromotionsCollapsed && (

            <motion.div

              className="mb-2"

              initial={{ opacity: 1, y: 0, height: "auto" }}

              animate={{

                opacity: 1,

                y: 0,

                height: "auto"

              }}

              exit={{

                opacity: 0,

                y: -20,

                height: 0

              }}

              transition={{

                duration: 0.4,

                ease: [0.4, 0.0, 0.2, 1]

              }}

            >

              <div className="flex items-center gap-2 mb-4">

                <h2 className="text-xl font-bold text-gray-800">🎉 Special Offers</h2>

                <motion.div

                  animate={{ rotate: [0, 10, -10, 0] }}

                  transition={{ duration: 2, repeat: Infinity }}

                  className="text-xl"

                >

                  🔥

                </motion.div>

              </div>

              <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>

                {offers.map((offer, index) => {

                  const getOfferIcon = (type: string, discountType: string) => {

                    if (type === 'coupon') return '🎫'

                    if (discountType === 'percentage') return '💰'

                    if (discountType === 'fixed_amount') return '💵'

                    if (discountType === 'bogo') return '🎁'

                    if (discountType === 'combo') return '🍽️'

                    return '🎉'

                  }



                  const getDiscountText = (offer: any) => {

                    if (offer.discount_type === 'percentage') {

                      return `${offer.discount_value}% OFF`

                    } else if (offer.discount_type === 'fixed_amount') {

                      return `₹${offer.discount_value} OFF`

                    } else if (offer.discount_type === 'bogo') {

                      return 'Buy 1 Get 1'

                    } else if (offer.discount_type === 'combo') {

                      return 'Combo Deal'

                    }

                    return 'Special Offer'

                  }



                  const getOfferDescription = (offer: any) => {

                    let desc = offer.description || ''

                    if (offer.minimum_order_value > 0) {

                      desc += ` (Min order: ₹${offer.minimum_order_value})`

                    }

                    return desc

                  }



                  return (

                    <motion.div

                      key={offer.id}

                      className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 relative overflow-hidden shadow-lg border border-purple-400/20 backdrop-blur-sm flex-shrink-0 w-80"

                      whileHover={{

                        scale: 1.02,

                        y: -3,

                        boxShadow: "0 10px 25px rgba(147, 51, 234, 0.3)"

                      }}

                      initial={{ opacity: 0, y: 20 }}

                      animate={{ opacity: 1, y: 0 }}

                      transition={{

                        duration: 0.5,

                        delay: index * 0.15,

                        ease: [0.25, 0.46, 0.45, 0.94],

                        type: "spring",

                        stiffness: 100,

                        damping: 15

                      }}

                    >

                      {/* Subtle background pattern */}

                      <div className="absolute inset-0 bg-white/5 rounded-2xl"></div>

                      <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>



                      <div className="relative z-10">

                        <div className="flex items-start justify-between mb-3">

                          <div className="flex items-center gap-2">

                            <span className="text-xl">{getOfferIcon(offer.type, offer.discount_type)}</span>

                            <span className="text-white/90 text-xs font-medium bg-white/20 px-2 py-1 rounded-full">

                              {offer.type === 'coupon' ? `Code: ${offer.code}` : 'Auto Applied'}

                            </span>

                          </div>

                        </div>



                        <h3 className="text-white font-bold text-lg mb-2 leading-tight">

                          {offer.title}

                        </h3>



                        <p className="text-white/90 text-sm mb-3 leading-relaxed">

                          {getOfferDescription(offer)}

                        </p>



                        <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-2 inline-block">

                          <span className="text-white font-bold text-base">

                            {getDiscountText(offer)}

                          </span>

                        </div>

                      </div>

                    </motion.div>

                  )

                })}

              </div>

            </motion.div>

          )}

        </AnimatePresence>



        {/* Search Bar */}

        <div className="relative mb-6 mt-4 max-w-md lg:max-w-lg mx-auto">

          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-500" />

          <Input

            type="text"

            placeholder="What are you craving today? 🔍"

            value={searchQuery}

            onChange={(e) => setSearchQuery(e.target.value)}

            className="pl-12 py-4 lg:py-3 bg-white/80 backdrop-blur-sm border-2 border-purple-200 rounded-2xl text-gray-700 placeholder-gray-500 focus:ring-2 focus:ring-purple-400 focus:border-purple-400 shadow-sm w-full"

          />

        </div>



        {/* Dynamic Category Icons */}

        <div className="flex gap-3 overflow-x-auto lg:overflow-x-visible lg:flex-wrap lg:justify-center pb-2 mb-4 max-w-4xl mx-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>

          {/* All Category */}

          <motion.div

            className="flex flex-col items-center cursor-pointer flex-shrink-0"

            whileTap={{ scale: 0.95 }}

            whileHover={{ scale: 1.05 }}

            onClick={() => setSelectedCategory('all')}

          >

            <motion.div

              className={`w-16 h-16 ${selectedCategory === 'all'

                ? 'bg-purple-600 shadow-lg'

                : 'bg-white border-2 border-purple-200 shadow-sm'} rounded-2xl flex items-center justify-center mb-2`}

              animate={selectedCategory === 'all' ? { scale: [1, 1.1, 1] } : {}}

              transition={{ duration: 0.3 }}

            >

              <span className="text-2xl">🍽️</span>

            </motion.div>

            <span className={`text-sm font-medium ${selectedCategory === 'all' ? 'text-purple-600 font-bold' : 'text-gray-600'}`}>

              All

            </span>

          </motion.div>



          {/* Dynamic Categories from Dishes */}

          {getCategories().filter(cat => cat !== 'all').map((category) => {

            const categoryIcon = getCategoryIcon(category);

            const isActive = selectedCategory === category.toLowerCase();



            return (

              <motion.div

                key={category}

                className="flex flex-col items-center cursor-pointer flex-shrink-0"

                whileTap={{ scale: 0.95 }}

                whileHover={{ scale: 1.05 }}

                onClick={() => setSelectedCategory(category.toLowerCase())}

              >

                <motion.div

                  className={`w-16 h-16 ${isActive

                    ? 'bg-purple-600 shadow-lg'

                    : 'bg-white border-2 border-purple-200 shadow-sm'} rounded-2xl flex items-center justify-center mb-2`}

                  animate={isActive ? { scale: [1, 1.1, 1] } : {}}

                  transition={{ duration: 0.3 }}

                >

                  <span className="text-2xl">{categoryIcon}</span>

                </motion.div>

                <span className={`text-sm font-medium ${isActive ? 'text-purple-600 font-bold' : 'text-gray-600'} capitalize`}>

                  {category}

                </span>

              </motion.div>

            );

          })}

        </div>

      </div>



      {/* Menu Content */}

      <div className="px-4 pb-8 relative z-10">





        {/* Popular Section */}

        <div className="mb-8">

          <h2 className="text-xl font-bold text-gray-900 mb-4">Popular</h2>

          {dishes.length === 0 ? (

            // Empty state

            <motion.div

              className="text-center py-16"

              initial={{ opacity: 0, scale: 0.9 }}

              animate={{ opacity: 1, scale: 1 }}

              transition={{ duration: 0.6 }}

            >

              <motion.div

                className="text-6xl mb-4"

                animate={{

                  rotate: [0, 10, -10, 0],

                  scale: [1, 1.1, 1]

                }}

                transition={{

                  duration: 2,

                  repeat: Infinity,

                  repeatType: "reverse"

                }}

              >

                📋

              </motion.div>

              <h2 className="text-2xl font-semibold text-gray-900 mb-2">

                Menu Coming Soon

              </h2>

              <p className="text-gray-600">

                This restaurant hasn't added any dishes to their menu yet.

              </p>

            </motion.div>

          ) : filteredDishes.length === 0 ? (

            // No results state

            <motion.div

              className="text-center py-16"

              initial={{ opacity: 0, y: 20 }}

              animate={{ opacity: 1, y: 0 }}

              transition={{ duration: 0.6 }}

            >

              <div className="text-6xl mb-4">🔍</div>

              <h2 className="text-2xl font-semibold text-gray-900 mb-2">

                No dishes found

              </h2>

              <p className="text-gray-600 mb-4">

                Try adjusting your search or filter criteria

              </p>

              <Button

                onClick={() => {

                  setSearchQuery('')

                  setSelectedCategory('all')

                }}

                variant="outline"

                className="border-green-300 text-green-700 hover:bg-green-50"

              >

                Clear Filters

              </Button>

            </motion.div>

          ) : (

            // Dishes Grid

            <div className="grid grid-cols-2 lg:grid-cols-5 xl:grid-cols-6 gap-4 lg:gap-5">

              <AnimatePresence mode="popLayout">

                {filteredDishes.slice(0, 6).map((dish, index) => (

                  <motion.div

                    key={dish.id}

                    layout

                    initial={{ opacity: 0, y: 15, scale: 0.95 }}

                    animate={{ opacity: 1, y: 0, scale: 1 }}

                    exit={{ opacity: 0, y: -10, scale: 0.95 }}

                    transition={{

                      duration: 0.25,

                      delay: index * 0.03,

                      ease: [0.25, 0.46, 0.45, 0.94]

                    }}

                    whileHover={{

                      y: -3,

                      scale: 1.015,

                      transition: { duration: 0.15, ease: "easeOut" }

                    }}

                    className={`rounded-2xl p-4 relative overflow-hidden border shadow-md transition-all duration-200 ${(dish.is_available !== false) // Default to available if field doesn't exist

                      ? 'bg-white border-gray-200 cursor-pointer hover:shadow-lg hover:border-purple-200'

                      : 'bg-gray-50 border-gray-300 cursor-not-allowed opacity-75'

                      }`}

                    onClick={() => {

                      if (dish.is_available !== false) {

                        setSelectedDish(dish)

                        setSelectedQuantityOption(null) // Reset selected option when opening modal

                        setShowDishDetails(true)

                      }

                    }}



                  >

                    {/* Dish Image */}

                    <div className="w-full h-32 mb-3 relative">

                      {dish.image_url ? (

                        <img

                          src={dish.image_url}

                          alt={dish.name}

                          className={`w-full h-full object-cover rounded-xl ${dish.is_available === false ? 'grayscale' : ''}`}

                        />

                      ) : (

                        <div className="w-full h-full bg-gray-100 rounded-xl flex items-center justify-center border border-gray-200">

                          <Utensils className={`w-8 h-8 ${dish.is_available !== false ? 'text-gray-400' : 'text-gray-300'}`} />

                        </div>

                      )}



                      {/* Not Available Overlay */}

                      {dish.is_available === false && (

                        <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">

                          <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium">

                            Not Available

                          </span>

                        </div>

                      )}

                    </div>



                    {/* Dish Info */}

                    <div className="flex-1">

                      <h3 className={`font-bold text-lg mb-1 leading-tight ${dish.is_available !== false ? 'text-gray-900' : 'text-gray-500'

                        }`}>

                        {dish.name}

                      </h3>

                      {/* Price Display */}

                      <div className="flex items-center justify-between">

                        <div>

                          <span className={`font-bold text-lg ${dish.is_available !== false ? 'text-green-600' : 'text-gray-400'

                            }`}>

                            ₹{getDefaultPrice(dish)}

                          </span>

                          {dish.has_quantity_options && dish.quantity_options && dish.quantity_options.length > 0 && (

                            <span className="text-xs text-gray-500 ml-1">

                              (Multiple sizes available)

                            </span>

                          )}

                        </div>



                        {/* Add Button */}

                        {dish.is_available !== false ? (

                          getCartItemQuantity(dish.id) === 0 ? (

                            <motion.button

                              onClick={(e) => {

                                e.stopPropagation()

                                handleAddToCartClick(dish)

                              }}

                              className="w-8 h-8 bg-green-600 hover:bg-green-700 rounded-full shadow-md flex items-center justify-center"

                              whileTap={{ scale: 0.92 }}

                              whileHover={{ scale: 1.05 }}

                              transition={{ duration: 0.1 }}

                            >

                              <Plus className="w-4 h-4 text-white" />

                            </motion.button>

                          ) : (

                            <div className="flex items-center gap-2">

                              <motion.button

                                onClick={(e) => {

                                  e.stopPropagation()

                                  removeFromCart(dish.id)

                                }}

                                className="w-6 h-6 bg-green-600 hover:bg-green-700 rounded-full shadow-md flex items-center justify-center"

                                whileTap={{ scale: 0.88 }}

                                whileHover={{ scale: 1.08 }}

                                transition={{ duration: 0.1 }}

                              >

                                <Minus className="w-3 h-3 text-white" />

                              </motion.button>

                              <span className="font-bold text-sm min-w-[1.5rem] text-center text-gray-900">

                                {getCartItemQuantity(dish.id)}

                              </span>

                              <motion.button

                                onClick={(e) => {

                                  e.stopPropagation()

                                  handleAddToCartClick(dish)

                                }}

                                className="w-6 h-6 bg-green-600 hover:bg-green-700 rounded-full shadow-md flex items-center justify-center"

                                whileTap={{ scale: 0.88 }}

                                whileHover={{ scale: 1.08 }}

                                transition={{ duration: 0.1 }}

                              >

                                <Plus className="w-3 h-3 text-white" />

                              </motion.button>

                            </div>

                          )

                        ) : (

                          // Unavailable dish - show disabled state

                          <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center cursor-not-allowed">

                            <X className="w-4 h-4 text-gray-500" />

                          </div>

                        )}

                      </div>

                    </div>

                  </motion.div>

                ))}

              </AnimatePresence>

            </div>

          )}

        </div>

      </div>



      {/* Enhanced Floating Go to Cart Button */}

      {getCartItemCount() > 0 && (

        <motion.div

          initial={{ opacity: 0, y: 100, scale: 0.9 }}

          animate={{ opacity: 1, y: 0, scale: 1 }}

          exit={{ opacity: 0, y: 100, scale: 0.9 }}

          className="fixed bottom-20 left-4 right-4 lg:left-1/2 lg:transform lg:-translate-x-1/2 lg:max-w-sm z-40"

        >

          <motion.button

            onClick={() => setShowCart(true)}

            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 px-6 rounded-2xl shadow-xl flex items-center justify-between font-semibold border border-purple-500"

            whileTap={{ scale: 0.98 }}

            whileHover={{ scale: 1.02 }}

          >

            <div className="flex items-center gap-3">

              <motion.div

                className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center"

                animate={{ rotate: [0, 10, -10, 0] }}

                transition={{ duration: 2, repeat: Infinity }}

              >

                <ShoppingCart className="w-5 h-5" />

              </motion.div>

              <div className="flex flex-col items-start">

                <span className="text-lg">Go to Cart</span>

                <span className="text-sm text-green-200">{getCartItemCount()} items added</span>

              </div>

            </div>

            <div className="flex items-center bg-white/20 px-3 py-2 rounded-xl">

              <IndianRupee className="w-5 h-5" />

              <span className="text-lg font-bold">{getFinalTotal().toFixed(2)}</span>

            </div>

          </motion.button>

        </motion.div>

      )}



      {/* Curved Bottom Navigation with Centered Cart */}

      <div className="fixed bottom-0 left-0 right-0 z-50">

        {/* Background with curved top */}

        <div className="relative">

          <svg

            className="absolute bottom-0 w-full h-16 text-white"

            viewBox="0 0 375 64"

            fill="currentColor"

          >

            <path d="M0,64 L0,16 Q0,0 16,0 L130,0 Q140,0 145,8 L155,24 Q187.5,40 220,24 L230,8 Q235,0 245,0 L355,0 Q359,0 359,16 L359,64 Z" />

          </svg>



          {/* Navigation content */}

          <div className="relative bg-white/95 backdrop-blur-md rounded-t-3xl shadow-2xl border-t border-green-100">

            <div className="flex items-center justify-around px-6 py-2 max-w-md mx-auto">

              {/* Home */}

              <motion.button

                className="flex flex-col items-center p-2"

                whileTap={{ scale: 0.9 }}

                whileHover={{ scale: 1.1 }}

              >

                <Home className="w-6 h-6 text-purple-600" />

                <span className="text-xs text-purple-600 mt-1">Home</span>

              </motion.button>



              {/* View Offers */}

              <motion.button

                className="flex flex-col items-center p-2"

                whileTap={{ scale: 0.9 }}

                whileHover={{ scale: 1.1 }}

                onClick={() => setShowOffersModal(true)}

              >

                <div className="relative">

                  <CreditCard className={`w-6 h-6 ${offers.length > 0 ? 'text-purple-600' : 'text-gray-400'}`} />

                  {offers.length > 0 && (

                    <motion.span

                      className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"

                      initial={{ scale: 0 }}

                      animate={{ scale: 1 }}

                      transition={{ type: "spring", stiffness: 500, damping: 15 }}

                    />

                  )}

                </div>

                <span className={`text-xs mt-1 ${offers.length > 0 ? 'text-purple-600 font-medium' : 'text-gray-400'}`}>Offers</span>

              </motion.button>



              {/* Centered Cart Button */}

              <motion.button

                className="relative -mt-4"

                onClick={() => setShowCart(true)}

                whileTap={{ scale: 0.9 }}

                whileHover={{ scale: 1.05 }}

                animate={cartJiggle ? {

                  rotate: [0, -10, 10, -10, 10, 0],

                  scale: [1, 1.1, 1, 1.1, 1]

                } : {}}

                transition={{ duration: 0.6 }}

              >

                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full shadow-2xl flex items-center justify-center border-4 border-white">

                  <ShoppingCart className="w-7 h-7 text-white" />

                  {getCartItemCount() > 0 && (

                    <motion.span

                      className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center shadow-lg font-bold border-2 border-white"

                      initial={{ scale: 0 }}

                      animate={{ scale: 1 }}

                      transition={{ type: "spring", stiffness: 500, damping: 15 }}

                    >

                      {getCartItemCount()}

                    </motion.span>

                  )}

                </div>

                <span className="text-xs text-purple-600 mt-2 font-medium">Cart</span>

              </motion.button>



              {/* Menu */}

              <motion.button

                className="flex flex-col items-center p-2"

                whileTap={{ scale: 0.9 }}

                whileHover={{ scale: 1.1 }}

                onClick={() => setShowDedicatedMenu(true)}

              >

                <Utensils className="w-6 h-6 text-gray-400" />

                <span className="text-xs text-gray-400 mt-1">Menu</span>

              </motion.button>



              {/* Profile */}

              <motion.button

                className="flex flex-col items-center p-2"

                whileTap={{ scale: 0.9 }}

                whileHover={{ scale: 1.1 }}

                onClick={() => router.push('/auth/user-login')}

              >

                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center border border-purple-200">

                  <User className="w-4 h-4 text-purple-600" />

                </div>

                <span className="text-xs text-gray-400 mt-1">Profile</span>

              </motion.button>

            </div>

          </div>

        </div>

      </div>



      {/* Cart Modal */}

      {showCart && (

        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center">

          <div className="bg-white w-full sm:max-w-md sm:mx-4 rounded-t-lg sm:rounded-lg max-h-[90vh] overflow-hidden flex flex-col">

            {/* Cart Header - Fixed */}

            <div className="flex items-center justify-between p-4 border-b flex-shrink-0">

              <h2 className="text-lg font-semibold">Your Order</h2>

              <Button

                onClick={() => setShowCart(false)}

                variant="outline"

                size="sm"

                className="p-1"

              >

                <X className="w-4 h-4" />

              </Button>

            </div>



            {/* Scrollable Cart Items */}

            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 relative">

              {/* Scroll indicator gradients */}

              <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-white to-transparent pointer-events-none z-10"></div>

              <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white to-transparent pointer-events-none z-10"></div>



              <div className="p-4">

                {cart.map((item) => (

                  <div key={item.dish.id} className="flex items-center justify-between py-3 border-b last:border-b-0">

                    <div className="flex-1">

                      <h3 className="font-medium text-gray-900">{item.dish.name}</h3>

                      <div className="flex items-center text-purple-600 text-sm">

                        <IndianRupee className="w-4 h-4" />

                        <span>{item.dish.price.toFixed(2)}</span>

                      </div>

                    </div>



                    <div className="flex items-center gap-2">

                      <Button

                        onClick={() => removeFromCart(item.dish.id)}

                        size="sm"

                        variant="outline"

                        className="p-1 h-8 w-8"

                      >

                        <Minus className="w-4 h-4" />

                      </Button>

                      <span className="font-medium text-gray-900 min-w-[2rem] text-center">

                        {item.quantity}

                      </span>

                      <Button

                        onClick={() => addToCart(item.dish)}

                        size="sm"

                        variant="outline"

                        className="p-1 h-8 w-8"

                      >

                        <Plus className="w-4 h-4" />

                      </Button>

                    </div>

                  </div>

                ))}

              </div>

            </div>



            {/* Cart Footer - Fixed */}

            <div className="p-4 border-t bg-gray-50 flex-shrink-0">

              <div className="space-y-2 mb-4">

                <div className="flex items-center justify-between">

                  <span className="text-sm text-gray-600">Subtotal:</span>

                  <div className="flex items-center text-gray-900">

                    <IndianRupee className="w-4 h-4" />

                    <span>{getCartSubtotal().toFixed(2)}</span>

                  </div>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-sm text-gray-600">Handling Charge:</span>

                  <div className="flex items-center text-gray-900">

                    <IndianRupee className="w-4 h-4" />

                    <span>{getHandlingCharge().toFixed(2)}</span>

                  </div>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-sm text-gray-600">Payment Gateway Charge (2%):</span>

                  <div className="flex items-center text-gray-900">

                    <IndianRupee className="w-4 h-4" />

                    <span>{getPaymentGatewayCharge().toFixed(2)}</span>

                  </div>

                </div>

                <div className="flex items-center justify-between pt-2 border-t">

                  <span className="text-lg font-semibold">Total:</span>

                  <div className="flex items-center text-purple-600 font-bold text-xl">

                    <IndianRupee className="w-5 h-5" />

                    <span>{getFinalTotal().toFixed(2)}</span>

                  </div>

                </div>

              </div>



              <div className="flex gap-2">

                <Button

                  onClick={clearCart}

                  variant="outline"

                  className="flex-1"

                >

                  Clear Cart

                </Button>

                <Button

                  onClick={() => {

                    setShowCart(false)

                    setShowCheckout(true)

                  }}

                  className="flex-1 bg-purple-600 hover:bg-purple-700"

                >

                  Checkout

                </Button>

              </div>

            </div>

          </div>

        </div>

      )}



      {/* Checkout Modal */}

      {showCheckout && (

        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center">

          <div className="bg-white w-full sm:max-w-md sm:mx-4 rounded-t-lg sm:rounded-lg max-h-[90vh] overflow-hidden flex flex-col">

            {/* Checkout Header - Fixed */}

            <div className="flex items-center justify-between p-4 border-b flex-shrink-0">

              <h2 className="text-lg font-semibold">Order Details</h2>

              <Button

                onClick={() => setShowCheckout(false)}

                variant="outline"

                size="sm"

                className="p-1"

              >

                <X className="w-4 h-4" />

              </Button>

            </div>



            {/* Scrollable Content */}

            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 relative">

              {/* Scroll indicator gradient */}

              <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-white to-transparent pointer-events-none z-10"></div>

              <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-white to-transparent pointer-events-none z-10"></div>



              {/* Customer Info Form */}

              <div className="p-4 space-y-6">

                {/* Order Type Selection - Always show, but disable online if not enabled */}

                <div>

                  <Label className="text-base font-semibold text-gray-900 mb-3 block">Choose Order Type</Label>

                  <div className="grid grid-cols-2 gap-3">

                    <motion.button

                      onClick={() => setOrderType('dine_in')}

                      className={`py-4 px-4 rounded-xl border-2 transition-all ${orderType === 'dine_in'

                        ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-md'

                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'

                        }`}

                      whileTap={{ scale: 0.98 }}

                    >

                      <div className="flex flex-col items-center gap-2">

                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${orderType === 'dine_in' ? 'bg-purple-100' : 'bg-gray-100'

                          }`}>

                          <Utensils className="w-6 h-6" />

                        </div>

                        <div className="text-center">

                          <span className="text-sm font-semibold block">Dine In</span>

                          <span className="text-xs text-gray-500">Eat at restaurant</span>

                        </div>

                      </div>

                    </motion.button>



                    <motion.button

                      onClick={() => restaurant?.online_ordering_enabled && setOrderType('online')}

                      disabled={!restaurant?.online_ordering_enabled}

                      className={`py-4 px-4 rounded-xl border-2 transition-all ${!restaurant?.online_ordering_enabled

                        ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'

                        : orderType === 'online'

                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-md'

                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'

                        }`}

                      whileTap={restaurant?.online_ordering_enabled ? { scale: 0.98 } : {}}

                    >

                      <div className="flex flex-col items-center gap-2">

                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${!restaurant?.online_ordering_enabled

                          ? 'bg-gray-100'

                          : orderType === 'online'

                            ? 'bg-purple-100'

                            : 'bg-gray-100'

                          }`}>

                          <ShoppingCart className="w-6 h-6" />

                        </div>

                        <div className="text-center">

                          <span className="text-sm font-semibold block">Order Online</span>

                          <span className="text-xs text-gray-500">

                            {restaurant?.online_ordering_enabled ? 'Home delivery' : 'Not available'}

                          </span>

                        </div>

                      </div>

                    </motion.button>

                  </div>



                  {!restaurant?.online_ordering_enabled && (

                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">

                      <p className="text-sm text-amber-700">

                        <span className="font-medium">Online ordering is currently unavailable.</span>

                        Please choose dine-in option.

                      </p>

                    </div>

                  )}

                </div>



                <div>

                  <Label htmlFor="customerName" className="text-base font-medium text-gray-900">

                    Your Name <span className="text-red-500">*</span>

                  </Label>

                  <Input

                    id="customerName"

                    type="text"

                    placeholder="Enter your full name"

                    value={customerInfo.name}

                    onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}

                    className="mt-2 py-3 px-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0"

                  />

                </div>



                <div>

                  <Label htmlFor="customerPhone" className="text-base font-medium text-gray-900">

                    Phone Number <span className="text-red-500">*</span>

                  </Label>

                  <Input

                    id="customerPhone"

                    type="tel"

                    placeholder="Enter your 10-digit phone number"

                    value={customerInfo.phone}

                    onChange={(e) => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}

                    className="mt-2 py-3 px-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0"

                  />

                </div>



                {/* Conditional Field - Table Number or Address */}

                {orderType === 'dine_in' ? (

                  <div>

                    <Label htmlFor="tableNumber" className="text-base font-medium text-gray-900">

                      Table Number <span className="text-red-500">*</span>

                    </Label>

                    <Input

                      id="tableNumber"

                      type="text"

                      placeholder="e.g., Table 5, A1, etc."

                      value={customerInfo.tableNumber}

                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, tableNumber: e.target.value }))}

                      className="mt-2 py-3 px-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0"

                    />

                    <p className="text-sm text-gray-500 mt-1">

                      Please enter your table number as shown on your table

                    </p>

                  </div>

                ) : (

                  <div>

                    <Label htmlFor="customerAddress" className="text-base font-medium text-gray-900">

                      Delivery Address <span className="text-red-500">*</span>

                    </Label>

                    <textarea

                      id="customerAddress"

                      placeholder="Enter your complete delivery address with landmarks"

                      value={customerInfo.address}

                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, address: e.target.value }))}

                      className="mt-2 w-full py-3 px-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 resize-none"

                      rows={3}

                    />

                    <p className="text-sm text-gray-500 mt-1">

                      Include house number, street, area, and nearby landmarks

                    </p>

                  </div>

                )}



                {/* Customer Note Field */}

                <div>

                  <Label htmlFor="customerNote" className="text-base font-medium text-gray-900">

                    Special Instructions (Optional)

                  </Label>

                  <textarea

                    id="customerNote"

                    placeholder="Any special requests or dietary preferences? (e.g., less spicy, no onions, extra sauce)"

                    value={customerInfo.note}

                    onChange={(e) => setCustomerInfo(prev => ({ ...prev, note: e.target.value }))}

                    className="mt-2 w-full py-3 px-4 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 resize-none"

                    rows={3}

                    maxLength={500}

                  />

                  <p className="text-sm text-gray-500 mt-1">

                    Let us know how you'd like your food prepared (max 500 characters)

                  </p>

                </div>



                {/* Payment Method Selection - Only show if cash payment is enabled */}

                {cashPaymentEnabled && (

                  <div>

                    <Label className="text-base font-medium text-gray-900 mb-3 block">

                      Payment Method <span className="text-red-500">*</span>

                    </Label>

                    <div className="grid grid-cols-1 gap-3">

                      {/* Online Payment Option */}

                      <motion.button

                        onClick={() => setPaymentMethod('online')}

                        className={`py-4 px-4 rounded-xl border-2 transition-all ${paymentMethod === 'online'

                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-md'

                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'

                          }`}

                        whileTap={{ scale: 0.98 }}

                      >

                        <div className="flex items-center gap-3">

                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${paymentMethod === 'online' ? 'bg-purple-100' : 'bg-gray-100'

                            }`}>

                            <CreditCard className="w-5 h-5" />

                          </div>

                          <div className="text-left">

                            <span className="text-sm font-semibold block">Online Payment</span>

                            <span className="text-xs text-gray-500">Pay securely with UPI, Card, or Net Banking</span>

                          </div>

                        </div>

                      </motion.button>



                      {/* Cash Payment Option */}

                      <motion.button

                        onClick={() => setPaymentMethod('cash')}

                        className={`py-4 px-4 rounded-xl border-2 transition-all ${paymentMethod === 'cash'

                          ? 'border-purple-600 bg-purple-50 text-purple-700 shadow-md'

                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'

                          }`}

                        whileTap={{ scale: 0.98 }}

                      >

                        <div className="flex items-center gap-3">

                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${paymentMethod === 'cash' ? 'bg-purple-100' : 'bg-gray-100'

                            }`}>

                            <span className="text-lg">💵</span>

                          </div>

                          <div className="text-left">

                            <span className="text-sm font-semibold block">Cash Payment</span>

                            <span className="text-xs text-gray-500">Pay with cash when order is delivered/served</span>

                          </div>

                        </div>

                      </motion.button>

                    </div>



                    {/* Payment method info */}

                    {paymentMethod === 'online' && (

                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">

                        <p className="text-sm text-blue-700">

                          <span className="font-medium">Secure Online Payment:</span>

                          You'll be redirected to our secure payment gateway to complete your payment.

                        </p>

                      </div>

                    )}



                    {paymentMethod === 'cash' && (

                      <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">

                        <p className="text-sm text-green-700">

                          <span className="font-medium">Cash Payment:</span>

                          Your order will be placed immediately. Please have exact change ready when your order arrives.

                        </p>

                      </div>

                    )}

                  </div>

                )}



                {/* Offers & Coupons Section */}

                <div className="bg-white border border-gray-200 rounded-lg shadow-sm">

                  <div

                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"

                    onClick={() => setShowOffers(!showOffers)}

                  >

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 bg-gradient-to-r from-orange-100 to-red-100 rounded-full flex items-center justify-center">

                        <span className="text-orange-600 text-lg font-bold">%</span>

                      </div>

                      <div>

                        <h3 className="font-semibold text-gray-900">Offers & Coupons</h3>

                        <p className="text-xs text-gray-500">Save more on your order</p>

                      </div>

                    </div>

                    <div className="flex items-center gap-2">

                      {appliedCoupon && (

                        <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">

                          {appliedCoupon.code} Applied ✓

                        </span>

                      )}

                      <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showOffers ? 'rotate-180' : ''}`} />

                    </div>

                  </div>



                  {showOffers && (

                    <div className="px-4 pb-4 space-y-4 border-t border-gray-100">

                      {/* Promo Code Input */}

                      <div className="space-y-3 pt-4">

                        <div className="flex gap-2">

                          <div className="flex-1 relative">

                            <Input

                              type="text"

                              placeholder="Enter promo code"

                              value={promoCode}

                              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}

                              className="text-sm pl-4 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-0"

                            />

                          </div>

                          <Button

                            onClick={applyCoupon}

                            disabled={!promoCode || couponLoading || !customerInfo.phone || customerInfo.phone.length < 10}

                            size="sm"

                            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"

                          >

                            {couponLoading ? 'Applying...' : (!customerInfo.phone || customerInfo.phone.length < 10) ? 'Need Phone' : 'Apply'}

                          </Button>

                        </div>

                        {couponError && (

                          <div className="flex items-center gap-2 text-red-500 text-xs bg-red-50 p-2 rounded-lg">

                            <span>❌</span>

                            <span>{couponError}</span>

                          </div>

                        )}



                        {/* Phone Number Requirement Notice */}

                        {(!customerInfo.phone || customerInfo.phone.length < 10) && (

                          <div className="flex items-center gap-2 text-amber-600 text-xs bg-amber-50 p-2 rounded-lg border border-amber-200">

                            <span>📱</span>

                            <span>Please enter your phone number above to apply coupons</span>

                          </div>

                        )}

                      </div>



                      {/* Available Offers */}

                      <div className="space-y-3">

                        <div className="flex items-center gap-2">

                          <span className="text-sm font-medium text-gray-700">Available Offers</span>

                          <div className="flex-1 h-px bg-gray-200"></div>

                        </div>



                        {offersLoading ? (

                          <div className="flex items-center justify-center py-8">

                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>

                            <span className="ml-2 text-sm text-gray-500">Loading offers...</span>

                          </div>

                        ) : offers.length > 0 ? (

                          <div className="relative">

                            {/* Horizontal Scrollable Container */}

                            <div className="flex gap-3 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 pb-2">

                              {offers.map((offer, index) => {

                                const isPercentage = offer.discount_type === 'percentage'

                                const colors = [

                                  { bg: 'from-orange-50 via-red-50 to-orange-50', border: 'border-orange-200', icon: 'from-orange-500 to-red-500', text: 'text-orange-600', button: 'border-orange-400 text-orange-600 hover:bg-orange-100' },

                                  { bg: 'from-blue-50 via-purple-50 to-blue-50', border: 'border-blue-200', icon: 'from-blue-500 to-purple-500', text: 'text-blue-600', button: 'border-blue-400 text-blue-600 hover:bg-blue-100' },

                                  { bg: 'from-green-50 via-emerald-50 to-green-50', border: 'border-green-200', icon: 'from-green-500 to-emerald-500', text: 'text-green-600', button: 'border-green-400 text-green-600 hover:bg-green-100' },

                                  { bg: 'from-purple-50 via-pink-50 to-purple-50', border: 'border-purple-200', icon: 'from-purple-500 to-pink-500', text: 'text-purple-600', button: 'border-purple-400 text-purple-600 hover:bg-purple-100' }

                                ]

                                const colorScheme = colors[index % colors.length]



                                return (

                                  <div key={offer.id} className={`relative overflow-hidden rounded-xl border ${colorScheme.border} bg-gradient-to-r ${colorScheme.bg} min-w-[280px] flex-shrink-0`}>

                                    <div className="flex items-center justify-between p-4">

                                      <div className="flex items-center gap-3">

                                        <div className={`w-12 h-12 bg-gradient-to-r ${colorScheme.icon} rounded-full flex items-center justify-center shadow-lg`}>

                                          <span className="text-white text-sm font-bold">

                                            {isPercentage ? `${offer.discount_value}%` : `₹${offer.discount_value}`}

                                          </span>

                                        </div>

                                        <div>

                                          <p className="text-sm font-bold text-gray-900">{offer.code || offer.title}</p>

                                          <p className="text-xs text-gray-600">

                                            {isPercentage

                                              ? `${offer.discount_value}% off${offer.minimum_order_value > 0 ? ` on orders above ₹${offer.minimum_order_value}` : ''}`

                                              : `Flat ₹${offer.discount_value} off${offer.minimum_order_value > 0 ? ` on orders above ₹${offer.minimum_order_value}` : ''}`

                                            }

                                          </p>

                                          <p className={`text-xs ${colorScheme.text} font-medium`}>

                                            {index === 0 ? '💰 Best Value' : index === 1 ? '🎉 Popular' : index === 2 ? '⭐ Limited Time' : '🔥 Special'}

                                          </p>

                                        </div>

                                      </div>

                                      <Button

                                        onClick={() => {

                                          if (offer.code) {

                                            setPromoCode(offer.code);

                                            applyCouponWithCode(offer.code);

                                          }

                                        }}

                                        size="sm"

                                        variant="outline"

                                        className={`text-xs ${colorScheme.button} font-medium px-4 py-2 whitespace-nowrap`}

                                        disabled={!offer.code || appliedCoupon?.code === offer.code || !customerInfo.phone || customerInfo.phone.length < 10}

                                      >

                                        {appliedCoupon?.code === offer.code ? 'Applied ✓' : (!customerInfo.phone || customerInfo.phone.length < 10) ? 'Need Phone' : 'Apply'}

                                      </Button>

                                    </div>

                                    <div className="absolute top-0 right-0 w-16 h-16 bg-white rounded-full -mr-8 -mt-8 opacity-10"></div>

                                  </div>

                                )

                              })}

                            </div>



                            {/* Scroll Indicator */}

                            {offers.length > 1 && (

                              <div className="flex justify-center mt-2">

                                <div className="flex items-center gap-1">

                                  <span className="text-xs text-gray-400">Swipe to see more offers</span>

                                  <span className="text-xs">👉</span>

                                </div>

                              </div>

                            )}

                          </div>

                        ) : (

                          <div className="text-center py-8">

                            <div className="text-4xl mb-2">🎁</div>

                            <p className="text-sm text-gray-500">No offers available at the moment</p>

                            <p className="text-xs text-gray-400">Check back later for exciting deals!</p>

                          </div>

                        )}

                      </div>

                    </div>

                  )}

                </div>



                {/* Order Summary */}

                <div className="bg-gray-50 p-3 rounded-lg">

                  <h3 className="font-medium mb-2">Order Summary</h3>

                  {cart.map((item) => (

                    <div key={item.dish.id} className="flex justify-between text-sm mb-1">

                      <span>{item.dish.name} x{item.quantity}</span>

                      <div className="flex items-center">

                        <IndianRupee className="w-3 h-3" />

                        <span>{(item.dish.price * item.quantity).toFixed(2)}</span>

                      </div>

                    </div>

                  ))}

                  <div className="border-t pt-2 mt-2 space-y-1">

                    <div className="flex justify-between text-sm">

                      <span>Subtotal:</span>

                      <div className="flex items-center">

                        <IndianRupee className="w-3 h-3" />

                        <span>{getCartSubtotal().toFixed(2)}</span>

                      </div>

                    </div>

                    {appliedCoupon && (

                      <div className={`flex justify-between text-sm px-2 py-1 rounded ${appliedCoupon.is_auto_applied

                        ? 'text-purple-600 bg-purple-50 border border-purple-200'

                        : 'text-green-600 bg-green-50'

                        }`}>

                        <div className="flex flex-col">

                          <span className="font-medium">

                            {appliedCoupon.is_auto_applied ? '🎁 Auto-Applied: ' : 'Discount: '}

                            {appliedCoupon.description || appliedCoupon.code}

                          </span>

                          {appliedCoupon.is_auto_applied && (

                            <button

                              onClick={() => {

                                setAppliedCoupon(null)

                                setUserRemovedAutoOffer(true)

                              }}

                              className="text-xs text-purple-600 underline text-left mt-1"

                            >

                              Remove offer

                            </button>

                          )}

                        </div>

                        <div className="flex items-center font-semibold">

                          <span>-</span>

                          <IndianRupee className="w-3 h-3" />

                          <span>{getDiscountAmount().toFixed(2)}</span>

                        </div>

                      </div>

                    )}

                    <div className="flex justify-between text-sm">

                      <span>Handling Charge:</span>

                      <div className="flex items-center">

                        <IndianRupee className="w-3 h-3" />

                        <span>{getHandlingCharge().toFixed(2)}</span>

                      </div>

                    </div>

                    {paymentMethod === 'online' && (

                      <div className="flex justify-between text-sm">

                        <span>Payment Gateway Charge (2%):</span>

                        <div className="flex items-center">

                          <IndianRupee className="w-3 h-3" />

                          <span>{getPaymentGatewayCharge().toFixed(2)}</span>

                        </div>

                      </div>

                    )}

                    <div className="flex justify-between font-bold pt-2 border-t-2 border-purple-200 bg-purple-50 px-2 py-2 rounded">

                      <span className="text-gray-900 text-base">Total:</span>

                      <div className="flex items-center text-purple-600 text-lg">

                        <IndianRupee className="w-5 h-5" />

                        <span className="text-xl">{getFinalTotalWithDiscount().toFixed(2)}</span>

                      </div>

                    </div>

                  </div>

                </div>

              </div>

            </div>



            {/* Checkout Footer - Fixed */}

            <div className="p-4 border-t bg-gray-50 flex-shrink-0">

              <div className="flex gap-2">

                <Button

                  onClick={() => {

                    setShowCheckout(false)

                    setShowCart(true)

                  }}

                  variant="outline"

                  className="flex-1"

                >

                  Back to Cart

                </Button>

                <Button

                  onClick={placeOrder}

                  disabled={

                    !customerInfo.name ||

                    !customerInfo.phone ||

                    (orderType === 'dine_in' && !customerInfo.tableNumber) ||

                    (orderType === 'online' && !customerInfo.address) ||

                    orderLoading

                  }

                  className="flex-1 bg-purple-600 hover:bg-purple-700"

                >

                  {orderLoading ? (
                    paymentMethod === 'online' ? 'Opening Payment...' : 'Placing Order...'
                  ) : (
                    paymentMethod === 'online' ? 'Proceed to Payment' : 'Place Order'
                  )}

                </Button>

              </div>

            </div>

          </div>

        </div>

      )}







      {/* Call Waiter Modal */}

      {showWaiterCallModal && (

        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">

          <motion.div

            initial={{ opacity: 0, scale: 0.9 }}

            animate={{ opacity: 1, scale: 1 }}

            exit={{ opacity: 0, scale: 0.9 }}

            className="bg-white rounded-xl shadow-xl max-w-md w-full"

          >

            {/* Modal Header */}

            <div className="flex items-center justify-between p-4 border-b">

              <div className="flex items-center gap-2">

                <Bell className="w-5 h-5 text-orange-500" />

                <h2 className="text-xl font-semibold text-gray-900">Call Waiter</h2>

              </div>

              <Button

                onClick={() => setShowWaiterCallModal(false)}

                variant="outline"

                size="sm"

                className="p-1"

              >

                <X className="w-4 h-4" />

              </Button>

            </div>



            {/* Modal Content */}

            <div className="p-6 space-y-4">

              <div className="text-center mb-4">

                <div className="text-4xl mb-2">🙋‍♂️</div>

                <p className="text-gray-600">Need assistance? Let us know your details and we'll send a waiter to your table.</p>

              </div>



              {/* Customer Name */}

              <div>

                <Label htmlFor="waiter-customer-name" className="text-sm font-medium text-gray-700">

                  Your Name *

                </Label>

                <Input

                  id="waiter-customer-name"

                  type="text"

                  placeholder="Enter your name"

                  value={waiterCallInfo.customerName}

                  onChange={(e) => setWaiterCallInfo(prev => ({ ...prev, customerName: e.target.value }))}

                  className="mt-1"

                />

              </div>



              {/* Table Number */}

              <div>

                <Label htmlFor="waiter-table-number" className="text-sm font-medium text-gray-700">

                  Table Number *

                </Label>

                <Input

                  id="waiter-table-number"

                  type="text"

                  placeholder="e.g., T1, Table 5, A12"

                  value={waiterCallInfo.tableNumber}

                  onChange={(e) => setWaiterCallInfo(prev => ({ ...prev, tableNumber: e.target.value }))}

                  className="mt-1"

                />

              </div>



              {/* Phone Number (Optional) */}

              <div>

                <Label htmlFor="waiter-phone" className="text-sm font-medium text-gray-700">

                  Phone Number (Optional)

                </Label>

                <Input

                  id="waiter-phone"

                  type="tel"

                  placeholder="Your phone number"

                  value={waiterCallInfo.customerPhone}

                  onChange={(e) => setWaiterCallInfo(prev => ({ ...prev, customerPhone: e.target.value }))}

                  className="mt-1"

                />

              </div>



              {/* Message */}

              <div>

                <Label htmlFor="waiter-message" className="text-sm font-medium text-gray-700">

                  What do you need help with?

                </Label>

                <textarea

                  id="waiter-message"

                  rows={3}

                  placeholder="e.g., Need menu recommendations, ready to order, need extra napkins..."

                  value={waiterCallInfo.message}

                  onChange={(e) => setWaiterCallInfo(prev => ({ ...prev, message: e.target.value }))}

                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"

                />

              </div>



              {/* Action Buttons */}

              <div className="flex gap-3 pt-4">

                <Button

                  onClick={() => setShowWaiterCallModal(false)}

                  variant="outline"

                  className="flex-1 border-gray-300 text-gray-700"

                  disabled={isCallingWaiter}

                >

                  Cancel

                </Button>

                <Button

                  onClick={callWaiter}

                  disabled={!waiterCallInfo.customerName || !waiterCallInfo.tableNumber || isCallingWaiter}

                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white"

                >

                  {isCallingWaiter ? (

                    <>

                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>

                      Calling...

                    </>

                  ) : (

                    <>

                      <Bell className="w-4 h-4 mr-2" />

                      Call Waiter

                    </>

                  )}

                </Button>

              </div>

            </div>

          </motion.div>

        </div>

      )}



      {/* Quantity Selection Modal */}

      {showQuantityModal && dishForQuantitySelection && (

        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">

          <motion.div

            initial={{ opacity: 0, scale: 0.9 }}

            animate={{ opacity: 1, scale: 1 }}

            exit={{ opacity: 0, scale: 0.9 }}

            className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto"

          >

            {/* Modal Header */}

            <div className="flex items-center justify-between mb-4">

              <h3 className="text-xl font-bold text-gray-900">Choose Size</h3>

              <button

                onClick={() => {

                  setShowQuantityModal(false)

                  setDishForQuantitySelection(null)

                }}

                className="p-2 hover:bg-gray-100 rounded-full"

              >

                <X className="w-5 h-5 text-gray-500" />

              </button>

            </div>



            {/* Dish Info */}

            <div className="mb-6">

              <div className="flex items-center gap-4 mb-4">

                {dishForQuantitySelection.image_url && (

                  <img

                    src={dishForQuantitySelection.image_url}

                    alt={dishForQuantitySelection.name}

                    className="w-16 h-16 object-cover rounded-lg"

                  />

                )}

                <div>

                  <h4 className="font-semibold text-gray-900">{dishForQuantitySelection.name}</h4>

                  <p className="text-sm text-gray-600">Select your preferred size</p>

                </div>

              </div>

            </div>



            {/* Quantity Options */}

            <div className="space-y-3">

              {dishForQuantitySelection.quantity_options

                ?.sort((a: any, b: any) => a.sort_order - b.sort_order)

                .map((option: any, idx: number) => (

                  <motion.button

                    key={idx}

                    onClick={() => addToCartWithQuantity(dishForQuantitySelection, option)}

                    className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-xl hover:border-purple-300 hover:bg-purple-50 transition-all"

                    whileTap={{ scale: 0.98 }}

                  >

                    <div className="flex items-center gap-3">

                      <div className="w-3 h-3 border-2 border-purple-600 rounded-full flex items-center justify-center">

                        {option.is_default && (

                          <div className="w-1.5 h-1.5 bg-purple-600 rounded-full"></div>

                        )}

                      </div>

                      <div className="text-left">

                        <span className="font-medium text-gray-900">{option.label}</span>

                        {option.is_default && (

                          <span className="text-xs text-purple-600 ml-2 bg-purple-100 px-2 py-0.5 rounded-full">

                            Popular

                          </span>

                        )}

                      </div>

                    </div>

                    <span className="font-bold text-lg text-purple-600">₹{option.price}</span>

                  </motion.button>

                ))}

            </div>



            {/* Cancel Button */}

            <button

              onClick={() => {

                setShowQuantityModal(false)

                setDishForQuantitySelection(null)

              }}

              className="w-full mt-6 py-3 text-gray-600 hover:text-gray-800 font-medium"

            >

              Cancel

            </button>

          </motion.div>

        </div>

      )}



      {/* Enhanced Dish Details Modal */}

      {showDishDetails && selectedDish && (

        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">

          <motion.div

            initial={{ opacity: 0, scale: 0.9 }}

            animate={{ opacity: 1, scale: 1 }}

            exit={{ opacity: 0, scale: 0.9 }}

            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"

          >

            {/* Modal Header with Close Button */}

            <div className="sticky top-0 bg-white rounded-t-2xl border-b border-gray-200 p-4 flex items-center justify-between z-10">

              <h2 className="text-xl font-bold text-gray-900">Dish Details</h2>

              <button

                onClick={() => {

                  setShowDishDetails(false)

                  setSelectedQuantityOption(null) // Reset selected option when closing modal

                }}

                className="p-2 hover:bg-gray-100 rounded-full transition-colors"

              >

                <X className="w-5 h-5 text-gray-500" />

              </button>

            </div>



            {/* Dish Image */}

            <div className="relative w-full h-64 overflow-hidden">

              {selectedDish.image_url ? (

                <img

                  src={selectedDish.image_url}

                  alt={selectedDish.name}

                  className="w-full h-full object-cover"

                />

              ) : (

                <div className="w-full h-full bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center">

                  <Utensils className="w-16 h-16 text-purple-400" />

                </div>

              )}



              {/* Availability Badge */}

              {selectedDish.is_available === false && (

                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">

                  <span className="bg-red-500 text-white px-4 py-2 rounded-full font-medium">

                    Not Available

                  </span>

                </div>

              )}

            </div>



            {/* Dish Content */}

            <div className="p-6 space-y-6">

              {/* Dish Header */}

              <div>

                <h3 className="text-2xl font-bold text-gray-900 mb-2">{selectedDish.name}</h3>

                <div className="flex items-center gap-3 mb-3">

                  {selectedDish.dish_type && (

                    <span className="px-3 py-1 bg-purple-100 text-purple-800 text-sm font-medium rounded-full">

                      {selectedDish.dish_type}

                    </span>

                  )}

                  <div className="flex items-center text-gray-500">

                    <Clock className="w-4 h-4 mr-1" />

                    <span className="text-sm">{selectedDish.preparation_time} min</span>

                  </div>

                  <div className="flex items-center text-yellow-500">

                    <Star className="w-4 h-4 mr-1 fill-current" />

                    <span className="text-sm">4.5</span>

                  </div>

                </div>

              </div>



              {/* Description */}

              {selectedDish.description && (

                <div>

                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Description</h4>

                  <p className="text-gray-700 leading-relaxed">{selectedDish.description}</p>

                </div>

              )}



              {/* Ingredients */}

              {selectedDish.ingredients && (

                <div>

                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Ingredients</h4>

                  <p className="text-gray-700 leading-relaxed">{selectedDish.ingredients}</p>

                </div>

              )}



              {/* Tags */}

              {selectedDish.tags && (

                <div>

                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Tags</h4>

                  <div className="flex flex-wrap gap-2">

                    {selectedDish.tags.split(',').map((tag: string, index: number) => (

                      <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">

                        {tag.trim()}

                      </span>

                    ))}

                  </div>

                </div>

              )}



              {/* Pricing Section */}

              <div className="border-t pt-6">

                <h4 className="text-lg font-semibold text-gray-900 mb-4">Pricing & Options</h4>



                {selectedDish.has_quantity_options && selectedDish.quantity_options && selectedDish.quantity_options.length > 0 ? (

                  <div className="space-y-3">

                    <p className="text-sm text-gray-600 mb-3">Choose your preferred size:</p>

                    {selectedDish.quantity_options

                      .sort((a: any, b: any) => a.sort_order - b.sort_order)

                      .map((option: any, idx: number) => {

                        const isSelected = selectedQuantityOption?.id === option.id ||

                          (!selectedQuantityOption && option.is_default)

                        return (

                          <motion.div

                            key={idx}

                            className={`flex items-center justify-between p-4 border-2 rounded-xl transition-all cursor-pointer ${isSelected

                              ? 'border-purple-600 bg-purple-50'

                              : 'border-gray-200 hover:border-purple-300'

                              }`}

                            whileTap={{ scale: 0.98 }}

                            onClick={() => setSelectedQuantityOption(option)}

                          >

                            <div className="flex items-center gap-3">

                              <div className={`w-4 h-4 rounded-full border-2 transition-colors ${isSelected

                                ? 'border-purple-600 bg-purple-600'

                                : 'border-gray-300'

                                }`}>

                                {isSelected && (

                                  <div className="w-2 h-2 bg-white rounded-full m-0.5"></div>

                                )}

                              </div>

                              <div>

                                <span className="font-medium text-gray-900">{option.label}</span>

                                {option.is_default && (

                                  <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">

                                    Popular

                                  </span>

                                )}

                              </div>

                            </div>

                            <div className="flex items-center gap-3">

                              <span className="font-bold text-lg text-purple-600">₹{option.price}</span>

                              {selectedDish.is_available !== false && (

                                <motion.button

                                  onClick={(e) => {

                                    e.stopPropagation()

                                    addToCartWithQuantity(selectedDish, option)

                                    setShowDishDetails(false)

                                  }}

                                  className="w-8 h-8 bg-purple-600 rounded-full shadow-md flex items-center justify-center hover:bg-purple-700 transition-colors"

                                  whileTap={{ scale: 0.95 }}

                                >

                                  <Plus className="w-4 h-4 text-white" />

                                </motion.button>

                              )}

                            </div>

                          </motion.div>

                        )

                      })}

                  </div>

                ) : (

                  <div className="flex items-center justify-between p-4 border-2 border-gray-200 rounded-xl">

                    <div>

                      <span className="text-lg font-medium text-gray-900">Standard Price</span>

                    </div>

                    <div className="flex items-center gap-3">

                      <span className="font-bold text-xl text-purple-600">₹{getDefaultPrice(selectedDish)}</span>

                      {selectedDish.is_available !== false && (

                        <motion.button

                          onClick={() => {

                            const dishToAdd = {

                              ...selectedDish,

                              price: getDefaultPrice(selectedDish)

                            }

                            addToCart(dishToAdd)

                            setShowDishDetails(false)

                          }}

                          className="w-10 h-10 bg-purple-600 rounded-full shadow-md flex items-center justify-center hover:bg-purple-700 transition-colors"

                          whileTap={{ scale: 0.95 }}

                        >

                          <Plus className="w-5 h-5 text-white" />

                        </motion.button>

                      )}

                    </div>

                  </div>

                )}

              </div>



              {/* Action Buttons */}

              <div className="flex gap-3 pt-4">

                <Button

                  onClick={() => {

                    setShowDishDetails(false)

                    setSelectedQuantityOption(null) // Reset selected option when closing modal

                  }}

                  variant="outline"

                  className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"

                >

                  Close

                </Button>

                {selectedDish.is_available !== false && (

                  <Button

                    onClick={() => {

                      if (selectedDish.has_quantity_options && selectedDish.quantity_options && selectedDish.quantity_options.length > 0) {

                        // Use the selected option or default to the first/default option

                        const optionToAdd = selectedQuantityOption ||

                          selectedDish.quantity_options.find((opt: any) => opt.is_default) ||

                          selectedDish.quantity_options[0]

                        addToCartWithQuantity(selectedDish, optionToAdd)

                      } else {

                        // For regular dishes

                        const dishToAdd = {

                          ...selectedDish,

                          price: getDefaultPrice(selectedDish)

                        }

                        addToCart(dishToAdd)

                      }

                      setShowDishDetails(false)

                      setSelectedQuantityOption(null) // Reset selected option after adding to cart

                    }}

                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"

                  >

                    <Plus className="w-4 h-4 mr-2" />

                    Add to Cart

                  </Button>

                )}

              </div>

            </div>

          </motion.div>

        </div>

      )}



      {/* Quantity Selection Modal */}

      {showQuantityModal && dishForQuantitySelection && (

        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">

          <motion.div

            initial={{ opacity: 0, scale: 0.9 }}

            animate={{ opacity: 1, scale: 1 }}

            exit={{ opacity: 0, scale: 0.9 }}

            className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-hidden"

          >

            {/* Modal Header */}

            <div className="flex items-center justify-between p-4 border-b">

              <h2 className="text-xl font-semibold text-gray-900">Choose Size</h2>

              <button

                onClick={() => {

                  setShowQuantityModal(false)

                  setDishForQuantitySelection(null)

                }}

                className="p-2 hover:bg-gray-100 rounded-full transition-colors"

              >

                <X className="w-5 h-5 text-gray-500" />

              </button>

            </div>



            {/* Dish Info */}

            <div className="p-4 border-b bg-gray-50">

              <div className="flex items-center gap-3">

                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">

                  <Utensils className="w-6 h-6 text-purple-600" />

                </div>

                <div>

                  <h3 className="font-semibold text-gray-900">{dishForQuantitySelection.name}</h3>

                  <p className="text-sm text-gray-600">{dishForQuantitySelection.dish_type}</p>

                </div>

              </div>

            </div>



            {/* Quantity Options */}

            <div className="p-4 space-y-3 max-h-96 overflow-y-auto">

              <p className="text-sm text-gray-600 mb-4">Choose your preferred size:</p>

              {dishForQuantitySelection.quantity_options

                ?.sort((a: any, b: any) => a.sort_order - b.sort_order)

                .map((option: any, idx: number) => (

                  <motion.button

                    key={idx}

                    onClick={() => addToCartWithQuantity(dishForQuantitySelection, option)}

                    className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-xl hover:border-purple-300 hover:bg-purple-50 transition-all group"

                    whileTap={{ scale: 0.98 }}

                  >

                    <div className="flex items-center gap-3">

                      <div className="w-5 h-5 rounded-full border-2 border-gray-300 group-hover:border-purple-600 transition-colors">

                        <div className="w-3 h-3 bg-purple-600 rounded-full m-0.5 opacity-0 group-hover:opacity-100 transition-opacity"></div>

                      </div>

                      <div className="text-left">

                        <span className="font-medium text-gray-900 block">{option.label}</span>

                        {option.is_default && (

                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">

                            Popular

                          </span>

                        )}

                      </div>

                    </div>

                    <div className="flex items-center gap-3">

                      <span className="font-bold text-lg text-purple-600">₹{option.price}</span>

                      <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center group-hover:bg-purple-700 transition-colors">

                        <Plus className="w-4 h-4 text-white" />

                      </div>

                    </div>

                  </motion.button>

                ))}

            </div>



            {/* Modal Footer */}

            <div className="p-4 border-t bg-gray-50">

              <Button

                onClick={() => {

                  setShowQuantityModal(false)

                  setDishForQuantitySelection(null)

                }}

                variant="outline"

                className="w-full"

              >

                Cancel

              </Button>

            </div>

          </motion.div>

        </div>

      )}

      {/* Offers Modal */}
      {showOffersModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-purple-500 to-purple-600">
              <div className="flex items-center gap-2">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-xl"
                >
                  🎉
                </motion.div>
                <h2 className="text-xl font-semibold text-white">Special Offers</h2>
              </div>
              <button
                onClick={() => setShowOffersModal(false)}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Offers Content */}
            <div className="p-4 max-h-96 overflow-y-auto">
              {offers.length > 0 ? (
                <div className="space-y-4">
                  {offers.map((offer, index) => {
                    const getOfferIcon = (type: string, discountType: string) => {
                      if (type === 'coupon') return '🎫'
                      if (discountType === 'percentage') return '💰'
                      if (discountType === 'fixed_amount') return '💵'
                      if (discountType === 'bogo') return '🎁'
                      if (discountType === 'combo') return '🍽️'
                      return '🎉'
                    }

                    const getDiscountText = (offer: any) => {
                      if (offer.discount_type === 'percentage') {
                        return `${offer.discount_value}% OFF`
                      } else if (offer.discount_type === 'fixed_amount') {
                        return `₹${offer.discount_value} OFF`
                      } else if (offer.discount_type === 'bogo') {
                        return 'Buy 1 Get 1'
                      } else if (offer.discount_type === 'combo') {
                        return 'Combo Deal'
                      }
                      return 'Special Offer'
                    }

                    const getOfferDescription = (offer: any) => {
                      let desc = offer.description || ''
                      if (offer.minimum_order_value > 0) {
                        desc += ` (Min order: ₹${offer.minimum_order_value})`
                      }
                      return desc
                    }

                    return (
                      <motion.div
                        key={offer.id}
                        className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 relative overflow-hidden shadow-lg border border-purple-400/20"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: index * 0.1,
                          ease: [0.25, 0.46, 0.45, 0.94]
                        }}
                      >
                        {/* Background pattern */}
                        <div className="absolute inset-0 bg-white/5 rounded-xl"></div>
                        <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -mr-8 -mt-8"></div>

                        <div className="relative z-10">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{getOfferIcon(offer.type, offer.discount_type)}</span>
                              <span className="text-white/90 text-xs font-medium bg-white/20 px-2 py-1 rounded-full">
                                {offer.type === 'coupon' ? `Code: ${offer.code}` : 'Auto Applied'}
                              </span>
                            </div>
                          </div>

                          <h3 className="text-white font-bold text-base mb-2 leading-tight">
                            {offer.title}
                          </h3>

                          <p className="text-white/90 text-sm mb-3 leading-relaxed">
                            {getOfferDescription(offer)}
                          </p>

                          <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-2 inline-block">
                            <span className="text-white font-bold text-sm">
                              {getDiscountText(offer)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <motion.div
                    className="text-6xl mb-4"
                    animate={{
                      rotate: [0, 10, -10, 0],
                      scale: [1, 1.1, 1]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      repeatType: "reverse"
                    }}
                  >
                    🎁
                  </motion.div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    No Offers Available Now
                  </h3>
                  <p className="text-gray-600 text-sm">
                    Check back later for exciting deals and discounts!
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-gray-50">
              <Button
                onClick={() => setShowOffersModal(false)}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white"
              >
                Close
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Dedicated Menu View */}
      {showDedicatedMenu && (
        <div className="fixed inset-0 bg-white z-40 flex flex-col pb-20">
          {/* Header */}
          <div className="bg-white shadow-sm border-b border-gray-200 px-4 lg:px-8 py-4">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowDedicatedMenu(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Menu</h1>
                  <p className="text-sm text-gray-600">{restaurant?.name}</p>
                </div>
              </div>

              {/* Search in menu */}
              <div className="flex-1 max-w-md lg:max-w-lg mx-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search dishes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 py-2 bg-gray-50 border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-400 focus:border-purple-400 w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Category Filter */}
          <div className="bg-white border-b border-gray-100 px-4 lg:px-6 py-3">
            <div className="max-w-4xl mx-auto">
              <div className="flex gap-2 overflow-x-auto lg:overflow-x-visible lg:flex-wrap lg:justify-start pb-1" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {getCategories().map((category) => {
                  const isActive = selectedCategory === category.toLowerCase();
                  return (
                    <motion.button
                      key={category}
                      onClick={() => setSelectedCategory(category.toLowerCase())}
                      className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${isActive
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      whileTap={{ scale: 0.95 }}
                    >
                      {category === 'all' ? 'All Items' : category}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Menu Items List */}
          <div className="flex-1 overflow-y-auto bg-gray-50">
            <div className="p-4 lg:p-6 max-w-4xl mx-auto">
              <div className="space-y-3 lg:space-y-4">
                {filteredDishes.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-4xl mb-4">🔍</div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No dishes found</h3>
                    <p className="text-gray-600">Try adjusting your search or filters</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {filteredDishes.map((dish, index) => (
                      <motion.div
                        key={dish.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{
                          duration: 0.2,
                          delay: index * 0.02,
                          ease: [0.25, 0.46, 0.45, 0.94]
                        }}
                        className={`bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex items-center gap-4 ${dish.is_available !== false
                          ? 'hover:shadow-md transition-shadow cursor-pointer'
                          : 'opacity-60 cursor-not-allowed'
                          }`}
                        onClick={() => {
                          if (dish.is_available !== false) {
                            setSelectedDish(dish)
                            setSelectedQuantityOption(null)
                            setShowDishDetails(true)
                          }
                        }}
                      >
                        {/* Dish Image */}
                        <div className="w-20 h-20 flex-shrink-0 relative">
                          {dish.image_url ? (
                            <img
                              src={dish.image_url}
                              alt={dish.name}
                              className={`w-full h-full object-cover rounded-lg ${dish.is_available === false ? 'grayscale' : ''
                                }`}
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                              <Utensils className={`w-8 h-8 ${dish.is_available !== false ? 'text-gray-400' : 'text-gray-300'
                                }`} />
                            </div>
                          )}

                          {/* Not Available Overlay */}
                          {dish.is_available === false && (
                            <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                              <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-medium">
                                Not Available
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Dish Info */}
                        <div className="flex-1 min-w-0">
                          <h3 className={`font-bold text-base mb-1 leading-tight ${dish.is_available !== false ? 'text-gray-900' : 'text-gray-500'
                            }`}>
                            {dish.name}
                          </h3>

                          {dish.description && (
                            <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                              {dish.description}
                            </p>
                          )}

                          <div className="flex items-center gap-2">
                            <span className={`font-bold text-lg ${dish.is_available !== false ? 'text-purple-600' : 'text-gray-400'
                              }`}>
                              ₹{getDefaultPrice(dish)}
                            </span>
                            {dish.has_quantity_options && dish.quantity_options && dish.quantity_options.length > 0 && (
                              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                Multiple sizes
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex-shrink-0">
                          {dish.is_available !== false ? (
                            getCartItemQuantity(dish.id) === 0 ? (
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleAddToCartClick(dish)
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium text-sm shadow-md flex items-center gap-2"
                                whileTap={{ scale: 0.95 }}
                                whileHover={{ scale: 1.02 }}
                                transition={{ duration: 0.1 }}
                              >
                                <Plus className="w-4 h-4" />
                                Add
                              </motion.button>
                            ) : (
                              <div className="flex items-center gap-3 bg-purple-50 rounded-lg p-2">
                                <motion.button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    removeFromCart(dish.id)
                                  }}
                                  className="w-8 h-8 bg-purple-600 hover:bg-purple-700 rounded-full shadow-md flex items-center justify-center"
                                  whileTap={{ scale: 0.88 }}
                                  whileHover={{ scale: 1.08 }}
                                  transition={{ duration: 0.1 }}
                                >
                                  <Minus className="w-4 h-4 text-white" />
                                </motion.button>

                                <span className="font-bold text-lg min-w-[2rem] text-center text-gray-900">
                                  {getCartItemQuantity(dish.id)}
                                </span>

                                <motion.button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleAddToCartClick(dish)
                                  }}
                                  className="w-8 h-8 bg-purple-600 hover:bg-purple-700 rounded-full shadow-md flex items-center justify-center"
                                  whileTap={{ scale: 0.88 }}
                                  whileHover={{ scale: 1.08 }}
                                  transition={{ duration: 0.1 }}
                                >
                                  <Plus className="w-4 h-4 text-white" />
                                </motion.button>
                              </div>
                            )
                          ) : (
                            <div className="bg-gray-200 text-gray-500 px-4 py-2 rounded-lg text-sm font-medium">
                              Unavailable
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Cart Button (if items in cart) */}
          {getCartItemCount() > 0 && (
            <div className="bg-white border-t border-gray-200 p-4 lg:p-6">
              <div className="max-w-md mx-auto">
                <motion.button
                  onClick={() => {
                    setShowDedicatedMenu(false)
                    setShowCart(true)
                  }}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 px-6 rounded-xl shadow-lg flex items-center justify-between font-semibold"
                  whileTap={{ scale: 0.98 }}
                  whileHover={{ scale: 1.01 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <span>View Cart ({getCartItemCount()} items)</span>
                  </div>
                  <div className="flex items-center bg-white/20 px-3 py-1 rounded-lg">
                    <IndianRupee className="w-4 h-4" />
                    <span className="font-bold">{getFinalTotal().toFixed(2)}</span>
                  </div>
                </motion.button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>

  )

}