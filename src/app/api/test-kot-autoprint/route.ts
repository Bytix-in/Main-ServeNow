// Test KOT Auto-Print System
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action') || 'create-test-kot'

    console.log('🧪 KOT Auto-Print Test API called with action:', action)

    switch (action) {
      case 'create-test-kot':
        // Create a test KOT with QUEUED status to trigger auto-print
        console.log('📝 Creating test KOT for auto-print...')
        
        // Get the most recent order to use as test data
        const { data: testOrder, error: orderError } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        if (orderError || !testOrder) {
          return NextResponse.json({
            success: false,
            error: 'No orders found to create test KOT'
          })
        }

        // Generate test KOT
        const { KOTService } = await import('@/lib/kot-service')
        
        const kotRequest = {
          order_id: testOrder.id,
          kot_type: 'NEW' as const,
          items: [
            {
              dish_id: 'test-dish-1',
              dish_name: 'Test Dish - Auto Print',
              quantity: 1,
              price: 100,
              notes: 'This is a test KOT for auto-print verification'
            }
          ],
          table_number: testOrder.table_number || 'TEST-1',
          special_instructions: 'TEST KOT - Auto-print system verification'
        }

        const kot = await KOTService.generateKOT(kotRequest)
        
        // Create print log with QUEUED status to trigger auto-print
        const { data: printLog, error: printLogError } = await supabase
          .from('kot_print_logs')
          .insert([{
            kot_id: kot.id,
            printer_name: 'Thermal Printer (Auto-print Test)',
            print_status: 'QUEUED',
            attempt_number: 1,
            error_message: null
          }])
          .select()
          .single()

        if (printLogError) {
          console.error('❌ Failed to create test print log:', printLogError)
          return NextResponse.json({
            success: false,
            error: 'Failed to create print log for test KOT'
          })
        }

        console.log('✅ Test KOT created and queued for auto-print:', {
          kot_id: kot.id,
          kot_number: kot.kot_number,
          print_log_id: printLog.id
        })

        return NextResponse.json({
          success: true,
          message: 'Test KOT created and queued for auto-print',
          data: {
            kot: {
              id: kot.id,
              kot_number: kot.kot_number,
              order_id: kot.order_id
            },
            print_log: printLog
          }
        })

      case 'check-queue':
        // Check current print queue status
        console.log('🔍 Checking KOT print queue...')
        
        const { data: queuedKOTs, error: queueError } = await supabase
          .from('kot_print_logs')
          .select(`
            id,
            kot_id,
            print_status,
            created_at,
            printer_name,
            error_message,
            kot_tickets (
              id,
              kot_number,
              order_id,
              kot_type,
              table_number,
              items
            )
          `)
          .eq('print_status', 'QUEUED')
          .order('created_at', { ascending: true })
          .limit(10)

        if (queueError) {
          console.error('❌ Failed to check print queue:', queueError)
          return NextResponse.json({
            success: false,
            error: 'Failed to check print queue'
          })
        }

        console.log('📋 Current print queue:', queuedKOTs)

        return NextResponse.json({
          success: true,
          message: `Found ${queuedKOTs?.length || 0} KOTs in print queue`,
          data: {
            queue_count: queuedKOTs?.length || 0,
            queued_kots: queuedKOTs
          }
        })

      case 'clear-queue':
        // Clear all queued KOTs (mark as CANCELLED)
        console.log('🧹 Clearing KOT print queue...')
        
        const { data: clearedKOTs, error: clearError } = await supabase
          .from('kot_print_logs')
          .update({
            print_status: 'CANCELLED',
            error_message: 'Manually cancelled via test API'
          })
          .eq('print_status', 'QUEUED')
          .select('id, kot_id')

        if (clearError) {
          console.error('❌ Failed to clear print queue:', clearError)
          return NextResponse.json({
            success: false,
            error: 'Failed to clear print queue'
          })
        }

        console.log('✅ Print queue cleared:', clearedKOTs)

        return NextResponse.json({
          success: true,
          message: `Cleared ${clearedKOTs?.length || 0} KOTs from print queue`,
          data: {
            cleared_count: clearedKOTs?.length || 0,
            cleared_kots: clearedKOTs
          }
        })

      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action. Use ?action=create-test-kot, ?action=check-queue, or ?action=clear-queue'
        })
    }

  } catch (error) {
    console.error('💥 KOT Auto-Print Test API error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Test API error'
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  // GET method for easy browser testing
  return POST(request)
}