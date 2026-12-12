export interface Item {
  _id: string;
  modelNumber: string;
  customer: string;
  category?: string;
  name: string;
  quantity: number;
  minQuantity?: number;
  price: number;
  costPrice: number;
  customerId: string;
  archived?: boolean;
  archivedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Client {
  _id: string;
  code: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  balance?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaleInvoice {
  _id: string;
  invoiceNumber?: number | null;
  modelNumber: string;
  sellerName?: string;
  clientName?: string;
  clientId?: string | Client | null;
  representativeId?: string | null;
  name: string;
  quantity: number;
  price: number;
  costPrice: number;
  total: number;
  paidAmount: number;
  // المرتجعات على السطر
  returnedQuantity?: number;
  returnedAmount?: number;
  // قيم محسوبة بترجع من السيرفر (بعد خصم المرتجعات)
  netTotal?: number;
  remainingAmount?: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  customerId: string;
  invoiceGroupId?: string | null;
  reason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Expense {
  _id: string;
  description: string;
  amount: number;
  paidAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  customerId: string;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Purchase {
  _id: string;
  description: string;
  amount: number;
  type: 'purchase' | 'adjustment';
  customerId: string;
  date: string;
  itemId?: string | Item;
  modelNumber?: string;
  name?: string;
  quantity?: number;
  price?: number;
  supplier?: string;
  reason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  balance: number;
  customerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PurchaseInvoiceItem {
  itemId: string | Item;
  qty: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseInvoice {
  _id: string;
  invoiceNumber: string;
  supplierId: string | Supplier;
  date: string;
  status: 'posted' | 'cancelled';
  items: PurchaseInvoiceItem[];
  subTotal: number;
  tax: number;
  discount: number;
  grandTotal: number;
  paidAmount: number;
  paymentStatus: 'paid' | 'partial' | 'unpaid';
  customerId: string;
  cancelledAt?: string;
  cancelledBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PurchaseInvoicePayment {
  _id: string;
  customerId: string;
  invoiceId: string;
  supplierId: string;
  amount: number;
  method: 'cash' | 'bank_transfer' | 'cheque' | 'other';
  referenceNumber?: string;
  note?: string;
  date: string;
  createdBy?: { _id: string; name?: string; username?: string } | string;
  status: 'active' | 'voided';
  voidedAt?: string;
  voidedBy?: { _id: string; name?: string; username?: string } | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryAdjustment {
  _id: string;
  itemId: string | Item;
  qtyDelta: number;
  unitCost?: number;
  reason?: string;
  date: string;
  customerId: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfitSummary {
  totalCOGS: number;
  totalSales: number;
  grossSales?: number;
  totalReturns?: number;
  grossCOGS?: number;
  returnsCOGS?: number;
  totalExpenses: number;
  netProfit: number;
  totalPurchases: number;
  purchases?: Purchase[];
  expenses?: Expense[];
}

export interface ReportSummaryData {
  customerId: string;
  companyName?: string;
  inventory: {
    totalItems: number;
    lowStockItems: Item[];
  };
  financials: {
    totalSales: number;
    grossSales: number;
    totalReturns: number;
    salesCount: number;
    totalCOGS: number;
    grossCOGS: number;
    returnsCOGS: number;
    totalPurchases: number;
    purchasesCount: number;
    totalExpenses: number;
    netProfit: number;
    unpaidInvoicesCount?: number;
    partiallyPaidCount?: number;
  };
  topDebtorClient?: {
    _id: string;
    name: string;
    code: string;
    phone?: string;
    balance: number;
  } | null;
  recentSales: SaleInvoice[];
}

export interface DailyDataPoint {
  date: string;
  sales: number;
  cogs: number;
  profit: number;
  count: number;
}

export interface Return {
  _id: string;
  saleInvoiceId: string;
  itemId: string | Item;
  modelNumber: string;
  name: string;
  quantity: number;
  price: number;
  costPrice: number;
  total: number;
  reason?: string;
  sellerName?: string;
  date: string;
  customerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Representative {
  _id: string;
  customerId: string;
  name: string;
  phone?: string;
  address?: string;
  commissionRate?: number;
  isActive: boolean;
  hiredAt?: string;
  deletedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface RepresentativeListResponse extends ApiResponse<Representative[]> {
  pagination: Pagination;
}

export interface User {
  _id: string;
  username: string;
  customerId: string;
  companyName: string;
  role: 'superadmin' | 'admin' | 'editor' | 'viewer' | 'owner';
  isBanned: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// عضو في فريق الشركة (كل الأعضاء ليهم نفس customerId، والفرق في الدور)
export interface TeamMember {
  _id: string;
  username: string;
  email?: string;
  role: 'admin' | 'editor' | 'viewer';
  isBanned?: boolean;
  isSelf?: boolean;
  createdAt?: string;
}

export interface InvoiceFile {
  _id: string;
  customerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export interface ClientListResponse extends ApiResponse<Client[]> {
  pagination: Pagination;
}

// ===== الخزينة (مقبوضات ومدفوعات) =====
export interface TreasuryAccount {
  _id: string;
  name: string;
  type: 'cash' | 'bank';
  openingBalance: number;
  note?: string | null;
  isActive: boolean;
  balance?: number;
  totalIn?: number;
  totalOut?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type TreasuryEntryMethod = 'cash' | 'bank_transfer' | 'cheque' | 'other' | 'transfer';

export interface TreasuryEntry {
  _id: string;
  accountId: string | { _id: string; name: string; type?: string };
  direction: 'in' | 'out';
  amount: number;
  method: TreasuryEntryMethod;
  date: string;
  description: string;
  referenceType: string;
  referenceId?: string | null;
  referenceLabel?: string | null;
  transferGroupId?: string | null;
  status: 'active' | 'voided';
  voidReason?: string | null;
  createdAt?: string;
}

export interface TreasurySummary {
  cash: number;
  bank: number;
  total: number;
  accountsCount: number;
  monthIn: number;
  monthOut: number;
  monthNet: number;
}
