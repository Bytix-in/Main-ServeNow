import type { Metadata } from 'next'
import './globals.css'
import { ReactQueryProvider } from '@/lib/react-query'
import { Providers } from '@/components/providers/Providers'

// Using system fonts to avoid Google Fonts timeout issues
// You can add Google Fonts via CDN in the head section if needed

export const metadata: Metadata = {
  title: 'ServeNow - Restaurant Management SaaS',
  description: 'Modern restaurant management platform built with Next.js 14',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/ServeNow-Black.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/ServeNow-Black.svg',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Fonts via CDN - loads asynchronously without blocking */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Comfortaa:wght@400;500;600;700&display=swap" 
          rel="stylesheet"
          media="print"
          onLoad="this.media='all'"
        />
        <noscript>
          <link 
            href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Comfortaa:wght@400;500;600;700&display=swap" 
            rel="stylesheet"
          />
        </noscript>
        
        <link rel="preconnect" href="https://checkout.razorpay.com" />
        <link rel="dns-prefetch" href="https://checkout.razorpay.com" />
        <script 
          src="https://checkout.razorpay.com/v1/checkout.js" 
          async
        ></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Preload Razorpay SDK
              window.razorpayLoaded = false;
              window.razorpayLoadPromise = new Promise((resolve) => {
                if (window.Razorpay) {
                  window.razorpayLoaded = true;
                  resolve(true);
                } else {
                  const checkRazorpay = setInterval(() => {
                    if (window.Razorpay) {
                      window.razorpayLoaded = true;
                      clearInterval(checkRazorpay);
                      resolve(true);
                    }
                  }, 50);
                  // Timeout after 10 seconds
                  setTimeout(() => {
                    clearInterval(checkRazorpay);
                    resolve(false);
                  }, 10000);
                }
              });
              
              // Register service worker for notifications
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js')
                    .then((registration) => {
                      // Service worker registered successfully
                    })
                    .catch((registrationError) => {
                      // Service worker registration failed
                    });
                });
              }
            `,
          }}
        />
      </head>
      <body style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
        <Providers>
          <ReactQueryProvider>
            {children}
          </ReactQueryProvider>
        </Providers>
      </body>
    </html>
  )
}