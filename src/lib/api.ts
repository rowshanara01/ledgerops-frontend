import type {
  AuditLogEntry,
  AuthStatus,
  Customer,
  DashboardSummary,
  OrderDetail,
  OrderSummary,
  Product,
  TeamMember,
  UserProfile,
} from '../shared/schemas.ts';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

function buildApiUrl(path: string): string {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), { ...options, headers });
  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errObj = (parsed as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiClientError(
      response.status,
      errObj?.code ?? 'REQUEST_FAILED',
      errObj?.message ?? `Request failed (${response.status})`,
    );
  }

  return parsed as T;
}

export const api = {
  getAuthStatus: () => request<AuthStatus>('/api/auth/status'),
  bootstrapAdmin: (body: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/bootstrap', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(body),
    }),
  registerStaff: (body: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(body),
    }),
  loginPasscode: (passcode: string) =>
    request<{ token: string; user: UserProfile }>('/api/auth/passcode', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ passcode }),
    }),
  refreshSession: () =>
    request<{ token: string; user: UserProfile }>('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }),
  logout: () =>
    request<void>('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }),
  changePassword: (body: { currentPassword: string; newPassword: string }, token: string) =>
    request<void>(
      '/api/auth/change-password',
      { method: 'POST', body: JSON.stringify(body) },
      token,
    ),

  listUsers: (token: string) => request<{ items: TeamMember[] }>('/api/users', {}, token),
  createUser: (
    body: { name: string; email: string; password: string; role: 'admin' | 'staff' },
    token: string,
  ) =>
    request<TeamMember>('/api/users', { method: 'POST', body: JSON.stringify(body) }, token),
  resetUserPassword: (userId: number, newPassword: string, token: string) =>
    request<TeamMember>(
      `/api/users/${userId}/reset-password`,
      { method: 'POST', body: JSON.stringify({ newPassword }) },
      token,
    ),
  updateUserRole: (userId: number, role: 'admin' | 'staff', token: string) =>
    request<TeamMember>(
      `/api/users/${userId}/role`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
      token,
    ),

  getDashboard: (token: string) => request<DashboardSummary>('/api/dashboard', {}, token),

  listProducts: (search = '', filter = 'all', token: string) =>
    request<{ items: Product[] }>(
      `/api/products?search=${encodeURIComponent(search)}&filter=${encodeURIComponent(filter)}`,
      {},
      token,
    ),
  createProduct: (
    body: {
      sku: string;
      name: string;
      category: string;
      unitPrice: number;
      costPrice: number;
      stock: number;
      reorderLevel: number;
    },
    token: string,
  ) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(body) }, token),
  updateProduct: (
    id: number,
    body: Partial<{
      sku: string;
      name: string;
      category: string;
      unitPrice: number;
      costPrice: number;
      reorderLevel: number;
    }>,
    token: string,
  ) =>
    request<Product>(`/api/products/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token),
  adjustStock: (id: number, body: { delta: number; reason: string }, token: string) =>
    request<Product>(
      `/api/products/${id}/adjust-stock`,
      { method: 'POST', body: JSON.stringify(body) },
      token,
    ),
  deleteProduct: (id: number, token: string) =>
    request<void>(`/api/products/${id}`, { method: 'DELETE' }, token),

  listCustomers: (search = '', filter = 'all', token: string) =>
    request<{ items: Customer[] }>(
      `/api/customers?search=${encodeURIComponent(search)}&filter=${encodeURIComponent(filter)}`,
      {},
      token,
    ),
  createCustomer: (
    body: { name: string; phone: string; company?: string; creditLimit: number },
    token: string,
  ) =>
    request<Customer>('/api/customers', { method: 'POST', body: JSON.stringify(body) }, token),
  recordPayment: (
    customerId: number,
    body: { amount: number; paymentMethod: string; note?: string },
    token: string,
  ) =>
    request<Customer>(
      `/api/customers/${customerId}/payments`,
      { method: 'POST', body: JSON.stringify(body) },
      token,
    ),

  listOrders: (search = '', status = 'all', token: string) =>
    request<{ items: OrderSummary[] }>(
      `/api/orders?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`,
      {},
      token,
    ),
  getOrderDetail: (id: number, token: string) =>
    request<OrderDetail>(`/api/orders/${id}`, {}, token),
  createOrder: (
    body: {
      customerId: number;
      items: Array<{ productId: number; quantity: number }>;
      discountAmount: number;
      paidAmount: number;
      paymentMethod: string;
      notes?: string;
    },
    token: string,
  ) => request<OrderDetail>('/api/orders', { method: 'POST', body: JSON.stringify(body) }, token),

  listAuditLogs: (token: string) => request<{ items: AuditLogEntry[] }>('/api/audit-logs', {}, token),

  downloadOrdersCsv: async (token: string): Promise<void> => {
    const response = await fetch(buildApiUrl('/api/export/orders.csv'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new ApiClientError(response.status, 'EXPORT_FAILED', 'Unable to export orders CSV.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ledgerops-orders.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
