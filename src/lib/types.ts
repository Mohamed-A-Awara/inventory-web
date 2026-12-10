export type Role = 'admin' | 'manager' | 'cashier';
export type Unit = 'piece' | 'box' | 'kg' | 'liter' | 'pack' | 'meter';
export type MovementType = 'in' | 'out' | 'adjustment';
export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active?: boolean;
  createdAt?: string;
}

export interface Ref {
  id: string;
  name: string;
  code?: string;
  sku?: string;
}

export interface Category {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  active: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  nameAr: string;
  description: string;
  category: Ref | null;
  supplier: Ref | null;
  unit: Unit;
  costPrice: number;
  salePrice: number;
  reorderLevel: number;
  barcode: string;
  active: boolean;
  totalQuantity: number;
  createdAt: string;
  updatedAt: string;
  stock?: { warehouse: Ref | null; quantity: number; value: number; updatedAt: string }[];
}

export interface StockRow {
  id: string;
  product: { id: string; name: string; sku: string; unit: Unit; reorderLevel: number };
  warehouse: Ref;
  quantity: number;
  value: number;
  updatedAt: string;
}

export interface Movement {
  id: string;
  type: MovementType;
  product: { id: string; name: string; sku: string };
  warehouse: { id: string; name: string; code: string };
  quantity: number;
  resultingQuantity: number;
  unitCost: number | null;
  reason: string;
  reference: string;
  createdBy: { id: string; name: string };
  createdAt: string;
}

export interface PurchaseOrderLine {
  product: Ref | null;
  quantity: number;
  unitCost: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  code: string;
  supplier: Ref | null;
  warehouse: Ref | null;
  status: PurchaseOrderStatus;
  lines: PurchaseOrderLine[];
  total: number;
  notes: string;
  createdBy: Ref | null;
  receivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Overview {
  counts: {
    products: number;
    activeProducts: number;
    categories: number;
    suppliers: number;
    warehouses: number;
  };
  stock: { totalUnits: number; stockValue: number; lowStockCount: number };
  today: { in: number; out: number; adjustment: number };
  openPurchaseOrders: number;
  recentMovements: {
    id: string;
    type: MovementType;
    product: { name: string; sku: string };
    warehouse: { name: string };
    quantity: number;
    resultingQuantity: number;
    createdAt: string;
  }[];
}

export interface LowStockRow {
  id: string;
  name: string;
  sku: string;
  unit: Unit;
  quantity: number;
  reorderLevel: number;
  warehouses: number;
  shortage: number;
}

export interface ReportRow {
  id: string;
  name: string;
  units: number;
  value: number;
}

export interface MovementDay {
  date: string;
  in: number;
  out: number;
  adjustment: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
