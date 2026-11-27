export type Role = "admin" | "staff";
export interface User { id: number; username: string; name: string; role: Role; active: number }
export interface Category { id: number; name: string; sort: number }
export type ProductStatus = "draft" | "active" | "inactive";
export interface Product {
  id: number; name: string; category_id: number | null; price: number; compare_price: number | null;
  sku: string | null; barcode: string | null; short_desc: string; description: string; ingredients: string;
  usage: string; caution: string; health_food_cert: string; weight_g: number | null; stock: number;
  low_stock_threshold: number; status: ProductStatus; publish_at: string | null; unpublish_at: string | null;
  featured: number; sort: number; created_at: string; updated_at: string;
}
export interface ProductImage { id: number; product_id: number; path: string; sort: number }
export type OrderStatus =
  | "pending_payment" | "payment_reported" | "paid" | "shipment_created"
  | "shipped" | "arrived" | "completed" | "cancelled" | "returned";
export type StoreType = "UNIMARTC2C" | "FAMIC2C";
export interface Order {
  id: number; order_no: string; access_token: string; status: OrderStatus;
  customer_name: string; customer_phone: string; customer_email: string;
  store_type: StoreType; store_id: string; store_name: string; store_address: string;
  subtotal: number; shipping_fee: number; total: number; note: string;
  payment_ref: string | null; payment_reported_at: string | null; payment_reject_reason: string | null;
  paid_at: string | null; paid_by: number | null; expires_at: string; shipped_at: string | null;
  completed_at: string | null; cancelled_at: string | null; cancel_reason: string | null;
  internal_note: string; created_at: string; updated_at: string;
}
export interface OrderItem { id: number; order_id: number; product_id: number | null; name: string; sku: string | null; price: number; qty: number }
export interface Shipment {
  id: number; order_id: number; provider: "ecpay" | "manual"; logistics_id: string | null; payment_no: string | null;
  validation_no: string | null; tracking_code: string | null; status_code: string | null; status_msg: string | null;
  created_at: string; updated_at: string;
}
