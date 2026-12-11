import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Boxes,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditLogEntry,
  AuthStatus,
  Customer,
  DashboardSummary,
  OrderDetail,
  OrderSummary,
  Product,
  UserProfile,
} from './shared/schemas.ts';
import { api, ApiClientError } from './lib/api.ts';
import { HomePage } from './components/HomePage.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { NewOrderModal, OrdersView } from './components/OrdersView.tsx';
import { CustomersView } from './components/CustomersView.tsx';
import { AuditView } from './components/AuditView.tsx';
import { SecurityView } from './components/SecurityView.tsx';

type NavTab = 'overview' | 'inventory' | 'orders' | 'customers' | 'audit' | 'security';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'audit', label: 'Activity Log', icon: Activity },
  { id: 'security', label: 'Team & Security', icon: ShieldCheck },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth held strictly in React memory (never persisted to localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [publicScreen, setPublicScreen] = useState<'home' | 'auth'>('home');
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');

  // Data states
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('all');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all');

  // Modals
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const clearSession = useCallback((message?: string, targetScreen: 'home' | 'auth' = 'home') => {
    setToken(null);
    setUser(null);
    setDashboard(null);
    setProducts([]);
    setCustomers([]);
    setOrders([]);
    setAuditLogs([]);
    setSelectedOrder(null);
    setNewOrderOpen(false);
    setNotice(null);
    setAuthMessage(message ?? null);
    setPublicScreen(targetScreen);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setAuthStatus(status);
    } catch {
      setAuthStatus({ needsBootstrap: false, envPasscodeConfigured: false });
    }
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [dashRes, prodRes, custRes, ordRes, auditRes] = await Promise.all([
        api.getDashboard(token),
        api.listProducts(productSearch, productFilter, token),
        api.listCustomers(customerSearch, customerFilter, token),
        api.listOrders(orderSearch, orderStatus, token),
        api.listAuditLogs(token),
      ]);
      setDashboard(dashRes);
      setProducts(prodRes.items);
      setCustomers(custRes.items);
      setOrders(ordRes.items);
      setAuditLogs(auditRes.items);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession('Your session expired. Please sign in again.', 'auth');
        return;
      }
      setError(err instanceof ApiClientError ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [token, productSearch, productFilter, customerSearch, customerFilter, orderSearch, orderStatus, clearSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [statusRes, refreshRes] = await Promise.allSettled([
        api.getAuthStatus(),
        api.refreshSession(),
      ]);
      if (!active) return;

      if (statusRes.status === 'fulfilled') {
        setAuthStatus(statusRes.value);
      } else {
        setAuthStatus({ needsBootstrap: false, envPasscodeConfigured: false });
      }

      if (refreshRes.status === 'fulfilled') {
        setToken(refreshRes.value.token);
        setUser(refreshRes.value.user);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (token) {
      loadWorkspaceData();
    }
  }, [token, loadWorkspaceData]);

  async function handleInspectOrder(orderId: number) {
    if (!token) return;
    try {
      const detail = await api.getOrderDetail(orderId, token);
      setSelectedOrder(detail);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession('Your session expired. Please sign in again.', 'auth');
        return;
      }
      setNotice(err instanceof ApiClientError ? err.message : 'Failed to load invoice details.');
    }
  }

  async function handleExportCsv() {
    if (!token) return;
    try {
      await api.downloadOrdersCsv(token);
    } catch (err) {
      setNotice(err instanceof ApiClientError ? err.message : 'Failed to export CSV.');
    }
  }

  function handleAuthenticated(nextToken: string, nextUser: UserProfile) {
    setToken(nextToken);
    setUser(nextUser);
    setAuthMessage(null);
    setActiveTab('overview');
    setNotice(`Signed in as ${nextUser.name} (${nextUser.role}).`);
    loadAuthStatus();
  }

  async function handleSignOut() {
    try {
      await api.logout();
    } catch {
      // ignore network error during sign-out cleanup
    }
    clearSession(undefined, 'home');
    loadAuthStatus();
  }

  // Initial check while determining auth bootstrap status
  if (!authStatus) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading LedgerOps...
      </div>
    );
  }

  // Unauthenticated visitors see the Home Page first, or AuthGate when clicking Register / Sign In
  if (!token || !user) {
    if (publicScreen === 'home') {
      return (
        <HomePage
          authStatus={authStatus}
          onOpenRegister={() => {
            setAuthInitialTab('register');
            setAuthMessage(null);
            setPublicScreen('auth');
          }}
          onOpenLogin={() => {
            setAuthInitialTab('login');
            setAuthMessage(null);
            setPublicScreen('auth');
          }}
        />
      );
    }

    return (
      <AuthGate
        authStatus={authStatus}
        initialTab={authInitialTab}
        initialMessage={authMessage}
        onBackToHome={() => setPublicScreen('home')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            LedgerOps
          </a>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-900 truncate">{user.name}</div>
            <div className="text-xs text-slate-500 truncate">
              {user.role === 'admin' ? 'Administrator' : 'Staff'} · {user.email}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
              <span className="text-base font-bold text-slate-900">LedgerOps</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out ({user.name})
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 truncate max-w-[160px]">
                {user.workspaceName || 'Workspace'}
              </span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-900">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 lg:hidden"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => setNewOrderOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              New Order
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {notice && (
            <div className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              data={dashboard}
              loading={loading}
              error={error}
              onRetry={loadWorkspaceData}
              onNavigate={(tab) => setActiveTab(tab)}
              onOpenNewOrder={() => setNewOrderOpen(true)}
              onInspectOrder={handleInspectOrder}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              products={products}
              loading={loading}
              error={error}
              search={productSearch}
              filter={productFilter}
              user={user}
              token={token}
              onSearchChange={setProductSearch}
              onFilterChange={setProductFilter}
              onRetry={loadWorkspaceData}
              onRefresh={loadWorkspaceData}
              onRequireAuth={() => clearSession('Please sign in to continue.')}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              orders={orders}
              loading={loading}
              error={error}
              search={orderSearch}
              statusFilter={orderStatus}
              selectedOrder={selectedOrder}
              onSearchChange={setOrderSearch}
              onStatusFilterChange={setOrderStatus}
              onInspectOrder={handleInspectOrder}
              onCloseOrderDetail={() => setSelectedOrder(null)}
              onOpenNewOrder={() => setNewOrderOpen(true)}
              onExportCsv={handleExportCsv}
              onRetry={loadWorkspaceData}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              customers={customers}
              loading={loading}
              error={error}
              search={customerSearch}
              filter={customerFilter}
              token={token}
              onSearchChange={setCustomerSearch}
              onFilterChange={setCustomerFilter}
              onRetry={loadWorkspaceData}
              onRefresh={loadWorkspaceData}
              onRequireAuth={() => clearSession('Please sign in to continue.')}
            />
          )}

          {activeTab === 'audit' && (
            <AuditView
              logs={auditLogs}
              loading={loading}
              error={error}
              onRetry={loadWorkspaceData}
            />
          )}

          {activeTab === 'security' && (
            <SecurityView
              user={user}
              token={token}
              onRefreshAudit={loadWorkspaceData}
              onRequireAuth={() => clearSession('Please sign in to continue.', 'auth')}
            />
          )}
        </main>
      </div>

      <NewOrderModal
        open={newOrderOpen}
        products={products}
        customers={customers}
        token={token}
        onClose={() => setNewOrderOpen(false)}
        onCreated={(created) => {
          setNotice(`Invoice ${created.invoiceNumber} created ($${created.totalAmount.toFixed(2)}).`);
          loadWorkspaceData();
        }}
        onRequireAuth={() => clearSession('Please sign in to continue.')}
      />
    </div>
  );
}
