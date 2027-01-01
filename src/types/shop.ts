export type ProductCategory = 'backpack' | 'hoodie' | 'tee' | 'bag' | 'accessory';

export type OrderStatus = 'Pending' | 'Paid' | 'Packed' | 'Shipped' | 'Delivered';

export type PaymentMethod = 'ABA_KHQR' | 'COD';

export type AppView = 'shop' | 'checkout' | 'track' | 'admin';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Paid',
  'Packed',
  'Shipped',
  'Delivered',
];

export const PRODUCT_CATEGORIES: { id: 'all' | ProductCategory; label: string }[] = [
  { id: 'all', label: 'All Drops' },
  { id: 'backpack', label: 'Backpacks' },
  { id: 'bag', label: 'Bags' },
  { id: 'hoodie', label: 'Hoodies' },
  { id: 'tee', label: 'Tees' },
  { id: 'accessory', label: 'Custom Kits' },
];

export const ADMIN_EMAIL = 'vyvy21881@gmail.com';

export const REGEX_ID = /^[a-zA-Z0-9_-]+$/;
export const REGEX_ORDER_ID = /^ORD-[0-9]{4,8}$/;

export interface TimestampLike {
  seconds: number;
  nanoseconds: number;
  toDate?: () => Date;
}

export interface Product {
  id: string;
  name: string;
  khmerName?: string;
  category: ProductCategory;
  price: number;
  description: string;
  imageUrl: string;
  colors: string[];
  sizes: string[];
  tag?: string;
  inStock: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  imageUrl: string;
  category: ProductCategory;
  color: string;
  size: string;
  quantity: number;
  customNote?: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  price: number;
  color: string;
  size: string;
  quantity: number;
  customNote?: string;
}

export interface Order {
  orderId: string;
  customerName: string;
  contact: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentRef?: string;
  hasPaymentSlip: boolean;
  paymentSlipName?: string;
  status: OrderStatus;
  statusNote?: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  itemCount: number;
  itemSummary: string;
  items: OrderLineItem[];
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface OrderTracking {
  orderId: string;
  status: OrderStatus;
  statusNote?: string;
  paymentMethod: PaymentMethod;
  hasPaymentSlip: boolean;
  itemCount: number;
  itemSummary: string;
  total: number;
  createdAt?: TimestampLike | null;
  updatedAt?: TimestampLike | null;
}

export interface OrderProof {
  orderId: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  createdAt?: TimestampLike | null;
}

export interface StoreSettings {
  shopName: string;
  shopKhmerName?: string;
  abaAccountName: string;
  abaAccountNumber: string;
  telegramHandle: string;
  phone?: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  announcement?: string;
  updatedAt?: TimestampLike | null;
}
