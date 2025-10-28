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

    // Razorpay SDK is already loaded in layout
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      setLoading(false);
    } else {
      setError('Payment system not loaded');
      setLoading(false);
    }
  }, [orderId]);

  const initializePayment = async () => {
    try {
      console.log('🔍 Payment page - Initializing payment');
      console.log('🔍 Order ID:', orderId);
      console.log('🔍 Razorpay SDK available:', typeof window !== 'undefined' && (window as any).Razorpay);
      
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        // Payment is handled by the menu page directly
        // This page is just a fallback
        setError('Please complete payment from the order page');
        setLoading(false);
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