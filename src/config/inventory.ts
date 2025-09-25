/**
 * Production Inventory Management Configuration
 */

export const INVENTORY_CONFIG = {
  // Automatic deduction settings
  AUTO_DEDUCTION: {
    ENABLED: true,
    TRIGGER_ON_PAYMENT_COMPLETED: true,
    SEND_LOW_STOCK_NOTIFICATIONS: true,
    LOG_ALL_CHANGES: true
  },

  // Stock level thresholds
  STOCK_LEVELS: {
    OUT_OF_STOCK_THRESHOLD: 0,
    LOW_STOCK_MULTIPLIER: 1.0, // Items at or below minimum_threshold
    CRITICAL_STOCK_MULTIPLIER: 0.5 // Items at 50% of minimum_threshold
  },

  // Portion size multipliers
  PORTION_MULTIPLIERS: {
    SMALL: 0.5,
    HALF: 0.5,
    REGULAR: 1.0,
    FULL: 1.0,
    LARGE: 1.5,
    BIG: 1.5,
    EXTRA: 2.0,
    XL: 2.0
  },

  // Error handling
  ERROR_HANDLING: {
    CONTINUE_ON_INGREDIENT_ERROR: true,
    CONTINUE_ON_RECIPE_ERROR: true,
    MAX_RETRY_ATTEMPTS: 3,
    RETRY_DELAY_MS: 1000
  },

  // Notifications
  NOTIFICATIONS: {
    LOW_STOCK_EMAIL_ENABLED: true,
    BATCH_NOTIFICATIONS: true,
    NOTIFICATION_COOLDOWN_HOURS: 24
  },

  // Performance
  PERFORMANCE: {
    BATCH_SIZE: 50,
    MAX_CONCURRENT_UPDATES: 10,
    CACHE_RECIPES_MINUTES: 30
  }
} as const

export type InventoryConfig = typeof INVENTORY_CONFIG