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
          discount_amount: number | null
          applied_offer_id: string | null
          status: string
          payment_status: string
          payment_id: string | null
          payment_gateway_order_id: string | null
          unique_order_id: string | null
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
          discount_amount?: number | null
          applied_offer_id?: string | null
          status?: string
          payment_status?: string
          payment_id?: string | null
          payment_gateway_order_id?: string | null
          unique_order_id?: string | null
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
          discount_amount?: number | null
          applied_offer_id?: string | null
          status?: string
          payment_status?: string
          payment_id?: string | null
          payment_gateway_order_id?: string | null
          unique_order_id?: string | null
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
      offers: {
        Row: {
          id: string
          restaurant_id: string
          type: 'coupon' | 'offer'
          code: string | null
          title: string
          description: string | null
          discount_type: 'percentage' | 'fixed_amount' | 'bogo' | 'combo'
          discount_value: number
          minimum_order_value: number
          start_date: string
          end_date: string
          usage_limit: number | null
          per_user_limit: number
          current_usage: number
          status: 'active' | 'inactive' | 'expired' | 'exhausted'
          applies_to: 'order' | 'items'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          type: 'coupon' | 'offer'
          code?: string | null
          title: string
          description?: string | null
          discount_type: 'percentage' | 'fixed_amount' | 'bogo' | 'combo'
          discount_value?: number
          minimum_order_value?: number
          start_date: string
          end_date: string
          usage_limit?: number | null
          per_user_limit?: number
          current_usage?: number
          status?: 'active' | 'inactive' | 'expired' | 'exhausted'
          applies_to?: 'order' | 'items'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          type?: 'coupon' | 'offer'
          code?: string | null
          title?: string
          description?: string | null
          discount_type?: 'percentage' | 'fixed_amount' | 'bogo' | 'combo'
          discount_value?: number
          minimum_order_value?: number
          start_date?: string
          end_date?: string
          usage_limit?: number | null
          per_user_limit?: number
          current_usage?: number
          status?: 'active' | 'inactive' | 'expired' | 'exhausted'
          applies_to?: 'order' | 'items'
          updated_at?: string
        }
      }
      offer_items: {
        Row: {
          id: string
          offer_id: string
          menu_item_id: string
          created_at: string
        }
        Insert: {
          id?: string
          offer_id: string
          menu_item_id: string
          created_at?: string
        }
        Update: {
          id?: string
          offer_id?: string
          menu_item_id?: string
        }
      }
      offer_usage: {
        Row: {
          id: string
          offer_id: string
          order_id: string
          customer_phone: string
          discount_amount: number
          created_at: string
        }
        Insert: {
          id?: string
          offer_id: string
          order_id: string
          customer_phone: string
          discount_amount: number
          created_at?: string
        }
        Update: {
          id?: string
          offer_id?: string
          order_id?: string
          customer_phone?: string
          discount_amount?: number
        }
      }

    }
  }
}