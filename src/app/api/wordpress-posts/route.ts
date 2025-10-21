import { NextRequest, NextResponse } from 'next/server'

// Function to parse RSS feed
async function parseRSSFeed(rssUrl: string) {
  try {
    const response = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'ServeNow-Blog-Integration/1.0',
      },
      signal: AbortSignal.timeout(5000)
    })
    
    if (!response.ok) return null
    
    const xmlText = await response.text()
    
    // Simple RSS parsing (you might want to use a proper XML parser in production)
    const posts = []
    const itemRegex = /<item>([\s\S]*?)<\/item>/g
    let match
    
    while ((match = itemRegex.exec(xmlText)) !== null && posts.length < 20) {
      const item = match[1]
      const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)
      const linkMatch = item.match(/<link>(.*?)<\/link>/)
      const descriptionMatch = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/)
      const pubDateMatch = item.match(/<pubDate>(.*?)<\/pubDate>/)
      
      if (titleMatch && linkMatch) {
        posts.push({
          id: posts.length + 1,
          title: {
            rendered: titleMatch[1]
          },
          excerpt: {
            rendered: descriptionMatch ? descriptionMatch[1] : ''
          },
          content: {
            rendered: descriptionMatch ? descriptionMatch[1] : ''
          },
          date: pubDateMatch ? new Date(pubDateMatch[1]).toISOString() : new Date().toISOString(),
          link: linkMatch[1],
          author: 1,
          featured_media: 0,
          _embedded: {
            author: [{
              id: 1,
              name: "ServeNow Team",
              slug: "servenow-team"
            }],
            'wp:featuredmedia': [{
              id: 8,
              source_url: "https://servenowblogs.wordpress.com/wp-content/uploads/2025/09/logo-white2.png",
              alt_text: "ServeNow Logo"
            }]
          }
        })
      }
    }
    
    return posts
  } catch (error) {
    console.error('Error parsing RSS feed:', error)
    return null
  }
}

// Real blog posts that exist on the WordPress site (from RSS feed)
const realBlogPosts = [
  {
    id: 1,
    title: {
      rendered: "The Servenow Standard: A Guest's Guide to Effortless Dining"
    },
    excerpt: {
      rendered: "Introduction In the delightful dance of dining out, every guest seeks an experience that is not only delicious but also seamlessly enjoyable. At the heart of a truly memorable meal lies the freedom to savor, to converse, and to simply be present. This is precisely the philosophy behind The Servenow Standard—an innovative approach designed to..."
    },
    content: {
      rendered: "Introduction In the delightful dance of dining out, every guest seeks an experience that is not only delicious but also seamlessly enjoyable. At the heart of a truly memorable meal lies the freedom to savor, to converse, and to simply be present. This is precisely the philosophy behind The Servenow Standard—an innovative approach designed to elevate your dining journey from the moment you arrive until your graceful departure."
    },
    date: "2025-09-13T13:53:32+00:00",
    link: "https://servenowblogs.wordpress.com/2025/09/13/the-servenow-standard-a-guests-guide-to-effortless-dining/",
    author: 1,
    featured_media: 0,
    _embedded: {
      author: [{
        id: 1,
        name: "Serve Now",
        slug: "serve-now"
      }],
      'wp:featuredmedia': [{
        id: 65,
        source_url: "https://servenowblogs.wordpress.com/wp-content/uploads/2025/09/screenshot-2025-09-13-190915.png",
        alt_text: "ServeNow Screenshot"
      }]
    }
  },
  {
    id: 2,
    title: {
      rendered: "The Quiet Revolution in Guest Experience"
    },
    excerpt: {
      rendered: "Introduction We've all experienced it: a wonderful evening at a restaurant or a relaxing moment in a hotel lounge, when small delays begin to interrupt the flow. A menu is missing, a question arises, another round of drinks is desired, or the bill is taking too long. These small pauses slowly chip away at what could have been a flawless experience."
    },
    content: {
      rendered: "Introduction We've all experienced it: a wonderful evening at a restaurant or a relaxing moment in a hotel lounge, when small delays begin to interrupt the flow. A menu is missing, a question arises, another round of drinks is desired, or the bill is taking too long. These small pauses slowly chip away at what could have been a flawless experience. In today's world, where effortless convenience defines expectations, hospitality too should feel just as smooth and seamless. That's exactly the quiet revolution Servenow brings."
    },
    date: "2025-09-13T12:47:35+00:00",
    link: "https://servenowblogs.wordpress.com/2025/09/13/the-quiet-revolution-in-guest-experience/",
    author: 1,
    featured_media: 0,
    _embedded: {
      author: [{
        id: 1,
        name: "Serve Now",
        slug: "serve-now"
      }],
      'wp:featuredmedia': [{
        id: 53,
        source_url: "https://servenowblogs.wordpress.com/wp-content/uploads/2025/09/whatsapp-image-2025-09-13-at-18.13.30_12e528f5.jpg",
        alt_text: "Guest Experience Image"
      }]
    }
  },
  {
    id: 3,
    title: {
      rendered: "Beyond the Scan: How Servenow Empowers Your Team to Redefine Hospitality"
    },
    excerpt: {
      rendered: "Introduction In the grand theatre of hospitality, every detail, every gesture, contributes to the overarching narrative of a guest's experience. From the soft glow of the ambient lighting to the perfectly chilled wine, from the welcoming smile at the entrance to the exquisite presentation of a signature dish – each element is meticulously curated. At..."
    },
    content: {
      rendered: "Introduction In the grand theatre of hospitality, every detail, every gesture, contributes to the overarching narrative of a guest's experience. From the soft glow of the ambient lighting to the perfectly chilled wine, from the welcoming smile at the entrance to the exquisite presentation of a signature dish – each element is meticulously curated. At the very heart of this intricate performance is your team: the servers, the hosts, the chefs, the bartenders – all working in a harmonious ballet, striving to create unforgettable moments."
    },
    date: "2025-09-13T10:45:05+00:00",
    link: "https://servenowblogs.wordpress.com/2025/09/13/beyond-the-scan-how-servenow-empowers-your-team-to-redefine-hospitality/",
    author: 1,
    featured_media: 0,
    _embedded: {
      author: [{
        id: 1,
        name: "Serve Now",
        slug: "serve-now"
      }],
      'wp:featuredmedia': [{
        id: 36,
        source_url: "https://servenowblogs.wordpress.com/wp-content/uploads/2025/09/whatsapp-image-2025-09-13-at-16.12.09_9db42fd2.jpg",
        alt_text: "Hospitality Team Image"
      }]
    }
  },
  {
    id: 4,
    title: {
      rendered: "From Kitchen Chaos to Culinary Cadence"
    },
    excerpt: {
      rendered: "1. Introduction In the intricate and often frenetic world behind the swing doors of any esteemed hotel or bustling restaurant, lies the true engine of its operation: the kitchen and the bar. This is where raw ingredients are transformed into exquisite dishes, where expertly mixed spirits become delightful concoctions, and where the promise of a memorable culinary experience is meticulously brought to life."
    },
    content: {
      rendered: "1. Introduction In the intricate and often frenetic world behind the swing doors of any esteemed hotel or bustling restaurant, lies the true engine of its operation: the kitchen and the bar. This is where raw ingredients are transformed into exquisite dishes, where expertly mixed spirits become delightful concoctions, and where the promise of a memorable culinary experience is meticulously brought to life. It is a realm of passion, precision, and relentless energy, demanding the utmost from its talented inhabitants."
    },
    date: "2025-09-12T13:02:58+00:00",
    link: "https://servenowblogs.wordpress.com/2025/09/12/from-kitchen-chaos-to-culinary-cadence/",
    author: 1,
    featured_media: 0,
    _embedded: {
      author: [{
        id: 1,
        name: "Serve Now",
        slug: "serve-now"
      }],
      'wp:featuredmedia': [{
        id: 21,
        source_url: "https://servenowblogs.wordpress.com/wp-content/uploads/2025/09/img-20250912-wa00071.jpg",
        alt_text: "Kitchen Workflow Image"
      }]
    }
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const perPage = parseInt(searchParams.get('per_page') || '10')
    const page = parseInt(searchParams.get('page') || '1')
    const search = searchParams.get('search') || ''
    const categories = searchParams.get('categories') || ''
    const tags = searchParams.get('tags') || ''
    
    // Try WordPress REST API endpoints first
    const baseParams = new URLSearchParams()
    baseParams.set('_embed', 'true')
    baseParams.set('per_page', String(Math.min(perPage, 20)))
    baseParams.set('page', String(page))
    baseParams.set('orderby', 'date')
    baseParams.set('order', 'desc')
    if (search) baseParams.set('search', search)
    if (categories) baseParams.set('categories', categories)
    if (tags) baseParams.set('tags', tags)

    const jsonEndpoints = [
      `https://servenowblogs.wordpress.com/wp-json/wp/v2/posts?${baseParams.toString()}`,
      `https://servenowblogs.wordpress.com/wp-json/wp/v2/posts?_embed=true&per_page=${Math.min(perPage, 20)}&page=${page}`,
      `https://servenowblogs.wordpress.com/wp-json/wp/v2/posts`
    ]

    for (const endpoint of jsonEndpoints) {
      try {
        console.log(`Trying WordPress JSON API: ${endpoint}`)
        
        const response = await fetch(endpoint, {
          headers: {
            'User-Agent': 'ServeNow-Blog-Integration/1.0',
            'Accept': 'application/json',
          },
          // Allow slower networks; avoid premature fallback to 4 hardcoded posts
          signal: AbortSignal.timeout(12000)
        })

        if (response.ok) {
          const data = await response.json()
          console.log(`Successfully fetched ${data.length} posts from WordPress JSON API`)
          const total = response.headers.get('x-wp-total') || response.headers.get('X-WP-Total') || undefined
          const totalPages = response.headers.get('x-wp-totalpages') || response.headers.get('X-WP-TotalPages') || undefined
          return new NextResponse(JSON.stringify(data), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
              ...(total ? { 'X-Total': total } : {}),
              ...(totalPages ? { 'X-Total-Pages': totalPages } : {}),
            },
          })
        } else {
          console.log(`WordPress JSON API endpoint ${endpoint} returned status: ${response.status}`)
        }
      } catch (apiError) {
        console.log(`WordPress JSON API endpoint ${endpoint} failed:`, apiError)
      }
    }

    // Try RSS feed as fallback (this should work and auto-update)
    console.log('Trying WordPress RSS feed...')
    const rssPosts = await parseRSSFeed('https://servenowblogs.wordpress.com/feed/')
    if (rssPosts && rssPosts.length > 0) {
      // Basic pagination for RSS fallback by slicing results
      const startIndex = (page - 1) * perPage
      const endIndex = startIndex + perPage
      const pagedRss = rssPosts.slice(startIndex, endIndex)
      const totalPagesEstimate = Math.max(1, Math.ceil(rssPosts.length / perPage))
      console.log(`Successfully fetched ${rssPosts.length} posts from WordPress RSS feed`)
      return new NextResponse(JSON.stringify(pagedRss), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120', // Shorter cache for fresher content
          'X-Total': String(rssPosts.length),
          'X-Total-Pages': String(totalPagesEstimate),
        },
      })
    }

    // Extra fallback: try WordPress.com public API (often works when site blocks direct JSON)
    try {
      const wpComParams = new URLSearchParams()
      wpComParams.set('_embed', 'true')
      wpComParams.set('per_page', String(Math.min(perPage, 20)))
      wpComParams.set('page', String(page))
      wpComParams.set('orderby', 'date')
      wpComParams.set('order', 'desc')
      if (search) wpComParams.set('search', search)
      if (categories) wpComParams.set('categories', categories)
      if (tags) wpComParams.set('tags', tags)

      const wpComUrl = `https://public-api.wordpress.com/wp/v2/sites/servenowblogs.wordpress.com/posts?${wpComParams.toString()}`
      console.log(`Trying WordPress.com public API: ${wpComUrl}`)
      const wpComResp = await fetch(wpComUrl, {
        headers: {
          'User-Agent': 'ServeNow-Blog-Integration/1.0',
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(12000)
      })
      if (wpComResp.ok) {
        const data = await wpComResp.json()
        const total = wpComResp.headers.get('x-wp-total') || wpComResp.headers.get('X-WP-Total') || undefined
        const totalPages = wpComResp.headers.get('x-wp-totalpages') || wpComResp.headers.get('X-WP-TotalPages') || undefined
        console.log(`Fetched ${Array.isArray(data) ? data.length : 0} posts from WordPress.com API`)
        return new NextResponse(JSON.stringify(data), {
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
            ...(total ? { 'X-Total': total } : {}),
            ...(totalPages ? { 'X-Total-Pages': totalPages } : {}),
          },
        })
      } else {
        console.log(`WordPress.com public API returned status: ${wpComResp.status}`)
      }
    } catch (wpComError) {
      console.log('WordPress.com public API failed:', wpComError)
    }

    // Fallback to real blog posts only
    const startIndex = (page - 1) * perPage
    const endIndex = startIndex + perPage
    const limitedPosts = realBlogPosts.slice(startIndex, endIndex)
    
    return new NextResponse(JSON.stringify(limitedPosts), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Total': String(realBlogPosts.length),
        'X-Total-Pages': String(Math.max(1, Math.ceil(realBlogPosts.length / perPage))),
      },
    })
  } catch (error) {
    console.error('Error fetching WordPress posts:', error)
    
    // Return real blog posts even on error
    return new NextResponse(JSON.stringify(realBlogPosts.slice(0, 1)), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        'X-Total': '1',
        'X-Total-Pages': '1',
      },
    })
  }
}
