export type Role = 'admin' | 'manager' | 'hr' | 'accountant' | 'warehouse' | 'cashier';
export type Unit = 'piece' | 'box' | 'kg' | 'liter' | 'pack' | 'meter';
export type MovementType = 'in' | 'out' | 'adjustment';
export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled';

export type Permission =
  | 'stock.adjust'
  | 'stock.transfer'
  | 'stock.count'
  | 'stock.writeoff'
  | 'purchase.manage'
  | 'custody.manage'
  | 'finance.expenses'
  | 'finance.reports'
  | 'people.manage'
  | 'user.manage';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions?: Permission[];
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

export type EmployeeStatus = 'active' | 'on_leave' | 'terminated';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'leave';
export type LeaveType = 'annual' | 'sick' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type CustodyStatus = 'open' | 'closed';
export type CustodyMovementType = 'issue' | 'return' | 'loss';

export interface Department {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  manager: Ref | null;
  active: boolean;
  createdAt: string;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  jobTitle: string;
  department: Ref | null;
  phone: string;
  email: string;
  hireDate: string;
  status: EmployeeStatus;
  hasLogin: boolean;
  notes: string;
  createdAt: string;
}

export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes: number;
  active: boolean;
}

export interface AttendanceRow {
  id: string;
  employee: Ref | null;
  day: string;
  shift: { id: string; name: string } | null;
  checkIn: string | null;
  checkOut: string | null;
  status: AttendanceStatus;
  lateMinutes: number;
  workedMinutes: number;
  note: string;
}

export interface AttendanceSummaryRow {
  employee: { id: string; name: string; code: string };
  present: number;
  late: number;
  absent: number;
  leave: number;
  lateMinutes: number;
  workedMinutes: number;
}

export interface LeaveRequest {
  id: string;
  employee: Ref | null;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  decidedBy: { id: string; name: string } | null;
  decidedAt: string | null;
  decisionNote: string;
  createdAt: string;
}

export interface CustodyRecord {
  id: string;
  employee: Ref | null;
  product: (Ref & { sku?: string }) | null;
  warehouse: Ref | null;
  quantityIssued: number;
  quantityReturned: number;
  quantityLost: number;
  remaining: number;
  status: CustodyStatus;
  note: string;
  issuedBy: Ref | null;
  issuedAt: string;
  closedAt: string | null;
}

export interface CustodyBalance {
  employee: { id: string; name: string; code: string };
  openRecords: number;
  quantityIssued: number;
  quantityReturned: number;
  quantityLost: number;
  stillHeld: number;
}

export interface CustodyMovement {
  id: string;
  type: CustodyMovementType;
  quantity: number;
  remainingQuantity: number;
  reason: string;
  createdBy: Ref | null;
  createdAt: string;
}

export type MovementCause =
  | 'purchase'
  | 'sale'
  | 'transfer'
  | 'custody'
  | 'damage'
  | 'count'
  | 'supplier_return'
  | 'other';

export interface Transfer {
  id: string;
  code: string;
  from: Ref | null;
  to: Ref | null;
  status: 'draft' | 'sent' | 'received' | 'cancelled';
  lines: { product: Ref; quantity: number }[];
  totalUnits: number;
  note: string;
  createdBy: Ref | null;
  sentBy: Ref | null;
  sentAt: string | null;
  receivedBy: Ref | null;
  receivedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
}

export interface StockCountLine {
  product: Ref & { costPrice: number };
  expectedQuantity: number;
  countedQuantity: number | null;
  difference: number | null;
}

export interface StockCount {
  id: string;
  code: string;
  warehouse: Ref | null;
  status: 'draft' | 'closed';
  lines: StockCountLine[];
  linesCount: number;
  countedLines: number;
  surplus: number;
  shortage: number;
  note: string;
  createdBy: Ref | null;
  closedBy: Ref | null;
  closedAt: string | null;
  createdAt: string;
}

export interface SupplierReturn {
  id: string;
  code: string;
  supplier: Ref | null;
  warehouse: Ref | null;
  status: 'draft' | 'completed' | 'cancelled';
  lines: { product: Ref; quantity: number; unitCost: number; lineTotal: number }[];
  total: number;
  reason: string;
  createdBy: Ref | null;
  completedBy: Ref | null;
  completedAt: string | null;
  createdAt: string;
}

export type WriteOffKind = 'damaged' | 'expired' | 'lost' | 'other';

export interface WriteOff {
  id: string;
  code: string;
  warehouse: Ref | null;
  product: Ref | null;
  quantity: number;
  kind: WriteOffKind;
  value: number;
  reason: string;
  createdBy: Ref | null;
  createdAt: string;
}

export interface WriteOffSummary {
  from: string;
  to: string;
  rows: { kind: WriteOffKind; count: number; units: number; value: number }[];
  total: number;
}

export type ExpenseCategory =
  | 'rent'
  | 'salaries'
  | 'utilities'
  | 'transport'
  | 'maintenance'
  | 'supplies'
  | 'other';

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  department: Ref | null;
  supplier: Ref | null;
  createdBy: Ref | null;
  createdAt: string;
}

export interface ExpenseSummary {
  from: string;
  to: string;
  total: number;
  rows: { category: ExpenseCategory; count: number; amount: number }[];
  months: { month: string; amount: number }[];
}

export interface ProductMargin {
  product: { id: string; name: string; sku: string };
  unitsSold: number;
  revenue: number;
  cost: number;
  margin: number;
  marginPercent: number;
}

export interface MarginReport {
  from: string;
  to: string;
  items: ProductMargin[];
  totals: {
    unitsSold: number;
    revenue: number;
    cost: number;
    margin: number;
    marginPercent: number;
  };
}

export interface ProfitReport {
  from: string;
  to: string;
  revenue: number;
  costOfGoodsSold: number;
  grossMargin: number;
  expenses: number;
  netProfit: number;
  marginPercent: number;
}

export interface PurchasesReport {
  from: string;
  to: string;
  items: { product: Ref; units: number; cost: number }[];
  totals: { units: number; cost: number };
}

export interface DepartmentReportRow {
  department: { id: string; name: string };
  employees: number;
  activeEmployees: number;
  present: number;
  late: number;
  absent: number;
  leave: number;
  workedHours: number;
  custodyHeld: number;
  custodyLost: number;
  expenses: number;
}

export interface MyAttendance {
  employee: { id: string; name: string; code: string };
  today: string;
  items: AttendanceRow[];
  totals: { present: number; late: number; absent: number; leave: number; workedMinutes: number };
}

export interface MyLeaves {
  employee: { id: string; name: string; code: string };
  items: LeaveRequest[];
}
