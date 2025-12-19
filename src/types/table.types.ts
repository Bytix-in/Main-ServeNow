// Table Management Types

export type TableStatus = 'AVAILABLE' | 'RESERVED' | 'INACTIVE' | 'PARTIALLY_OCCUPIED' | 'FULLY_OCCUPIED';

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  table_number: string;
  seating_capacity: number;
  status: TableStatus;
  is_active: boolean;
  current_order_id: string | null;
  reserved_at: string | null;
  reserved_by_waiter_id: string | null;
  created_at: string;
  updated_at: string;
  order?: {
    unique_order_id: string;
  } | null;
  // Seat-level information (optional, populated when needed)
  total_seats?: number;
  available_seats?: number;
  reserved_seats?: number;
}

export interface CreateTableRequest {
  restaurant_id: string;
  table_number: string;
  seating_capacity: number;
}

export interface UpdateTableRequest {
  table_number?: string;
  seating_capacity?: number;
}

export interface TableWithOrderDetails extends RestaurantTable {
  order?: {
    unique_order_id: string;
    customer_name: string;
    total_amount: number;
    status: string;
  };
  waiter?: {
    waiter_name: string;
    id: string;
  };
}

export interface TableStatusSummary {
  restaurant_id: string;
  available_count: number;
  reserved_count: number;
  inactive_count: number;
  total_count: number;
}

export interface ReserveTableRequest {
  table_id: string;
  order_id: string;
  waiter_id: string;
}

export interface ReserveTableResponse {
  success: boolean;
  message?: string;
  error?: string;
}
