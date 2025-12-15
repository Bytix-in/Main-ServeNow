// KOT System Type Definitions

export type KOTType = 'NEW' | 'ADDON' | 'CANCEL';
export type KOTStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type PrintStatus = 'SUCCESS' | 'FAILED' | 'QUEUED' | 'RETRYING';
export type QueueStatus = 'PENDING' | 'PROCESSING' | 'FAILED' | 'SUCCESS';
export type PrinterType = 'THERMAL' | 'NETWORK' | 'USB';

export interface KOTItem {
  dish_id: string;
  dish_name: string;
  quantity: number;
  price: number;
  notes?: string;
  quantity_option_id?: string;
  quantity_option_label?: string;
}

export interface KOTTicket {
  id: string;
  kot_number: string;
  order_id: string;
  restaurant_id: string;
  waiter_id?: string;
  waiter_name?: string;
  table_number?: string;
  kot_type: KOTType;
  status: KOTStatus;
  items: KOTItem[];
  special_instructions?: string;
  created_at: string;
  updated_at: string;
}

export interface KitchenPrinter {
  id: string;
  restaurant_id: string;
  printer_name: string;
  printer_ip?: string;
  printer_port?: number;
  printer_type: PrinterType;
  is_active: boolean;
  is_default: boolean;
  assigned_categories?: string[];
  created_at: string;
  updated_at: string;
}

export interface KOTPrintLog {
  id: string;
  kot_id: string;
  printer_id?: string;
  printer_name?: string;
  print_status: PrintStatus;
  attempt_number: number;
  error_message?: string;
  idempotency_key: string;
  printed_at?: string;
  created_at: string;
}

export interface KOTPrintQueue {
  id: string;
  kot_id: string;
  printer_id?: string;
  retry_count: number;
  max_retries: number;
  next_retry_at?: string;
  status: QueueStatus;
  created_at: string;
  updated_at: string;
}

// API Request/Response Types
export interface GenerateKOTRequest {
  order_id: string;
  kot_type: KOTType;
  items: KOTItem[];
  special_instructions?: string;
  waiter_id?: string;
  waiter_name?: string;
  table_number?: string;
}

export interface GenerateKOTResponse {
  success: boolean;
  kot?: KOTTicket;
  print_status?: PrintStatus;
  error?: string;
}

export interface PrintKOTRequest {
  kot_id: string;
  printer_id?: string;
  force_reprint?: boolean;
}

export interface PrintKOTResponse {
  success: boolean;
  print_log?: KOTPrintLog;
  error?: string;
}

export interface KOTListResponse {
  success: boolean;
  kots: KOTTicket[];
  error?: string;
}
