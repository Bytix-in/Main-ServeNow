// KOT Printer - Format and print KOT tickets to thermal printers

import type { KOTTicket } from '@/types/kot.types';

export class KOTPrinter {
  /**
   * Format KOT for thermal printer (ESC/POS compatible)
   * Returns plain text format that can be sent to printer
   */
  static formatKOTForPrint(kot: KOTTicket): string {
    const lines: string[] = [];
    const width = 32; // 32 characters for 58mm paper, 48 for 80mm

    // Helper to center text
    const center = (text: string) => {
      const padding = Math.max(0, Math.floor((width - text.length) / 2));
      return ' '.repeat(padding) + text;
    };

    // Helper to create separator
    const separator = () => '='.repeat(width);
    const dashedLine = () => '-'.repeat(width);

    // Header
    lines.push(separator());
    lines.push(center(this.getKOTTypeHeader(kot.kot_type)));
    lines.push(separator());
    
    // KOT Details
    lines.push(`KOT #: ${kot.kot_number}`);
    lines.push(`Order #: ${kot.order_id.substring(0, 8).toUpperCase()}`);
    lines.push(`Type: ${kot.kot_type}`);
    lines.push(dashedLine());
    
    // Date and Time
    const date = new Date(kot.created_at);
    lines.push(`Date: ${date.toLocaleDateString('en-IN')}`);
    lines.push(`Time: ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`);
    
    if (kot.table_number) {
      lines.push(`Table: ${kot.table_number}`);
    }
    
    if (kot.waiter_name) {
      lines.push(`Waiter: ${kot.waiter_name}`);
    }
    
    lines.push(dashedLine());
    
    // Items Section
    if (kot.kot_type === 'CANCEL') {
      lines.push('CANCELLED ITEMS:');
    } else if (kot.kot_type === 'ADDON') {
      lines.push('NEW ITEMS ADDED:');
    } else {
      lines.push('ITEMS:');
    }
    lines.push(dashedLine());
    
    // List items
    kot.items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.dish_name} x${item.quantity}`);
      if (item.quantity_option_label) {
        lines.push(`   (${item.quantity_option_label})`);
      }
      lines.push(`   Price: ₹${item.price} each`);
      if (item.notes) {
        lines.push(`   Note: ${item.notes}`);
      }
      lines.push('');
    });
    
    lines.push(dashedLine());
    
    // Special Instructions
    if (kot.special_instructions) {
      lines.push('SPECIAL INSTRUCTIONS:');
      lines.push(kot.special_instructions);
      lines.push(dashedLine());
    }
    
    // Summary
    const totalItems = kot.items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = kot.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    lines.push(`Total Items: ${totalItems}`);
    lines.push(`Total Amount: ₹${totalAmount.toFixed(2)}`);
    lines.push(separator());
    
    // Footer message
    lines.push(center(this.getFooterMessage(kot.kot_type)));
    lines.push(separator());
    
    // Add extra line breaks for paper cut
    lines.push('');
    lines.push('');
    lines.push('');
    
    return lines.join('\n');
  }

  /**
   * Get header text based on KOT type
   */
  private static getKOTTypeHeader(type: string): string {
    switch (type) {
      case 'NEW':
        return 'KITCHEN ORDER TICKET';
      case 'ADDON':
        return 'ADD-ON ORDER TICKET';
      case 'CANCEL':
        return 'CANCELLATION NOTICE';
      default:
        return 'KITCHEN ORDER TICKET';
    }
  }

  /**
   * Get footer message based on KOT type
   */
  private static getFooterMessage(type: string): string {
    switch (type) {
      case 'NEW':
        return 'PREPARE IMMEDIATELY';
      case 'ADDON':
        return 'ADD TO EXISTING ORDER';
      case 'CANCEL':
        return '⚠️ STOP PREPARATION';
      default:
        return 'PREPARE IMMEDIATELY';
    }
  }

  /**
   * Generate HTML preview of KOT (for web display)
   */
  static generateHTMLPreview(kot: KOTTicket): string {
    const date = new Date(kot.created_at);
    const totalItems = kot.items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = kot.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return `
      <div style="font-family: 'Courier New', monospace; max-width: 300px; margin: 0 auto; padding: 20px; border: 2px solid #000;">
        <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 10px;">
          <h2 style="margin: 0;">${this.getKOTTypeHeader(kot.kot_type)}</h2>
        </div>
        
        <div style="margin-bottom: 10px;">
          <strong>KOT #:</strong> ${kot.kot_number}<br/>
          <strong>Order #:</strong> ${kot.order_id.substring(0, 8).toUpperCase()}<br/>
          <strong>Type:</strong> ${kot.kot_type}
        </div>
        
        <div style="border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 10px 0; margin: 10px 0;">
          <strong>Date:</strong> ${date.toLocaleDateString('en-IN')}<br/>
          <strong>Time:</strong> ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}<br/>
          ${kot.table_number ? `<strong>Table:</strong> ${kot.table_number}<br/>` : ''}
          ${kot.waiter_name ? `<strong>Waiter:</strong> ${kot.waiter_name}<br/>` : ''}
        </div>
        
        <div style="margin: 10px 0;">
          <strong>${kot.kot_type === 'CANCEL' ? 'CANCELLED ITEMS:' : kot.kot_type === 'ADDON' ? 'NEW ITEMS ADDED:' : 'ITEMS:'}</strong>
          <div style="margin-top: 10px;">
            ${kot.items.map((item, index) => `
              <div style="margin-bottom: 10px;">
                <div>${index + 1}. ${item.dish_name} x${item.quantity}</div>
                ${item.quantity_option_label ? `<div style="margin-left: 20px; font-size: 0.9em;">(${item.quantity_option_label})</div>` : ''}
                <div style="margin-left: 20px; font-size: 0.9em;">Price: ₹${item.price} each</div>
                ${item.notes ? `<div style="margin-left: 20px; font-size: 0.9em; font-style: italic;">Note: ${item.notes}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
        
        ${kot.special_instructions ? `
          <div style="border-top: 1px dashed #000; padding-top: 10px; margin-top: 10px; background: #fff3cd; padding: 10px;">
            <strong>SPECIAL INSTRUCTIONS:</strong><br/>
            ${kot.special_instructions}
          </div>
        ` : ''}
        
        <div style="border-top: 2px solid #000; padding-top: 10px; margin-top: 10px;">
          <strong>Total Items:</strong> ${totalItems}<br/>
          <strong>Total Amount:</strong> ₹${totalAmount.toFixed(2)}
        </div>
        
        <div style="text-align: center; border-top: 2px solid #000; padding-top: 10px; margin-top: 10px; font-weight: bold;">
          ${this.getFooterMessage(kot.kot_type)}
        </div>
      </div>
    `;
  }
}
