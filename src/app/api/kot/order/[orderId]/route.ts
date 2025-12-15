// API Route: Get KOTs for an order
// GET /api/kot/order/[orderId]

import { NextRequest, NextResponse } from 'next/server';
import { KOTService } from '@/lib/kot-service';
import { supabase } from '@/lib/supabase';
import type { KOTListResponse } from '@/types/kot.types';

export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  try {
    const { orderId } = params;

    if (!orderId) {
      return NextResponse.json({
        success: false,
        kots: [],
        error: 'Order ID is required'
      } as KOTListResponse, { status: 400 });
    }

    // Get all KOTs for this order
    const kots = await KOTService.getOrderKOTs(orderId);

    // Get print logs for each KOT
    const kotsWithLogs = await Promise.all(
      kots.map(async (kot) => {
        const { data: logs } = await supabase
          .from('kot_print_logs')
          .select('*')
          .eq('kot_id', kot.id)
          .order('created_at', { ascending: false });

        return {
          ...kot,
          print_logs: logs || []
        };
      })
    );

    return NextResponse.json({
      success: true,
      kots: kotsWithLogs
    } as KOTListResponse);

  } catch (error) {
    console.error('Error fetching KOTs:', error);
    return NextResponse.json({
      success: false,
      kots: [],
      error: error instanceof Error ? error.message : 'Failed to fetch KOTs'
    } as KOTListResponse, { status: 500 });
  }
}
