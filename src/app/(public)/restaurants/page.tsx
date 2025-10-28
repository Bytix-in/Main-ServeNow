'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Store, MapPin, Utensils, ArrowRight, Search, ExternalLink, Navigation, MapPinned, X } from 'lucide-react'
import { Comfortaa } from 'next/font/google'
import HyperspeedEffect from '@/components/HyperspeedEffect'
import { hyperspeedPresets } from '@/components/hyperspeedPresets'

const comfortaa = Comfortaa({ subsets: ['latin'] })

type Restaurant = {
  id: string
  name: string
  slug: string
  address: string | null
  cuisine_tags: string | null
  seating_capacity: number | null
  restaurant_is_active: boolean | null
  online_ordering_enabled: boolean | null
}

export default function RestaurantsPage() {
  const router = useRouter()
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [locationMethod, setLocationMethod] = useState<'auto' | 'manual' | null>(null)
  const [manualLocation, setManualLocation] = useState('')
  const [userLocation, setUserLocation] = useState<{ city: string; state: string } | null>(null)
  const [gettingLocation, setGettingLocation] = useState(false)

  useEffect(() => {
    fetchRestaurants()
    
    // Check if location is saved in localStorage
    const savedLocation = localStorage.getItem('userLocation')
    const savedMethod = localStorage.getItem('locationMethod')
    
    if (savedLocation && savedMethod) {
      try {
        const location = JSON.parse(savedLocation)
        setUserLocation(location)
        setLocationMethod(savedMethod as 'auto' | 'manual')
        setShowLocationModal(false)
      } catch (error) {
        console.error('Error parsing saved location:', error)
        setShowLocationModal(true)
      }
    } else {
      setShowLocationModal(true)
    }
  }, [])

  const fetchRestaurants = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/restaurants')
      
      if (!response.ok) {
        throw new Error('Failed to fetch restaurants')
      }

      const data = await response.json()
      setRestaurants(data.restaurants || [])
      setFilteredRestaurants(data.restaurants || [])
    } catch (error) {
      console.error('Error fetching restaurants:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let filtered = restaurants

    // Filter by location if set
    if (userLocation) {
      filtered = filtered.filter(restaurant => {
        const address = restaurant.address?.toLowerCase() || ''
        return address.includes(userLocation.city.toLowerCase()) || 
               address.includes(userLocation.state.toLowerCase())
      })
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(restaurant =>
        restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        restaurant.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        restaurant.cuisine_tags?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredRestaurants(filtered)
  }, [searchQuery, restaurants, userLocation])

  const handleAutoLocation = async () => {
    setGettingLocation(true)
    
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser')
      setGettingLocation(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Use reverse geocoding to get location name
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&addressdetails=1`
          )
          const data = await response.json()
          
          console.log('Geocoding response:', data) // Debug log
          
          // Try multiple fields to get the city name
          const city = data.address?.city || 
                       data.address?.town || 
                       data.address?.village || 
                       data.address?.municipality ||
                       data.address?.county ||
                       data.address?.state_district ||
                       data.name ||
                       'Your Area'
          
          const state = data.address?.state || data.address?.region || ''
          
          console.log('Detected location:', { city, state }) // Debug log
          
          const location = { city, state }
          setUserLocation(location)
          setLocationMethod('auto')
          setShowLocationModal(false)
          
          // Save to localStorage
          localStorage.setItem('userLocation', JSON.stringify(location))
          localStorage.setItem('locationMethod', 'auto')
        } catch (error) {
          console.error('Error getting location name:', error)
          alert('Failed to get location details. Please try manual location.')
        } finally {
          setGettingLocation(false)
        }
      },
      (error) => {
        console.error('Error getting location:', error)
        let errorMessage = 'Unable to access your location. '
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage += 'Permission denied. Please enable location access in your browser settings.'
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage += 'Location information unavailable.'
            break
          case error.TIMEOUT:
            errorMessage += 'Location request timed out.'
            break
          default:
            errorMessage += 'An unknown error occurred.'
        }
        
        alert(errorMessage + ' Please try manual location.')
        setGettingLocation(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  const handleManualLocation = () => {
    if (!manualLocation.trim()) {
      alert('Please enter a location')
      return
    }

    // Parse the manual location (assuming format like "City, State" or just "City")
    const parts = manualLocation.split(',').map(p => p.trim())
    const city = parts[0] || ''
    const state = parts[1] || ''

    const location = { city, state }
    setUserLocation(location)
    setLocationMethod('manual')
    setShowLocationModal(false)
    
    // Save to localStorage
    localStorage.setItem('userLocation', JSON.stringify(location))
    localStorage.setItem('locationMethod', 'manual')
  }

  const clearLocation = () => {
    setUserLocation(null)
    setLocationMethod(null)
    setManualLocation('')
    setShowLocationModal(true)
    
    // Clear from localStorage
    localStorage.removeItem('userLocation')
    localStorage.removeItem('locationMethod')
  }

  const handleRestaurantClick = (slug: string) => {
    router.push(`/${slug}/menu`)
  }

  const parseCuisineTags = (tags: string | null): string[] => {
    if (!tags) return []
    try {
      return JSON.parse(tags)
    } catch {
      return tags.split(',').map(t => t.trim())
    }
  }

  const refreshRestaurants = async () => {
    try {
      setRefreshing(true)
      await fetchRestaurants()
    } finally {
      setRefreshing(false)
    }
  }

  if (loading) {
    return (
      <div className={`min-h-screen bg-black ${comfortaa.className}`}>
        <div className="fixed inset-0 -top-20 z-0 h-screen w-screen">
          <HyperspeedEffect
            effectOptions={hyperspeedPresets.one}
            className="opacity-90"
          />
        </div>
        <div className="relative min-h-screen flex items-center justify-center pt-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-white text-lg">Loading restaurants...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen bg-black ${comfortaa.className}`}>
      {/* Fixed Hyperspeed Background */}
      <div className="fixed inset-0 -top-20 z-0 h-screen w-screen">
        <HyperspeedEffect
          effectOptions={hyperspeedPresets.one}
          className="opacity-90"
        />
      </div>

      {/* Location Selection Modal */}
      <AnimatePresence>
        {showLocationModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-8 max-w-md w-full shadow-2xl"
            >
              <h2 className="text-3xl font-bold text-white mb-4 text-center">Choose Your Location</h2>
              <p className="text-gray-300 text-center mb-8">
                Select how you'd like to find restaurants near you
              </p>

              {/* Auto Location Button */}
              <button
                onClick={handleAutoLocation}
                disabled={gettingLocation}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white p-6 rounded-xl mb-4 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <div className="flex items-center justify-center gap-3">
                  <Navigation className="w-6 h-6 group-hover:rotate-45 transition-transform" />
                  <div className="text-left">
                    <div className="font-bold text-lg">Use Current Location</div>
                    <div className="text-sm text-white/80">Automatically detect your location</div>
                  </div>
                </div>
              </button>

              {/* Manual Location */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <MapPinned className="w-5 h-5 text-white" />
                  <span className="text-white font-semibold">Enter Location Manually</span>
                </div>
                <input
                  type="text"
                  placeholder="e.g., Bhubaneswar, Odisha"
                  value={manualLocation}
                  onChange={(e) => setManualLocation(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleManualLocation()}
                  className="w-full bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/30 mb-3"
                />
                <button
                  onClick={handleManualLocation}
                  className="w-full bg-white/10 hover:bg-white/20 border border-white/20 text-white py-3 rounded-xl font-semibold transition-all duration-300"
                >
                  Search This Location
                </button>
              </div>

              {/* Skip Button */}
              <button
                onClick={() => setShowLocationModal(false)}
                className="w-full text-gray-400 hover:text-white text-sm py-2 transition-colors"
              >
                Skip - Show All Restaurants
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Search Section */}
      <section className="bg-black/20 backdrop-blur-md py-12 relative z-10 pt-32">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl mx-auto"
          >
            {/* Location Indicator */}
            {userLocation && (
              <div className="mb-4 flex items-center justify-center gap-2 text-white">
                <MapPin className="w-4 h-4 text-green-400" />
                <span className="text-sm">
                  Showing restaurants near <strong>{userLocation.city}{userLocation.state && `, ${userLocation.state}`}</strong>
                </span>
                <button
                  onClick={clearLocation}
                  className="text-xs text-gray-400 hover:text-white underline ml-2"
                >
                  Change Location
                </button>
              </div>
            )}

            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search restaurants by name, location, or cuisine..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl px-12 py-4 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent"
                />
              </div>
              <button
                onClick={refreshRestaurants}
                disabled={refreshing}
                className="bg-white/10 backdrop-blur-lg border border-white/20 text-white px-6 py-4 rounded-2xl font-semibold hover:bg-white/15 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {refreshing ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Restaurants Section */}
      <section className="bg-black/20 backdrop-blur-md py-8 relative z-10">
        <div className="container mx-auto px-4">
          {filteredRestaurants.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-300 text-lg mb-4">
                {searchQuery ? 'No restaurants found matching your search.' : 'No restaurants available at the moment.'}
              </p>
              {!searchQuery && (
                <p className="text-gray-400 text-sm">
                  Check back soon for new restaurants.
                </p>
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto"
            >
              {filteredRestaurants.map((restaurant, index) => (
                <motion.article
                  key={restaurant.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="bg-white/10 backdrop-blur-lg rounded-2xl overflow-hidden shadow-2xl border border-white/20 hover:bg-white/15 transition-all duration-300 group cursor-pointer"
                  onClick={() => handleRestaurantClick(restaurant.slug)}
                >
                  {/* Restaurant Header */}
                  <div className="relative h-48 bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                    <Store className="w-20 h-20 text-white/80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    {restaurant.online_ordering_enabled && (
                      <div className="absolute top-4 right-4">
                        <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-medium">
                          Online Ordering
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Restaurant Name */}
                    <h2 className="text-xl font-bold text-white mb-3 group-hover:text-yellow-400 transition-colors">
                      {restaurant.name}
                    </h2>

                    {/* Address */}
                    {restaurant.address && (
                      <div className="flex items-start gap-2 text-gray-300 text-sm mb-4">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{restaurant.address}</span>
                      </div>
                    )}

                    {/* Cuisine Tags */}
                    {restaurant.cuisine_tags && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {parseCuisineTags(restaurant.cuisine_tags).slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-xs font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Restaurant Info */}
                    {restaurant.seating_capacity && (
                      <div className="flex items-center gap-2 text-gray-300 text-sm mb-4">
                        <Utensils className="w-4 h-4" />
                        <span>{restaurant.seating_capacity} seats</span>
                      </div>
                    )}

                    {/* View Menu Button */}
                    <div className="flex items-center justify-between">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRestaurantClick(restaurant.slug)
                        }}
                        className="inline-flex items-center text-yellow-400 hover:text-yellow-300 font-medium text-sm group-hover:translate-x-1 transition-all duration-200"
                      >
                        View Menu
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </button>
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-black/20 backdrop-blur-md py-20 relative z-10">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Want to List Your Restaurant?
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Join ServeNow and reach more customers with our powerful restaurant management platform.
            </p>
            <a
              href="/contact"
              className="inline-flex items-center bg-yellow-400 text-black px-8 py-4 rounded-lg font-semibold text-lg hover:bg-yellow-300 transition-colors"
            >
              Get Started Today
              <ArrowRight className="ml-3 h-5 w-5" />
            </a>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
