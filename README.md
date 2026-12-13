# WealthForge – Financial Literacy Simulator

Front-end only React app built for **Front End Engineering-II (25CSE0203)**. Learn money by doing: simulate investing,
compounding, debt payoff, budgeting and income tax with virtual money. Everything runs in the browser; data is kept in `localStorage`.

## Features

| Area | What it does |
|---|---|
| Dashboard | Financial Health Score (0–100) and portfolio chart |
| Investment Sim | Allocate virtual capital, advance months, react to market events; per-asset detail page |
| Growth Lab | Compound-interest scenarios A/B and a savings-goal solver |
| Debt Payoff | Minimum vs extra payment, interest saved |
| Budget Planner | 50/30/20 analysis, 30-year surplus projection, **transactions list** (add / edit / delete, search, filter, sort, pagination) |
| Tax Calculator | Progressive slabs with deductions |
| Extras | Dark/light theme, 7 currencies with live exchange rates, onboarding tour, demo login |

## Course topics covered

| Handout topic | Where |
|---|---|
| HTML5 semantics, accessibility | `<nav>/<main>/<aside>`, labelled inputs, `role="dialog"`, focus trap, `aria-live` toasts |
| Responsive layout (Tailwind) | Mobile sidebar, grid breakpoints |
| ES6+, modules, async/await, fetch, storage, JSON | `src/hooks/useExchangeRates.js`, `useLocalStorage.js` |
| Components, props, state, lists, conditional rendering | `src/views`, `src/components` |
| Hooks: `useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`, custom hooks | `src/hooks`, memoized chart data in views |
| React Router: nested, dynamic, protected routes, 404 | `src/App.jsx` (`/app/*`, `/app/invest/:assetKey`) |
| Context API, global vs local state | `src/context` (global); modal and sidebar state stay local |
| Forms, validation, reusable inputs | `MoneyInput`, auth form, transaction form |
| Modal, toast, search, filter, sort, pagination, debounce, CRUD | `ConfirmModal`, `Toast`, `TransactionList`, `useDebounce` |
| REST API with loading, error, retry | `useExchangeRates` (3 attempts, cached 1 h, offline fallback) |
| Testing | Vitest + React Testing Library (`npm test`) |
| Memoization, lazy loading, code splitting | `React.memo`, `useMemo`, `lazy()` for every route |
| Build, env vars, deployment | Vite, `.env.example`, `netlify.toml` |

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # unit, component, hook and integration tests
npm run lint
npm run build     # production build in dist/
npm run preview   # serve the production build
```

### Environment variables

Copy `.env.example` to `.env` to override defaults.

| Variable | Default | Purpose |
|---|---|---|
| `VITE_RATES_URL` | `https://open.er-api.com/v6/latest/USD` | Exchange-rate API (base USD, response `{ rates: {...} }`) |

## Project structure

```
src/
  App.jsx              routes (public / protected / 404)
  MainApp.jsx          app shell: sidebar, header, tour, reset dialog
  context/             AppProvider (global state), useApp hook
  hooks/               useLocalStorage, useExchangeRates, useDebounce, useDialog
  components/          Sidebar, MoneyInput, TransactionList, Toast, modals, charts
  views/               one file per page
  lib/                 pure helpers (transactions query, chart setup)
  utils.js, state.js   finance maths, default state
```

## Deploying to Netlify

1. Push the repo to GitHub, then in Netlify choose **Add new site → Import an existing project** and pick the repo.
2. Build command `npm run build`, publish directory `dist` (both are set in `netlify.toml`).
3. Add `VITE_RATES_URL` under Site settings → Environment variables only if you want a different API.
4. `netlify.toml` redirects every path to `index.html`, so deep links like `/app/budget` work after a refresh.

## Notes and limits

- The login is a **demo**: accounts and passwords live only in this browser's `localStorage` (passwords are not hashed). Do not reuse a real password.
- Money figures are educational simulations, not financial advice.
- Charts use Chart.js; icons use lucide-react; styling uses Tailwind CSS v4.
