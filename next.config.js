/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    missingSuspenseWithCSRBailout: false,
  },
  // Strip console.* in production builds (keep errors)
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error'] } : false,
  },
  // Optimize font loading
  optimizeFonts: true,
  // Disable linting and type checking during build for faster deployment
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Simplified webpack configuration
  webpack: (config, { dev, isServer }) => {
    // Only apply optimizations in production
    if (!dev && !isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            vendor: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
            },
          },
        },
      }
    }
    return config
  },
  // Force dynamic rendering for payment pages
  async headers() {
    return [
      {
        source: '/payment/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ]
  },
  // Async rewrites for subdomain routing
  async rewrites() {
    return {
      beforeFiles: [
        // Rewrite restaurant subdomain to /restaurant path (except root)
        {
          source: '/:path+', // Changed from /:path* to /:path+ to exclude root
          has: [
            {
              type: 'host',
              value: 'restaurants.servenow.in',
            },
          ],
          destination: '/restaurant/:path+',
        },
      ],
    }
  },
}

module.exports = nextConfig