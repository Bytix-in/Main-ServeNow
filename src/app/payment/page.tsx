"use client";

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PaymentPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('order_id');
  const razorpayOrderId = searchParams.get('razorpay_order_id');
  const razorpayKeyId = searchParams.get('razorpay_key_id');
  const amount = searchParams.get('amount');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId || !razorpayOrderId || !razorpayKeyId) {
      setError('Missing payment information');
      setLoading(false);
      return;
    }

    // Load Razorpay SDK
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    
    script.onload = () => {
      initializePayment();
    };
    
    script.onerror = () => {
      setError('Failed to load payment gateway');
      setLoading(false);
    };

    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [orderId, razorpayOrderId, razorpayKeyId, amount]);

  const initializePayment = async () => {
    try {
      console.log('🔍 Payment page - Initializing Razorpay payment');
      console.log('🔍 Order ID:', orderId);
      console.log('🔍 Razorpay Order ID:', razorpayOrderId);
      console.log('🔍 Razorpay Key ID:', razorpayKeyId);
      
      if (typeof window !== 'undefined' && window.Razorpay) {
        const options = {
          key: razorpayKeyId,
          amount: amount,
          currency: 'INR',
          name: 'ServeNow',
          description: 'Order Payment',
          order_id: razorpayOrderId,
          handler: function (response: any) {
            console.log('Payment successful:', response);
            // Redirect to success page
            window.location.href = `/payment/success?order_id=${orderId}&payment_id=${response.razorpay_payment_id}`;
          },
          prefill: {
            name: '',
            email: '',
            contact: ''
          },
          theme: {
            color: '#3B82F6'
          },
          modal: {
            ondismiss: function() {
              console.log('Payment cancelled by user');
              window.location.href = `/payment/failure?order_id=${orderId}`;
            }
          }
        };

        const razorpay = new window.Razorpay(options);
        razorpay.on('payment.failed', function (response: any) {
          console.error('Payment failed:', response.error);
          window.location.href = `/payment/failure?order_id=${orderId}&error=${response.error.description}`;
        });

        setLoading(false);
        razorpay.open();
        
      } else {
        throw new Error('Razorpay SDK not loaded');
      }
    } catch (error) {
      console.error('Payment initialization failed:', error);
      setError('Failed to initialize payment. Please try again.');
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    initializePayment();
  };

  const handleClose = () => {
    window.close();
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
