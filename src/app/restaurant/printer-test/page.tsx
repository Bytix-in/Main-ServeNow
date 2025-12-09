'use client'

import { useState } from 'react'
import { Printer, CheckCircle } from 'lucide-react'
import ThermalPrinterManager from '@/components/restaurant/ThermalPrinterManager'
import { Button } from '@/components/ui/Button'

export default function PrinterTestPage() {
  const [testInvoiceData] = useState({
    restaurantName: 'Test Restaurant',
    restaurantAddress: '123 Test Street, Test City',
    restaurantPhone: '+91-1234567890',
    orderNumber: 'TEST-001',
    orderDate: new Date().toLocaleString('en-IN'),
    customerName: 'Test Customer',
    customerPhone: '9876543210',
    tableNumber: '5',
    orderType: 'dine_in',
    items: [
      {
        dish_name: 'Butter Chicken',
        quantity: 2,
        unit_price: 350,
        total_price: 700
      },
      {
        dish_name: 'Garlic Naan',
        quantity: 4,
        unit_price: 50,
        total_price: 200
      },
      {
        dish_name: 'Mango Lassi',
        quantity: 2,
        unit_price: 80,
        total_price: 160
      }
    ],
    subtotal: 1060,
    discount_amount: 106,
    discount_code: 'SAVE10',
    handling_charge: 0,
    payment_gateway_charge: 0,
    total_amount: 954,
    order_status: 'completed',
    payment_status: 'completed',
    payment_method: 'cash',
    created_at: new Date().toISOString(),
    order_id: 'test-123',
    unique_order_id: 'TEST-001',
    customer_name: 'Test Customer',
    customer_phone: '9876543210',
    restaurant_name: 'Test Restaurant',
    restaurant_address: '123 Test Street, Test City',
    restaurant_phone: '+91-1234567890',
    subtotal: 1060,
    offer_title: '10% Off on All Orders'
  })

  return (
    <div className="min-h-screen bg-gray-50 p-4 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <Printer className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Thermal Printer Test</h1>
              <p className="text-gray-600">Test your MT580P Bluetooth printer connection</p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-blue-900 mb-3">📋 Before You Start</h2>
          <ol className="space-y-2 text-blue-800">
            <li className="flex items-start gap-2">
              <span className="font-bold">1.</span>
              <span>Turn on your MT580P thermal printer</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold">2.</span>
              <span>Enable Bluetooth on your device</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold">3.</span>
              <span>Make sure you're using Chrome, Edge, or Opera browser</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-bold">4.</span>
              <span>Load paper in the printer</span>
            </li>
          </ol>
        </div>

        {/* Printer Manager */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Printer Connection</h2>
          <ThermalPrinterManager
            invoiceData={testInvoiceData as any}
            onPrintComplete={() => {
              alert('✅ Test print completed successfully!')
            }}
          />
        </div>

        {/* Test Data Preview */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Test Invoice Data</h2>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
            <pre>{JSON.stringify(testInvoiceData, null, 2)}</pre>
          </div>
        </div>

        {/* Success Tips */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-6 mt-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-green-900 mb-2">✅ Success Tips</h3>
              <ul className="space-y-1 text-green-800 text-sm">
                <li>• If connection fails, restart your printer and try again</li>
                <li>• Keep your device close to the printer during initial setup</li>
                <li>• Use "Test Print" before printing actual invoices</li>
                <li>• Select the correct paper width (58mm or 80mm)</li>
                <li>• Once connected, you can print from any order page</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="mt-6 flex gap-4">
          <Button
            onClick={() => window.location.href = '/restaurant/orders'}
            variant="outline"
            className="flex-1"
          >
            ← Back to Orders
          </Button>
          <Button
            onClick={() => window.location.href = '/restaurant'}
            variant="outline"
            className="flex-1"
          >
            Dashboard →
          </Button>
        </div>
      </div>
    </div>
  )
}
