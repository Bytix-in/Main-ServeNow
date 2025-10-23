'use client'

import Link from 'next/link'
import { ArrowLeft, Clock, CreditCard, Shield, Mail } from 'lucide-react'

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center space-x-4">
            <Link 
              href="/" 
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors duration-200"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Home</span>
            </Link>
            <div className="h-6 w-px bg-gray-300"></div>
            <h1 className="text-2xl font-bold text-gray-900">Refund Policy</h1>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          
          {/* Introduction */}
          <div className="bg-white rounded-xl shadow-sm border p-8 mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Our Refund Policy</h2>
            </div>
            <p className="text-gray-600 leading-relaxed text-lg">
              At ServeNow, we strive to provide excellent service and ensure customer satisfaction. 
              This refund policy outlines the terms and conditions for refunds on our platform.
            </p>
          </div>

          {/* Key Information Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Processing Time</h3>
              <p className="text-gray-600 text-sm">
                Refunds are processed within 5-7 business days after approval
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Payment Method</h3>
              <p className="text-gray-600 text-sm">
                Refunds are credited to the original payment method used
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Contact Support</h3>
              <p className="text-gray-600 text-sm">
                Reach out to our support team for refund requests
              </p>
            </div>
          </div>

          {/* Detailed Policy */}
          <div className="bg-white rounded-xl shadow-sm border p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Refund Terms & Conditions</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">1. Refund Processing</h3>
                <p className="text-gray-600 leading-relaxed">
                  If approved, refunds will be credited to the original payment method within 5-7 business days. 
                  Processing times may vary depending on your bank or payment provider.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">2. Eligibility</h3>
                <p className="text-gray-600 leading-relaxed">
                  All refunds are subject to our standard terms and conditions and payment gateway policies. 
                  Refund eligibility depends on the specific circumstances and nature of your request.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">3. Refund Requests</h3>
                <p className="text-gray-600 leading-relaxed">
                  For refund requests, please contact our support team with your order details, including:
                </p>
                <ul className="list-disc list-inside text-gray-600 mt-2 space-y-1">
                  <li>Order number or transaction ID</li>
                  <li>Date of purchase</li>
                  <li>Reason for refund request</li>
                  <li>Any supporting documentation</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">4. Contact Information</h3>
                <p className="text-gray-600 leading-relaxed">
                  You can reach our support team at:
                </p>
                <div className="mt-3 space-y-2">
                  <p className="text-gray-600">
                    <strong>Email:</strong> servenowofficial@gmail.com
                  </p>
                  <p className="text-gray-600">
                    <strong>Phone:</strong> +91 85217 36139
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">5. Policy Updates</h3>
                <p className="text-gray-600 leading-relaxed">
                  We reserve the right to update this refund policy at any time. Changes will be effective 
                  immediately upon posting on our website. Continued use of our services constitutes acceptance 
                  of the updated policy.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="mt-8 text-center">
            <p className="text-gray-500 text-sm">
              Last updated: January 2025
            </p>
            <div className="mt-4">
              <Link 
                href="/contact" 
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
              >
                <Mail className="w-4 h-4 mr-2" />
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
