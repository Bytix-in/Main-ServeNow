// Seat-level reservation types

export type SeatStatus = 'AVAILABLE' | 'RESERVED'

export type TableStatus = 'AVAILABLE' | 'PARTIALLY_OCCUPIED' | 'FULLY_OCCUPIED'

export interface TableSeat {
  id: string
  table_id: string
  seat_number: number
  status: SeatStatus
  current_order_id: string | null
  reserved_at: string | null
  created_at: string
  updated_at: string
}

export interface OrderSeat {
  id: string
  order_id: string
  seat_id: string
  reserved_at: string
  released_at: string | null
}

export interface TableWithSeats {
  id: string
  restaurant_id: string
  table_number: string
  seating_capacity: number
  status: TableStatus
  is_active: boolean
  total_seats: number
  available_seats: number
  reserved_seats: number
  seats: TableSeat[]
}

export interface SeatReservationRequest {
  table_id: string
  seats_required: number
  seat_ids?: string[] // Optional: specific seats to reserve
}

export interface CreateOrderWithSeatsRequest {
  restaurant_id: string
  table_id: string
  seats_required: number
  seat_ids?: string[]
  waiter_id?: string
  items: Array<{
    menu_item_id: string
    quantity: number
    quantity_option_id?: string
  }>
  customer_name?: string
  customer_phone?: string
  special_instructions?: string
}

export interface SeatAvailabilityInfo {
  table_id: string
  table_number: string
  seating_capacity: number
  available_seats: number
  reserved_seats: number
  can_accommodate: boolean
  seats: Array<{
    seat_id: string
    seat_number: number
    status: SeatStatus
    order_id: string | null
  }>
}
