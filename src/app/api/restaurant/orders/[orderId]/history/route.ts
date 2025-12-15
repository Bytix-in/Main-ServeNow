import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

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

    // Fetch edit history for the order
    const { data: editHistory, error: historyError } = await supabase
      .from('order_edit_logs')
      .select('*')
      .eq('order_id', orderId)
      .order('timestamp', { ascending: false });

    if (historyError) {
      console.error('Error fetching edit history:', historyError);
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
    console.error('Error in edit history API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
