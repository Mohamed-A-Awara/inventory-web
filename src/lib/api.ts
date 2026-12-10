import type {
  AttendanceRow,
  AttendanceSummaryRow,
  Category,
  DepartmentReportRow,
  Expense,
  ExpenseSummary,
  MarginReport,
  MyAttendance,
  MyLeaves,
  Permission,
  ProfitReport,
  PurchasesReport,
  StockCount,
  SupplierReturn,
  Transfer,
  WriteOff,
  WriteOffSummary,
  CustodyBalance,
  CustodyMovement,
  CustodyRecord,
  Department,
  Employee,
  LeaveRequest,
  LeaveStatus,
  LowStockRow,
  Movement,
  MovementDay,
  Overview,
  Page,
  Product,
  PurchaseOrder,
  PurchaseOrderStatus,
  ReportRow,
  Role,
  Shift,
  StockRow,
  Supplier,
  User,
  Warehouse,
} from './types';

/**
 * The desktop build passes its API URL in at start-up (see desktop/main.cjs),
 * so the same bundle can point at any deployment without a rebuild.
 */
const desktop = (window as unknown as { makhzan?: { apiUrl?: string } }).makhzan;
const API_URL = (desktop?.apiUrl || import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'makhzan.token';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be unavailable in private modes */
  }
}

type Json = Record<string, unknown>;

async function send<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = readToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError('network', 0);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : undefined;

  if (!response.ok) {
    const data = (payload ?? {}) as Json;
    const message =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.message === 'string' && data.message) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  return send<T>(path, {
    method: options.method ?? 'GET',
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

function query(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export interface AuthResult {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthResult>('/auth/login', { method: 'POST', body: { email, password } }),
    me: () => request<User>('/auth/me'),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<void>('/auth/me/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      }),
  },

  products: {
    list: (params: {
      page?: number;
      limit?: number;
      search?: string;
      category?: string;
      supplier?: string;
      active?: boolean;
    }) => request<Page<Product>>(`/products${query(params)}`),
    get: (id: string) => request<Product>(`/products/${id}`),
    create: (body: Json) => request<Product>('/products', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Product>(`/products/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/products/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: (params: { page?: number; limit?: number; search?: string } = {}) =>
      request<Page<Category>>(`/categories${query(params)}`),
    create: (body: Json) => request<Category>('/categories', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Category>(`/categories/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/categories/${id}`, { method: 'DELETE' }),
  },

  suppliers: {
    list: (params: { page?: number; limit?: number; search?: string; active?: boolean } = {}) =>
      request<Page<Supplier>>(`/suppliers${query(params)}`),
    create: (body: Json) => request<Supplier>('/suppliers', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Supplier>(`/suppliers/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/suppliers/${id}`, { method: 'DELETE' }),
  },

  warehouses: {
    list: (params: { page?: number; limit?: number; search?: string; active?: boolean } = {}) =>
      request<Page<Warehouse>>(`/warehouses${query(params)}`),
    create: (body: Json) => request<Warehouse>('/warehouses', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Warehouse>(`/warehouses/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/warehouses/${id}`, { method: 'DELETE' }),
  },

  stock: {
    list: (params: { page?: number; limit?: number; warehouse?: string; search?: string; low?: boolean } = {}) =>
      request<Page<StockRow>>(`/stock${query(params)}`),
  },

  movements: {
    list: (params: {
      page?: number;
      limit?: number;
      product?: string;
      warehouse?: string;
      type?: string;
      from?: string;
      to?: string;
    }) => request<Page<Movement>>(`/movements${query(params)}`),
    create: (body: Json) => request<Movement>('/movements', { method: 'POST', body }),
  },

  purchaseOrders: {
    list: (params: { page?: number; limit?: number; status?: string; search?: string } = {}) =>
      request<Page<PurchaseOrder>>(`/purchase-orders${query(params)}`),
    get: (id: string) => request<PurchaseOrder>(`/purchase-orders/${id}`),
    create: (body: Json) => request<PurchaseOrder>('/purchase-orders', { method: 'POST', body }),
    setStatus: (id: string, status: PurchaseOrderStatus) =>
      request<PurchaseOrder>(`/purchase-orders/${id}/status`, {
        method: 'PATCH',
        body: { status },
      }),
    receive: (id: string) =>
      request<PurchaseOrder>(`/purchase-orders/${id}/receive`, { method: 'POST' }),
  },

  reports: {
    overview: () => request<Overview>('/reports/overview'),
    lowStock: () => request<{ items: LowStockRow[] }>('/reports/low-stock'),
    stockValue: (groupBy: 'category' | 'warehouse') =>
      request<{ groupBy: string; rows: ReportRow[] }>(`/reports/stock-value?groupBy=${groupBy}`),
    margin: (params: { from?: string; to?: string } = {}) =>
      request<MarginReport>(`/reports/margin${query(params)}`),
    purchases: (params: { from?: string; to?: string } = {}) =>
      request<PurchasesReport>(`/reports/purchases${query(params)}`),
    profit: (params: { from?: string; to?: string } = {}) =>
      request<ProfitReport>(`/reports/profit${query(params)}`),
    departments: (params: { from?: string; to?: string } = {}) =>
      request<{ from: string; to: string; rows: DepartmentReportRow[] }>(
        `/reports/departments${query(params)}`,
      ),
    movements: (days = 30) =>
      request<{ from: string; to: string; rows: MovementDay[] }>(
        `/reports/movements${query({ from: new Date(Date.now() - days * 86400000).toISOString() })}`,
      ),
  },

  departments: {
    list: (params: { page?: number; limit?: number; search?: string; active?: boolean } = {}) =>
      request<Page<Department>>(`/departments${query(params)}`),
    create: (body: Json) => request<Department>('/departments', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Department>(`/departments/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/departments/${id}`, { method: 'DELETE' }),
  },

  employees: {
    list: (params: {
      page?: number;
      limit?: number;
      search?: string;
      department?: string;
      status?: string;
    } = {}) => request<Page<Employee>>(`/employees${query(params)}`),
    get: (id: string) => request<Employee>(`/employees/${id}`),
    create: (body: Json) => request<Employee>('/employees', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Employee>(`/employees/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/employees/${id}`, { method: 'DELETE' }),
  },

  shifts: {
    list: (params: { page?: number; limit?: number } = {}) =>
      request<Page<Shift>>(`/shifts${query(params)}`),
    create: (body: Json) => request<Shift>('/shifts', { method: 'POST', body }),
    update: (id: string, body: Json) => request<Shift>(`/shifts/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/shifts/${id}`, { method: 'DELETE' }),
  },

  attendance: {
    list: (params: {
      page?: number;
      limit?: number;
      employee?: string;
      department?: string;
      status?: string;
      from?: string;
      to?: string;
    } = {}) => request<Page<AttendanceRow>>(`/attendance${query(params)}`),
    summary: (params: { from: string; to: string; department?: string }) =>
      request<{ items: AttendanceSummaryRow[]; from: string; to: string }>(
        `/attendance/summary${query(params)}`,
      ),
    checkIn: (body: { employee: string; shift?: string | null }) =>
      request<AttendanceRow>('/attendance/check-in', { method: 'POST', body }),
    checkOut: (body: { employee: string }) =>
      request<AttendanceRow>('/attendance/check-out', { method: 'POST', body }),
    mark: (body: { employee: string; day: string; status: string; note?: string }) =>
      request<AttendanceRow>('/attendance/mark', { method: 'POST', body }),
    me: (params: { from?: string; to?: string } = {}) =>
      request<MyAttendance>(`/attendance/me${query(params)}`),
    meCheckIn: (shift?: string | null) =>
      request<AttendanceRow>('/attendance/me/check-in', { method: 'POST', body: { shift } }),
    meCheckOut: () => request<AttendanceRow>('/attendance/me/check-out', { method: 'POST' }),
  },

  leaves: {
    list: (params: {
      page?: number;
      limit?: number;
      employee?: string;
      department?: string;
      status?: LeaveStatus;
      from?: string;
      to?: string;
    } = {}) => request<Page<LeaveRequest>>(`/leaves${query(params)}`),
    create: (body: Json) => request<LeaveRequest>('/leaves', { method: 'POST', body }),
    decide: (id: string, status: 'approved' | 'rejected', note?: string) =>
      request<LeaveRequest>(`/leaves/${id}`, { method: 'PATCH', body: { status, note } }),
    remove: (id: string) => request<void>(`/leaves/${id}`, { method: 'DELETE' }),
    mine: () => request<MyLeaves>('/leaves/me'),
    requestMine: (body: { type: string; from: string; to: string; reason?: string }) =>
      request<unknown>('/leaves/me', { method: 'POST', body }),
  },

  custody: {
    list: (params: {
      page?: number;
      limit?: number;
      employee?: string;
      product?: string;
      warehouse?: string;
      status?: string;
      search?: string;
    } = {}) => request<Page<CustodyRecord>>(`/custody${query(params)}`),
    issue: (body: Json) => request<CustodyRecord>('/custody', { method: 'POST', body }),
    returnUnits: (id: string, quantity: number, reason?: string) =>
      request<CustodyRecord>(`/custody/${id}/return`, { method: 'POST', body: { quantity, reason } }),
    writeOff: (id: string, quantity: number, reason: string) =>
      request<CustodyRecord>(`/custody/${id}/loss`, { method: 'POST', body: { quantity, reason } }),
    balances: (params: { employee?: string } = {}) =>
      request<{ items: CustodyBalance[] }>(`/custody/balances${query(params)}`),
    history: (id: string) =>
      request<{ custody: CustodyRecord; movements: CustodyMovement[] }>(`/custody/${id}/history`),
  },

  transfers: {
    list: (params: { page?: number; limit?: number; status?: string; search?: string } = {}) =>
      request<Page<Transfer>>(`/transfers${query(params)}`),
    get: (id: string) => request<Transfer>(`/transfers/${id}`),
    create: (body: Json) => request<Transfer>('/transfers', { method: 'POST', body }),
    send: (id: string) => request<Transfer>(`/transfers/${id}/send`, { method: 'POST' }),
    receive: (id: string) => request<Transfer>(`/transfers/${id}/receive`, { method: 'POST' }),
    cancel: (id: string) => request<Transfer>(`/transfers/${id}/cancel`, { method: 'POST' }),
  },

  stockCounts: {
    list: (params: { page?: number; limit?: number; status?: string; warehouse?: string } = {}) =>
      request<Page<StockCount>>(`/stock-counts${query(params)}`),
    get: (id: string) => request<StockCount>(`/stock-counts/${id}`),
    create: (body: Json) => request<StockCount>('/stock-counts', { method: 'POST', body }),
    saveLines: (id: string, lines: { product: string; countedQuantity: number }[]) =>
      request<StockCount>(`/stock-counts/${id}/lines`, { method: 'PATCH', body: { lines } }),
    close: (id: string) => request<StockCount>(`/stock-counts/${id}/close`, { method: 'POST' }),
  },

  supplierReturns: {
    list: (params: { page?: number; limit?: number; status?: string; search?: string } = {}) =>
      request<Page<SupplierReturn>>(`/supplier-returns${query(params)}`),
    create: (body: Json) => request<SupplierReturn>('/supplier-returns', { method: 'POST', body }),
    complete: (id: string) =>
      request<SupplierReturn>(`/supplier-returns/${id}/complete`, { method: 'POST' }),
    cancel: (id: string) =>
      request<SupplierReturn>(`/supplier-returns/${id}/cancel`, { method: 'POST' }),
  },

  writeOffs: {
    list: (params: { page?: number; limit?: number; kind?: string; warehouse?: string } = {}) =>
      request<Page<WriteOff>>(`/write-offs${query(params)}`),
    create: (body: Json) => request<WriteOff>('/write-offs', { method: 'POST', body }),
    summary: (params: { from?: string; to?: string } = {}) =>
      request<WriteOffSummary>(`/write-offs/summary${query(params)}`),
  },

  expenses: {
    list: (params: {
      page?: number;
      limit?: number;
      category?: string;
      department?: string;
      from?: string;
      to?: string;
    } = {}) =>
      request<Page<Expense> & { sum: number }>(`/expenses${query(params)}`),
    create: (body: Json) => request<Expense>('/expenses', { method: 'POST', body }),
    update: (id: string, body: Json) =>
      request<Expense>(`/expenses/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => request<void>(`/expenses/${id}`, { method: 'DELETE' }),
    summary: (params: { from?: string; to?: string } = {}) =>
      request<ExpenseSummary>(`/expenses/summary${query(params)}`),
  },

  users: {
    list: (params: { page?: number; limit?: number; search?: string; role?: string } = {}) =>
      request<Page<User>>(`/users${query(params)}`),
    create: (body: {
      name: string;
      email: string;
      password: string;
      role: Role;
      permissions?: Permission[];
    }) => request<User>('/users', { method: 'POST', body }),
    update: (
      id: string,
      body: { name?: string; role?: Role; active?: boolean; permissions?: Permission[] },
    ) => request<User>(`/users/${id}`, { method: 'PATCH', body }),
    resetPassword: (id: string, password: string) =>
      request<void>(`/users/${id}/password`, { method: 'POST', body: { password } }),
  },
};
