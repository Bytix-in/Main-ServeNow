"use client";

import { useState, useEffect } from "react";
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
// import { usePaidOrderNotifications } from '@/hooks/usePaidOrderNotifications'; // Disabled - using GlobalOrderNotifications instead
import { useRealTimeOrders } from '@/hooks/useRealTimeOrders';
import { useWaiterCallNotifications } from '@/hooks/useWaiterCallNotifications';
import OrderDetailsModal from '@/components/restaurant/OrderDetailsModal';
import InvoicePreviewModal from '@/components/restaurant/InvoicePreviewModal';
import LockOrderButton from '@/components/restaurant/LockOrderButton';
import OrderEditHistory from '@/components/restaurant/OrderEditHistory';
import { notificationManager } from "@/utils/notifications";



interface Order {
  id: string;
  customer_name: string;
  customer_phone: string;
  table_number: string | null;
  customer_address?: string | null;
  customer_note: string | null;
  order_type?: string;
  payment_method?: string;
  items: any[];
  total_amount: number;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled';
  payment_status: 'pending' | 'verifying' | 'completed' | 'failed' | 'not_configured';
  unique_order_id: string;
  created_at: string;
  updated_at: string;
  waiter_id?: string | null;
  waiter_name?: string | null;
  order_source?: 'online' | 'waiter' | 'admin';
  is_locked?: boolean;
  locked_at?: string | null;
  locked_by?: string | null;
  version?: number;
  seats_reserved?: number | null;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  dish_type: string;
  description?: string;
  is_available?: boolean;
  preparation_time?: number;
  ingredients?: string;
  tags?: string;
  has_quantity_options?: boolean;
  quantity_options?: Array<{
    id: string;
    label: string;
    price: number;
    sort_order: number;
    is_default: boolean;
  }>;
}

export default function OrdersManagementPage() {
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [showAddOrderModal, setShowAddOrderModal] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [updatingOrders, setUpdatingOrders] = useState<Set<string>>(new Set());
  const { user } = useAuth();

  // Payment method selection for online orders
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'cash' | 'upi'>('cash');

  // Paid order notifications disabled - now handled by GlobalOrderNotifications component
  // usePaidOrderNotifications({
  //   restaurantId: user?.restaurantId || '',
  //   enabled: !!user?.restaurantId
  // });

  // Initialize waiter call notifications
  const {
    calls: waiterCalls,
    loading: waiterCallsLoading,
    isConnected: waiterCallsConnected,
    updateCallStatus
  } = useWaiterCallNotifications({
    restaurantId: user?.restaurantId || '',
    enabled: !!user?.restaurantId,
    onNewCall: (call) => {
      // Add to activity feed
      if ((window as any).addOrderActivity) {
        (window as any).addOrderActivity({
          type: 'waiter_call',
          message: `${call.customer_name} at Table ${call.table_number} is calling for assistance`,
          orderId: call.id,
          customerName: call.customer_name,
          tableNumber: call.table_number
        });
      }
    }
  });



  // Invoice preview modal state
  const [showInvoicePreview, setShowInvoicePreview] = useState(false);
  const [selectedInvoiceOrderId, setSelectedInvoiceOrderId] = useState<string | null>(null);
  const [selectedInvoiceOrderNumber, setSelectedInvoiceOrderNumber] = useState<string>('');

  // Open invoice preview modal
  const openInvoicePreview = (orderId: string, orderNumber: string) => {
    setSelectedInvoiceOrderId(orderId);
    setSelectedInvoiceOrderNumber(orderNumber);
    setShowInvoicePreview(true);
  };

  // Old print function removed - now using InvoicePreviewModal with thermal printer support

  // Manual order creation state
  const [manualOrder, setManualOrder] = useState({
    customerName: '',
    customerPhone: '',
    tableNumber: '',
    seatNumber: '',
    customerNote: '',
    items: [] as { menuItem: MenuItem; quantity: number; selectedOption?: any; price: number }[]
  });

  // Table and seat selection for manual orders
  const [availableTablesForOrder, setAvailableTablesForOrder] = useState<Array<{id: string, table_number: string, seating_capacity: number, status: string}>>([])
  const [loadingTablesForOrder, setLoadingTablesForOrder] = useState(false)
  const [selectedTableForOrder, setSelectedTableForOrder] = useState<string>('')
  const [availableSeatsForOrder, setAvailableSeatsForOrder] = useState<number[]>([])
  const [loadingSeatsForOrder, setLoadingSeatsForOrder] = useState(false)
  
  // Menu category filter for manual orders
  const [selectedMenuCategory, setSelectedMenuCategory] = useState<string>('all')
  const [menuSearchQuery, setMenuSearchQuery] = useState<string>('')

  // Payment waiting state
  const [waitingForPayment, setWaitingForPayment] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState<string | null>(null);
  const [paymentWindow, setPaymentWindow] = useState<Window | null>(null);

  // Use the real-time orders hook with activity feed integration
  const {
    orders,
    loading,
    isConnected,
    lastUpdate,
    newOrdersCount,
    error,
    statusCounts,
    refreshOrders,
    resetNewOrdersCount,
    updateOrderOptimistically
  } = useRealTimeOrders({
    restaurantId: user?.restaurantId || '',
    onNewOrder: async (order) => {
      // Add to activity feed for all orders (but specify if payment is completed)
      if ((window as any).addOrderActivity) {
        (window as any).addOrderActivity({
          type: 'new_order',
          message: `New order received from ${order.customer_name}${order.payment_status === 'completed' ? ` (PAID${order.payment_method ? ` - ${order.payment_method === 'cash' ? 'Cash' : 'Online'}` : ''})` : ''}`,
          orderId: order.unique_order_id,
          customerName: order.customer_name
        });
      }
    },
    onOrderUpdate: async (updatedOrder, oldOrder) => {
      // Add to activity feed if status changed
      if (oldOrder.status !== updatedOrder.status) {
        if ((window as any).addOrderActivity) {
          (window as any).addOrderActivity({
            type: 'status_change',
            message: `Order status changed to ${updatedOrder.status}`,
            orderId: updatedOrder.unique_order_id,
            customerName: updatedOrder.customer_name,
            status: updatedOrder.status
          });
        }
      }
      // Add to activity feed if payment completed
      if (oldOrder.payment_status !== 'completed' && updatedOrder.payment_status === 'completed') {
        if ((window as any).addOrderActivity) {
          (window as any).addOrderActivity({
            type: 'payment_completed',
            message: `Payment completed for order from ${updatedOrder.customer_name}`,
            orderId: updatedOrder.unique_order_id,
            customerName: updatedOrder.customer_name
          });
        }
      }
    },
    onOrderDelete: (orderId) => {
      // Handle order deletion if needed
    }
  });

  // Initialize notification permission
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Calculate status cards from real-time data
  const statusCards = [
    {
      label: "New Orders",
      count: statusCounts.pending,
      color: "text-orange-500",
      bg: "bg-orange-50",
      icon: "🔔",
    }, {

      label: "Preparing",
      count: statusCounts.in_progress,
      color: "text-blue-500",
      bg: "bg-blue-50",
      icon: "👨‍🍳",
    },
    {
      label: "Ready",
      count: statusCounts.completed,
      color: "text-green-500",
      bg: "bg-green-50",
      icon: "✅",
    },
    {
      label: "Served",
      count: statusCounts.served,
      color: "text-gray-500",
      bg: "bg-gray-100",
      icon: "🍽️",
    },
  ];

  // Fetch menu items for the current restaurant
  const fetchMenuItems = async () => {
    if (!user?.restaurantId) return;

    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select(`
          *,
          quantity_options (
            id,
            label,
            price,
            sort_order,
            is_default
          )
        `)
        .eq('restaurant_id', user.restaurantId)
        .order('dish_type', { ascending: true })
        .order('name', { ascending: true });

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error) {
      // Silently handle menu fetch errors
    }
  };

  // Fetch menu items when component mounts
  useEffect(() => {
    if (user?.restaurantId) {
      fetchMenuItems();
    }
  }, [user?.restaurantId]);

  // Fetch available tables when manual order modal opens
  useEffect(() => {
    const fetchTablesForOrder = async () => {
      if (!showAddOrderModal || !user?.restaurantId) return;
      
      setLoadingTablesForOrder(true);
      try {
        const response = await fetch(`/api/restaurant/tables?restaurant_id=${user.restaurantId}`);
        if (response.ok) {
          const data = await response.json();
          // Show available and partially occupied tables
          const availableTables = data.tables.filter((t: any) => 
            t.status === 'AVAILABLE' || t.status === 'PARTIALLY_OCCUPIED'
          );
          setAvailableTablesForOrder(availableTables);
        }
      } catch (error) {
        console.error('Error fetching tables:', error);
      } finally {
        setLoadingTablesForOrder(false);
      }
    };

    fetchTablesForOrder();
  }, [showAddOrderModal, user?.restaurantId]);

  // Fetch available seats when table is selected
  const handleTableSelectionForOrder = async (tableId: string, tableNumber: string) => {
    setSelectedTableForOrder(tableId);
    setManualOrder(prev => ({ ...prev, tableNumber, seatNumber: '' }));
    
    if (!tableId) {
      setAvailableSeatsForOrder([]);
      return;
    }

    setLoadingSeatsForOrder(true);
    try {
      const response = await fetch(`/api/restaurant/tables/${tableId}/seats`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.availability?.seats) {
          // Get only available seat numbers
          const availableSeats = data.availability.seats
            .filter((seat: any) => seat.status === 'AVAILABLE')
            .map((seat: any) => seat.seat_number);
          setAvailableSeatsForOrder(availableSeats);
        }
      }
    } catch (error) {
      console.error('Error fetching seats:', error);
    } finally {
      setLoadingSeatsForOrder(false);
    }
  };

  // Function to request notification permission (simplified)
  const requestNotificationPermission = async () => {
    try {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);

        if (permission === 'denied') {
          alert('Notifications are blocked. Please enable them in your browser settings to receive order alerts.');
        }
      }
    } catch (error) {
      alert('Failed to request notification permission. Please check your browser settings.');
    }
  };

  // Function to monitor payment status
  const monitorPaymentStatus = async (orderId: string) => {
    const maxAttempts = 60; // Monitor for 5 minutes (60 attempts * 5 seconds)
    let attempts = 0;

    const checkPaymentStatus = async (): Promise<boolean> => {
      try {
        const { data: order, error } = await supabase
          .from('orders')
          .select('payment_status, status')
          .eq('id', orderId)
          .single();

        if (error) {
          return false;
        }

        return order.payment_status === 'completed';
      } catch (error) {
        return false;
      }
    };

    return new Promise<boolean>((resolve) => {
      const interval = setInterval(async () => {
        attempts++;

        // Check if payment window is closed
        if (paymentWindow && paymentWindow.closed) {
          clearInterval(interval);
          setWaitingForPayment(false);
          setPaymentWindow(null);
          setIsCreatingOrder(false); // Reset creating order state when window is closed
          resolve(false);
          return;
        }

        const isCompleted = await checkPaymentStatus();

        if (isCompleted) {
          clearInterval(interval);
          setWaitingForPayment(false);
          if (paymentWindow) {
            paymentWindow.close();
            setPaymentWindow(null);
          }
          resolve(true);
          return;
        }

        if (attempts >= maxAttempts) {
          clearInterval(interval);
          setWaitingForPayment(false);
          setIsCreatingOrder(false); // Reset creating order state on timeout
          if (paymentWindow) {
            paymentWindow.close();
            setPaymentWindow(null);
          }
          resolve(false);
        }
      }, 5000); // Check every 5 seconds
    });
  };

  // Manual order creation function
  const createManualOrder = async () => {
    if (!user?.restaurantId || !manualOrder.customerName || !manualOrder.customerPhone || !manualOrder.tableNumber || manualOrder.items.length === 0) {
      alert('Please fill in all required fields and add at least one item.');
      return;
    }

    try {
      setIsCreatingOrder(true);

      // Calculate subtotal
      const subtotal = manualOrder.items.reduce((total, item) =>
        total + (item.price * item.quantity), 0
      );

      // Calculate total amount
      const totalAmount = subtotal;

      // Handle order creation - create order directly in database
      // Generate a 6-character unique order ID (matching database constraint)
      const generateUniqueOrderId = () => {
        const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
        let result = '';
        for (let i = 0; i < 6; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };

      const uniqueOrderId = generateUniqueOrderId();

      // Prepare order data
      const orderData = {
        restaurant_id: user.restaurantId,
        customer_name: manualOrder.customerName,
        customer_phone: manualOrder.customerPhone,
        table_number: manualOrder.tableNumber,
        customer_note: manualOrder.customerNote || null,
        payment_method: null, // Payment method will be selected when order is completed
        items: manualOrder.items.map(item => ({
          dish_id: item.menuItem.id,
          dish_name: item.menuItem.name + (item.selectedOption ? ` (${item.selectedOption.label})` : ''),
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity,
          quantity_option_id: item.selectedOption?.id || null,
          quantity_option_label: item.selectedOption?.label || null
        })),
        total_amount: totalAmount,
        subtotal: totalAmount,
        seat_number: manualOrder.seatNumber, // Include for API
        status: 'pending',
        payment_status: 'pending', // Payment will be collected when order is completed
        unique_order_id: uniqueOrderId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      // Use the API endpoint to handle seat reservation
      const response = await fetch('/api/create-cash-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...orderData,
          order_type: 'dine_in'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create order');
      }

      const result = await response.json();

      // Reset form and close modal
      setManualOrder({
        customerName: '',
        customerPhone: '',
        tableNumber: '',
        seatNumber: '',
        customerNote: '',
        items: []
      });
      setSelectedTableForOrder('');
      setAvailableSeatsForOrder([]);
      setShowAddOrderModal(false);

      // Refresh orders
      refreshOrders();

    } catch (error) {
      let userMessage = 'Unknown error';
      if (error instanceof Error) {
        userMessage = error.message;
      }

      alert(`Failed to create order: ${userMessage}`);
    } finally {
      setIsCreatingOrder(false);
    }
  };

  // Add item to manual order
  const addItemToManualOrder = (menuItem: MenuItem, selectedOption?: any) => {
    // For items with quantity options, require option selection
    if (menuItem.has_quantity_options && menuItem.quantity_options && menuItem.quantity_options.length > 0 && !selectedOption) {
      // If no option selected, use the default or first option
      const defaultOption = menuItem.quantity_options.find((opt: any) => opt.is_default) || menuItem.quantity_options[0];
      selectedOption = defaultOption;
    }

    const itemPrice = selectedOption ? selectedOption.price : menuItem.price;
    const itemKey = selectedOption ? `${menuItem.id}-${selectedOption.id}` : menuItem.id;

    setManualOrder(prev => {
      const existingItem = prev.items.find(item => {
        const existingKey = item.selectedOption ? `${item.menuItem.id}-${item.selectedOption.id}` : item.menuItem.id;
        return existingKey === itemKey;
      });

      if (existingItem) {
        return {
          ...prev,
          items: prev.items.map(item => {
            const existingKey = item.selectedOption ? `${item.menuItem.id}-${item.selectedOption.id}` : item.menuItem.id;
            return existingKey === itemKey
              ? { ...item, quantity: item.quantity + 1 }
              : item;
          })
        };
      } else {
        return {
          ...prev,
          items: [...prev.items, { menuItem, quantity: 1, selectedOption, price: itemPrice }]
        };
      }
    });
  };

  // Remove item from manual order
  const removeItemFromManualOrder = (menuItemId: string, selectedOptionId?: string) => {
    const itemKey = selectedOptionId ? `${menuItemId}-${selectedOptionId}` : menuItemId;

    setManualOrder(prev => {
      const existingItem = prev.items.find(item => {
        const existingKey = item.selectedOption ? `${item.menuItem.id}-${item.selectedOption.id}` : item.menuItem.id;
        return existingKey === itemKey;
      });

      if (existingItem && existingItem.quantity > 1) {
        return {
          ...prev,
          items: prev.items.map(item => {
            const existingKey = item.selectedOption ? `${item.menuItem.id}-${item.selectedOption.id}` : item.menuItem.id;
            return existingKey === itemKey
              ? { ...item, quantity: item.quantity - 1 }
              : item;
          })
        };
      } else {
        return {
          ...prev,
          items: prev.items.filter(item => {
            const existingKey = item.selectedOption ? `${item.menuItem.id}-${item.selectedOption.id}` : item.menuItem.id;
            return existingKey !== itemKey;
          })
        };
      }
    });
  };

  // Get manual order subtotal (without gateway charges)
  const getManualOrderSubtotal = () => {
    return manualOrder.items.reduce((total, item) =>
      total + (item.price * item.quantity), 0
    );
  };

  // Get payment gateway charge (removed)
  const getManualOrderGatewayCharge = () => {
    return 0;
  };

  // Get manual order total
  const getManualOrderTotal = () => {
    return getManualOrderSubtotal();
  };

  // Update payment status for cash orders
  const updatePaymentStatus = async (orderId: string, newPaymentStatus: 'completed' | 'pending') => {
    // Prevent multiple simultaneous updates for the same order
    if (updatingOrders.has(orderId)) return;

    // Find the order
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Add to updating set
    setUpdatingOrders(prev => new Set(prev).add(orderId));

    // Optimistic update - immediately update the UI
    updateOrderOptimistically(orderId, {
      payment_status: newPaymentStatus,
      updated_at: new Date().toISOString()
    });

    try {
      // Make the database update
      const { error } = await supabase
        .from('orders')
        .update({
          payment_status: newPaymentStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Add to activity feed
      if ((window as any).addOrderActivity) {
        (window as any).addOrderActivity({
          type: 'payment_completed',
          message: `Payment ${newPaymentStatus === 'completed' ? 'confirmed' : 'marked as pending'} for order from ${order.customer_name}`,
          orderId: order.unique_order_id,
          customerName: order.customer_name,
          paymentStatus: newPaymentStatus
        });
      }

    } catch (error) {
      // Revert optimistic update on error
      updateOrderOptimistically(orderId, {
        payment_status: order.payment_status,
        updated_at: order.updated_at
      });

      alert('Failed to update payment status. Please try again.');
    } finally {
      // Remove from updating set after a short delay to show success state
      setTimeout(() => {
        setUpdatingOrders(prev => {
          const newSet = new Set(prev);
          newSet.delete(orderId);
          return newSet;
        });
      }, 1000);
    }
  };

  // Update order status with optimistic updates and state tracking
  const updateOrderStatus = async (orderId: string, newStatus: Order['status'], paymentMethod?: 'cash' | 'upi') => {
    // Prevent multiple simultaneous updates for the same order
    if (updatingOrders.has(orderId)) return;

    // Find the order
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Add to updating set
    setUpdatingOrders(prev => new Set(prev).add(orderId));

    // Optimistic update - immediately update the UI
    updateOrderOptimistically(orderId, {
      status: newStatus as any,
      updated_at: new Date().toISOString()
    });

    try {
      // Prepare update data
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      // If payment method is provided, update it
      if (paymentMethod) {
        updateData.payment_method = paymentMethod;
        updateData.payment_status = 'completed'; // Mark payment as completed when order is completed
      }

      // Make the database update
      const { error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId);

      if (error) throw error;

      // Deduct inventory when online order is completed
      if (newStatus === 'completed' && order.order_type === 'online' && user) {
        try {
          const response = await fetch(`/api/restaurant/orders/${orderId}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              restaurant_id: user.restaurantId
            })
          });

          if (!response.ok) {
            const errorData = await response.json();
            console.error('Inventory deduction failed:', errorData);
            // Don't fail the status update if inventory deduction fails
          } else {
            console.log('✅ Inventory deducted for completed online order:', orderId);
          }
        } catch (invError) {
          console.error('Inventory deduction error:', invError);
          // Don't fail the status update if inventory deduction fails
        }
      }

      // Add to activity feed
      if ((window as any).addOrderActivity) {
        (window as any).addOrderActivity({
          type: 'status_change',
          message: `Order status updated to ${newStatus}${paymentMethod ? ` (${paymentMethod.toUpperCase()})` : ''}`,
          orderId: order.unique_order_id,
          customerName: order.customer_name,
          status: newStatus
        });
      }

    } catch (error) {
      // Revert optimistic update on error
      updateOrderOptimistically(orderId, {
        status: order.status,
        updated_at: order.updated_at
      });

      console.error('Failed to update order status:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Failed to update order status: ${errorMessage}\n\nPlease check the console for details.`);
    } finally {
      // Remove from updating set after a short delay to show success state
      setTimeout(() => {
        setUpdatingOrders(prev => {
          const newSet = new Set(prev);
          newSet.delete(orderId);
          return newSet;
        });
      }, 500);
    }
  };

  // Open order details modal
  const openOrderDetails = (orderId: string) => {
    setSelectedOrderId(orderId);
    setShowOrderDetails(true);
  };



  // Utility functions
  const formatCurrency = (amount: number | undefined | null) => {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return 'Rs. 0.00';
    }
    return `Rs. ${amount.toFixed(2)}`;
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-orange-100 text-orange-800';
      case 'accepted': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'NEW ORDER';
      case 'accepted': return 'ACCEPTED';
      case 'completed': return 'COMPLETED';
      case 'cancelled': return 'CANCELLED';
      default: return status.toUpperCase();
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'verifying': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-4 lg:p-8">
      {/* Header with Real-time Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold mb-1 flex items-center gap-2">
            <span className="text-2xl lg:text-3xl">📋</span> Orders Management
            {newOrdersCount > 0 && (
              <motion.span
                className="bg-red-500 text-white text-xs px-2 py-1 rounded-full"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 0.6, repeat: Infinity }}
              >
                {newOrdersCount} new
              </motion.span>
            )}
          </h1>
          <p className="text-gray-500 flex flex-col lg:flex-row lg:items-center gap-2 text-sm lg:text-base">
            <span>Track and manage customer orders from your menu</span>
            <span className="text-xs text-gray-400">
              • Last updated: {formatTime(lastUpdate.toISOString())}
            </span>
          </p>
        </div>

        {/* Real-time Status & Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">


          {/* Manual Refresh Button */}
          <button
            onClick={() => {
              refreshOrders();
              resetNewOrdersCount();
            }}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg border border-blue-200 hover:bg-blue-100 transition disabled:opacity-50"
          >
            <span className={`text-sm ${loading ? 'animate-spin' : ''}`}>🔄</span>
            <span className="text-sm font-medium">Refresh</span>
          </button>

          {/* Notification Status */}
          {notificationPermission === 'granted' ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
              <div className="flex items-center gap-2 bg-green-50 text-green-700 px-3 py-2 rounded-lg border border-green-200">
                <motion.div
                  className="w-2 h-2 bg-green-500 rounded-full"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                <span className="text-sm font-medium">Notifications ON</span>
              </div>
              <button
                onClick={async () => {
                  try {
                    await notificationManager.showTestNotification();
                    await notificationManager.playNotificationSound();
                  } catch (error) {
                    // Silently handle test notification errors
                  }
                }}
                className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100 transition text-xs"
                title="Test notification (works on all devices)"
              >
                🔔 Test
              </button>
            </div>
          ) : notificationPermission === 'denied' ? (
            <div className="flex items-center gap-2 bg-red-50 text-red-700 px-3 py-2 rounded-lg border border-red-200">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span className="text-sm font-medium">Notifications Blocked</span>
            </div>
          ) : (
            <button
              onClick={requestNotificationPermission}
              className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-2 rounded-lg border border-blue-200 hover:bg-blue-100 transition text-sm"
            >
              <span className="font-medium">🔔 Enable Notifications</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-time Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
        {statusCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`rounded-lg border p-3 lg:p-4 flex items-center justify-between transition-all hover:bg-white hover:shadow-sm ${card.bg}`}
          >
            <div className="flex items-center gap-3 lg:gap-4">
              <div className={`w-8 h-8 lg:w-10 lg:h-10 rounded-full flex items-center justify-center bg-white shadow-sm`}>
                <span className={`text-sm lg:text-lg ${card.color}`}>{card.icon}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 font-medium tracking-wide uppercase">{card.label}</span>
                <motion.span
                  key={card.count}
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1 }}
                  className="text-lg lg:text-xl font-bold text-gray-800 leading-tight"
                >
                  {card.count}
                </motion.span>
              </div>
            </div>

            {/* Real-time indicator for new orders */}
            {card.label === "New Orders" && card.count > 0 && (
              <motion.div
                className="w-2 h-2 bg-red-500 rounded-full"
                animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
            )}
          </motion.div>
        ))}
      </div>


      <button
        onClick={() => setShowAddOrderModal(true)}
        className="mb-6 bg-black text-white px-4 lg:px-6 py-2 rounded font-semibold hover:bg-gray-900 transition shadow text-sm lg:text-base"
      >
        + Add Order
      </button>

      {/* Orders Sections - Mobile: Stack vertically, Desktop: Side by side */}
      <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6 mb-8">
        {/* Dine-In Orders Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">🍽️</span>
              <h2 className="font-semibold text-gray-800">Dine-In Orders</h2>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                {orders.filter(order => order.order_type === 'dine_in' || !order.order_type).length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isConnected && (
                <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 rounded-full border border-green-100">
                  <motion.div
                    className="w-1.5 h-1.5 bg-green-500 rounded-full"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="text-[10px] uppercase font-bold text-green-700 tracking-wider">Live</span>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center flex-1 py-12 text-gray-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400 mb-3"></div>
              <p className="text-sm">Loading...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center flex-1 py-8 text-red-500">
              <span className="text-2xl mb-2">⚠️</span>
              <p className="text-sm text-center px-4">{error}</p>
              <button onClick={refreshOrders} className="mt-3 text-xs underline">Retry</button>
            </div>
          ) : orders.filter(order => order.order_type === 'dine_in' || !order.order_type).length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 py-12 text-gray-400">
              <span className="text-4xl mb-3 opacity-20">🍽️</span>
              <p className="text-sm">No active dine-in orders</p>
            </div>
          ) : (
            <div className="max-h-[600px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
              {orders
                .filter(order => order.order_type === 'dine_in' || !order.order_type)
                .map((order, index) => {
                  const isNewOrder = order.status === 'pending' && order.payment_status === 'completed';

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`group border rounded-lg p-3 hover:border-blue-300 transition-all bg-white relative ${isNewOrder ? 'border-l-4 border-l-orange-400 shadow-sm' : 'border-gray-100'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex flex-col">
                          <span
                            className="font-mono font-bold text-blue-600 text-sm cursor-pointer hover:underline"
                            onClick={() => { setSelectedOrderId(order.id); setShowOrderDetails(true); }}
                          >
                            #{order.unique_order_id}
                          </span>
                          <span className="text-[10px] text-gray-400 mt-0.5">{formatTime(order.created_at)}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide border ${order.status === 'pending' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                            order.status === 'in_progress' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                              order.status === 'completed' ? 'bg-green-50 text-green-600 border-green-100' :
                                'bg-gray-50 text-gray-600 border-gray-100'
                            }`}>
                            {getStatusLabel(order.status)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className="col-span-1">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Table</p>
                          <p className="font-medium text-sm text-gray-800">
                            {order.table_number}
                            {order.seats_reserved && order.seats_reserved > 0 && (
                              <span className="text-[10px] text-blue-600 ml-1">
                                ({order.seats_reserved} {order.seats_reserved === 1 ? 'seat' : 'seats'})
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="col-span-1">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Customer</p>
                          <p className="text-xs text-gray-700 truncate" title={order.customer_name}>{order.customer_name}</p>
                        </div>
                        <div className="col-span-1 text-right">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Total</p>
                          <p className="font-bold text-sm text-gray-800">{formatCurrency(order.total_amount)}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-50 mt-2">
                        <div className="flex gap-1 items-center">
                          {order.payment_status !== 'completed' && (
                            <span className="text-[10px] text-red-500 font-medium bg-red-50 px-1.5 py-0.5 rounded">
                              UNPAID
                            </span>
                          )}

                          <LockOrderButton
                            orderId={order.id}
                            orderNumber={order.unique_order_id}
                            isLocked={order.is_locked || false}
                            lockedAt={order.locked_at || undefined}
                            onSuccess={refreshOrders}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          {order.order_source === 'waiter' && order.waiter_id && (
                            <OrderEditHistory
                              orderId={order.id}
                              orderNumber={order.unique_order_id}
                            />
                          )}

                          {order.payment_status === 'completed' && (
                            <button
                              onClick={() => openInvoicePreview(order.id, order.unique_order_id)}
                              className="text-[10px] bg-white border border-gray-200 text-gray-600 px-2 py-1 rounded hover:bg-gray-50 transition"
                              title="Print Invoice"
                            >
                              🖨️
                            </button>
                          )}

                          <button
                            onClick={() => { setSelectedOrderId(order.id); setShowOrderDetails(true); }}
                            className="text-[10px] text-gray-500 hover:text-gray-800 px-1"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Online Orders Section */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">🚚</span>
              <h2 className="font-semibold text-gray-800">Online Orders</h2>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
                {orders.filter(order => order.order_type === 'online').length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isConnected && (
                <div className="flex items-center gap-1.5 px-2 py-1 bg-purple-50 rounded-full border border-purple-100">
                  <motion.div
                    className="w-1.5 h-1.5 bg-purple-500 rounded-full"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="text-[10px] uppercase font-bold text-purple-700 tracking-wider">Live</span>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center flex-1 py-12 text-gray-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400 mb-3"></div>
              <p className="text-sm">Loading...</p>
            </div>
          ) : orders.filter(order => order.order_type === 'online').length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 py-12 text-gray-400">
              <span className="text-4xl mb-3 opacity-20">🚚</span>
              <p className="text-sm">No active online orders</p>
            </div>
          ) : (
            <div className="max-h-[600px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
              {orders
                .filter(order => order.order_type === 'online')
                .map((order, index) => {
                  const isNewOrder = order.status === 'pending' && order.payment_status === 'completed';

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`group border rounded-lg p-3 hover:border-purple-300 transition-all bg-white relative ${isNewOrder ? 'border-l-4 border-l-purple-400 shadow-sm' : 'border-gray-100'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex flex-col">
                          <span
                            className="font-mono font-bold text-purple-600 text-sm cursor-pointer hover:underline"
                            onClick={() => { setSelectedOrderId(order.id); setShowOrderDetails(true); }}
                          >
                            #{order.unique_order_id}
                          </span>
                          <span className="text-[10px] text-gray-400 mt-0.5">{formatTime(order.created_at)}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          {order.order_type === 'online' && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-purple-50 text-purple-600 border border-purple-100 mr-1">
                              Online
                            </span>
                          )}
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide border ${
                            order.status === 'pending' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                            (order.status as any) === 'accepted' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                            order.status === 'completed' ? 'bg-green-50 text-green-600 border-green-100' :
                            'bg-gray-50 text-gray-600 border-gray-100'
                          }`}>
                            {getStatusLabel(order.status)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className="col-span-1">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Customer</p>
                          <p className="font-medium text-sm text-gray-800 truncate" title={order.customer_name}>{order.customer_name}</p>
                        </div>
                        <div className="col-span-1">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Address</p>
                          <p className="text-xs text-gray-700 truncate" title={order.customer_address || ''}>{order.customer_address || 'N/A'}</p>
                        </div>
                        <div className="col-span-1 text-right">
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Total</p>
                          <p className="font-bold text-sm text-gray-800">{formatCurrency(order.total_amount)}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-50 mt-2">
                        <div className="flex gap-1">
                          {/* Empty space for alignment */}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Show Accept button for pending orders */}
                          {order.status === 'pending' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'accepted')}
                              className="text-[10px] bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700 transition font-medium"
                            >
                              Accept
                            </button>
                          )}
                          {/* Show Complete button for accepted orders */}
                          {(order.status as any) === 'accepted' && (
                            <button
                              onClick={() => {
                                setSelectedOrderForPayment(order as Order);
                                setShowPaymentMethodModal(true);
                              }}
                              className="text-[10px] bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 transition font-medium"
                            >
                              Complete
                            </button>
                          )}
                          {/* Show Print Invoice button for completed orders */}
                          {order.status === 'completed' && (
                            <button
                              onClick={() => openInvoicePreview(order.id, order.unique_order_id)}
                              className="text-[10px] bg-white border border-gray-200 text-gray-600 px-2 py-1 rounded hover:bg-gray-50 transition"
                              title="Print Invoice"
                            >
                              🖨️
                            </button>
                          )}

                          <button
                            onClick={() => { setSelectedOrderId(order.id); setShowOrderDetails(true); }}
                            className="text-[10px] text-gray-500 hover:text-gray-800 px-1"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
            </div>
          )}
        </div>
      </div>

      {/* Waiter Calls Section - Always show when connected */}
      {(waiterCalls.length > 0 || waiterCallsConnected) && (
        <div className="mb-8">
          <div className="bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200 rounded-xl p-4 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 lg:w-10 lg:h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <span className="text-lg lg:text-xl">🙋‍♂️</span>
                </div>
                <div>
                  <h2 className="text-base lg:text-lg font-semibold text-gray-900 flex items-center gap-2">
                    🔔 Waiter Calls ({waiterCalls.length})
                    <motion.div
                      className="w-2 h-2 bg-orange-500 rounded-full"
                      animate={{ scale: [1, 1.3, 1], opacity: [1, 0.7, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                  </h2>
                  <p className="text-xs lg:text-sm text-gray-600">Customers requesting assistance</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                {/* Test Sound Button */}
                <button
                  onClick={async () => {
                    try {
                      await notificationManager.playNotificationSound();
                      await notificationManager.showNotification({
                        title: '🔔 Test Waiter Call',
                        body: 'This is how waiter call notifications will sound and look!',
                        tag: 'test-waiter-call',
                        requireInteraction: false,
                        icon: '/favicon.ico'
                      });
                    } catch (error) {
                      console.error('Test notification failed:', error);
                    }
                  }}
                  className="px-3 py-1 bg-orange-500 hover:bg-orange-600 text-white text-xs rounded-full transition-colors"
                >
                  🔊 Test Sound
                </button>
                <div className="text-xs lg:text-sm text-gray-500">
                  {waiterCallsConnected ? '🟢 Live' : '🔴 Offline'}
                  <div className="text-xs mt-1">
                    Calls: {waiterCalls.length} | Loading: {waiterCallsLoading ? 'Yes' : 'No'}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
              {waiterCalls.length === 0 ? (
                <div className="col-span-full text-center py-6 lg:py-8">
                  <div className="text-3xl lg:text-4xl mb-2">👂</div>
                  <p className="text-gray-500 text-sm lg:text-base">Listening for waiter calls...</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Status: {waiterCallsConnected ? 'Connected' : 'Connecting...'}
                  </p>
                </div>
              ) : (
                waiterCalls.map((call) => (
                  <motion.div
                    key={call.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white border border-orange-200 rounded-lg p-3 lg:p-4 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm lg:text-base">{call.customer_name}</h3>
                        <p className="text-xs lg:text-sm text-gray-600">Table {call.table_number}</p>
                        {call.customer_phone && (
                          <p className="text-xs text-gray-500">📞 {call.customer_phone}</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(call.created_at).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>

                    <div className="mb-3 lg:mb-4">
                      <p className="text-xs lg:text-sm text-gray-700 bg-gray-50 p-2 rounded italic">
                        "{call.message}"
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => updateCallStatus(call.id, 'acknowledged')}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-xs py-2 px-2 lg:px-3 rounded transition-colors"
                      >
                        ✓ Acknowledge
                      </button>
                      <button
                        onClick={() => updateCallStatus(call.id, 'completed')}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white text-xs py-2 px-2 lg:px-3 rounded transition-colors"
                      >
                        ✅ Complete
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {showOrderDetails && selectedOrderId && (
        <OrderDetailsModal
          isOpen={showOrderDetails}
          onClose={() => {
            setShowOrderDetails(false);
            setSelectedOrderId(null);
          }}
          orderId={selectedOrderId}
        />
      )}

      {/* Invoice Preview Modal */}
      {showInvoicePreview && selectedInvoiceOrderId && (
        <InvoicePreviewModal
          orderId={selectedInvoiceOrderId}
          orderNumber={selectedInvoiceOrderNumber}
          onClose={() => {
            setShowInvoicePreview(false);
            setSelectedInvoiceOrderId(null);
            setSelectedInvoiceOrderNumber('');
          }}
        />
      )}

      {/* Add Order Modal */}
      {showAddOrderModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Create Manual Order</h2>
              <button
                onClick={() => setShowAddOrderModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <span className="text-2xl">×</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Payment Waiting State */}
              {waitingForPayment && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Waiting for Payment</h3>
                  <p className="text-gray-600 mb-4">
                    Payment gateway opened in new tab. Please complete the payment to confirm the order.
                  </p>
                  <div className="bg-blue-50 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-center gap-2 text-blue-700">
                      <span className="text-2xl">💳</span>
                      <span className="font-medium">Payment in Progress</span>
                    </div>
                    <p className="text-sm text-blue-600 mt-2">
                      Order ID: {paymentOrderId}
                    </p>
                  </div>
                  <div className="text-sm text-gray-500">
                    <p>• Complete payment in the new tab</p>
                    <p>• This window will update automatically</p>
                    <p>• Do not close this window until payment is complete</p>
                  </div>
                  <button
                    onClick={() => {
                      setWaitingForPayment(false);
                      setPaymentOrderId(null);
                      setIsCreatingOrder(false); // Reset the creating order state
                      if (paymentWindow) {
                        paymentWindow.close();
                        setPaymentWindow(null);
                      }
                    }}
                    className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
                  >
                    Cancel Payment
                  </button>
                </div>
              )}

              {/* Regular Form Content - Hidden during payment waiting */}
              {!waitingForPayment && (
                <>
                  {/* Customer Information */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        value={manualOrder.customerName}
                        onChange={(e) => setManualOrder(prev => ({ ...prev, customerName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={manualOrder.customerPhone}
                        onChange={(e) => setManualOrder(prev => ({ ...prev, customerPhone: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter phone number"
                      />
                    </div>
                  </div>

                  {/* Table and Seat Selection */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Table *
                      </label>
                      {loadingTablesForOrder ? (
                        <div className="text-sm text-gray-500">Loading tables...</div>
                      ) : availableTablesForOrder.length === 0 ? (
                        <div className="text-sm text-gray-500">No tables available. Please configure tables first.</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {availableTablesForOrder.map((table) => (
                            <button
                              key={table.id}
                              type="button"
                              onClick={() => handleTableSelectionForOrder(table.id, table.table_number)}
                              className={`p-3 border-2 rounded-lg text-center transition-all ${
                                selectedTableForOrder === table.id
                                  ? 'border-purple-500 bg-purple-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              <div className="font-medium">Table {table.table_number}</div>
                              <div className="text-xs text-gray-500">{table.seating_capacity} seats</div>
                              {table.status === 'PARTIALLY_OCCUPIED' && (
                                <div className="text-xs text-orange-600 mt-1">Partially occupied</div>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Seat Selection */}
                    {selectedTableForOrder && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Select Seat *
                        </label>
                        {loadingSeatsForOrder ? (
                          <div className="text-sm text-gray-500">Loading seats...</div>
                        ) : availableSeatsForOrder.length === 0 ? (
                          <div className="text-sm text-orange-600">No seats available at this table</div>
                        ) : (
                          <div className="grid grid-cols-4 gap-2">
                            {availableSeatsForOrder.map((seatNum) => (
                              <button
                                key={seatNum}
                                type="button"
                                onClick={() => setManualOrder(prev => ({ ...prev, seatNumber: seatNum.toString() }))}
                                className={`p-3 border-2 rounded-lg text-center transition-all ${
                                  manualOrder.seatNumber === seatNum.toString()
                                    ? 'border-purple-500 bg-purple-50'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                              >
                                <div className="font-medium">Seat {seatNum}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Customer Note */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Special Instructions (Optional)
                    </label>
                    <textarea
                      value={manualOrder.customerNote}
                      onChange={(e) => setManualOrder(prev => ({ ...prev, customerNote: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      placeholder="Any special requests or dietary preferences? (e.g., less spicy, no onions, extra sauce)"
                      rows={3}
                      maxLength={500}
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Let the kitchen know how the customer wants their food prepared (max 500 characters)
                    </p>
                  </div>

                  {/* Menu Items Selection */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Select Menu Items</h3>
                    
                    {/* Search Bar */}
                    <div className="mb-4">
                      <div className="relative">
                        <input
                          type="text"
                          value={menuSearchQuery}
                          onChange={(e) => setMenuSearchQuery(e.target.value)}
                          placeholder="Search menu items..."
                          className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <svg
                          className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          />
                        </svg>
                      </div>
                    </div>

                    {/* Category Filter Tabs */}
                    <div className="mb-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => setSelectedMenuCategory('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          selectedMenuCategory === 'all'
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        All Items
                      </button>
                      {Array.from(new Set(menuItems.map(item => item.dish_type || 'Other'))).map((category) => (
                        <button
                          key={category}
                          onClick={() => setSelectedMenuCategory(category)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                            selectedMenuCategory === category
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>

                    {/* Menu Items Grid */}
                    <div className="max-h-96 overflow-y-auto">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {menuItems
                          .filter(item => {
                            // Filter by category
                            const categoryMatch = selectedMenuCategory === 'all' || (item.dish_type || 'Other') === selectedMenuCategory;
                            // Filter by search query
                            const searchMatch = !menuSearchQuery || 
                              item.name.toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
                              (item.dish_type || '').toLowerCase().includes(menuSearchQuery.toLowerCase());
                            return categoryMatch && searchMatch;
                          })
                          .map((item) => {
                            const hasQuantityOptions = item.has_quantity_options && item.quantity_options && item.quantity_options.length > 0;

                            if (hasQuantityOptions) {
                              // Render item with quantity options
                              return (
                                <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                                  <div className="mb-3">
                                    <h4 className="font-medium text-gray-900">{item.name}</h4>
                                    <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full mt-1">
                                      {item.dish_type || 'Other'}
                                    </span>
                                  </div>
                                  {/* Quantity Options */}
                                  <div className="space-y-2">
                                    {item.quantity_options?.sort((a: any, b: any) => a.sort_order - b.sort_order).map((option: any) => {
                                      const itemKey = `${item.id}-${option.id}`;
                                      const orderItem = manualOrder.items.find(orderItem => {
                                        const existingKey = orderItem.selectedOption ? `${orderItem.menuItem.id}-${orderItem.selectedOption.id}` : orderItem.menuItem.id;
                                        return existingKey === itemKey;
                                      });
                                      const quantity = orderItem?.quantity || 0;

                                      return (
                                        <div key={option.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                                          <div className="flex-1">
                                            <span className="text-sm font-medium text-gray-700">{option.label}</span>
                                            <span className="text-sm text-green-600 ml-2">₹{option.price.toFixed(2)}</span>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <button
                                              onClick={() => removeItemFromManualOrder(item.id, option.id)}
                                              className="w-7 h-7 bg-red-100 text-red-600 rounded-full flex items-center justify-center hover:bg-red-200 transition-colors text-sm"
                                              disabled={quantity === 0}
                                            >
                                              -
                                            </button>
                                            <span className="w-6 text-center font-medium text-sm">
                                              {quantity}
                                            </span>
                                            <button
                                              onClick={() => addItemToManualOrder(item, option)}
                                              className="w-7 h-7 bg-green-100 text-green-600 rounded-full flex items-center justify-center hover:bg-green-200 transition-colors text-sm"
                                            >
                                              +
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            } else {
                              // Render regular item without quantity options
                              const orderItem = manualOrder.items.find(orderItem => orderItem.menuItem.id === item.id);
                              const quantity = orderItem?.quantity || 0;

                              return (
                                <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
                                  <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                      <h4 className="font-medium text-gray-900">{item.name}</h4>
                                      <p className="text-sm text-green-600 font-medium">₹{item.price.toFixed(2)}</p>
                                      <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full mt-1">
                                        {item.dish_type || 'Other'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={() => removeItemFromManualOrder(item.id)}
                                        className="w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center hover:bg-red-200 transition-colors"
                                        disabled={quantity === 0}
                                      >
                                        -
                                      </button>
                                      <span className="w-8 text-center font-medium">
                                        {quantity}
                                      </span>
                                      <button
                                        onClick={() => addItemToManualOrder(item)}
                                        className="w-8 h-8 bg-green-100 text-green-600 rounded-full flex items-center justify-center hover:bg-green-200 transition-colors"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            }
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Order Summary */}
                  {manualOrder.items.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="text-lg font-medium text-gray-900 mb-3">Order Summary</h3>
                      <div className="space-y-2">
                        {manualOrder.items.map((item, index) => (
                          <div key={`${item.menuItem.id}-${item.selectedOption?.id || 'base'}-${index}`} className="flex justify-between text-sm">
                            <span>
                              {item.menuItem.name}
                              {item.selectedOption && <span className="text-gray-600"> ({item.selectedOption.label})</span>}
                              {' x'}{item.quantity}
                            </span>
                            <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                          </div>
                        ))}
                        <div className="border-t pt-2 mt-2 space-y-1">
                          <div className="flex justify-between text-sm">
                            <span>Subtotal:</span>
                            <span>₹{getManualOrderSubtotal().toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between font-semibold pt-1 border-t">
                            <span>Total:</span>
                            <span>₹{getManualOrderTotal().toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )} {/* Close the conditional div for regular form content */}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
              {waitingForPayment ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-blue-600">
                    <motion.div
                      className="w-2 h-2 bg-blue-600 rounded-full"
                      animate={{ opacity: [1, 0.5, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    <span className="text-sm font-medium">Waiting for payment confirmation...</span>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowAddOrderModal(false)}
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createManualOrder}
                    disabled={isCreatingOrder || !manualOrder.customerName || !manualOrder.customerPhone || !manualOrder.tableNumber || manualOrder.items.length === 0}
                    className="px-6 py-2 text-white bg-purple-600 hover:bg-purple-700 rounded-md transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {isCreatingOrder ? 'Creating Order...' : 'Create Order'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Method Selection Modal for Online Orders */}
      {showPaymentMethodModal && selectedOrderForPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Select Payment Method</h2>
              <button
                onClick={() => {
                  setShowPaymentMethodModal(false);
                  setSelectedOrderForPayment(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <span className="text-2xl">×</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Order #{selectedOrderForPayment.unique_order_id} - {selectedOrderForPayment.customer_name}
              </p>

              {/* Payment Method Options */}
              <div className="space-y-3">
                <button
                  onClick={() => setSelectedPaymentMethod('cash')}
                  className={`w-full p-4 border-2 rounded-lg transition-all ${
                    selectedPaymentMethod === 'cash'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedPaymentMethod === 'cash'
                        ? 'border-green-500 bg-green-500'
                        : 'border-gray-300'
                    }`}>
                      {selectedPaymentMethod === 'cash' && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-gray-900">💵 Cash Payment</div>
                      <div className="text-sm text-gray-600">Customer paid with cash</div>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setSelectedPaymentMethod('upi')}
                  className={`w-full p-4 border-2 rounded-lg transition-all ${
                    selectedPaymentMethod === 'upi'
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedPaymentMethod === 'upi'
                        ? 'border-purple-500 bg-purple-500'
                        : 'border-gray-300'
                    }`}>
                      {selectedPaymentMethod === 'upi' && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-gray-900">📱 UPI Payment</div>
                      <div className="text-sm text-gray-600">Customer paid via UPI/Online</div>
                    </div>
                  </div>
                </button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                <p className="text-sm text-blue-800">
                  <strong>Total Amount:</strong> {formatCurrency(selectedOrderForPayment.total_amount)}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => {
                  setShowPaymentMethodModal(false);
                  setSelectedOrderForPayment(null);
                }}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateOrderStatus(selectedOrderForPayment.id, 'completed', selectedPaymentMethod);
                  setShowPaymentMethodModal(false);
                  setSelectedOrderForPayment(null);
                }}
                className="px-6 py-2 text-white bg-green-600 hover:bg-green-700 rounded-md transition-colors"
              >
                Complete Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}