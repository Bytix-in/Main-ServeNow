// KOT Service - Core business logic for KOT generation and management

import { supabase } from './supabase';
import type { KOTTicket, KOTItem, KOTType, GenerateKOTRequest } from '@/types/kot.types';

export class KOTService {
  /**
   * Generate a new KOT ticket
   */
  static async generateKOT(request: GenerateKOTRequest): Promise<KOTTicket> {
    // 1. Validate order exists and is not locked
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, status, is_locked, restaurant_id')
      .eq('id', request.order_id)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    if (order.is_locked) {
      throw new Error('Cannot generate KOT for locked order');
    }

    // 2. Generate KOT number
    const { data: kotNumberData, error: kotNumberError } = await supabase
      .rpc('generate_kot_number');

    if (kotNumberError) {
      throw new Error('Failed to generate KOT number');
    }

    const kotNumber = kotNumberData as string;

    // 3. Create KOT ticket
    const kotData = {
      kot_number: kotNumber,
      order_id: request.order_id,
      restaurant_id: order.restaurant_id,
      waiter_id: request.waiter_id,
      waiter_name: request.waiter_name,
      table_number: request.table_number,
      kot_type: request.kot_type,
      status: 'ACTIVE' as const,
      items: request.items,
      special_instructions: request.special_instructions
    };

    const { data: kot, error: kotError } = await supabase
      .from('kot_tickets')
      .insert([kotData])
      .select()
      .single();

    if (kotError || !kot) {
      throw new Error('Failed to create KOT ticket');
    }

    return kot as KOTTicket;
  }

  /**
   * Compare old and new items to identify additions
   */
  static identifyAddedItems(oldItems: KOTItem[], newItems: KOTItem[]): KOTItem[] {
    const addedItems: KOTItem[] = [];

    for (const newItem of newItems) {
      const oldItem = oldItems.find(
        item => item.dish_id === newItem.dish_id && 
                item.quantity_option_id === newItem.quantity_option_id
      );

      if (!oldItem) {
        // Completely new item
        addedItems.push(newItem);
      } else if (newItem.quantity > oldItem.quantity) {
        // Increased quantity
        addedItems.push({
          ...newItem,
          quantity: newItem.quantity - oldItem.quantity
        });
      }
    }

    return addedItems;
  }

  /**
   * Identify removed or reduced items
   */
  static identifyRemovedItems(oldItems: KOTItem[], newItems: KOTItem[]): KOTItem[] {
    const removedItems: KOTItem[] = [];

    for (const oldItem of oldItems) {
      const newItem = newItems.find(
        item => item.dish_id === oldItem.dish_id && 
                item.quantity_option_id === oldItem.quantity_option_id
      );

      if (!newItem) {
        // Completely removed
        removedItems.push(oldItem);
      } else if (newItem.quantity < oldItem.quantity) {
        // Reduced quantity
        removedItems.push({
          ...oldItem,
          quantity: oldItem.quantity - newItem.quantity
        });
      }
    }

    return removedItems;
  }

  /**
   * Get all KOTs for an order
   */
  static async getOrderKOTs(orderId: string): Promise<KOTTicket[]> {
    const { data, error } = await supabase
      .from('kot_tickets')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Failed to fetch KOTs');
    }

    return (data || []) as KOTTicket[];
  }

  /**
   * Update KOT status
   */
  static async updateKOTStatus(kotId: string, status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'): Promise<void> {
    const { error } = await supabase
      .from('kot_tickets')
      .update({ status })
      .eq('id', kotId);

    if (error) {
      throw new Error('Failed to update KOT status');
    }
  }

  /**
   * Mark all KOTs for an order as completed
   */
  static async completeOrderKOTs(orderId: string): Promise<void> {
    const { error } = await supabase
      .from('kot_tickets')
      .update({ status: 'COMPLETED' })
      .eq('order_id', orderId)
      .eq('status', 'ACTIVE');

    if (error) {
      throw new Error('Failed to complete order KOTs');
    }
  }
}
