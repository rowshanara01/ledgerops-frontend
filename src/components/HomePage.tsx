import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { AuthStatus } from '../shared/schemas.ts';

interface HomePageProps {
  authStatus: AuthStatus;
  onOpenRegister: () => void;
  onOpenLogin: () => void;
}

interface HeroSlide {
  id: string;
  index: string;
  kicker: string;
  headline: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  specLabel: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'inventory',
    index: '01',
    kicker: 'Inventory Control · Invoicing · Customer Credit Ledger',
    headline: 'Zero-drift inventory and customer credit accounting.',
    description:
      'Atomic SQLite stock transactions prevent overselling across concurrent orders while tracking unit margin and reorder thresholds.',
    imageUrl: '/src/assets/images/hero_operations_male_1796707619801.jpg',
    imageAlt: 'Male operations analyst reviewing live inventory and shipping analytics charts',
    specLabel: 'Atomic Stock Engine',
  },
  {
    id: 'warehouse',
    index: '02',
    kicker: 'Warehouse Fulfillment · Live Stock · Reorder Alerts',
    headline: 'Real-time warehouse stock with automatic reorder queues.',
    description:
      'Monitor low-stock and out-of-stock thresholds across every SKU, with full audit reasons required on every adjustment.',
    imageUrl: '/src/assets/images/hero_warehouse_inventory_1796706260558.jpg',
    imageAlt: 'Male warehouse specialist walking with an order cart between labeled hardware shelves',
    specLabel: 'Warehouse Stock Control',
  },
  {
    id: 'checkout',
    index: '03',
    kicker: 'Trade Counter Checkout · Credit Limits · Instant Invoicing',
    headline: 'Server-authoritative checkout that blocks credit overruns.',
    description:
      'Build multi-item invoices with discounts and partial payments while enforcing customer credit limits inside a single DB lock.',
    imageUrl: '/src/assets/images/hero_checkout_male_1796707619198.jpg',
    imageAlt: 'Male trade counter clerk processing an order on a POS terminal for a male contractor',
    specLabel: 'Atomic Order Checkout',
  },
  {
    id: 'fifo',
    index: '04',
    kicker: 'Customer Credit · Partial Payments · FIFO Allocation',
    headline: 'FIFO due collection without spreadsheet mistakes.',
    description:
      'Collect full or partial customer balances and clear oldest open invoices automatically while rejecting any overpayment.',
    imageUrl: '/src/assets/images/hero_ledger_male_1796707621012.jpg',
    imageAlt: 'Male finance director reviewing spreadsheet balances and bound credit ledger at dusk',
    specLabel: 'FIFO Credit Settlement',
  },
  {
    id: 'audit',
    index: '05',
    kicker: 'Role-Based Access · Audit Trail · Formula-Safe Exports',
    headline: 'Protected business ledgers with complete audit history.',
    description:
      'Salted scrypt credentials, memory-only Bearer tokens, and admin role guards keep sensitive revenue and customer records secure.',
    imageUrl: '/src/assets/images/hero_audit_male_1796707620602.jpg',
    imageAlt: 'Two male operations engineers reviewing financial audit tables and inventory trends',
    specLabel: 'RBAC & Audit Trail',
  },
];

interface MechanismItem {
  id: string;
  index: string;
  title: string;
  goal: string;
  mechanism: string;
  outcome: string;
  snapshot: {
    label: string;
    rows: Array<{ field: string; before: string; after: string; state: 'nominal' | 'warning' | 'protected' }>;
  };
  steps: Array<{ label: string; detail: string }>;
}

const MECHANISMS: MechanismItem[] = [
  {
    id: 'stock',
    index: '01',
    title: 'Stock Race Guard',
    goal: 'Eliminate overselling when concurrent orders target the same SKU.',
    mechanism: 'Conditional SQLite UPDATE inside a BEGIN IMMEDIATE write transaction.',
    outcome: 'Zero negative stock; failed carts roll back atomically without partial writes.',
    snapshot: {
      label: 'Transaction · POST /api/orders',
      rows: [
        { field: 'EL-401 Stock', before: '48 units', after: '45 units', state: 'nominal' },
        { field: 'HW-112 (Out)', before: '0 units', after: 'Blocked (409)', state: 'protected' },
        { field: 'Invoice Total', before: 'Client ignored', after: '$126.00 (Server)', state: 'nominal' },
      ],
    },
    steps: [
      {
        label: 'Schema & SKU Merge',
        detail: 'Duplicate line items are merged and validated via Zod before any DB lock.',
      },
      {
        label: 'Conditional Decrement',
        detail: 'Executes stock = stock - qty only where stock >= qty atomically.',
      },
      {
        label: 'Full Rollback Guarantee',
        detail: 'Any shortfall triggers ROLLBACK so earlier line items stay untouched.',
      },
    ],
  },
  {
    id: 'credit',
    index: '02',
    title: 'Credit & FIFO Settlement',
    goal: 'Reconcile partial customer payments against open invoices automatically.',
    mechanism: 'Credit-limit check at checkout paired with oldest-first (FIFO) allocation.',
    outcome: 'Customer due totals stay mathematically aligned with every invoice row.',
    snapshot: {
      label: 'Transaction · POST /api/customers/1/payments',
      rows: [
        { field: 'Payment Received', before: '$620.00 due', after: '+$400.00 cash', state: 'nominal' },
        { field: 'INV-2026-1002', before: 'Partial ($620)', after: 'Partial ($220)', state: 'warning' },
        { field: 'Overpay ($700)', before: 'Validation', after: 'Rejected (400)', state: 'protected' },
      ],
    },
    steps: [
      {
        label: 'Credit Headroom Check',
        detail: 'Blocks credit sales whenever current_due + new_due exceeds credit_limit.',
      },
      {
        label: 'Overpayment Rejection',
        detail: 'Rejects any collection exceeding the customer’s verified due balance.',
      },
      {
        label: 'FIFO Invoice Clearing',
        detail: 'Applies collected funds to the oldest unpaid or partial invoices in order.',
      },
    ],
  },
  {
    id: 'security',
    index: '03',
    title: 'Role-Based Access Gate',
    goal: 'Protect revenue analytics, customer contacts, and catalog history.',
    mechanism: 'scrypt salted hashes, HMAC-SHA256 memory tokens, and RBAC middleware.',
    outcome: 'Unauthenticated calls return 401; Staff accounts cannot delete catalog SKUs.',
    snapshot: {
      label: 'Middleware · requireAuth + requireAdmin',
      rows: [
        { field: 'GET /api/dashboard', before: 'No token', after: '401 Unauthorized', state: 'protected' },
        { field: 'DELETE /products/1', before: 'Staff token', after: '403 Forbidden', state: 'protected' },
        { field: 'POST /auth/bootstrap', before: 'After 1st user', after: '409 Locked', state: 'nominal' },
      ],
    },
    steps: [
      {
        label: 'One-Time Admin Claim',
        detail: 'First registered account claims admin atomically; route locks immediately after.',
      },
      {
        label: 'Memory-Only Sessions',
        detail: 'Signed Bearer tokens stay in React memory—never exposed in localStorage.',
      },
      {
        label: 'Admin Guardrails',
        detail: 'Only admin tokens can delete products, and invoiced SKUs stay protected.',
      },
    ],
  },
];

const COMPARISON_ROWS = [
  {
    capability: 'Concurrent Order Checkout',
    manual: 'Manual count check; two clerks can oversell the last unit',
    ledgerops: 'Atomic SQLite transaction checks & decrements in one lock',
  },
  {
    capability: 'Customer Partial Payments',
    manual: 'Lump-sum notes; hard to tell which invoice remains unpaid',
    ledgerops: 'FIFO settlement updates oldest open invoices automatically',
  },
  {
    capability: 'Price & Discount Integrity',
    manual: 'Editable cells allow accidental or unauthorized overrides',
    ledgerops: 'Server recalculates totals directly from catalog unit prices',
  },
  {
    capability: 'Access & Audit Accountability',
    manual: 'Shared files with no immutable record of stock adjustments',
    ledgerops: 'Role-based auth, scrypt hashing, and immutable audit trail',
  },
];

interface SimulatorInvoice {
  invoice: string;
  issued: string;
  due: number;
}

const SIMULATOR_INVOICES: SimulatorInvoice[] = [
  { invoice: 'INV-2026-1001', issued: 'Dec 01', due: 180 },
  { invoice: 'INV-2026-1002', issued: 'Dec 03', due: 240 },
  { invoice: 'INV-2026-1003', issued: 'Dec 05', due: 150 },
];

const SIMULATOR_CREDIT_LIMIT = 1000;
const SIMULATOR_TOTAL_DUE = 570;

interface ContractSpec {
  id: string;
  method: string;
  endpoint: string;
  title: string;
  auth: string;
  guard: string;
  sampleRequest: string;
  sampleResponse: string;
}

const CONTRACT_SPECS: ContractSpec[] = [
  {
    id: 'order',
    method: 'POST',
    endpoint: '/api/orders',
    title: 'Atomic Multi-Item Checkout',
    auth: 'Bearer Token Required (Admin or Staff)',
    guard: 'BEGIN IMMEDIATE · Stock >= Qty · Credit Limit Check',
    sampleRequest: `{
  "customerId": 1,
  "items": [{ "productId": 1, "quantity": 3 }],
  "discountAmount": 10,
  "paidAmount": 80,
  "paymentMethod": "cash"
}`,
    sampleResponse: `{
  "invoiceNumber": "INV-2026-1005",
  "totalAmount": 116.00,
  "paidAmount": 80.00,
  "dueAmount": 36.00,
  "paymentStatus": "partial"
}`,
  },
  {
    id: 'payment',
    method: 'POST',
    endpoint: '/api/customers/:id/payments',
    title: 'FIFO Due Settlement',
    auth: 'Bearer Token Required (Admin or Staff)',
    guard: 'Overpayment Rejected · Oldest Invoice Cleared First',
    sampleRequest: `{
  "amount": 250.00,
  "paymentMethod": "bank_transfer",
  "note": "Settlement slip #92"
}`,
    sampleResponse: `{
  "id": 1,
  "name": "Karim Uddin",
  "totalDue": 370.00,
  "settledOrderStatus": "paid"
}`,
  },
  {
    id: 'csv',
    method: 'GET',
    endpoint: '/api/export/orders.csv',
    title: 'Formula-Safe Ledger Export',
    auth: 'Bearer Token Required (Admin or Staff)',
    guard: 'Neutralizes = + - @ spreadsheet formula prefixes',
    sampleRequest: `GET /api/export/orders.csv
Authorization: Bearer <memory_token>`,
    sampleResponse: `"Invoice","Customer","Total","Paid","Due","Status"
"INV-2026-1001","Farhana Rahman",1480.00,1480.00,0.00,"paid"
"INV-2026-1002","Karim Uddin",2140.00,1520.00,620.00,"partial"`,
  },
];

const VERIFIED_CHECKS = [
  {
    name: 'Zod Input Contract',
    detail: 'Rejects malformed SKUs, negative prices, and empty order carts at request boundary.',
  },
  {
    name: 'Atomic Stock Rollback',
    detail: 'Rolls back entire multi-item checkout if any line item fails stock >= quantity.',
  },
  {
    name: 'FIFO Settlement & Credit Limit',
    detail: 'Blocks credit overruns and applies partial collections to oldest open invoices.',
  },
  {
    name: 'scrypt & HMAC Verification',
    detail: 'Verifies salted password hashes and rejects tampered Bearer tokens.',
  },
  {
    name: 'CSV Formula Escaping',
    detail: 'Escapes leading formula operators (=, +, -, @) to prevent spreadsheet injection.',
  },
  {
    name: 'HTTP Auth & RBAC Matrix',
    detail: 'Enforces 401 on unauthenticated dashboard/API reads and 403 on staff delete calls.',
  },
];

interface PermissionMatrixRow {
  operation: string;
  endpoint: string;
  adminAccess: 'allowed' | 'guarded';
  adminNote: string;
  staffAccess: 'allowed' | 'blocked';
  staffNote: string;
  publicAccess: string;
}

const RBAC_MATRIX: PermissionMatrixRow[] = [
  {
    operation: 'Dashboard KPIs & Ledger Reads',
    endpoint: 'GET /api/dashboard, /orders, /customers',
    adminAccess: 'allowed',
    adminNote: 'Allowed (200)',
    staffAccess: 'allowed',
    staffNote: 'Allowed (200)',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'Catalog Add & Price Updates',
    endpoint: 'POST / PUT /api/products',
    adminAccess: 'allowed',
    adminNote: 'Allowed (201 / 200)',
    staffAccess: 'allowed',
    staffNote: 'Allowed (201 / 200)',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'Audited Stock Adjustments',
    endpoint: 'POST /api/products/:id/adjust-stock',
    adminAccess: 'allowed',
    adminNote: 'Allowed + Audit Log',
    staffAccess: 'allowed',
    staffNote: 'Allowed + Audit Log',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'Atomic Order Checkout',
    endpoint: 'POST /api/orders',
    adminAccess: 'allowed',
    adminNote: 'Allowed (Atomic)',
    staffAccess: 'allowed',
    staffNote: 'Allowed (Atomic)',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'FIFO Customer Due Collection',
    endpoint: 'POST /api/customers/:id/payments',
    adminAccess: 'allowed',
    adminNote: 'Allowed (FIFO)',
    staffAccess: 'allowed',
    staffNote: 'Allowed (FIFO)',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'Delete Catalog Product',
    endpoint: 'DELETE /api/products/:id',
    adminAccess: 'guarded',
    adminNote: 'Allowed (204) · 409 if invoiced',
    staffAccess: 'blocked',
    staffNote: 'Blocked (403)',
    publicAccess: 'Blocked (401)',
  },
  {
    operation: 'Formula-Safe CSV Export',
    endpoint: 'GET /api/export/orders.csv',
    adminAccess: 'allowed',
    adminNote: 'Allowed (200)',
    staffAccess: 'allowed',
    staffNote: 'Allowed (200)',
    publicAccess: 'Blocked (401)',
  },
];

interface FaqItem {
  question: string;
  category: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does LedgerOps prevent overselling during concurrent checkouts?',
    category: 'Concurrency',
    answer:
      'Every checkout wraps stock verification, invoice creation, and customer due updates inside a single SQLite BEGIN IMMEDIATE write transaction. Each SKU decrement executes UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?, rolling back the entire order if any line item lacks stock.',
  },
  {
    question: 'Why are session Bearer tokens kept strictly in memory instead of localStorage?',
    category: 'Security',
    answer:
      'Storing tokens in React state memory eliminates cross-site scripting (XSS) persistence risks in browser storage. Unauthenticated requests return HTTP 401 across every dashboard read, invoice lookup, and CSV export endpoint, and signing out or receiving a 401 clears the token immediately.',
  },
  {
    question: 'What happens if an Administrator tries to delete a product that was already sold?',
    category: 'Data Integrity',
    answer:
      'Catalog deletion requires an Administrator token (Staff tokens receive 403 Forbidden). Even for Administrators, LedgerOps checks order_items foreign-key references and returns 409 PRODUCT_REFERENCED if historical invoices depend on that SKU, preserving accounting history.',
  },
  {
    question: 'How does FIFO settlement handle partial customer payments and credit limits?',
    category: 'Accounting',
    answer:
      'At checkout, any unpaid balance that pushes current_due + new_due above credit_limit is rejected before commit. When collecting dues later, LedgerOps rejects overpayments above current_due and applies valid payments oldest-first (FIFO) across unpaid or partial invoices.',
  },
  {
    question: 'Can LedgerOps scale beyond single-node SQLite if transaction volume grows?',
    category: 'Architecture',
    answer:
      'Yes. All database transactions, constraints, and FIFO calculations are isolated in the service layer behind typed Zod schemas in src/shared/schemas.ts. Migrating to PostgreSQL only requires swapping the connection adapter while keeping the same REST contracts and UI unchanged.',
  },
];

export function HomePage({ authStatus, onOpenRegister, onOpenLogin }: HomePageProps) {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeMechanismId, setActiveMechanismId] = useState<string>('stock');
  const [simPaymentInput, setSimPaymentInput] = useState<string>('250');
  const [activeContractId, setActiveContractId] = useState<string>('order');
  const [activeRoleFilter, setActiveRoleFilter] = useState<'all' | 'admin' | 'staff'>('all');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [activeFooterNotice, setActiveFooterNotice] = useState<'security' | 'retention' | null>(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (carouselPaused || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const activeSlide = HERO_SLIDES[activeSlideIndex];
  const activeMechanism =
    MECHANISMS.find((m) => m.id === activeMechanismId) ?? MECHANISMS[0];
  const activeContract =
    CONTRACT_SPECS.find((c) => c.id === activeContractId) ?? CONTRACT_SPECS[0];

  const parsedSimPayment = Number(simPaymentInput);
  const isInvalidNegative = !Number.isFinite(parsedSimPayment) || parsedSimPayment < 0;
  const isOverpayment = Number.isFinite(parsedSimPayment) && parsedSimPayment > SIMULATOR_TOTAL_DUE;
  const effectiveSimPayment =
    isInvalidNegative || isOverpayment ? 0 : Math.round(parsedSimPayment * 100) / 100;

  let remainingPool = effectiveSimPayment;
  const simulatedAllocations = SIMULATOR_INVOICES.map((inv) => {
    const applied = Math.min(remainingPool, inv.due);
    remainingPool = Math.round((remainingPool - applied) * 100) / 100;
    const nextDue = Math.round((inv.due - applied) * 100) / 100;
    const status: 'paid' | 'partial' | 'due' =
      nextDue === 0 ? 'paid' : applied > 0 ? 'partial' : 'due';
    return { ...inv, applied, nextDue, status };
  });
  const simulatedRemainingDue = Math.round((SIMULATOR_TOTAL_DUE - effectiveSimPayment) * 100) / 100;
  const simulatedHeadroom = Math.round((SIMULATOR_CREDIT_LIMIT - simulatedRemainingDue) * 100) / 100;

  function handlePrevSlide() {
    setActiveSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }

  function handleNextSlide() {
    setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Sticky Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            LedgerOps
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#workflow"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#simulator"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Simulator
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#comparison"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Reliability
            </a>
            <a
              href="#verification"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Verification
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenRegister}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Register
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Top Hero Carousel */}
        <section
          className="mx-auto max-w-6xl px-6 pt-8 pb-12 lg:pt-10 lg:pb-16"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onFocus={() => setCarouselPaused(true)}
          onBlur={() => setCarouselPaused(false)}
          aria-roledescription="carousel"
          aria-label="LedgerOps platform highlights"
        >
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
            {/* Background Slide Images */}
            <div className="relative min-h-[460px] lg:min-h-[520px]">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlideIndex;
                const isFailed = failedImages[slide.id];
                return (
                  <div
                    key={slide.id}
                    aria-hidden={!isActive}
                    className={`absolute inset-0 transition-opacity duration-300 ${
                      isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    {!isFailed ? (
                      <img
                        src={slide.imageUrl}
                        alt={slide.imageAlt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
                    )}
                    {/* High-contrast editorial scrim */}
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/72 to-slate-950/30" />
                  </div>
                );
              })}

              {/* Foreground Slide Content */}
              <div className="relative z-20 flex min-h-[460px] flex-col justify-between p-8 sm:p-12 lg:min-h-[520px] lg:p-14">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-medium text-slate-300">
                    {activeSlide.index} / 0{HERO_SLIDES.length} · {activeSlide.specLabel}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrevSlide}
                      aria-label="Previous slide"
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-slate-950/50 text-white transition-colors hover:bg-slate-900"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextSlide}
                      aria-label="Next slide"
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-slate-950/50 text-white transition-colors hover:bg-slate-900"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="my-auto max-w-2xl py-8">
                  <p className="text-xs font-medium text-blue-300">{activeSlide.kicker}</p>
                  <h1
                    className="font-display mt-3 font-bold tracking-tight text-white [text-wrap:balance]"
                    style={{ fontSize: 'clamp(2.1rem, 4vw, 3.4rem)', lineHeight: 1.08 }}
                  >
                    {activeSlide.headline}
                  </h1>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                    {activeSlide.description}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenRegister}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                    >
                      {authStatus.needsBootstrap ? 'Register Admin Account' : 'Register'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="rounded-lg border border-white/30 bg-white/10 px-5 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap"
                    >
                      Sign In
                    </button>
                  </div>
                </div>

                {/* Slide Selector Bar */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-white/15 pt-4 sm:grid-cols-5">
                  {HERO_SLIDES.map((slide, idx) => {
                    const selected = idx === activeSlideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveSlideIndex(idx)}
                        className={`rounded-lg px-3 py-2 text-left transition-colors ${
                          selected
                            ? 'bg-white/15 text-white'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <div className="font-mono text-[11px] text-blue-300">{slide.index}</div>
                        <div className="mt-0.5 truncate text-xs font-medium">
                          {slide.specLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Guarantees Bar */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-6 py-9 lg:grid-cols-4">
            <div>
              <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">ACID</div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Immediate SQLite transactions eliminate race-condition overselling
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">scrypt</div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Salted server-side password hashing with timing-safe comparison
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">FIFO</div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Oldest open customer invoices automatically settled on collection
              </div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums">RBAC</div>
              <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Admin and Staff permissions enforced across every protected route
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Mechanism-to-Outcome Explorer */}
        <section id="workflow" className="scroll-mt-20 mx-auto max-w-6xl px-6 py-16 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                How the engine protects operational integrity
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Select a core safeguard to inspect the exact server-side execution path and database
                state guarantees.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              {MECHANISMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMechanismId(item.id)}
                  className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeMechanismId === item.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.index}. {item.title}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-700">
                    {activeMechanism.index}. {activeMechanism.title}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-900">
                    {activeMechanism.goal}
                  </h3>
                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs leading-relaxed">
                    <div>
                      <span className="font-semibold text-slate-900">Mechanism: </span>
                      <span className="text-slate-600">{activeMechanism.mechanism}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900">Verified Outcome: </span>
                      <span className="font-medium text-emerald-700">{activeMechanism.outcome}</span>
                    </div>
                  </div>
                </div>

                {/* Live State Transition Table */}
                <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-[11px] font-medium text-slate-600">
                    {activeMechanism.snapshot.label}
                  </div>
                  <table className="w-full text-left text-xs">
                    <tbody className="divide-y divide-slate-100">
                      {activeMechanism.snapshot.rows.map((row) => (
                        <tr key={row.field}>
                          <td className="px-3.5 py-2 font-medium text-slate-800">{row.field}</td>
                          <td className="px-2 py-2 font-mono text-slate-400 tabular-nums">
                            {row.before}
                          </td>
                          <td
                            className={`px-3.5 py-2 text-right font-mono font-medium tabular-nums ${
                              row.state === 'nominal'
                                ? 'text-emerald-700'
                                : row.state === 'warning'
                                  ? 'text-amber-700'
                                  : 'text-blue-700'
                            }`}
                          >
                            {row.after}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
                {activeMechanism.steps.map((step, idx) => (
                  <div
                    key={step.label}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-5"
                  >
                    <div>
                      <div className="font-mono text-xs font-semibold text-slate-400">
                        Step 0{idx + 1}
                      </div>
                      <div className="mt-2.5 text-sm font-semibold text-slate-900">
                        {step.label}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{step.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Capabilities Bento Grid */}
        <section id="capabilities" className="scroll-mt-20 mx-auto max-w-6xl px-6 pb-16 lg:pb-24">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Built for real trade workflows
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Every module is engineered around real operational edge cases rather than
              surface-level demo forms.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 lg:col-span-2">
              <div className="text-xs font-semibold text-blue-700">01. Inventory & Stock Control</div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                Catalog management with audited stock adjustments
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Track unit cost, gross margin, reorder thresholds, and live stock availability.
                Every manual restock or shrinkage deduction requires an audit reason and prevents
                negative stock counts.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Low-stock & out-of-stock segmentation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Historical invoice deletion protection
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300">
              <div className="text-xs font-semibold text-blue-700">02. Credit & Due Ledger</div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                Partial payments without spreadsheet errors
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Enforce per-customer credit limits at checkout and clear oldest unpaid invoices
                automatically whenever a partial payment is collected.
              </p>
            </div>

            <div
              id="security"
              className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <Lock className="h-3.5 w-3.5" />
                03. Access & Security
              </div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                Register before login, strict route protection
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every dashboard query, invoice detail, and CSV export verifies a signed Bearer
                token held strictly in memory.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 lg:col-span-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                04. Ownership & Verification
              </div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                Formula-safe CSV exports and automated test verification
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Download order ledgers with spreadsheet formula-injection protection, review
                database audit trails, and verify checkout, FIFO due settlement, and RBAC rules via
                automated Vitest suites.
              </p>
            </div>
          </div>
        </section>

        {/* Advanced Section 1: Interactive FIFO Payment & Credit Simulator */}
        <section id="simulator" className="scroll-mt-20 border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Interactive FIFO settlement simulator
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Test how LedgerOps allocates partial payments across open invoices and rejects
                overpayments before writing to SQLite.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Simulator Controls */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-5">
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Sample Customer Account</span>
                      <span className="font-mono text-slate-900">Credit Limit: $1,000.00</span>
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">
                      Metro Builders Ltd.
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="fifo-payment-input"
                      className="mb-2 block text-xs font-medium text-slate-700"
                    >
                      Simulate Payment Amount ($)
                    </label>
                    <input
                      id="fifo-payment-input"
                      type="number"
                      step="10"
                      min="0"
                      value={simPaymentInput}
                      onChange={(e) => setSimPaymentInput(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base font-semibold text-slate-900 focus:border-blue-700 focus:outline-none"
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[100, 250, 420, 570, 650].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSimPaymentInput(String(preset))}
                          className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                            Number(simPaymentInput) === preset
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : preset === 650
                                ? 'border-red-200 bg-white text-red-700 hover:bg-red-50'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {preset === 650 ? '$650 (Overpay)' : `$${preset}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {isOverpayment && (
                    <div
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-800"
                      role="alert"
                    >
                      <span className="font-mono font-semibold">400 OVERPAYMENT_REJECTED:</span>{' '}
                      Payment (${parsedSimPayment.toFixed(2)}) exceeds total outstanding due ($
                      {SIMULATOR_TOTAL_DUE.toFixed(2)}).
                    </div>
                  )}

                  {isInvalidNegative && (
                    <div
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
                      role="alert"
                    >
                      Enter a non-negative payment amount to preview FIFO allocation.
                    </div>
                  )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 font-mono tabular-nums">
                  <div>
                    <div className="text-[11px] text-slate-500">Remaining Due</div>
                    <div className="mt-1 text-lg font-semibold text-amber-700">
                      ${simulatedRemainingDue.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Available Credit</div>
                    <div className="mt-1 text-lg font-semibold text-emerald-700">
                      ${simulatedHeadroom.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Allocation Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Oldest-First (FIFO) Invoice Settlement Preview
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Total Open: ${SIMULATOR_TOTAL_DUE.toFixed(2)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="px-6 py-3">Invoice</th>
                        <th className="px-4 py-3 text-right">Initial Due</th>
                        <th className="px-4 py-3 text-right">Allocated</th>
                        <th className="px-4 py-3 text-right">New Balance</th>
                        <th className="px-6 py-3 text-right">Next Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {simulatedAllocations.map((row) => (
                        <tr key={row.invoice} className="hover:bg-slate-50/70">
                          <td className="px-6 py-4">
                            <div className="font-mono text-xs font-semibold text-slate-900">
                              {row.invoice}
                            </div>
                            <div className="text-xs text-slate-500">Issued {row.issued}</div>
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                            ${row.due.toFixed(2)}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs font-medium text-blue-700 tabular-nums">
                            -${row.applied.toFixed(2)}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            ${row.nextDue.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right text-xs font-semibold whitespace-nowrap">
                            {row.status === 'paid' && (
                              <span className="text-emerald-700">Paid</span>
                            )}
                            {row.status === 'partial' && (
                              <span className="text-amber-700">Partial</span>
                            )}
                            {row.status === 'due' && <span className="text-red-700">Due</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Comparison Table */}
        <section id="comparison" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Why teams move off manual spreadsheets
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                A direct comparison of operational safeguards under daily sales and credit volume.
              </p>
            </div>

            <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-6 py-3.5">Operational Scenario</th>
                    <th className="px-6 py-3.5">Manual Spreadsheet</th>
                    <th className="px-6 py-3.5 text-blue-800">LedgerOps Engine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.capability} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-medium text-slate-900">{row.capability}</td>
                      <td className="px-6 py-4 text-slate-500">{row.manual}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{row.ledgerops}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Advanced Section 2: API Contract & Automated Verification Inspector */}
        <section id="verification" className="scroll-mt-20 border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  API contracts & automated verification
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Every business rule is documented as a typed REST contract and verified by
                  automated Vitest suites before deployment.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                {CONTRACT_SPECS.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setActiveContractId(spec.id)}
                    className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium whitespace-nowrap transition-colors ${
                      activeContractId === spec.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {spec.method} {spec.endpoint}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Contract Code Panel */}
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3.5">
                  <span className="font-mono text-xs font-semibold text-blue-400">
                    {activeContract.method} {activeContract.endpoint}
                  </span>
                  <span className="text-xs text-slate-400">{activeContract.auth}</span>
                </div>

                <div className="space-y-5 p-5">
                  <div>
                    <div className="text-xs font-medium text-slate-400">
                      Server Guardrail · {activeContract.guard}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-2 text-xs font-medium text-slate-400">Request</div>
                      <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-3.5 font-mono text-xs leading-relaxed text-slate-200">
                        {activeContract.sampleRequest}
                      </pre>
                    </div>
                    <div>
                      <div className="mb-2 text-xs font-medium text-slate-400">
                        Verified Response
                      </div>
                      <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                        {activeContract.sampleResponse}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              {/* Verified Test Suite Coverage */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-5">
                <div className="border-b border-slate-200 pb-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    Automated Suite Coverage
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Executed against in-memory SQLite and live Express routes via Vitest.
                  </p>
                </div>

                <ul className="mt-4 divide-y divide-slate-200/80">
                  {VERIFIED_CHECKS.map((item) => (
                    <li key={item.name} className="py-3 first:pt-1 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{item.name}</div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Role-Based Permissions Matrix */}
        <section id="permissions" className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Role-based access & route enforcement matrix
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  Filter by account role to inspect exact server-side authorization rules across
                  every workspace endpoint.
                </p>
              </div>

              <div
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1"
                role="tablist"
                aria-label="Filter permissions by role"
              >
                {(
                  [
                    { id: 'all', label: 'All Roles' },
                    { id: 'admin', label: 'Administrator' },
                    { id: 'staff', label: 'Staff Operator' },
                  ] as const
                ).map((roleOption) => (
                  <button
                    key={roleOption.id}
                    type="button"
                    role="tab"
                    aria-selected={activeRoleFilter === roleOption.id}
                    onClick={() => setActiveRoleFilter(roleOption.id)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      activeRoleFilter === roleOption.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {roleOption.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-6 py-3.5">Operation & Route</th>
                    {(activeRoleFilter === 'all' || activeRoleFilter === 'admin') && (
                      <th className="px-6 py-3.5">Administrator</th>
                    )}
                    {(activeRoleFilter === 'all' || activeRoleFilter === 'staff') && (
                      <th className="px-6 py-3.5">Staff Operator</th>
                    )}
                    <th className="px-6 py-3.5 text-right">Unauthenticated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {RBAC_MATRIX.map((row) => (
                    <tr key={row.operation} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{row.operation}</div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500">
                          {row.endpoint}
                        </div>
                      </td>
                      {(activeRoleFilter === 'all' || activeRoleFilter === 'admin') && (
                        <td className="px-6 py-4 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              row.adminAccess === 'guarded'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }
                          >
                            {row.adminNote}
                          </span>
                        </td>
                      )}
                      {(activeRoleFilter === 'all' || activeRoleFilter === 'staff') && (
                        <td className="px-6 py-4 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              row.staffAccess === 'blocked'
                                ? 'text-red-700'
                                : 'text-emerald-700'
                            }
                          >
                            {row.staffNote}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 text-right font-mono text-xs font-medium text-red-700 whitespace-nowrap">
                        {row.publicAccess}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Engineering & Operational FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-slate-200 bg-white py-16 lg:py-24">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Engineering & operational FAQ
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Architectural trade-offs, security decisions, and database safeguards built into
                the LedgerOps workflow.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  Sign In
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-8">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50/70"
                    >
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                          {item.category}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-900 sm:text-base">
                          {item.question}
                        </div>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-slate-900' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 text-sm leading-relaxed text-slate-600">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Conversion Strip */}
        <section className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-slate-900 px-8 py-10 text-white">
            <div className="max-w-xl">
              <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                Ready to enter the protected workspace?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {authStatus.needsBootstrap
                  ? 'Register the initial administrator account to open the dashboard and manage live records.'
                  : 'Register a staff account or sign in with your existing credentials to access the dashboard.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenRegister}
                className="rounded-lg border border-slate-600 bg-slate-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap"
              >
                Register
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
              >
                Sign In
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Enterprise Multi-Column Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-6xl px-6 py-14 lg:py-16">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Summary */}
            <div className="lg:col-span-4">
              <a
                href="#top"
                className="font-display text-xl font-bold tracking-tight text-white"
              >
                LedgerOps
              </a>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                Transactional inventory control, server-authoritative checkout, and FIFO customer
                credit accounting built for trade and wholesale operations.
              </p>
              <div className="mt-4 text-xs text-slate-400">
                <span>ACID SQLite</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span>scrypt Auth</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span>Role-Based Access</span>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
            </div>

            {/* Platform Links */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold text-white">
                Platform
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#workflow" className="text-slate-400 transition-colors hover:text-white">
                    Architecture
                  </a>
                </li>
                <li>
                  <a
                    href="#capabilities"
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#simulator" className="text-slate-400 transition-colors hover:text-white">
                    FIFO Simulator
                  </a>
                </li>
                <li>
                  <a
                    href="#comparison"
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    Spreadsheet vs Engine
                  </a>
                </li>
              </ul>
            </div>

            {/* Governance & Specs */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold text-white">
                Security & Specs
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a
                    href="#verification"
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    API Contracts & Tests
                  </a>
                </li>
                <li>
                  <a
                    href="#permissions"
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    RBAC Permissions Matrix
                  </a>
                </li>
                <li>
                  <a href="#faq" className="text-slate-400 transition-colors hover:text-white">
                    Engineering FAQ
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="text-left text-slate-400 transition-colors hover:text-white"
                  >
                    {authStatus.needsBootstrap
                      ? 'Initialize Admin Account'
                      : 'Register Operator Account'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Operations Desk & Policies */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold text-white">
                Operations & Compliance
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <a
                    href="mailto:operations@ledgerops.local"
                    className="transition-colors hover:text-white"
                  >
                    operations@ledgerops.local
                  </a>
                </li>
                <li>Trade Operations Desk · Dhaka</li>
                <li>
                  <button
                    type="button"
                    aria-expanded={activeFooterNotice === 'security'}
                    onClick={() =>
                      setActiveFooterNotice((prev) => (prev === 'security' ? null : 'security'))
                    }
                    className="text-left text-slate-400 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    Security & Session Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    aria-expanded={activeFooterNotice === 'retention'}
                    onClick={() =>
                      setActiveFooterNotice((prev) => (prev === 'retention' ? null : 'retention'))
                    }
                    className="text-left text-slate-400 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    Audit & Data Retention
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {activeFooterNotice && (
            <div className="mt-10 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-5 py-4 text-xs leading-relaxed text-slate-300">
              <div className="max-w-3xl">
                {activeFooterNotice === 'security' ? (
                  <p>
                    <span className="font-semibold text-white">Security & Session Policy: </span>
                    Passwords are hashed with per-user 16-byte salts via scrypt and verified in
                    constant time. Signed HMAC-SHA256 Bearer tokens are stored solely in active
                    browser memory and cleared immediately on sign-out or session expiration.
                  </p>
                ) : (
                  <p>
                    <span className="font-semibold text-white">Audit & Data Retention: </span>
                    Every stock adjustment, checkout invoice, and customer due collection writes an
                    immutable record to SQLite WAL storage. Products referenced on historical
                    invoices cannot be deleted so financial ledgers remain reconcilable.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveFooterNotice(null)}
                className="text-xs font-medium text-slate-400 hover:text-white whitespace-nowrap"
              >
                Close notice
              </button>
            </div>
          )}

          {/* Bottom Legal & Back-to-Top Row */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>© {new Date().getFullYear()} LedgerOps. All rights reserved.</span>
              <span className="hidden sm:inline text-slate-700" aria-hidden="true">
                |
              </span>
              <span>Inventory, Checkout & Customer Credit Accounting</span>
            </div>

            <button
              type="button"
              onClick={() => {
                const prefersReduced =
                  typeof window !== 'undefined' &&
                  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white whitespace-nowrap"
            >
              Back to top
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
