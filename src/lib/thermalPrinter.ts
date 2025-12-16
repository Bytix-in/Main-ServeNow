/**
 * Thermal Printer Service for Bluetooth Receipt Printers
 * Supports ESC/POS commands for MT580P and similar thermal printers
 */

// Web Bluetooth API type declarations
declare global {
  interface Navigator {
    bluetooth: {
      requestDevice(options: {
        filters?: Array<{ namePrefix?: string; name?: string; services?: string[] }>
        optionalServices?: string[]
      }): Promise<BluetoothDevice>
    }
  }

  interface BluetoothDevice {
    id: string
    name?: string
    gatt?: BluetoothRemoteGATTServer
  }

  interface BluetoothRemoteGATTServer {
    connected: boolean
    connect(): Promise<BluetoothRemoteGATTServer>
    disconnect(): void
    getPrimaryService(service: string): Promise<BluetoothRemoteGATTService>
  }

  interface BluetoothRemoteGATTService {
    getCharacteristic(characteristic: string): Promise<BluetoothRemoteGATTCharacteristic>
  }

  interface BluetoothRemoteGATTCharacteristic {
    writeValue(value: BufferSource): Promise<void>
  }
}

export interface ThermalPrinterConfig {
  paperWidth: number // in mm (58mm or 80mm)
  encoding: string
  deviceName?: string
}

export interface PrintableInvoice {
  restaurantName: string
  restaurantAddress?: string
  restaurantPhone?: string
  orderNumber: string
  orderDate: string
  customerName: string
  customerPhone: string
  tableNumber?: string
  orderType?: string
  items: Array<{
    name: string
    quantity: number
    price: number
    total: number
  }>
  subtotal: number
  discount?: number
  discountCode?: string
  handlingCharge?: number
  gatewayCharge?: number
  total: number
  paymentMethod?: string
  upiQRData?: string // UPI deep link string for QR code
}

class ThermalPrinterService {
  private device: BluetoothDevice | null = null
  private characteristic: BluetoothRemoteGATTCharacteristic | null = null
  private config: ThermalPrinterConfig = {
    paperWidth: 58, // Default 58mm
    encoding: 'utf-8'
  }

  // Command constants
  private readonly COMMANDS = {
    INIT: '\x1B\x40', // Initialize printer
    ALIGN_LEFT: '\x1B\x61\x00',
    ALIGN_CENTER: '\x1B\x61\x01',
    ALIGN_RIGHT: '\x1B\x61\x02',
    BOLD_ON: '\x1B\x45\x01',
    BOLD_OFF: '\x1B\x45\x00',
    UNDERLINE_ON: '\x1B\x2D\x01',
    UNDERLINE_OFF: '\x1B\x2D\x00',
    DOUBLE_HEIGHT_ON: '\x1B\x21\x10',
    DOUBLE_WIDTH_ON: '\x1B\x21\x20',
    DOUBLE_SIZE_ON: '\x1B\x21\x30',
    NORMAL_SIZE: '\x1B\x21\x00',
    FEED_LINE: '\x0A',
    CUT_PAPER: '\x1D\x56\x00', // Full cut
    CUT_PAPER_PARTIAL: '\x1D\x56\x01', // Partial cut
    OPEN_DRAWER: '\x1B\x70\x00\x19\xFA', // Open cash drawer
    // QR Code commands (ESC/POS)
    QR_MODEL: '\x1D\x28\x6B\x04\x00\x31\x41\x32\x00', // Set QR model to Model 2
    QR_SIZE: '\x1D\x28\x6B\x03\x00\x31\x43', // Set QR size (followed by size byte)
    QR_ERROR_CORRECTION: '\x1D\x28\x6B\x03\x00\x31\x45', // Set error correction (followed by level)
    QR_STORE: '\x1D\x28\x6B', // Store QR data (followed by length and data)
    QR_PRINT: '\x1D\x28\x6B\x03\x00\x31\x51\x30' // Print stored QR code
  }

  /**
   * Check if Web Bluetooth is supported
   */
  isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator
  }

  /**
   * Connect to Bluetooth thermal printer
   */
  async connect(config?: Partial<ThermalPrinterConfig>): Promise<void> {
    if (!this.isBluetoothSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser')
    }

    if (config) {
      this.config = { ...this.config, ...config }
    }

    try {
      // Request Bluetooth device
      this.device = await navigator.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'MT580P' },
          { namePrefix: 'NIYAMA' },
          { namePrefix: 'Printer' },
          { namePrefix: 'BT' }
        ],
        optionalServices: [
          '000018f0-0000-1000-8000-00805f9b34fb', // Common printer service
          '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Another common service
          '0000ff00-0000-1000-8000-00805f9b34fb'  // Generic service
        ]
      })

      if (!this.device.gatt) {
        throw new Error('GATT not available')
      }

      // Connect to GATT server
      const server = await this.device.gatt.connect()
      
      // Get primary service
      const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb')
      
      // Get characteristic for writing
      this.characteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb')
    } catch (error) {
      console.error('Failed to connect to printer:', error)
      throw new Error(`Printer connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Disconnect from printer
   */
  async disconnect(): Promise<void> {
    if (this.device?.gatt?.connected) {
      await this.device.gatt.disconnect()
      this.device = null
      this.characteristic = null
    }
  }

  /**
   * Check if printer is connected
   */
  isConnected(): boolean {
    return this.device?.gatt?.connected ?? false
  }

  /**
   * Send raw data to printer
   */
  private async sendData(data: string | Uint8Array): Promise<void> {
    if (!this.characteristic) {
      throw new Error('Printer not connected')
    }

    try {
      const bytes = typeof data === 'string' 
        ? new TextEncoder().encode(data)
        : data

      // Split into chunks if needed (some printers have MTU limits)
      const chunkSize = 512
      for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.slice(i, i + chunkSize)
        await this.characteristic.writeValue(chunk)
        // Small delay between chunks
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    } catch (error) {
      console.error('Failed to send data to printer:', error)
      throw error
    }
  }

  /**
   * Print text with formatting
   */
  private async printText(text: string, options?: {
    align?: 'left' | 'center' | 'right'
    bold?: boolean
    doubleHeight?: boolean
    doubleWidth?: boolean
    underline?: boolean
  }): Promise<void> {
    let command = ''

    // Alignment
    if (options?.align === 'center') command += this.COMMANDS.ALIGN_CENTER
    else if (options?.align === 'right') command += this.COMMANDS.ALIGN_RIGHT
    else command += this.COMMANDS.ALIGN_LEFT

    // Text formatting
    if (options?.bold) command += this.COMMANDS.BOLD_ON
    if (options?.underline) command += this.COMMANDS.UNDERLINE_ON
    if (options?.doubleHeight && options?.doubleWidth) {
      command += this.COMMANDS.DOUBLE_SIZE_ON
    } else if (options?.doubleHeight) {
      command += this.COMMANDS.DOUBLE_HEIGHT_ON
    } else if (options?.doubleWidth) {
      command += this.COMMANDS.DOUBLE_WIDTH_ON
    }

    // Add text and newline
    command += text + this.COMMANDS.FEED_LINE

    // Reset formatting
    if (options?.bold) command += this.COMMANDS.BOLD_OFF
    if (options?.underline) command += this.COMMANDS.UNDERLINE_OFF
    command += this.COMMANDS.NORMAL_SIZE

    await this.sendData(command)
  }

  /**
   * Print separator line
   */
  private async printSeparator(char: string = '-'): Promise<void> {
    const width = this.config.paperWidth === 58 ? 32 : 48
    await this.printText(char.repeat(width), { align: 'center' })
  }

  /**
   * Print invoice to thermal printer
   */
  async printInvoice(invoice: PrintableInvoice): Promise<void> {
    if (!this.isConnected()) {
      throw new Error('Printer not connected. Please connect first.')
    }



    try {
      // Initialize printer
      await this.sendData(this.COMMANDS.INIT)

      // Restaurant header
      await this.printText(invoice.restaurantName, {
        align: 'center',
        bold: true,
        doubleHeight: true
      })

      if (invoice.restaurantAddress) {
        await this.printText(invoice.restaurantAddress, { align: 'center' })
      }

      if (invoice.restaurantPhone) {
        await this.printText(`Tel: ${invoice.restaurantPhone}`, { align: 'center' })
      }

      await this.printSeparator('=')

      // Order info
      await this.printText(`Order #${invoice.orderNumber}`, {
        align: 'center',
        bold: true
      })
      await this.printText(invoice.orderDate, { align: 'center' })

      await this.printSeparator()

      // Customer info
      await this.printText(`Customer: ${invoice.customerName}`)
      await this.printText(`Phone: ${invoice.customerPhone}`)
      
      if (invoice.tableNumber) {
        await this.printText(`Table: ${invoice.tableNumber}`)
      }

      if (invoice.orderType) {
        await this.printText(`Type: ${invoice.orderType === 'online' ? 'Online Delivery' : 'Dine-in'}`)
      }

      await this.printSeparator('=')

      // Items header
      await this.printText('ITEMS', { align: 'center', bold: true })
      await this.printSeparator()

      // Print items
      for (const item of invoice.items) {
        // Item name
        await this.printText(item.name, { bold: true })
        
        // Quantity, price, total
        const qtyPrice = `${item.quantity} x Rs.${item.price.toFixed(2)}`
        const total = `Rs.${item.total.toFixed(2)}`
        const line = this.formatLine(qtyPrice, total)
        await this.printText(line)
        
        await this.printText('') // Empty line
      }

      await this.printSeparator()

      // Totals
      await this.printText(this.formatLine('Subtotal:', `Rs.${invoice.subtotal.toFixed(2)}`))

      if (invoice.discount && invoice.discount > 0) {
        const discountText = invoice.discountCode 
          ? `Discount (${invoice.discountCode}):`
          : 'Discount:'
        await this.printText(this.formatLine(discountText, `-Rs.${invoice.discount.toFixed(2)}`))
      }

      if (invoice.handlingCharge && invoice.handlingCharge > 0) {
        await this.printText(this.formatLine('Handling:', `Rs.${invoice.handlingCharge.toFixed(2)}`))
      }

      if (invoice.gatewayCharge && invoice.gatewayCharge > 0) {
        await this.printText(this.formatLine('Gateway (2.4%):', `Rs.${invoice.gatewayCharge.toFixed(2)}`))
      }

      await this.printSeparator('=')

      // Grand total
      await this.printText(this.formatLine('TOTAL:', `Rs.${invoice.total.toFixed(2)}`), {
        bold: true,
        doubleHeight: true
      })

      if (invoice.paymentMethod) {
        await this.printText(`Payment: ${invoice.paymentMethod === 'cash' ? 'CASH' : invoice.paymentMethod === 'upi' ? 'UPI' : 'ONLINE'}`, {
          align: 'center'
        })
      }

      await this.printSeparator('=')

      // Print UPI QR code if available
      if (invoice.upiQRData && (invoice.paymentMethod === 'upi' || invoice.paymentMethod === 'online')) {
        await this.printText('Scan to Pay via UPI', {
          align: 'center',
          bold: true
        })
        await this.sendData(this.COMMANDS.FEED_LINE)
        
        // Center align for QR code
        await this.sendData(this.COMMANDS.ALIGN_CENTER)
        
        // Print QR code (size 6 for 58mm paper)
        await this.printQRCode(invoice.upiQRData, 6)
        
        await this.printText('Scan with any UPI app', { align: 'center' })
        await this.printText(`Amount: Rs.${invoice.total.toFixed(2)}`, {
          align: 'center',
          bold: true
        })
        
        await this.printSeparator('=')
      }

      // Footer
      await this.printText('Thank you for your order!', { align: 'center' })
      await this.printText('ServeNow - www.servenow.in', { align: 'center' })

      // Feed and cut
      await this.sendData(this.COMMANDS.FEED_LINE.repeat(3))
      await this.sendData(this.COMMANDS.CUT_PAPER_PARTIAL)
    } catch (error) {
      console.error('Failed to print invoice:', error)
      throw new Error(`Print failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Print QR code
   * @param data - Data to encode in QR code (e.g., UPI string)
   * @param size - QR code size (1-16, default 6)
   */
  async printQRCode(data: string, size: number = 6): Promise<void> {
    if (!this.isConnected()) {
      throw new Error('Printer not connected')
    }

    try {
      // Set QR code model to Model 2
      await this.sendData(this.COMMANDS.QR_MODEL)

      // Set QR code size (1-16, where 6 is medium)
      const sizeCommand = this.COMMANDS.QR_SIZE + String.fromCharCode(size)
      await this.sendData(sizeCommand)

      // Set error correction level (48 = L, 49 = M, 50 = Q, 51 = H)
      // Using M (medium) for balance between size and error correction
      const errorCorrectionCommand = this.COMMANDS.QR_ERROR_CORRECTION + String.fromCharCode(49)
      await this.sendData(errorCorrectionCommand)

      // Store QR data
      const dataLength = data.length + 3
      const pL = dataLength % 256
      const pH = Math.floor(dataLength / 256)
      
      const storeCommand = this.COMMANDS.QR_STORE + 
        String.fromCharCode(pL) + 
        String.fromCharCode(pH) + 
        '\x31\x50\x30' + 
        data

      await this.sendData(storeCommand)

      // Print QR code
      await this.sendData(this.COMMANDS.QR_PRINT)
      
      // Add some spacing after QR code
      await this.sendData(this.COMMANDS.FEED_LINE.repeat(2))
    } catch (error) {
      console.error('Failed to print QR code:', error)
      throw new Error(`QR print failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Format a line with left and right aligned text
   */
  private formatLine(left: string, right: string): string {
    const width = this.config.paperWidth === 58 ? 32 : 48
    const spaces = width - left.length - right.length
    return left + ' '.repeat(Math.max(1, spaces)) + right
  }

  /**
   * Test print
   */
  async testPrint(): Promise<void> {
    if (!this.isConnected()) {
      throw new Error('Printer not connected')
    }

    await this.sendData(this.COMMANDS.INIT)
    await this.printText('ServeNow Thermal Printer', {
      align: 'center',
      bold: true,
      doubleHeight: true
    })
    await this.printSeparator()
    await this.printText('Test Print Successful!', { align: 'center' })
    await this.printText(new Date().toLocaleString(), { align: 'center' })
    await this.printSeparator()
    await this.sendData(this.COMMANDS.FEED_LINE.repeat(3))
    await this.sendData(this.COMMANDS.CUT_PAPER_PARTIAL)
  }

  /**
   * Print KOT (Kitchen Order Ticket) to thermal printer
   */
  async printKOT(kot: {
    kot_number: string
    order_id: string
    kot_type: 'NEW' | 'ADDON' | 'CANCEL'
    created_at: string
    table_number?: string
    waiter_name?: string
    items: Array<{
      dish_name: string
      quantity: number
      quantity_option_label?: string
      price: number
      notes?: string
    }>
    special_instructions?: string
  }): Promise<void> {
    if (!this.isConnected()) {
      throw new Error('Printer not connected. Please connect first.')
    }

    try {
      // Initialize printer
      await this.sendData(this.COMMANDS.INIT)

      // KOT Header - Large and Bold
      await this.printText('ServeNow KOT', {
        align: 'center',
        bold: true,
        doubleHeight: true
      })

      await this.printText('') // Empty line

      // KOT Number and Date/Time on same line - normal size
      const date = new Date(kot.created_at)
      const dateStr = date.toLocaleDateString('en-IN', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric' 
      })
      const timeStr = date.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      })
      
      // Print KOT number and date/time in compact format
      await this.printText(`${kot.kot_number} ${dateStr} ${timeStr}`)

      await this.printSeparator()

      // Order ID
      await this.printText(`Order ID: ${kot.order_id.substring(0, 8).toUpperCase()}`)

      // Customer Name (if available from special instructions or order)
      if (kot.waiter_name) {
        await this.printText(`Customer: ${kot.waiter_name}`)
      }

      // Table Number
      if (kot.table_number) {
        await this.printText(`Table No.: ${kot.table_number}`)
      }

      await this.printSeparator()

      // Items Header - Table format
      const width = this.config.paperWidth === 58 ? 32 : 48
      const slNoWidth = 6
      const qtyWidth = 4
      const itemNameWidth = width - slNoWidth - qtyWidth
      
      // Header
      const headerSlNo = 'Sl.No'.padEnd(slNoWidth)
      const headerItem = 'Item Name'.padEnd(itemNameWidth)
      const headerQty = 'Qty.'
      await this.printText(headerSlNo + headerItem + headerQty)

      await this.printSeparator()

      // List items in simple format
      for (let i = 0; i < kot.items.length; i++) {
        const item = kot.items[i]
        const slNo = (i + 1).toString().padEnd(slNoWidth)
        const itemName = item.dish_name.length > itemNameWidth 
          ? item.dish_name.substring(0, itemNameWidth - 3) + '...'
          : item.dish_name.padEnd(itemNameWidth)
        const qty = item.quantity.toString()
        
        // Format: Sl.No  Item Name  Qty
        await this.printText(slNo + itemName + qty)
        
        // Add quantity option if available
        if (item.quantity_option_label) {
          await this.printText(`   (${item.quantity_option_label})`)
        }
        
        // Add notes if available
        if (item.notes) {
          await this.printText(`   Note: ${item.notes}`)
        }
      }

      await this.printSeparator()

      // Special Instructions / Notes (if available)
      if (kot.special_instructions && kot.special_instructions.trim()) {
        await this.printText('') // Empty line
        await this.printText('SPECIAL INSTRUCTIONS:', {
          bold: true
        })
        await this.printText(kot.special_instructions)
        await this.printText('') // Empty line
        await this.printSeparator()
      }

      // Total Items
      const totalItems = kot.items.reduce((sum, item) => sum + item.quantity, 0)
      await this.printText(`Total Items: ${totalItems}`, {
        align: 'center',
        bold: true
      })

      await this.printSeparator('-')

      // Feed and cut
      await this.sendData(this.COMMANDS.FEED_LINE.repeat(3))
      await this.sendData(this.COMMANDS.CUT_PAPER_PARTIAL)
    } catch (error) {
      console.error('Failed to print KOT:', error)
      throw new Error(`KOT print failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}

// Export singleton instance
export const thermalPrinter = new ThermalPrinterService()
