/**
 * Production Monitoring and Logging Utilities
 */

interface LogContext {
  userId?: string
  restaurantId?: string
  orderId?: string
  action?: string
  metadata?: Record<string, any>
}

interface ErrorContext extends LogContext {
  error: Error | string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

class ProductionMonitoring {
  private isProduction = process.env.NODE_ENV === 'production'

  /**
   * Log inventory operations for monitoring
   */
  logInventoryOperation(operation: string, context: LogContext & {
    itemsProcessed?: number
    ingredientsDeducted?: number
    errors?: string[]
    warnings?: string[]
  }) {
    if (this.isProduction) {
      // In production, send to monitoring service (Sentry, DataDog, etc.)
      // For now, we'll use structured logging
      const logData = {
        timestamp: new Date().toISOString(),
        service: 'inventory',
        operation,
        ...context
      }
      
      // You can replace this with your monitoring service
      // console.log(JSON.stringify(logData))
    }
  }

  /**
   * Log errors for production monitoring
   */
  logError(context: ErrorContext) {
    const errorData = {
      timestamp: new Date().toISOString(),
      service: 'inventory',
      level: 'error',
      severity: context.severity,
      message: context.error instanceof Error ? context.error.message : context.error,
      stack: context.error instanceof Error ? context.error.stack : undefined,
      ...context
    }

    if (this.isProduction) {
      // Send to error monitoring service
      console.error(JSON.stringify(errorData))
    } else {
      // Development logging
      console.error('Inventory Error:', errorData)
    }
  }

  /**
   * Log performance metrics
   */
  logPerformance(operation: string, duration: number, context: LogContext) {
    if (this.isProduction) {
      const perfData = {
        timestamp: new Date().toISOString(),
        service: 'inventory',
        type: 'performance',
        operation,
        duration_ms: duration,
        ...context
      }
      
      // console.log(JSON.stringify(perfData))
    }
  }

  /**
   * Log business metrics
   */
  logBusinessMetric(metric: string, value: number, context: LogContext) {
    if (this.isProduction) {
      const metricData = {
        timestamp: new Date().toISOString(),
        service: 'inventory',
        type: 'business_metric',
        metric,
        value,
        ...context
      }
      
      // console.log(JSON.stringify(metricData))
    }
  }

  /**
   * Create a performance timer
   */
  startTimer() {
    return {
      start: Date.now(),
      end: () => Date.now() - this.start
    }
  }
}

// Export singleton instance
export const monitoring = new ProductionMonitoring()

// Convenience functions
export function logInventoryDeduction(
  orderId: string,
  restaurantId: string,
  result: {
    success: boolean
    itemsProcessed: number
    ingredientsDeducted: number
    errors: string[]
    warnings: string[]
  }
) {
  monitoring.logInventoryOperation('deduction', {
    orderId,
    restaurantId,
    action: 'automatic_deduction',
    ...result
  })

  // Log business metrics
  monitoring.logBusinessMetric('inventory_deductions', result.ingredientsDeducted, {
    restaurantId,
    orderId
  })

  if (!result.success) {
    monitoring.logError({
      error: `Inventory deduction failed: ${result.errors.join(', ')}`,
      severity: 'medium',
      orderId,
      restaurantId,
      action: 'automatic_deduction'
    })
  }
}

export function logInventoryUpdate(
  itemId: string,
  restaurantId: string,
  quantityChange: number,
  reason: string
) {
  monitoring.logInventoryOperation('update', {
    restaurantId,
    action: 'quantity_update',
    metadata: {
      itemId,
      quantityChange,
      reason
    }
  })
}

export function logLowStockAlert(
  restaurantId: string,
  lowStockItems: Array<{ item_name: string; quantity_available: number; minimum_threshold: number }>
) {
  monitoring.logBusinessMetric('low_stock_items', lowStockItems.length, {
    restaurantId,
    action: 'low_stock_check'
  })

  if (lowStockItems.length > 0) {
    monitoring.logInventoryOperation('low_stock_alert', {
      restaurantId,
      action: 'low_stock_notification',
      metadata: {
        items: lowStockItems.map(item => ({
          name: item.item_name,
          current: item.quantity_available,
          threshold: item.minimum_threshold
        }))
      }
    })
  }
}