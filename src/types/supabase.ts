
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"changed_by": string | null,"changes": Json | null,"created_at": string,"id": number,"record_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"changed_by"?: string | null,"changes"?: Json | null,"created_at"?: string,"id"?: never,"record_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"changed_by"?: string | null,"changes"?: Json | null,"created_at"?: string,"id"?: never,"record_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"image_url": string | null,"is_active": boolean,"name": string,"parent_id": string | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"name": string,"parent_id"?: string | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"name"?: string,"parent_id"?: string | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"colors": {
                  Row: {
                    "created_at": string,"hex": string,"id": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hex": string,"id"?: string,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"hex"?: string,"id"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "address": string,"city": string,"created_at": string,"full_name": string,"id": string,"neighborhood": string | null,"phone": string,"privacy_accepted_at": string | null,"privacy_policy_version": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"city": string,"created_at"?: string,"full_name": string,"id"?: string,"neighborhood"?: string | null,"phone": string,"privacy_accepted_at"?: string | null,"privacy_policy_version"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"city"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"neighborhood"?: string | null,"phone"?: string,"privacy_accepted_at"?: string | null,"privacy_policy_version"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"data_requests": {
                  Row: {
                    "created_at": string,"document_id": string | null,"email": string,"full_name": string,"id": string,"message": string,"phone": string | null,"request_type": Database["public"]['Enums']["data_request_type"],"resolved_at": string | null,"response_notes": string | null,"status": Database["public"]['Enums']["data_request_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_id"?: string | null,"email": string,"full_name": string,"id"?: string,"message": string,"phone"?: string | null,"request_type": Database["public"]['Enums']["data_request_type"],"resolved_at"?: string | null,"response_notes"?: string | null,"status"?: Database["public"]['Enums']["data_request_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"document_id"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"message"?: string,"phone"?: string | null,"request_type"?: Database["public"]['Enums']["data_request_type"],"resolved_at"?: string | null,"response_notes"?: string | null,"status"?: Database["public"]['Enums']["data_request_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"inventory_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"movement_type": Database["public"]['Enums']["inventory_movement_type"],"order_id": string | null,"product_id": string | null,"quantity_change": number,"reason": string | null,"stock_after": number,"stock_before": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"movement_type": Database["public"]['Enums']["inventory_movement_type"],"order_id"?: string | null,"product_id"?: string | null,"quantity_change": number,"reason"?: string | null,"stock_after": number,"stock_before": number,"variant_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"movement_type"?: Database["public"]['Enums']["inventory_movement_type"],"order_id"?: string | null,"product_id"?: string | null,"quantity_change"?: number,"reason"?: string | null,"stock_after"?: number,"stock_before"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_movements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "color_name": string,"id": string,"image_url": string | null,"line_total": number,"order_id": string,"product_id": string | null,"product_name": string,"quantity": number,"size_name": string,"unit_price": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color_name": string,"id"?: string,"image_url"?: string | null,"line_total": number,"order_id": string,"product_id"?: string | null,"product_name": string,"quantity": number,"size_name": string,"unit_price": number,"variant_id"?: string | null
                  }
                  Update: {
                    "color_name"?: string,"id"?: string,"image_url"?: string | null,"line_total"?: number,"order_id"?: string,"product_id"?: string | null,"product_name"?: string,"quantity"?: number,"size_name"?: string,"unit_price"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"from_status": Database["public"]['Enums']["order_status"] | null,"id": string,"note": string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: string,"note"?: string | null,"order_id": string,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: string,"note"?: string | null,"order_id"?: string,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address": string,"admin_notes": string | null,"city": string,"confirmed_at": string | null,"created_at": string,"customer_id": string | null,"customer_name": string,"customer_phone": string,"delivery_label": string,"delivery_method": string,"id": string,"inventory_policy": Database["public"]['Enums']["inventory_policy"],"neighborhood": string | null,"notes": string | null,"order_number": string,"shipping_cost": number | null,"status": Database["public"]['Enums']["order_status"],"stock_committed": boolean,"subtotal": number,"total": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"admin_notes"?: string | null,"city": string,"confirmed_at"?: string | null,"created_at"?: string,"customer_id"?: string | null,"customer_name": string,"customer_phone": string,"delivery_label": string,"delivery_method": string,"id"?: string,"inventory_policy": Database["public"]['Enums']["inventory_policy"],"neighborhood"?: string | null,"notes"?: string | null,"order_number": string,"shipping_cost"?: number | null,"status"?: Database["public"]['Enums']["order_status"],"stock_committed"?: boolean,"subtotal": number,"total": number,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"admin_notes"?: string | null,"city"?: string,"confirmed_at"?: string | null,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string,"customer_phone"?: string,"delivery_label"?: string,"delivery_method"?: string,"id"?: string,"inventory_policy"?: Database["public"]['Enums']["inventory_policy"],"neighborhood"?: string | null,"notes"?: string | null,"order_number"?: string,"shipping_cost"?: number | null,"status"?: Database["public"]['Enums']["order_status"],"stock_committed"?: boolean,"subtotal"?: number,"total"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"color_id": string | null,"created_at": string,"id": string,"product_id": string,"sort_order": number,"storage_path": string | null,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt"?: string,"color_id"?: string | null,"created_at"?: string,"id"?: string,"product_id": string,"sort_order"?: number,"storage_path"?: string | null,"url": string
                  }
                  Update: {
                    "alt"?: string,"color_id"?: string | null,"created_at"?: string,"id"?: string,"product_id"?: string,"sort_order"?: number,"storage_path"?: string | null,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_color_id_fkey"
      columns: ["color_id"]
isOneToOne: false
      referencedRelation: "colors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "color_id": string,"created_at": string,"id": string,"is_active": boolean,"low_stock_threshold": number | null,"product_id": string,"size_id": string,"sku": string | null,"stock": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number | null,"product_id": string,"size_id": string,"sku"?: string | null,"stock"?: number,"updated_at"?: string
                  }
                  Update: {
                    "color_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number | null,"product_id"?: string,"size_id"?: string,"sku"?: string | null,"stock"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_color_id_fkey"
      columns: ["color_id"]
isOneToOne: false
      referencedRelation: "colors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "catalog_products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_variants_size_id_fkey"
      columns: ["size_id"]
isOneToOne: false
      referencedRelation: "sizes"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "category_id": string | null,"compare_at_price": number | null,"created_at": string,"created_by": string | null,"description": string,"id": string,"is_featured": boolean,"is_new": boolean,"is_on_sale": boolean,"name": string,"price": number,"published_at": string | null,"sales_count": number,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["product_status"],"subcategory_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"compare_at_price"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"is_featured"?: boolean,"is_new"?: boolean,"is_on_sale"?: boolean,"name": string,"price": number,"published_at"?: string | null,"sales_count"?: number,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["product_status"],"subcategory_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"compare_at_price"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"id"?: string,"is_featured"?: boolean,"is_new"?: boolean,"is_on_sale"?: boolean,"name"?: string,"price"?: number,"published_at"?: string | null,"sales_count"?: number,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["product_status"],"subcategory_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_subcategory_id_fkey"
      columns: ["subcategory_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string | null,"id": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string | null,"id": string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string | null,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sizes": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"store_settings": {
                  Row: {
                    "announcement_text": string | null,"business_hours": string | null,"contact_address": string | null,"contact_email": string | null,"contact_phone": string | null,"delivery_methods": NonNullable<Json>,"hero_image_url": string | null,"hero_subtitle": string | null,"hero_title": string | null,"id": number,"instagram_url": string | null,"inventory_policy": Database["public"]['Enums']["inventory_policy"],"legal_address": string | null,"legal_id": string | null,"legal_name": string | null,"logo_url": string | null,"low_stock_threshold": number,"max_items_per_order": number,"privacy_email": string | null,"privacy_policy_version": string,"promo_image_url": string | null,"promo_link": string | null,"promo_text": string | null,"promo_title": string | null,"returns_policy": string | null,"shipping_policy": string | null,"store_name": string,"tagline": string | null,"updated_at": string,"updated_by": string | null,"whatsapp_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement_text"?: string | null,"business_hours"?: string | null,"contact_address"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"delivery_methods"?: NonNullable<Json>,"hero_image_url"?: string | null,"hero_subtitle"?: string | null,"hero_title"?: string | null,"id"?: number,"instagram_url"?: string | null,"inventory_policy"?: Database["public"]['Enums']["inventory_policy"],"legal_address"?: string | null,"legal_id"?: string | null,"legal_name"?: string | null,"logo_url"?: string | null,"low_stock_threshold"?: number,"max_items_per_order"?: number,"privacy_email"?: string | null,"privacy_policy_version"?: string,"promo_image_url"?: string | null,"promo_link"?: string | null,"promo_text"?: string | null,"promo_title"?: string | null,"returns_policy"?: string | null,"shipping_policy"?: string | null,"store_name"?: string,"tagline"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"whatsapp_number"?: string | null
                  }
                  Update: {
                    "announcement_text"?: string | null,"business_hours"?: string | null,"contact_address"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"delivery_methods"?: NonNullable<Json>,"hero_image_url"?: string | null,"hero_subtitle"?: string | null,"hero_title"?: string | null,"id"?: number,"instagram_url"?: string | null,"inventory_policy"?: Database["public"]['Enums']["inventory_policy"],"legal_address"?: string | null,"legal_id"?: string | null,"legal_name"?: string | null,"logo_url"?: string | null,"low_stock_threshold"?: number,"max_items_per_order"?: number,"privacy_email"?: string | null,"privacy_policy_version"?: string,"promo_image_url"?: string | null,"promo_link"?: string | null,"promo_text"?: string | null,"promo_title"?: string | null,"returns_policy"?: string | null,"shipping_policy"?: string | null,"store_name"?: string,"tagline"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"whatsapp_number"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "catalog_products": {
                  Row: {
                    "available_color_ids": (string)[] | null,"available_size_ids": (string)[] | null,"category_id": string | null,"category_name": string | null,"category_slug": string | null,"colors": Json | null,"compare_at_price": number | null,"created_at": string,"description": string,"id": string,"images": Json | null,"is_featured": boolean,"is_new": boolean,"is_on_sale": boolean,"name": string,"price": number,"published_at": string | null,"sales_count": number,"slug": string,"status": Database["public"]['Enums']["product_status"],"subcategory_id": string | null,"subcategory_name": string | null,"subcategory_slug": string | null,"total_stock": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_subcategory_id_fkey"
      columns: ["subcategory_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_adjust_stock":
{ Args: { "p_mode": string,"p_reason"?: string,"p_type"?: Database["public"]['Enums']["inventory_movement_type"],"p_value": number,"p_variant_id": string }; Returns: {
              "color_id": string,
"created_at": string,
"id": string,
"is_active": boolean,
"low_stock_threshold": number | null,
"product_id": string,
"size_id": string,
"sku": string | null,
"stock": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "product_variants"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_update_order_details":
{ Args: { "p_admin_notes": string,"p_order_id": string,"p_shipping_cost": number }; Returns: {
              "address": string,
"admin_notes": string | null,
"city": string,
"confirmed_at": string | null,
"created_at": string,
"customer_id": string | null,
"customer_name": string,
"customer_phone": string,
"delivery_label": string,
"delivery_method": string,
"id": string,
"inventory_policy": Database["public"]['Enums']["inventory_policy"],
"neighborhood": string | null,
"notes": string | null,
"order_number": string,
"shipping_cost": number | null,
"status": Database["public"]['Enums']["order_status"],
"stock_committed": boolean,
"subtotal": number,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"admin_update_order_status":
{ Args: { "p_note"?: string,"p_order_id": string,"p_status": Database["public"]['Enums']["order_status"] }; Returns: {
              "address": string,
"admin_notes": string | null,
"city": string,
"confirmed_at": string | null,
"created_at": string,
"customer_id": string | null,
"customer_name": string,
"customer_phone": string,
"delivery_label": string,
"delivery_method": string,
"id": string,
"inventory_policy": Database["public"]['Enums']["inventory_policy"],
"neighborhood": string | null,
"notes": string | null,
"order_number": string,
"shipping_cost": number | null,
"status": Database["public"]['Enums']["order_status"],
"stock_committed": boolean,
"subtotal": number,
"total": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_order":
{ Args: { "p_customer": Json,"p_delivery_method": string,"p_items": Json,"p_notes"?: string,"p_privacy_accepted"?: boolean }; Returns: Json
                           },
"current_user_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["user_role"]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"submit_data_request":
{ Args: { "p_document_id"?: string,"p_email": string,"p_full_name": string,"p_message": string,"p_phone"?: string,"p_type": Database["public"]['Enums']["data_request_type"] }; Returns: Json
                           }
          }
          Enums: {
            "data_request_status": "received"|"in_progress"|"resolved"|"rejected","data_request_type": "consulta"|"actualizacion"|"rectificacion"|"supresion"|"revocatoria","inventory_movement_type": "initial"|"adjustment"|"restock"|"correction"|"order_reserve"|"order_deduct"|"order_release","inventory_policy": "reserve_on_order"|"deduct_on_confirm","order_status": "pending"|"contacted"|"confirmed"|"preparing"|"shipped"|"delivered"|"cancelled","product_status": "draft"|"active"|"disabled","user_role": "customer"|"staff"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "data_request_status": ["received", "in_progress", "resolved", "rejected"],"data_request_type": ["consulta", "actualizacion", "rectificacion", "supresion", "revocatoria"],"inventory_movement_type": ["initial", "adjustment", "restock", "correction", "order_reserve", "order_deduct", "order_release"],"inventory_policy": ["reserve_on_order", "deduct_on_confirm"],"order_status": ["pending", "contacted", "confirmed", "preparing", "shipped", "delivered", "cancelled"],"product_status": ["draft", "active", "disabled"],"user_role": ["customer", "staff", "admin"]
          }
        }
} as const
