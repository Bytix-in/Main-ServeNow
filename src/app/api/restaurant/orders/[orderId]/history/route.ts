import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required' },
        { status: 400 }
      );
    }

    // First, check if the order exists
    const { data: order, error: orderError } = await supabaseServer
      .from('orders')
      .select('id, unique_order_id, restaurant_id')
      .eq('id', orderId)
      .single();

    if (orderError) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // Fetch edit history for the order using server client (bypasses RLS)
    const { data: editHistory, error: historyError } = await supabaseServer
      .from('order_edit_logs')
      .select('*')
      .eq('order_id', orderId)
      .order('timestamp', { ascending: true });

    if (historyError) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch edit history' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      edit_history: editHistory || []
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
