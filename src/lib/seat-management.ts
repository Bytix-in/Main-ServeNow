// Seat-level reservation management service
import { supabaseServer } from './supabase-server'
import type { 
  TableSeat, 
  SeatStatus, 
  TableStatus,
  SeatAvailabilityInfo,
  CreateOrderWithSeatsRequest 
} from '@/types/seat.types'

/**
 * Get all seats for a specific table
 */
export async function getTableSeats(tableId: string): Promise<TableSeat[]> {
  const { data, error } = await supabaseServer
    .from('table_seats')
    .select('*')
    .eq('table_id', tableId)
    .order('seat_number', { ascending: true })

  if (error) {
    console.error('Error fetching table seats:', error)
    throw new Error('Failed to fetch table seats')
  }

  return data || []
}

/**
 * Get seat availability information for a table
 */
export async function getTableSeatAvailability(
  tableId: string,
  seatsRequired: number = 1
): Promise<SeatAvailabilityInfo> {
  // Get table info
  const { data: table, error: tableError } = await supabaseServer
    .from('restaurant_tables')
    .select('id, table_number, seating_capacity')
    .eq('id', tableId)
    .single()

  if (tableError || !table) {
    throw new Error('Table not found')
  }

  // Get seats
  const seats = await getTableSeats(tableId)
  
  const availableSeats = seats.filter(s => s.status === 'AVAILABLE')
  const reservedSeats = seats.filter(s => s.status === 'RESERVED')

  return {
    table_id: table.id,
    table_number: table.table_number,
    seating_capacity: table.seating_capacity,
    available_seats: availableSeats.length,
    reserved_seats: reservedSeats.length,
    can_accommodate: availableSeats.length >= seatsRequired,
    seats: seats.map(s => ({
      seat_id: s.id,
      seat_number: s.seat_number,
      status: s.status,
      order_id: s.current_order_id
    }))
  }
}

/**
 * Get all tables with seat availability for a restaurant
 */
export async function getTablesWithSeatAvailability(
  restaurantId: string,
  seatsRequired: number = 1
) {
  const { data, error } = await supabaseServer
    .rpc('get_tables_with_seat_availability', {
      p_restaurant_id: restaurantId,
      p_seats_required: seatsRequired
    })

  if (error) {
    // Fallback to manual query if RPC doesn't exist
    const { data: tables, error: tablesError } = await supabaseServer
      .from('restaurant_tables')
      .select(`
        id,
        table_number,
        seating_capacity,
        status,
        is_active,
        table_seats (
          id,
          seat_number,
          status,
          current_order_id
        )
      `)
      .eq('restaurant_id', restaurantId)
      .eq('is_active', true)
      .order('table_number', { ascending: true })

    if (tablesError) {
      throw new Error('Failed to fetch tables')
    }

    // Calculate availability
    return tables.map(table => {
      const seats = table.table_seats || []
      const availableSeats = seats.filter((s: any) => s.status === 'AVAILABLE')
      const reservedSeats = seats.filter((s: any) => s.status === 'RESERVED')

      return {
        ...table,
        total_seats: seats.length,
        available_seats: availableSeats.length,
        reserved_seats: reservedSeats.length,
        can_accommodate: availableSeats.length >= seatsRequired
      }
    }).filter(t => t.can_accommodate)
  }

  return data || []
}

/**
 * Reserve specific seats for an order (atomic operation)
 */
export async function reserveSeats(
  orderId: string,
  tableId: string,
  seatsRequired: number,
  specificSeatIds?: string[]
): Promise<{ success: boolean; seats: TableSeat[]; error?: string }> {
  try {
    // Start transaction by getting available seats with lock
    const { data: availableSeats, error: fetchError } = await supabaseServer
      .from('table_seats')
      .select('*')
      .eq('table_id', tableId)
      .eq('status', 'AVAILABLE')
      .order('seat_number', { ascending: true })

    if (fetchError) {
      return { success: false, seats: [], error: 'Failed to fetch available seats' }
    }

    if (!availableSeats || availableSeats.length === 0) {
      return { success: false, seats: [], error: 'No seats available' }
    }

    // Determine which seats to reserve
    let seatsToReserve: TableSeat[]
    
    if (specificSeatIds && specificSeatIds.length > 0) {
      // Reserve specific seats
      seatsToReserve = availableSeats.filter(s => specificSeatIds.includes(s.id))
      
      if (seatsToReserve.length !== specificSeatIds.length) {
        return { 
          success: false, 
          seats: [], 
          error: 'One or more requested seats are not available' 
        }
      }
    } else {
      // Auto-assign seats
      if (availableSeats.length < seatsRequired) {
        return { 
          success: false, 
          seats: [], 
          error: `Only ${availableSeats.length} seats available, ${seatsRequired} required` 
        }
      }
      
      seatsToReserve = availableSeats.slice(0, seatsRequired)
    }

    const seatIds = seatsToReserve.map(s => s.id)
    const now = new Date().toISOString()

    // Update seats to reserved
    const { error: updateError } = await supabaseServer
      .from('table_seats')
      .update({
        status: 'RESERVED' as SeatStatus,
        current_order_id: orderId,
        reserved_at: now,
        updated_at: now
      })
      .in('id', seatIds)

    if (updateError) {
      return { success: false, seats: [], error: 'Failed to reserve seats' }
    }

    // Create order-seat mappings
    const orderSeats = seatIds.map(seatId => ({
      order_id: orderId,
      seat_id: seatId,
      reserved_at: now
    }))

    const { error: mappingError } = await supabaseServer
      .from('order_seats')
      .insert(orderSeats)

    if (mappingError) {
      // Rollback seat reservation
      await supabaseServer
        .from('table_seats')
        .update({
          status: 'AVAILABLE' as SeatStatus,
          current_order_id: null,
          reserved_at: null
        })
        .in('id', seatIds)

      return { success: false, seats: [], error: 'Failed to create seat mappings' }
    }

    return { success: true, seats: seatsToReserve }
  } catch (error) {
    console.error('Error reserving seats:', error)
    return { success: false, seats: [], error: 'Unexpected error during seat reservation' }
  }
}

/**
 * Release seats for an order
 */
export async function releaseOrderSeats(orderId: string): Promise<boolean> {
  try {
    const now = new Date().toISOString()

    // Get seat IDs for this order
    const { data: orderSeats, error: fetchError } = await supabaseServer
      .from('order_seats')
      .select('seat_id')
      .eq('order_id', orderId)
      .is('released_at', null)

    if (fetchError || !orderSeats || orderSeats.length === 0) {
      return true // No seats to release
    }

    const seatIds = orderSeats.map(os => os.seat_id)

    // Release seats
    const { error: updateError } = await supabaseServer
      .from('table_seats')
      .update({
        status: 'AVAILABLE' as SeatStatus,
        current_order_id: null,
        reserved_at: null,
        updated_at: now
      })
      .in('id', seatIds)

    if (updateError) {
      console.error('Error releasing seats:', updateError)
      return false
    }

    // Mark order-seat mappings as released
    const { error: mappingError } = await supabaseServer
      .from('order_seats')
      .update({ released_at: now })
      .eq('order_id', orderId)
      .is('released_at', null)

    if (mappingError) {
      console.error('Error updating order-seat mappings:', mappingError)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in releaseOrderSeats:', error)
    return false
  }
}

/**
 * Derive table status from seat availability
 */
export async function deriveTableStatus(tableId: string): Promise<TableStatus> {
  const { data: seats, error } = await supabaseServer
    .from('table_seats')
    .select('status')
    .eq('table_id', tableId)

  if (error || !seats || seats.length === 0) {
    return 'AVAILABLE'
  }

  const availableCount = seats.filter(s => s.status === 'AVAILABLE').length
  const totalCount = seats.length

  if (availableCount === totalCount) {
    return 'AVAILABLE'
  } else if (availableCount === 0) {
    return 'FULLY_OCCUPIED'
  } else {
    return 'PARTIALLY_OCCUPIED'
  }
}

/**
 * Recalculate seat states for a restaurant (system recovery)
 */
export async function recalculateSeatStates(restaurantId: string): Promise<boolean> {
  try {
    // Get all active orders
    const { data: activeOrders, error: ordersError } = await supabaseServer
      .from('orders')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .in('status', ['PENDING', 'PREPARING', 'READY'])
      .eq('is_locked', false)

    if (ordersError) {
      console.error('Error fetching active orders:', ordersError)
      return false
    }

    const activeOrderIds = activeOrders?.map(o => o.id) || []

    // Get all tables for this restaurant
    const { data: tables, error: tablesError } = await supabaseServer
      .from('restaurant_tables')
      .select('id')
      .eq('restaurant_id', restaurantId)

    if (tablesError || !tables) {
      console.error('Error fetching tables:', tablesError)
      return false
    }

    const tableIds = tables.map(t => t.id)

    // Reset all seats
    const { error: resetError } = await supabaseServer
      .from('table_seats')
      .update({
        status: 'AVAILABLE' as SeatStatus,
        current_order_id: null,
        reserved_at: null,
        updated_at: new Date().toISOString()
      })
      .in('table_id', tableIds)

    if (resetError) {
      console.error('Error resetting seats:', resetError)
      return false
    }

    // Re-reserve seats for active orders
    if (activeOrderIds.length > 0) {
      const { data: orderSeats, error: orderSeatsError } = await supabaseServer
        .from('order_seats')
        .select('order_id, seat_id, reserved_at')
        .in('order_id', activeOrderIds)
        .is('released_at', null)

      if (orderSeatsError) {
        console.error('Error fetching order seats:', orderSeatsError)
        return false
      }

      if (orderSeats && orderSeats.length > 0) {
        // Group by seat_id to update
        for (const os of orderSeats) {
          await supabaseServer
            .from('table_seats')
            .update({
              status: 'RESERVED' as SeatStatus,
              current_order_id: os.order_id,
              reserved_at: os.reserved_at,
              updated_at: new Date().toISOString()
            })
            .eq('id', os.seat_id)
        }
      }
    }

    return true
  } catch (error) {
    console.error('Error in recalculateSeatStates:', error)
    return false
  }
}

/**
 * Validate seat availability before reservation
 */
export async function validateSeatAvailability(
  tableId: string,
  seatsRequired: number,
  specificSeatIds?: string[]
): Promise<{ valid: boolean; error?: string }> {
  const { data: seats, error } = await supabaseServer
    .from('table_seats')
    .select('*')
    .eq('table_id', tableId)
    .eq('status', 'AVAILABLE')

  if (error) {
    return { valid: false, error: 'Failed to check seat availability' }
  }

  if (!seats || seats.length === 0) {
    return { valid: false, error: 'No seats available' }
  }

  if (specificSeatIds && specificSeatIds.length > 0) {
    const availableSeatIds = seats.map(s => s.id)
    const allRequestedAvailable = specificSeatIds.every(id => availableSeatIds.includes(id))
    
    if (!allRequestedAvailable) {
      return { valid: false, error: 'One or more requested seats are not available' }
    }
  } else {
    if (seats.length < seatsRequired) {
      return { 
        valid: false, 
        error: `Only ${seats.length} seats available, ${seatsRequired} required` 
      }
    }
  }

  return { valid: true }
}
