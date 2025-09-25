import { NextRequest, NextResponse } from 'next/server'
import { sendLowStockNotification } from '@/lib/email-service'

export async function GET() {
  try {
    console.log('Simple email test started')
    
    // Check environment variables
    const emailUser = process.env.EMAIL_USER
    const emailPassword = process.env.EMAIL_APP_PASSWORD
    
    console.log('Email user:', emailUser ? 'Set' : 'Not set')
    console.log('Email password:', emailPassword ? 'Set' : 'Not set')
    
    if (!emailUser || !emailPassword) {
      return NextResponse.json({
        success: false,
        error: 'Email configuration missing',
        details: {
          emailUser: emailUser ? 'Set' : 'Not set',
          emailPassword: emailPassword ? 'Set' : 'Not set'
        }
      })
    }

    // Test with hardcoded values
    const testEmail = 'servenow.operations@gmail.com' // Send to same email for testing
    const testRestaurant = 'Test Restaurant'
    const testItems = [
      {
        item_name: 'Test Rice',
        quantity_available: 1,
        unit: 'kg',
        minimum_threshold: 5
      }
    ]

    console.log('Sending test email...')
    const result = await sendLowStockNotification(testEmail, testRestaurant, testItems)
    
    console.log('Email result:', result)
    
    return NextResponse.json({
      success: true,
      message: 'Simple email test completed',
      result: result,
      config: {
        emailUser: emailUser,
        hasPassword: !!emailPassword
      }
    })

  } catch (error: any) {
    console.error('Simple email test error:', error)
    return NextResponse.json({
      success: false,
      error: error.message,
      stack: error.stack
    }, { status: 500 })
  }
}