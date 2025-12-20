export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string | null
          updated_at?: string
        }
      }
      restaurants: {
        Row: {
          id: string
          name: string
          slug: string
          owner_id: string | null
          owner_name: string | null
          phone_number: string | null
          email: string | null
          address: string | null
          cuisine_tags: string | null
          seating_capacity: number | null
          status: string
          restaurant_username: string | null
          restaurant_password_hash: string | null
          is_logged_in: boolean | null
          last_login_at: string | null
          login_session_token: string | null
          online_ordering_enabled: boolean | null
          restaurant_is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          owner_id?: string | null
          owner_name?: string | null
          phone_number?: string | null
          email?: string | null
          address?: string | null
          cuisine_tags?: string | null
          seating_capacity?: number | null
          status?: string
          restaurant_username?: string | null
          restaurant_password_hash?: string | null
          is_logged_in?: boolean | null
          last_login_at?: string | null
          login_session_token?: string | null
          online_ordering_enabled?: boolean | null
          restaurant_is_active?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          owner_id?: string | null
          owner_name?: string | null
          phone_number?: string | null
          email?: string | null
          address?: string | null
          cuisine_tags?: string | null
          seating_capacity?: number | null
          status?: string
          restaurant_username?: string | null
          restaurant_password_hash?: string | null
          is_logged_in?: boolean | null
          last_login_at?: string | null
          login_session_token?: string | null
          online_ordering_enabled?: boolean | null
          restaurant_is_active?: boolean | null
          updated_at?: string
        }
      }
      menu_items: {
        Row: {
          id: string
          restaurant_id: string
          name: string
          price: number
          description: string
          preparation_time: number
          image_url: string | null
          image_data: string | null
          dish_type: string | null
          ingredients: string | null
          tags: string | null
          is_available: boolean
          has_quantity_options: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          name: string
          price: number
          description: string
          preparation_time: number
          image_url?: string | null
          image_data?: string | null
          dish_type?: string | null
          ingredients?: string | null
          tags?: string | null
          is_available?: boolean
          has_quantity_options?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          name?: string
          price?: number
          description?: string
          preparation_time?: number
          image_url?: string | null
          image_data?: string | null
          dish_type?: string | null
          ingredients?: string | null
          tags?: string | null
          is_available?: boolean
          has_quantity_options?: boolean
          updated_at?: string
        }
      }
      quantity_options: {
        Row: {
          id: string
          menu_item_id: string
          label: string
          price: number
          sort_order: number
          is_default: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          menu_item_id: string
          label: string
          price: number
          sort_order?: number
          is_default?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          menu_item_id?: string
          label?: string
          price?: number
          sort_order?: number
          is_default?: boolean
          updated_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          restaurant_id: string
          customer_name: string
          customer_phone: string
          table_number: string | null
          customer_address: string | null
          order_type: string
          items: any
          total_amount: number
          subtotal: number | null
          handling_charge: number | null
          discount_amount: number | null
          discount_code: string | null
          offer_id: string | null
          status: string
          payment_status: string
          payment_id: string | null
          payment_gateway_order_id: string | null
          unique_order_id: string | null
          waiter_id: string | null
          waiter_name: string | null
          order_source: 'online' | 'waiter' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          customer_name: string
          customer_phone: string
          table_number?: string | null
          customer_address?: string | null
          order_type?: string
          items: any
          total_amount: number
          subtotal?: number | null
          handling_charge?: number | null
          discount_amount?: number | null
          discount_code?: string | null
          offer_id?: string | null
          status?: string
          payment_status?: string
          payment_id?: string | null
          payment_gateway_order_id?: string | null
          unique_order_id?: string | null
          waiter_id?: string | null
          waiter_name?: string | null
          order_source?: 'online' | 'waiter' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          customer_name?: string
          customer_phone?: string
          table_number?: string | null
          customer_address?: string | null
          order_type?: string
          items?: any
          total_amount?: number
          subtotal?: number | null
          handling_charge?: number | null
          discount_amount?: number | null
          discount_code?: string | null
          offer_id?: string | null
          status?: string
          payment_status?: string
          payment_id?: string | null
          payment_gateway_order_id?: string | null
          unique_order_id?: string | null
          waiter_id?: string | null
          waiter_name?: string | null
          order_source?: 'online' | 'waiter' | 'admin'
          updated_at?: string
        }
      }
      payment_settings: {
        Row: {
          id: string
          restaurant_id: string
          cashfree_client_id: string | null
          cashfree_client_secret_encrypted: string | null
          cashfree_environment: string
          is_payment_enabled: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          cashfree_client_id?: string | null
          cashfree_client_secret_encrypted?: string | null
          cashfree_environment?: string
          is_payment_enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          cashfree_client_id?: string | null
          cashfree_client_secret_encrypted?: string | null
          cashfree_environment?: string
          is_payment_enabled?: boolean
          updated_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          restaurant_id: string
          order_id: string
          payment_gateway: string
          gateway_transaction_id: string | null
          gateway_order_id: string | null
          amount: number
          currency: string
          status: string
          gateway_response: any | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          order_id: string
          payment_gateway?: string
          gateway_transaction_id?: string | null
          gateway_order_id?: string | null
          amount: number
          currency?: string
          status?: string
          gateway_response?: any | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          order_id?: string
          payment_gateway?: string
          gateway_transaction_id?: string | null
          gateway_order_id?: string | null
          amount?: number
          currency?: string
          status?: string
          gateway_response?: any | null
          updated_at?: string
        }
      }
      inventory_items: {
        Row: {
          item_id: string
          restaurant_id: string
          branch_id: string | null
          item_name: string
          category: string
          unit: string
          quantity_available: number
          unit_price: number
          minimum_threshold: number
          supplier_id: string | null
          status: string
          expiry_date: string | null
          last_updated: string
        }
        Insert: {
          item_id?: string
          restaurant_id: string
          branch_id?: string | null
          item_name: string
          category: string
          unit: string
          quantity_available?: number
          unit_price?: number
          minimum_threshold?: number
          supplier_id?: string | null
          status?: string
          expiry_date?: string | null
          last_updated?: string
        }
        Update: {
          item_id?: string
          restaurant_id?: string
          branch_id?: string | null
          item_name?: string
          category?: string
          unit?: string
          quantity_available?: number
          unit_price?: number
          minimum_threshold?: number
          supplier_id?: string | null
          status?: string
          expiry_date?: string | null
          last_updated?: string
        }
      }
      suppliers: {
        Row: {
          supplier_id: string
          restaurant_id: string
          supplier_name: string
          contact_person: string | null
          phone: string | null
          email: string | null
          address: string | null
          created_at: string
        }
        Insert: {
          supplier_id?: string
          restaurant_id: string
          supplier_name: string
          contact_person?: string | null
          phone?: string | null
          email?: string | null
          address?: string | null
          created_at?: string
        }
        Update: {
          supplier_id?: string
          restaurant_id?: string
          supplier_name?: string
          contact_person?: string | null
          phone?: string | null
          email?: string | null
          address?: string | null
          created_at?: string
        }
      }
      recipes: {
        Row: {
          recipe_id: string
          restaurant_id: string
          dish_id: string
          ingredient_id: string
          quantity_required: number
          portion_multiplier: number
          portion_label: string
          created_at: string
        }
        Insert: {
          recipe_id?: string
          restaurant_id: string
          dish_id: string
          ingredient_id: string
          quantity_required: number
          portion_multiplier?: number
          portion_label?: string
          created_at?: string
        }
        Update: {
          recipe_id?: string
          restaurant_id?: string
          dish_id?: string
          ingredient_id?: string
          quantity_required?: number
          portion_multiplier?: number
          portion_label?: string
          created_at?: string
        }
      }
      stock_logs: {
        Row: {
          log_id: string
          item_id: string
          restaurant_id: string
          change_type: string
          quantity_changed: number
          reason: string | null
          order_id: string | null
          timestamp: string
          created_at: string
        }
        Insert: {
          log_id?: string
          item_id: string
          restaurant_id: string
          change_type: string
          quantity_changed: number
          reason?: string | null
          order_id?: string | null
          timestamp?: string
          created_at?: string
        }
        Update: {
          log_id?: string
          item_id?: string
          restaurant_id?: string
          change_type?: string
          quantity_changed?: number
          reason?: string | null
          order_id?: string | null
          timestamp?: string
          created_at?: string
        }
      }
      stock_reservations: {
        Row: {
          reservation_id: string
          item_id: string
          restaurant_id: string
          order_id: string
          quantity_reserved: number
          expires_at: string
          created_at: string
        }
        Insert: {
          reservation_id?: string
          item_id: string
          restaurant_id: string
          order_id: string
          quantity_reserved: number
          expires_at: string
          created_at?: string
        }
        Update: {
          reservation_id?: string
          item_id?: string
          restaurant_id?: string
          order_id?: string
          quantity_reserved?: number
          expires_at?: string
          created_at?: string
        }
      }
      waiter_accounts: {
        Row: {
          id: string
          restaurant_id: string
          waiter_name: string
          waiter_id: string
          waiter_password_hash: string
          phone_number: string | null
          email: string | null
          is_active: boolean
          created_at: string
          updated_at: string
          last_login_at: string | null
          login_session_token: string | null
        }
        Insert: {
          id?: string
          restaurant_id: string
          waiter_name: string
          waiter_id: string
          waiter_password_hash: string
          phone_number?: string | null
          email?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          last_login_at?: string | null
          login_session_token?: string | null
        }
        Update: {
          id?: string
          restaurant_id?: string
          waiter_name?: string
          waiter_id?: string
          waiter_password_hash?: string
          phone_number?: string | null
          email?: string | null
          is_active?: boolean
          updated_at?: string
          last_login_at?: string | null
          login_session_token?: string | null
        }
      }
      waiter_sessions: {
        Row: {
          id: string
          waiter_id: string
          session_token: string
          device_info: string | null
          ip_address: string | null
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          waiter_id: string
          session_token: string
          device_info?: string | null
          ip_address?: string | null
          expires_at: string
          created_at?: string
        }
        Update: {
          id?: string
          waiter_id?: string
          session_token?: string
          device_info?: string | null
          ip_address?: string | null
          expires_at?: string
          created_at?: string
        }
      }
      waiter_payment_logs: {
        Row: {
          id: string
          restaurant_id: string
          waiter_id: string
          order_id: string
          payment_method: 'cash' | 'upi' | 'card'
          amount: number
          payment_status: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          waiter_id: string
          order_id: string
          payment_method: 'cash' | 'upi' | 'card'
          amount: number
          payment_status?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          waiter_id?: string
          order_id?: string
          payment_method?: 'cash' | 'upi' | 'card'
          amount?: number
          payment_status?: string
          notes?: string | null
          created_at?: string
        }
      }
      order_edit_logs: {
        Row: {
          id: string
          order_id: string
          restaurant_id: string
          edited_by: string | null
          editor_name: string
          edit_type: string
          description: string
          old_value: any | null
          new_value: any | null
          timestamp: string
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          restaurant_id: string
          edited_by?: string | null
          editor_name: string
          edit_type: string
          description: string
          old_value?: any | null
          new_value?: any | null
          timestamp?: string
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          restaurant_id?: string
          edited_by?: string | null
          editor_name?: string
          edit_type?: string
          description?: string
          old_value?: any | null
          new_value?: any | null
          timestamp?: string
          created_at?: string
        }
      }

    }
  }
}