'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Clock, User, ArrowRight, ExternalLink, Search, Filter } from 'lucide-react'
import { Comfortaa } from 'next/font/google'
import HyperspeedEffect from '@/components/HyperspeedEffect'
import { hyperspeedPresets } from '@/components/hyperspeedPresets'

const comfortaa = Comfortaa({ subsets: ['latin'] })

interface BlogPost {
  id: number
  title: {
    rendered: string
  }
  excerpt: {
    rendered: string
  }
  content: {
    rendered: string
  }
  date: string
  link: string
  author: number
  featured_media: number
  _embedded?: {
    author?: Array<{
      id: number
      name: string
      slug: string
    }>
    'wp:featuredmedia'?: Array<{
      id: number
      source_url: string
      alt_text: string
    }>
  }
}

export default function BlogsPage() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filteredPosts, setFilteredPosts] = useState<BlogPost[]>([])
  const [usingFallback, setUsingFallback] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMorePosts, setHasMorePosts] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState<number | null>(null)

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true)
        const params = new URLSearchParams()
        params.set('per_page', '10')
        if (searchTerm) params.set('search', searchTerm)
        const response = await fetch(`/api/wordpress-posts?${params.toString()}`)
        
        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.message || 'Failed to fetch blog posts')
        }
        
        const data = await response.json()
        setPosts(data)
        setFilteredPosts(data)
        
        // Check if we're using fallback data (real blog posts only)
        if (data.length > 0 && data[0].title.rendered.includes("The ServeNow Standard")) {
          setUsingFallback(true)
        }
        
        // Pagination headers
        const totalPagesHeader = response.headers.get('x-total-pages') || response.headers.get('X-Total-Pages')
        const totalHeader = response.headers.get('x-total') || response.headers.get('X-Total')
        const parsedTotalPages = totalPagesHeader ? parseInt(totalPagesHeader, 10) : null
        setTotalPages(parsedTotalPages)
        setCurrentPage(1)
        // Check if there are more posts available
        setHasMorePosts(parsedTotalPages ? 1 < parsedTotalPages : data.length >= 10)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchPosts()
  }, [])

  useEffect(() => {
    // When search term changes, refetch from API to leverage WordPress search
    const debounce = setTimeout(async () => {
      try {
        if (searchTerm.trim() === '') {
          setFilteredPosts(posts)
          setCurrentPage(1)
          setHasMorePosts(totalPages ? 1 < totalPages : posts.length >= 10)
          return
        }
        setLoading(true)
        const params = new URLSearchParams()
        params.set('per_page', '10')
        params.set('search', searchTerm)
        const response = await fetch(`/api/wordpress-posts?${params.toString()}`)
        if (response.ok) {
          const data = await response.json()
          setFilteredPosts(data)
          setPosts(data)
          const totalPagesHeader = response.headers.get('x-total-pages') || response.headers.get('X-Total-Pages')
          const parsedTotalPages = totalPagesHeader ? parseInt(totalPagesHeader, 10) : null
          setTotalPages(parsedTotalPages)
          setCurrentPage(1)
          setHasMorePosts(parsedTotalPages ? 1 < parsedTotalPages : data.length >= 10)
        }
      } finally {
        setLoading(false)
      }
    }, 400)
    return () => clearTimeout(debounce)
  }, [searchTerm])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const stripHtml = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    return doc.body.textContent || ''
  }

  const loadMorePosts = async () => {
    if (loadingMore || !hasMorePosts) return
    
    try {
      setLoadingMore(true)
      const nextPage = currentPage + 1
      const params = new URLSearchParams()
      params.set('per_page', '10')
      params.set('page', String(nextPage))
      if (searchTerm) params.set('search', searchTerm)
      const response = await fetch(`/api/wordpress-posts?${params.toString()}`)
      
      if (response.ok) {
        const newPosts = await response.json()
        if (newPosts.length > 0) {
          setPosts(prev => [...prev, ...newPosts])
          setFilteredPosts(prev => [...prev, ...newPosts])
          const totalPagesHeader = response.headers.get('x-total-pages') || response.headers.get('X-Total-Pages')
          const parsedTotalPages = totalPagesHeader ? parseInt(totalPagesHeader, 10) : totalPages
          setTotalPages(parsedTotalPages ?? null)
          setCurrentPage(nextPage)
          setHasMorePosts(parsedTotalPages ? nextPage < parsedTotalPages : newPosts.length >= 10)
        } else {
          setHasMorePosts(false)
        }
      }
    } catch (err) {
      console.error('Error loading more posts:', err)
    } finally {
      setLoadingMore(false)
    }
  }

  const refreshPosts = async () => {
    try {
      setRefreshing(true)
      const params = new URLSearchParams()
      params.set('per_page', '10')
      params.set('page', '1')
      if (searchTerm) params.set('search', searchTerm)
      const response = await fetch(`/api/wordpress-posts?${params.toString()}`)
      
      if (response.ok) {
        const data = await response.json()
        setPosts(data)
        setFilteredPosts(data)
        setUsingFallback(data.length > 0 && data[0].title.rendered.includes("The Servenow Standard"))
        const totalPagesHeader = response.headers.get('x-total-pages') || response.headers.get('X-Total-Pages')
        const parsedTotalPages = totalPagesHeader ? parseInt(totalPagesHeader, 10) : null
        setTotalPages(parsedTotalPages)
        setCurrentPage(1)
        setHasMorePosts(parsedTotalPages ? 1 < parsedTotalPages : data.length >= 10)
      }
    } catch (err) {
      console.error('Error refreshing posts:', err)
    } finally {
      setRefreshing(false)
    }
  }

  const getFeaturedImage = (post: BlogPost) => {
    return post._embedded?.['wp:featuredmedia']?.[0]?.source_url || '/logo-black.png'
  }

  const getAuthorName = (post: BlogPost) => {
    return post._embedded?.author?.[0]?.name || 'ServeNow Team'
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
            <p className="text-white text-lg">Loading blog posts...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`min-h-screen bg-black ${comfortaa.className}`}>
        <div className="fixed inset-0 -top-20 z-0 h-screen w-screen">
          <HyperspeedEffect
            effectOptions={hyperspeedPresets.one}
            className="opacity-90"
          />
        </div>
        <div className="relative min-h-screen flex items-center justify-center pt-20">
          <div className="text-center max-w-2xl mx-auto px-4">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-8 leading-tight drop-shadow-lg">
              ServeNow Blog
            </h1>
            <p className="text-red-400 text-lg mb-4">Unable to load blog posts</p>
            <p className="text-gray-300 mb-8">{error}</p>
            <a
              href="https://servenowblogs.wordpress.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center bg-yellow-400 text-black px-8 py-4 rounded-lg font-semibold text-lg hover:bg-yellow-300 transition-colors"
            >
              Visit Our WordPress Blog Directly
              <ExternalLink className="ml-3 h-5 w-5" />
            </a>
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

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        <div className="container mx-auto px-4 py-20 relative z-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-8 leading-tight drop-shadow-lg">
              ServeNow Blog
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 mb-12 leading-relaxed max-w-3xl mx-auto drop-shadow-md">
              Insights, tips, and updates from the restaurant technology world. 
              Stay ahead with the latest trends and best practices.
            </p>
            {usingFallback && (
              <div className="bg-yellow-400/20 backdrop-blur-lg border border-yellow-400/30 rounded-2xl p-4 max-w-2xl mx-auto mb-8">
                <p className="text-yellow-200 text-sm">
                  <strong>Note:</strong> Currently showing available blog posts. More posts will appear as they are published on our WordPress blog.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Search and Filter Section */}
      <section className="bg-black/20 backdrop-blur-md py-12 relative z-10">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl mx-auto"
          >
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search blog posts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl px-12 py-4 text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent"
                />
              </div>
              <button
                onClick={refreshPosts}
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

      {/* Blog Posts Section */}
      <section className="bg-black/20 backdrop-blur-md py-20 relative z-10">
        <div className="container mx-auto px-4">
          {filteredPosts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <p className="text-gray-300 text-lg mb-4">
                {searchTerm ? 'No posts found matching your search.' : 'No blog posts available at the moment.'}
              </p>
              {!searchTerm && (
                <p className="text-gray-400 text-sm">
                  Check back soon for new content, or visit our{' '}
                  <a 
                    href="https://servenowblogs.wordpress.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-yellow-400 hover:text-yellow-300 underline"
                  >
                    WordPress blog directly
                  </a>
                  .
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
              {filteredPosts.map((post, index) => (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="bg-white/10 backdrop-blur-lg rounded-2xl overflow-hidden shadow-2xl border border-white/20 hover:bg-white/15 transition-all duration-300 group"
                >
                  {/* Featured Image */}
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={getFeaturedImage(post)}
                      alt={post.title.rendered}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Meta Info */}
                    <div className="flex items-center text-sm text-gray-300 mb-4 space-x-4">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatDate(post.date)}
                      </div>
                      <div className="flex items-center">
                        <User className="w-4 h-4 mr-1" />
                        {getAuthorName(post)}
                      </div>
                    </div>

                    {/* Title */}
                    <h2 className="text-xl font-bold text-white mb-3 line-clamp-2 group-hover:text-yellow-400 transition-colors">
                      {stripHtml(post.title.rendered)}
                    </h2>

                    {/* Excerpt */}
                    <p className="text-gray-300 text-sm leading-relaxed mb-4 line-clamp-3">
                      {stripHtml(post.excerpt.rendered)}
                    </p>

                    {/* Read More Button */}
                    <div className="flex items-center justify-between">
                      <a
                        href={post.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-yellow-400 hover:text-yellow-300 font-medium text-sm group-hover:translate-x-1 transition-all duration-200"
                      >
                        Read More
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </a>
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          )}
          
          {/* Load More Button */}
          {!searchTerm && hasMorePosts && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-center mt-12"
            >
              <button
                onClick={loadMorePosts}
                disabled={loadingMore}
                className="bg-white/10 backdrop-blur-lg border border-white/20 text-white px-8 py-4 rounded-2xl font-semibold text-lg hover:bg-white/15 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingMore ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Loading more posts...
                  </div>
                ) : (
                  'Load More Posts'
                )}
              </button>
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
              Stay Updated with ServeNow
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Get the latest insights, tips, and updates delivered directly to your inbox.
            </p>
            <a
              href="https://servenowblogs.wordpress.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center bg-yellow-400 text-black px-8 py-4 rounded-lg font-semibold text-lg hover:bg-yellow-300 transition-colors"
            >
              Visit Our WordPress Blog
              <ExternalLink className="ml-3 h-5 w-5" />
            </a>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
