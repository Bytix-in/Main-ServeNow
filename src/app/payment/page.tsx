"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function PaymentPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) {
      setError('Missing order information');
      setLoading(false);
      return;
    }

    // Add a small delay to ensure all params are loaded
    const timer = setTimeout(() => {
      initializePayment();
    }, 500);

    return () => clearTimeout(timer);
  }, [orderId]);

  const initializePayment = async () => {
    try {
      console.log('🔍 Payment page - Initializing payment');
      console.log('🔍 Order ID:', orderId);
      
      // Get Razorpay parameters from URL
      const razorpayOrderId = searchParams.get('razorpay_order_id');
      const razorpayKeyId = searchParams.get('razorpay_key_id');
      const amount = searchParams.get('amount');
      const currency = searchParams.get('currency');
      
      console.log('🔍 All URL params:', Object.fromEntries(searchParams.entries()));
      console.log('🔍 Razorpay Order ID:', razorpayOrderId);
      console.log('🔍 Razorpay Key ID:', razorpayKeyId);
      console.log('🔍 Amount:', amount);
      console.log('🔍 Currency:', currency);
      
      if (!razorpayOrderId || !razorpayKeyId || !amount) {
        const missingParams = [];
        if (!razorpayOrderId) missingParams.push('razorpay_order_id');
        if (!razorpayKeyId) missingParams.push('razorpay_key_id');
        if (!amount) missingParams.push('amount');
        throw new Error(`Missing payment parameters: ${missingParams.join(', ')}`);
      }
      
      // Wait for Razorpay SDK to load
      if (typeof window !== 'undefined') {
        // Check if Razorpay is loaded
        if (!(window as any).Razorpay) {
          // Wait for it to load
          await new Promise((resolve) => {
            const checkRazorpay = setInterval(() => {
              if ((window as any).Razorpay) {
                clearInterval(checkRazorpay);
                resolve(true);
              }
            }, 100);
            
            // Timeout after 10 seconds
            setTimeout(() => {
              clearInterval(checkRazorpay);
              resolve(false);
            }, 10000);
          });
        }
        
        if (!(window as any).Razorpay) {
          throw new Error('Razorpay SDK failed to load');
        }
        
        // Initialize Razorpay payment
        const options = {
          key: razorpayKeyId,
          amount: amount,
          currency: currency || 'INR',
          name: 'ServeNow',
          description: 'Order Payment',
          order_id: razorpayOrderId,
          handler: async function (response: any) {
            console.log('✅ Payment successful:', response);
            
            // Verify payment
            try {
              const verifyResponse = await fetch('/api/verify-payment', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  order_id: orderId
                })
              });
              
              const verifyResult = await verifyResponse.json();
              
              if (verifyResult.success) {
                // Redirect to success page
                window.location.href = `/payment/success?order_id=${orderId}`;
              } else {
                throw new Error('Payment verification failed');
              }
            } catch (error) {
              console.error('Payment verification error:', error);
              window.location.href = `/payment/failure?order_id=${orderId}`;
            }
          },
          modal: {
            ondismiss: function() {
              console.log('❌ Payment cancelled by user');
              window.location.href = `/payment/failure?order_id=${orderId}&reason=cancelled`;
            }
          },
          theme: {
            color: '#3B82F6'
          }
        };
        
        const razorpay = new (window as any).Razorpay(options);
        razorpay.open();
        
        setLoading(false);
      } else {
        throw new Error('Window object not available');
      }
    } catch (error: any) {
      console.error('Payment initialization failed:', error);
      setError(error.message || 'Failed to initialize payment. Please try again.');
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    initializePayment();
  };

  const handleClose = () => {
    // Try to close, but if it fails (popup blocker), redirect back
    try {
      window.close();
      // If window.close() doesn't work, redirect after a delay
      setTimeout(() => {
        if (!window.closed) {
          window.location.href = '/restaurant/orders';
        }
      }, 100);
    } catch (e) {
      window.location.href = '/restaurant/orders';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Initializing Payment</h2>
          <p className="text-gray-600">Please wait while we set up your payment...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="space-x-4">
            <button
              onClick={handleRetry}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={handleClose}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="text-blue-500 text-6xl mb-4">💳</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Payment Gateway</h2>
        <p className="text-gray-600">Complete your payment to confirm the order</p>
      </div>
    </div>
  );
}