// Enhanced mobile-compatible paid order notifications
// Triggers only when payment_status = 'completed'

import { useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { mobileNotificationService } from '@/utils/mobileNotificationService';

interface PaidOrderNotificationHookProps {
  restaurantId: string;
  enabled?: boolean;
}

interface PaidOrder {
  id: string;
  unique_order_id: string;
  customer_name: string;
  customer_phone: string;
  table_number: string;
  total_amount: number;
  payment_status: string;
  status: string;
  created_at: string;
}

export function usePaidOrderNotifications({ 
  restaurantId, 
  enabled = true 
}: PaidOrderNotificationHookProps) {
  
  // Show paid order notification with mobile compatibility
  const showPaidOrderNotification = useCallback(async (order: PaidOrder) => {
    try {
      await mobileNotificationService.showPaidOrderNotification({
        id: order.id,
        unique_order_id: order.unique_order_id,
        customer_name: order.customer_name,
        table_number: order.table_number,
        total_amount: order.total_amount
      });
    } catch (error) {
      // Silently handle notification errors in production
    }
  }, []);

  // DISABLED: This hook is completely disabled - GlobalOrderNotifications handles all notifications
  useEffect(() => {
    // Hook disabled - all notifications now handled by GlobalOrderNotifications component
    // No subscriptions will be created
    return;
  }, [restaurantId, enabled, showPaidOrderNotification]);

  return {
    showTestNotification: async () => {
      await mobileNotificationService.showTestNotification();
    },
    isNotificationEnabled: () => mobileNotificationService.isFullyEnabled(),
    requestPermissions: () => mobileNotificationService.requestPermissions()
  };
}