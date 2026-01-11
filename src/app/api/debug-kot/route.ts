// Debug KOT System
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'status'

    console.log('🔍 KOT Debug API called with action:', action)

    switch (action) {
      case 'status':
        // Check KOT system status
        console.log('📊 Checking KOT system status...')
        
        // Check if kot_tickets table exists and get recent KOTs
        const { data: kots, error: kotsError } = await supabase
          .from('kot_tickets')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5)

        console.log('📋 Recent KOTs:', { kots, kotsError })

        // Check if kot_print_logs table exists
        const { data: printLogs, error: printLogsError } = await supabase
          .from('kot_print_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5)

        console.log('📄 Recent print logs:', { printLogs, printLogsError })

        // Check recent orders
        const { data: orders, error: ordersError } = await supabase
          .from('orders')
          .select('id, unique_order_id, status, created_at, restaurant_id')
          .order('created_at', { ascending: false })
          .limit(5)

        console.log('📦 Recent orders:', { orders, ordersError })

        return NextResponse.json({
          success: true,
          debug_info: {
            kot_tickets: {
              data: kots,
              error: kotsError,
              count: kots?.length || 0
            },
            kot_print_logs: {
              data: printLogs,
              error: printLogsError,
              count: printLogs?.length || 0
            },
            recent_orders: {
              data: orders,
              error: ordersError,
              count: orders?.length || 0
            }
          }
        })

      case 'test-generation':
        // Test KOT generation with a dummy order
        console.log('🧪 Testing KOT generation...')
        
        // Get the most recent order
        const { data: testOrder, error: testOrderError } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        if (testOrderError || !testOrder) {
          return NextResponse.json({
            success: false,
            error: 'No orders found to test KOT generation',
            debug_info: { testOrderError }
          })
        }

        console.log('📦 Using test order:', testOrder.id)

        // Try to generate KOT
        try {
          const { KOTService } = await import('@/lib/kot-service')
          
          const kotRequest = {
            order_id: testOrder.id,
            kot_type: 'NEW' as const,
            items: testOrder.items || [],
            table_number: testOrder.table_number,
            special_instructions: 'DEBUG TEST KOT'
          }

          console.log('📝 Test KOT request:', kotRequest)

          const kot = await KOTService.generateKOT(kotRequest)
          
          console.log('✅ Test KOT generated:', kot)

          return NextResponse.json({
            success: true,
            message: 'KOT generation test successful',
            debug_info: {
              test_order: testOrder,
              generated_kot: kot
            }
          })

        } catch (kotError) {
          console.error('❌ KOT generation test failed:', kotError)
          return NextResponse.json({
            success: false,
            error: 'KOT generation test failed',
            debug_info: {
              test_order: testOrder,
              kot_error: kotError instanceof Error ? kotError.message : kotError
            }
          })
        }

      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action. Use ?action=status or ?action=test-generation'
        })
    }

  } catch (error) {
    console.error('💥 KOT Debug API error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Debug API error'
    }, { status: 500 })
  }
}