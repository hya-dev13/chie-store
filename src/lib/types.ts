export type PaymentMethod = "cash" | "gcash" | "utang";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image_url: string | null;
  created_at: string;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
}

export interface Transaction {
  id: string;
  total: number;
  cash_tendered: number;
  change_amount: number;
  payment_method: PaymentMethod;
  customer_name: string | null;
  is_paid: boolean;
  paid_at: string | null;
  created_at: string;
  transaction_items: TransactionItem[];
}
