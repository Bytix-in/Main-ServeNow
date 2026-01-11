// API Route: Generate KOT
// POST /api/kot/generate

import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { KOTService } from '@/lib/kot-service';
import type { GenerateKOTRequest, GenerateKOTResponse } from '@/types/kot.types';

export async function POST(request: NextRequest) {
  try {
    const body: GenerateKOTRequest = await request.json();

    // Validate required fields
    if (!body.order_id || !body.kot_type || !body.items || body.items.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: order_id, kot_type, items'
      } as GenerateKOTResponse, { status: 400 });
    }

    // Generate KOT ticket
    const kot = await KOTService.generateKOT(body);

    // Log KOT creation (for audit trail)
    const { data: printLog, error: printLogError } = await supabase
      .from('kot_print_logs')
      .insert([{
        kot_id: kot.id,
        printer_name: 'Thermal Printer (Auto-print)',
        print_status: 'QUEUED',
        attempt_number: 1,
        error_message: null
      }])
      .select()
      .single();

    if (printLogError) {
      console.error('Failed to create print log:', printLogError)
    }

    return NextResponse.json({
      success: true,
      kot,
      print_status: 'QUEUED',
      message: 'KOT generated successfully. Queued for auto-print.'
    } as GenerateKOTResponse);

  } catch (error) {
    console.error('KOT generation error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate KOT'
    } as GenerateKOTResponse, { status: 500 });
  }
}