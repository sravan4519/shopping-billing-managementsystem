import { Timestamp } from 'firebase/firestore';

export type AppLanguage = 'en' | 'te' | 'hi';

export type ThemeMode = 'light' | 'dark';

export type ShopTypeId =
  | 'grocery'
  | 'supermarket'
  | 'medical'
  | 'clothing'
  | 'electronics'
  | 'vegetables'
  | 'bakery'
  | 'stationery'
  | 'hardware'
  | 'general'
  | 'other';

export type MainNavSection =
  | 'dashboard'
  | 'inventory'
  | 'sales'
  | 'udhaar'
  | 'purchases'
  | 'profit'
  | 'alerts'
  | 'expiry'
  | 'reports'
  | 'assistant'
  | 'settings';

export interface UserProfileDoc {
  ownerId: string;
  displayName: string;
  preferredLanguage: AppLanguage;
  theme: ThemeMode;
  shopId: string;
  onboardingComplete: boolean;
  welcomeEmailSent?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ShopDoc {
  ownerId: string;
  name: string;
  shopType: ShopTypeId;
  language: AppLanguage;
  address: string;
  phone: string;
  gstNumber: string;
  upiId?: string;
  upiPayeeName?: string;
  defaultLowStockThreshold: number;
  currency: 'INR';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CategoryDoc {
  id: string;
  ownerId: string;
  shopId: string;
  name: string;
  createdAt?: Timestamp;
}

export interface SupplierDoc {
  id: string;
  ownerId: string;
  shopId: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ShopProductDoc {
  id: string;
  ownerId: string;
  shopId: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  barcode: string;
  imageUrl: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate: 0 | 5 | 12 | 18;
  quantity: number;
  minStockLevel: number;
  supplierName: string;
  mfgDate?: string; // YYYY-MM-DD or ''
  expiryDate: string; // YYYY-MM-DD or ''
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SaleDoc {
  id: string;
  ownerId: string;
  shopId: string;
  invoiceNo: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Udhaar';
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  totalGst: number;
  grandTotal: number;
  itemCount: number;
  createdAt?: Timestamp;
}

export interface SaleItemDoc {
  id: string;
  ownerId: string;
  shopId: string;
  saleId: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  lineSubtotal: number;
  lineGst: number;
  lineTotal: number;
  createdAt?: Timestamp;
}

export interface PurchaseDoc {
  id: string;
  ownerId: string;
  shopId: string;
  referenceNo: string;
  productId: string;
  productName: string;
  supplierName: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  expiryDate: string;
  notes: string;
  createdAt?: Timestamp;
}

export type StockMovementType =
  | 'initial'
  | 'sale'
  | 'purchase'
  | 'increase'
  | 'decrease'
  | 'adjustment'
  | 'import';

export interface StockMovementDoc {
  id: string;
  ownerId: string;
  shopId: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityChange: number;
  previousQty: number;
  newQty: number;
  note: string;
  createdAt?: Timestamp;
}

export type AlertType = 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'expired';

export interface NotificationDoc {
  id: string;
  ownerId: string;
  shopId: string;
  productId: string;
  productName: string;
  type: AlertType;
  quantity: number;
  minStockLevel: number;
  expiryDate: string;
  isRead: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MonthlyExpenseDoc {
  id: string;
  ownerId: string;
  shopId: string;
  month: string; // YYYY-MM
  rent: number;
  electricity: number;
  staffSalary: number;
  transport: number;
  updatedAt?: Timestamp;
}

export interface ExtraExpenseDoc {
  id: string;
  ownerId: string;
  shopId: string;
  month: string; // YYYY-MM
  label: string;
  amount: number;
  createdAt?: Timestamp;
}

export interface UdhaarDoc {
  id: string;
  ownerId: string;
  shopId: string;
  customerName: string;
  phone: string;
  amount: number;
  note: string;
  photoUrl?: string;
  status: 'pending' | 'paid';
  paidDate: string; // YYYY-MM-DD or ''
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AssistantAction =
  | {
      type: 'add_product';
      name: string;
      sellingPrice: number;
      purchasePrice: number;
      quantity: number;
      unit: string;
      category: string;
      barcode: string;
      expiryDate: string;
    }
  | {
      type: 'update_product';
      productId: string;
      productName: string;
      quantityMode: 'set' | 'delta';
      quantity: number | null;
      sellingPrice: number | null;
      purchasePrice: number | null;
    }
  | {
      type: 'delete_product';
      productId: string;
      productName: string;
    };

export interface PendingDeleteState {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  status: 'pending' | 'deleting' | 'deleted' | 'cancelled';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'ai' | 'fallback' | 'error';
  actionBadge?: string;
  pendingDelete?: PendingDeleteState;
  timestamp: string;
}

