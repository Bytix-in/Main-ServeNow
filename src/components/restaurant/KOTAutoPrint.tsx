'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { thermalPrinter } from '@/lib/thermalPrinter'
import { Printer, Check, Bell } from 'lucide-react'

interface KOTTicket {
  id: string
  kot_number: string
  order_id: string
  kot_type: 'NEW' | 'ADDON' | 'CANCEL'
  created_at: string
  table_number?: string
  waiter_name?: string
  items: Array<{
    dish_name: string
    quantity: number
    quantity_option_label?: string
    price: number
    notes?: string
  }>
  special_instructions?: string
  status: string
}

export default function KOTAutoPrint() {
  const [isEnabled, setIsEnabled] = useState(true)
  const [lastPrintedKOT, setLastPrintedKOT] = useState<string | null>(null)
  const [printQueue, setPrintQueue] = useState<KOTTicket[]>([])
  const [isPrinting, setIsPrinting] = useState(false)
  const [isPrinterConnected, setIsPrinterConnected] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Initialize notification sound
  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio('/notification.mp3')
      audioRef.current.volume = 0.5
    }
  }, [])

  // Check printer connection status periodically
  useEffect(() => {
    const checkPrinterStatus = () => {
      try {
        const connected = thermalPrinter.isConnected()
        
        // Only update if status actually changed
        setIsPrinterConnected((prev) => {
          if (prev !== connected) {
            console.log(`🖨️ Printer status changed: ${connected ? 'CONNECTED' : 'DISCONNECTED'}`)
            if (!connected && printQueue.length > 0) {
              console.log(`⚠️ ${printQueue.length} KOT(s) waiting in queue. Please reconnect printer.`)
            }
          }
          return connected
        })
      } catch (error) {
        console.error('Error checking printer status:', error)
        setIsPrinterConnected(false)
      }
    }

    // Check immediately
    checkPrinterStatus()

    // Check every 1 second for more responsive updates
    const interval = setInterval(checkPrinterStatus, 1000)

    return () => clearInterval(interval)
  }, [printQueue])

  // Poll for pending KOTs (simpler than real-time subscription)
  useEffect(() => {
    if (!isEnabled) return

    const fetchPendingKOTs = async () => {
      try {
        // Get KOTs with PENDING print status from the last 5 minutes
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
        
        const { data: pendingLogs, error } = await supabase
          .from('kot_print_logs')
          .select(`
            kot_id,
            kot_tickets (
              id,
              kot_number,
              order_id,
              kot_type,
              created_at,
              table_number,
              waiter_name,
              items,
              special_instructions,
              status
            )
          `)
          .eq('print_status', 'QUEUED')
          .gte('created_at', fiveMinutesAgo)
          .order('created_at', { ascending: true })

        if (error) {
          console.error('Error fetching pending KOTs:', error)
          return
        }

        if (pendingLogs && pendingLogs.length > 0) {
          console.log(`📋 Found ${pendingLogs.length} pending KOT(s)`)
          
          // Add to print queue (avoid duplicates)
          pendingLogs.forEach((log: any) => {
            if (log.kot_tickets) {
              const kot = log.kot_tickets as KOTTicket
              
              // Check if already in queue
              const alreadyInQueue = printQueue.some(q => q.id === kot.id)
              if (!alreadyInQueue) {
                console.log('📋 Adding KOT to queue:', kot.kot_number)
                setPrintQueue((prev) => [...prev, kot])
                
                // Play notification sound
                try {
                  audioRef.current?.play()
                } catch (e) {
                  console.log('Could not play notification sound')
                }
              }
            }
          })
        }
      } catch (error) {
        console.error('Error in fetchPendingKOTs:', error)
      }
    }

    // Fetch immediately
    fetchPendingKOTs()

    // Poll every 3 seconds
    const interval = setInterval(fetchPendingKOTs, 3000)

    return () => clearInterval(interval)
  }, [isEnabled, printQueue])

  // Process print queue
  useEffect(() => {
    if (printQueue.length === 0 || isPrinting) return

    const printNextKOT = async () => {
      const kot = printQueue[0]
      
      // Check if printer is connected
      if (!isPrinterConnected) {
        console.log('⚠️ Printer not connected. KOT queued:', kot.kot_number)
        return
      }

      setIsPrinting(true)

      try {
        console.log('🖨️ Auto-printing KOT:', kot.kot_number)
        console.log('📝 KOT Data:', {
          kot_number: kot.kot_number,
          special_instructions: kot.special_instructions,
          has_instructions: !!kot.special_instructions
        })
        
        await thermalPrinter.printKOT({
          kot_number: kot.kot_number,
          order_id: kot.order_id,
          kot_type: kot.kot_type,
          created_at: kot.created_at,
          table_number: kot.table_number,
          waiter_name: kot.waiter_name,
          items: kot.items,
          special_instructions: kot.special_instructions
        })

        console.log('✅ KOT printed successfully:', kot.kot_number)
        setLastPrintedKOT(kot.kot_number)

        // Update print log status
        await supabase
          .from('kot_print_logs')
          .update({
            print_status: 'SUCCESS',
            printer_name: 'Thermal Printer (Auto-print)',
            printed_at: new Date().toISOString()
          })
          .eq('kot_id', kot.id)
          .eq('print_status', 'QUEUED')

        // Remove from queue
        setPrintQueue((prev) => prev.slice(1))
      } catch (error) {
        console.error('❌ Failed to print KOT:', error)
        
        // Update print log with error
        await supabase
          .from('kot_print_logs')
          .update({
            print_status: 'FAILED',
            error_message: error instanceof Error ? error.message : 'Print failed'
          })
          .eq('kot_id', kot.id)
          .eq('print_status', 'QUEUED')

        // Remove from queue (don't retry automatically to avoid spam)
        setPrintQueue((prev) => prev.slice(1))
      } finally {
        setIsPrinting(false)
      }
    }

    printNextKOT()
  }, [printQueue, isPrinting, isPrinterConnected])

  // Don't render anything visible - this is a background service
  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Status indicator */}
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg ${
        isEnabled && isPrinterConnected
          ? 'bg-green-50 border border-green-200'
          : isEnabled
          ? 'bg-yellow-50 border border-yellow-200'
          : 'bg-gray-50 border border-gray-200'
      }`}>
        <Printer className={`w-4 h-4 ${
          isEnabled && isPrinterConnected
            ? 'text-green-600'
            : isEnabled
            ? 'text-yellow-600'
            : 'text-gray-400'
        }`} />
        
        <div className="flex flex-col">
          <span className="text-xs font-medium text-gray-700">
            {isEnabled && isPrinterConnected
              ? 'Auto-Print Active'
              : isEnabled
              ? 'Printer Not Connected'
              : 'Auto-Print Disabled'}
          </span>
          
          {printQueue.length > 0 && (
            <span className="text-xs text-gray-500">
              {printQueue.length} KOT{printQueue.length > 1 ? 's' : ''} in queue
            </span>
          )}
          
          {lastPrintedKOT && (
            <span className="text-xs text-green-600 flex items-center gap-1">
              <Check className="w-3 h-3" />
              Last: {lastPrintedKOT}
            </span>
          )}
        </div>

        <button
          onClick={() => setIsEnabled(!isEnabled)}
          className={`ml-2 px-2 py-1 rounded text-xs font-medium transition ${
            isEnabled
              ? 'bg-red-100 text-red-700 hover:bg-red-200'
              : 'bg-green-100 text-green-700 hover:bg-green-200'
          }`}
        >
          {isEnabled ? 'Disable' : 'Enable'}
        </button>
      </div>

      {/* Print queue indicator */}
      {printQueue.length > 0 && (
        <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-2 max-w-xs">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-4 h-4 text-blue-600 animate-pulse" />
            <span className="text-xs font-medium text-blue-900">
              Pending KOTs
            </span>
          </div>
          <div className="space-y-1">
            {printQueue.slice(0, 3).map((kot) => (
              <div key={kot.id} className="text-xs text-blue-700 flex items-center justify-between">
                <span>{kot.kot_number} - Table {kot.table_number}</span>
                <span className={`px-1 py-0.5 rounded text-xs ${
                  kot.kot_type === 'NEW' ? 'bg-green-100 text-green-700' :
                  kot.kot_type === 'ADDON' ? 'bg-blue-100 text-blue-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {kot.kot_type}
                </span>
              </div>
            ))}
            {printQueue.length > 3 && (
              <div className="text-xs text-blue-600">
                +{printQueue.length - 3} more...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
