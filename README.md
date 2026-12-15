#### LedgerOps Frontend — Inventory, Order Checkout & Customer Credit UI ####

**** LedgerOps Frontend **** is the client-side web application of the **** LedgerOps **** full-stack business operations and bookkeeping platform. It is built to be deployed separately on **** Vercel ****, and it connects securely to the separately hosted ****LedgerOps Backend API** (Koyeb / Render) through `VITE_API_BASE_URL`. ****

####  Live Demo ####

| | Link |
| :--- | :--- |
|  **** Live App (Frontend)**** | [https://your-app.vercel.app](https://your-app.vercel.app) | ****
|  **** Backend API**** | [https://your-api.onrender.com](https://your-api.onrender.com) | ****
|  **** Source Code**** | [https://github.com/your-username/ledgerops-frontend](https://github.com/your-username/ledgerops-frontend) | ****

> Replace the links above with your real URLs after deployment. If the backend runs on a free plan (Render / Koyeb), the first request may take 30-60 seconds while the server wakes up.

**** Quick start badges (optional):****

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://your-app.vercel.app)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)

---

#### 1. Problem Understanding ####

#### What problem does it solve, and for whom?  ####

For small and medium retail/wholesale businesses, hardware and electrical shops, and B2B distributors, keeping daily stock, invoices and customer dues (credit) in spreadsheets or paper ledgers is risky and time-consuming. **** LedgerOps Frontend** gives users a fast, responsive and error-free interface so they can:

1. **** Check out stock and orders instantly** (multi-item cart, discounts, **** cash/partial payment and invoice preview). ****
2. **** Track customer dues and credit limits**** clearly and collect outstanding payments. ****
3. **** Create a separate private workspace for every account****, so each business can safely manage its own books and team permissions. ****

---

#### 2. Packages Installed and What Each One Is For ####

| Package | Version | Purpose |
| :--- | :--- | :--- |
| **** `react` & `react-dom`**** | `^19.0.1` | Component-based UI, hooks (`useState`, `useEffect`, `useCallback`) and browser DOM rendering. | ****
| ****`zod`**** | `^4.6.7` | Validates form data, positive prices, SKUs and API types using the schema shared with the backend (`src/shared/schemas.ts`). | ****
| ****`lucide-react`**** | `^0.546.0` | Lightweight, accessible SVG icons for sidebar navigation, action buttons, search bars and modal forms. | ****
| ****`tailwindcss` & `@tailwindcss/vite`**** | `^4.3.3` | Compiles the utility-first responsive grid, table layouts and the custom design system (`src/index.css`). | ****
| ****`vite` & `@vitejs/plugin-react`****,, | `^8.4.2` / `^6.1.1` | Fast dev server, `/api` proxy, and the production static bundle (`dist/`). | ****
| **** `typescript`**** | `^7.0.2` | Strict type safety and compile-time bug detection with `npm run lint` (`tsc --noEmit`). | ****
| **** `@types/react` & `@types/react-dom`****| Latest | Full TypeScript type definitions for React 19 and DOM events. | ****

---

#### 3. Languages, Frameworks and Technologies Used, and Why (Pros and Cons)  ####

#### 3.1 Programming Language: **** TypeScript ****

- **** Why it is used:**** The types match the backend's `src/shared/schemas.ts` models exactly, so the frontend and backend data structures never drift apart. ****
- **** Pros:**** `undefined` and type errors are caught at compile time, large codebases are safer to refactor, and autocomplete is excellent. ****
- **** Cons:**** It does not enforce types at runtime (so `Zod` is used for form validation), and strict typing takes some extra code.

#### 3.2 Frontend Framework and Builder: **** React 19 + Vite  ####

- **** Why it is used:**** This is an interactive dashboard SPA where search, stock filters, multi-item cart calculations and modal dialogs must update instantly. ****
- **** Pros:**** Modular components (`HomePage`, `AuthGate`, `OverviewView`, `InventoryView`, `OrdersView`, `CustomersView`, `AuditView`, `SecurityView`) are easy to maintain, and Vite builds finish in a few seconds.
- **** Cons:** As a client-side SPA it has no server-side rendering (SSR) like Next.js, although a login-protected business dashboard does not need SSR.

#### 3.3 Styling: **Tailwind CSS v4 ####
- **** Why it is used:**** To build a consistent color hierarchy, sticky headers, a responsive sidebar and data-table design without writing a large separate CSS file. ****
- **** Pros:** Fast UI development, and unused CSS is removed in the production build, keeping the file size small. ****
- **** Cons:**** Components with many utility classes can take some getting used to when reading. ****

---

#### 4. System Architecture and Folder Structure ####

```text
frontend/
├── index.html
├── package.json
├── vercel.json              #### Vercel SPA rewrite configuration
├── vite.config.ts           #### Vite build + /api dev proxy + image asset copy
├── tsconfig.json
├── .env.example
└── src/
    ├── App.tsx              # Home -> AuthGate -> Dashboard routing, in-memory token and session refresh
    ├── main.tsx
    ├── index.css
    ├── assets/images/       #### Hero carousel image assets
    ├── components/
    │   ├── HomePage.tsx     #### Landing page, carousel, FIFO simulator, API inspector, RBAC and FAQ
    │   ├── AuthGate.tsx     #### Sign In / Private Workspace Register / First-Run Admin Setup
    │   ├── OverviewView.tsx #### KPI cards, 14-day revenue chart and low-stock alerts
    │   ├── InventoryView.tsx #### SKU CRUD, search/filter and stock adjustment with reasons
    │   ├── OrdersView.tsx   #### Multi-item checkout cart, invoice details and CSV export
    │   ├── CustomersView.tsx #### Customer dues, credit limits and FIFO payment collection
    │   ├── AuditView.tsx    #### Immutable activity log
    │   └── SecurityView.tsx #### Password change and admin team/role/password reset
    ├── lib/
    │   └── api.ts           # VITE_API_BASE_URL + credentials + X-Requested-With CSRF header client
    └── shared/
        └── schemas.ts       # Shared Zod schemas and TypeScript interfaces
```

---

#### 5. How the Frontend Works (End-to-End Flow) ####

1. ****Public Landing and Session Restore:**** When the app opens, it first shows `HomePage`. In the background it calls `POST /api/auth/refresh` (with the CSRF header and an `HttpOnly` cookie). If the previous session is still valid, the user stays on the dashboard even after a page reload.
2. ****Private Workspace Authentication (`AuthGate`):****
   - If no user exists yet, the ****First-Run Admin Registration** form appears (`POST /api/auth/bootstrap`).
   - After that, every new user who registers gets a completely separate private workspace on the backend, so one person's data can never be seen by another.
   - The access token received at sign-in is kept only in React state (memory), not in `localStorage`.
3. ****Workspace Operations:** Once logged in, users manage only their own workspace data through the Overview, Inventory, Orders, Customers, Activity Log and Team & Security tabs.

---

#### 6. Key Features and Why They Were Added ####

| Feature | Why it was built (Problem and Rationale) |
| :--- | :--- |
| ****Landing Page and Interactive Tools** | To clearly show features, the FIFO simulator, the API contract, the RBAC matrix and the FAQ on the very first visit. |
| **** Isolated Workspace Registration** | So that even when many people register on the public site, each person's data stays separate and secure. |
| **** Refresh-Safe Memory Auth** | To reduce XSS risk by keeping the token in memory instead of `localStorage`, while an `HttpOnly` cookie restores the session on refresh. |
| **** Atomic Multi-Item Checkout** | Add several products to the cart and create an invoice with discount and partial payment (with server-side validation). |
| **** Inventory and Customer Credit Ledger** | Stock adjustment with reasons, credit limit monitoring, FIFO payment collection and formula-safe CSV export. |
| **** Team and Security Management** | Users can change their own password, and admins can add staff/admins, update roles and reset passwords inside their own workspace. |

---

#### 7. Installation, Setup and Vercel Deployment Guide ####

#### Run Locally ####

```bash
npm install
cp .env.example .env
# If the backend is running at http://localhost:8000, Vite proxies /api automatically
npm run lint
npm run build
npm run dev
```

#### Free Deployment on Vercel ####

1. Push this `frontend` folder to a separate GitHub repository.
2. On [Vercel](https://vercel.com), choose **Add New Project** and select the repository (`vercel.json` automatically detects `Vite` and `dist/`).
3. Go to Project Settings → **Environment Variables** and add:
   - `VITE_API_BASE_URL` = your separately hosted backend URL (for example `https://ledgerops-api.onrender.com` or `https://your-app.koyeb.app`)
4. After deployment, put your Vercel domain into the backend's `CORS_ORIGIN` environment variable.
5. Copy your live Vercel URL and paste it into the **Live Demo** section at the top of this README.

---

#### 8. Current Limitations and Roadmap ####

#### Limitations

1. This repository is only the client UI. The `LedgerOps Backend API` must be running for data storage and authentication.
2. For the cross-domain (`Vercel` → `Render`/`Koyeb`) refresh cookie to work correctly, the Vercel domain must be set correctly in the backend's `CORS_ORIGIN`.

### Future Roadmap ###

- PDF invoice generator and print-friendly receipts
- Multi-currency support and custom tax/VAT settings
- Offline-first PWA support

---

####  License ####

This project is licensed under the MIT License.
