# WealthForge – Step-by-Step Improvement Module (FEE-II 25CSE0203)

Front-end only. Every step stays inside the course handout. Each step ends with a **RECHECK** and a **GATE**.
Do not start step N+1 until step N's gate is green.

## How every step works

1. Do the **Tasks**.
2. Run the **Standard recheck** (below) plus the step's **Extra recheck**.
3. If anything fails: fix it inside the same step. Never carry a failure forward.
4. Commit with the given message, then tick the box in the progress table.

### Standard recheck (run after every step)

```powershell
npm run lint
npm run build
npm run dev
```

Manual smoke test in the browser (about 2 minutes):

- [ ] Landing page loads, guest login works
- [ ] All 6 views open (Dashboard, Invest, Budget, Tax, Grow, Debt) with no crash
- [ ] Browser console has no red errors
- [ ] Dark/light toggle and currency switch still work
- [ ] Reload keeps your data (localStorage)

## Progress

| # | Step | Handout lectures | CLO | Done |
|---|------|------------------|-----|------|
| 0 | Baseline and typo fix | 7–12 | 01 | [x] |
| 1 | Cleanup of duplication and unsafe code | 13–18 | 02 | [x] |
| 2 | Move CDN libraries to npm | 19–24 | 03 | [x] |
| 3 | React Router | 37–42 | 03 | [x] |
| 4 | Context and custom hooks | 31–36, 49–54 | 04 | [x] |
| 5 | Reusable forms, validation, accessibility | 55–66 | 04 | [x] |
| 6 | Budget CRUD with search, sort, pagination | 61–72 | 05 | [x] |
| 7 | API hook with loading, error, retry | 67–72 | 05 | [x] |
| 8 | Testing | 73–78 | 06 | [x] |
| 9 | Performance | 73–84 | 06 | [x] |
| 10 | Deployment, env vars, README (local parts done; push and Netlify deploy pending) | 79–84 | 06 | [ ] |
| 11 | Final audit and viva prep | 85–90 | 01–06 | [x] |

---

## Step 0 – Baseline and typo fix

**Goal:** a known-good starting point.

**Tasks**
1. `src/views/DebtView.jsx` line 28: change `...d.payment);tch` to `...d.payment);`.
2. `git stash` is not needed. Commit the fix on its own.
3. Create a branch: `git switch -c improve/step-0`. Use one branch per step or one branch with one commit per step.

**Extra recheck**
- `npm run build` passes (it fails before this fix).
- Debt view opens and the sliders or inputs change the payoff numbers.

**GATE:** build passes, Debt view works.
**Commit:** `fix: remove stray characters in DebtView`

---

## Step 1 – Cleanup of duplication and unsafe code

**Goal:** one source of truth, no unsafe HTML, no dead files.

**Tasks**
1. `MainApp.jsx`: delete the local `ASSETS`, `INCOME_FIELDS`, `EXPENSE_FIELDS`, `DEDUCTIONS`. Import them from `./utils`.
2. `BudgetView.jsx`: replace `dangerouslySetInnerHTML` with JSX. Build the insight text as JSX with `<b>` elements.
3. Search for the same pattern in other views: `grep -rn dangerouslySetInnerHTML src`.
4. `Toast.jsx`: change `animate-slide-up` to `animate-slide-in`, which is the name defined in the Tailwind config.
5. Move `.backup/` out of the repo, or delete it. Add it to `.gitignore` if you keep it.
6. `Landing.jsx` signup: label it a demo ("Demo account, stored only in this browser"). Do not claim real authentication.

**Extra recheck**
- `grep -rn "INCOME_FIELDS =" src` returns exactly one hit.
- `grep -rn dangerouslySetInnerHTML src` returns nothing.
- Budget insight banner still shows bold text in all 3 states: no income, overspending, under 20%, 20% or more.
- A toast appears and slides in (for example, trigger a reset or an invalid input).

**GATE:** standard recheck plus the greps above.
**Commit:** `refactor: single source of constants, remove innerHTML`

---

## Step 2 – Move CDN libraries to npm

**Goal:** a proper Vite workflow (handout: "React project setup with Vite").

**Tasks**
1. Install: `npm i chart.js lucide-react` and `npm i -D tailwindcss @tailwindcss/vite`.
2. `vite.config.js`: add the `@tailwindcss/vite` plugin.
3. `src/style.css`: add `@import "tailwindcss";`. Port the `tailwind.config` from `index.html` into CSS: `@custom-variant dark (&:where(.dark, .dark *));` and `@theme { --color-brand-500: #10b981; ... }`. Also port the keyframes and animations.
4. `BaseChart.jsx`: `import { Chart, registerables } from 'chart.js'; Chart.register(...registerables);` and replace `window.Chart` with `Chart`.
5. Replace every `<i data-lucide="x">` with the matching `lucide-react` component. Delete all `window.lucide.createIcons()` effects.
6. Delete the 3 CDN `<script>` tags and the inline `tailwind.config` from `index.html`. Keep the Inter font link.

**Extra recheck**
- `grep -rn "window.Chart\|window.lucide\|data-lucide" src` returns nothing.
- `index.html` has no `cdn.tailwindcss.com`, `jsdelivr` or `unpkg`.
- Disconnect from the internet, reload: the UI still renders (only the font and the exchange-rate fetch fail).
- Visually compare every view against before. Check colours, dark mode, animations, and every chart renders.

**GATE:** standard recheck plus the offline test. If styling is broken, fix it before moving on.
**Commit:** `build: replace CDN scripts with npm packages`

---

## Step 3 – React Router

**Goal:** a multi-page SPA with nested, protected and 404 routes.

**Tasks**
1. `npm i react-router-dom`.
2. `main.jsx`: wrap `<App />` in `<BrowserRouter>`.
3. Routes: `/` is Landing, `/app` is the layout with `<Outlet />`, and `/app/dashboard`, `/app/invest`, `/app/budget`, `/app/tax`, `/app/grow` and `/app/debt` are its children (nested routes). `*` is a `NotFound` page. `/app` redirects to `/app/dashboard`.
4. Add a `ProtectedRoute` that redirects to `/` when there is no `finsim_auth` user. Redirect `/` to `/app/dashboard` when logged in.
5. `Sidebar.jsx`: replace `onViewChange` with `<NavLink>`, which gives an active style for free. Remove `currentView` state from `MainApp`.
6. Optional dynamic route (satisfies "route params"): `/app/invest/:assetKey` showing one asset's detail.
7. Add `netlify.toml` with a redirect of `/*` to `/index.html`, so deep links work on deploy.

**Extra recheck**
- Typing `/app/budget` in the address bar opens Budget. The browser back and forward buttons work.
- Logged out, `/app/tax` redirects to `/`.
- `/nonsense` shows the 404 page with a link home.
- A refresh on `/app/debt` stays on Debt.
- The sidebar highlights the current page, and the mobile menu still closes on navigation.

**GATE:** standard recheck plus all 5 route checks.
**Commit:** `feat: add react-router with nested, protected and 404 routes`

---

## Step 4 – Context and custom hooks

**Goal:** remove prop drilling; show global vs local state and custom hooks.

**Tasks**
1. Create `src/context/AppContext.jsx`. Move `defaultState`, the merge/load logic, `updateState`, `handleReset`, and the theme class effect into an `AppProvider`.
2. Export `useApp()`, which returns `{ appState, updateState, rates, reset }`.
3. Create `src/hooks/useLocalStorage.js` and use it for `finsim_state`, `finsim_auth` and `finsim_rates`.
4. Create `src/hooks/useExchangeRates.js`, moving the fetch and 1-hour cache out of `MainApp`. Do the error and retry states in step 7.
5. Update every view to call `useApp()` instead of taking `appState, rates, updateState` as props.
6. Local UI state (open modal, sidebar open) stays in components. Write one comment line in `AppContext` saying why, as you will be asked in the viva.

**Extra recheck**
- `grep -rn "appState={" src` returns nothing.
- Change a value in Budget, switch view, switch back: the value persists. Reload: it still persists.
- Reset still clears everything.
- React DevTools shows `AppProvider` at the top of the tree.

**GATE:** standard recheck plus the persistence test.
**Commit:** `refactor: AppContext and custom hooks replace prop drilling`

---

## Step 5 – Reusable forms, validation, accessibility

**Goal:** reusable input components, validation strategy, WCAG basics.

**Tasks**
1. Create `src/components/MoneyInput.jsx` with props `label, value, onChange, min, max, error`. Use `useId()` and link `<label htmlFor>` to the input.
2. Replace the copy-pasted inputs in Budget, Tax, Debt and Grow with it. Show an inline error under the field for invalid values (negative, empty, above max).
3. `Landing.jsx` form: add per-field errors (name, email, password), `aria-invalid` and `aria-describedby`. Keep the existing rules (valid email, 6+ character password).
4. `ConfirmModal`, `TourModal` and the Landing modal: add `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, close on Esc, and move focus into the modal on open and back on close.
5. `Toast`: add `role="status"` and `aria-live="polite"`.
6. Use semantic tags: `<nav>`, `<main>`, `<header>`, `<aside>`. Check the heading order (one `h1` per view).

**Extra recheck**
- Tab through a whole view with the keyboard only: everything is reachable and the focus ring is visible.
- Click a field's label: the input gets focus.
- Enter `-5` or blank in a money field: an error shows and state is not corrupted.
- Run Lighthouse accessibility on the Landing page and one view. Target 90 or more and note the scores.

**GATE:** standard recheck plus keyboard-only run plus Lighthouse 90+.
**Commit:** `feat: reusable MoneyInput, validation, a11y`

---

## Step 6 – Budget CRUD with search, filter, sort, pagination

**Goal:** the CRUD workflow and list patterns from lectures 61–72. This also becomes your "tested dashboard component".

**Tasks**
1. Add `transactions: []` to `defaultState` (`{ id, date, label, category, amount, type }`) and merge it in the loader so old saved data does not break.
2. New component `TransactionList`: add, edit, delete (use `ConfirmModal` for delete).
3. Controls: search box (debounced with a `useDebounce` hook, 300 ms), category filter dropdown, sort by date or amount, pagination (10 per page).
4. Show an empty state and a "no results" state.
5. Optionally let the transaction totals feed the Budget numbers or the Dashboard.

**Extra recheck**
- Create, edit and delete one transaction each. Reload: data persists.
- Add 25 items: there are 3 pages, and the sort and filter work with pagination.
- Search while typing quickly: the list updates once after you pause.
- Load a profile saved before this step (use your existing `finsim_state`): the app still loads.

**GATE:** standard recheck plus full CRUD run plus old-data-loads check.
**Commit:** `feat: transactions CRUD with search, filter, sort, pagination`

---

## Step 7 – API hook with loading, error, retry

**Goal:** async state handling for the REST API (the only network call is the exchange rates).

**Tasks**
1. In `useExchangeRates`, return `{ rates, status, error, retry, updatedAt }` where status is `loading`, `success` or `error`.
2. Retry automatically up to 2 times with a short delay, then show the error. Use `AbortController` so an unmounted component cancels the request.
3. Show a small "Rates updated 5 min ago" or "Using offline rates – Retry" line in the Sidebar.
4. On failure fall back to the last cached rates, then to USD only, and show a toast.
5. Move the URL to `import.meta.env.VITE_RATES_URL` with the current URL as the default, and add `.env.example`.
6. Optional third-party API: a second free API (for example a public stock or crypto price) in Invest, using the same hook pattern.

**Extra recheck**
- DevTools, Network, set to Offline, clear `finsim_rates` and reload: app works in USD, shows the error line and Retry works once you go online.
- Online: rates load and the cache is reused on the next reload (no new request within 1 hour).
- Navigate away while loading: no console warning about state updates.

**GATE:** standard recheck plus offline and online tests.
**Commit:** `feat: exchange-rate hook with loading, error and retry`

---

## Step 8 – Testing

**Goal:** unit, integration and UI tests (Jest-style API with Vitest, which is the Vite-native runner and uses the same syntax).

**Tasks**
1. `npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event`.
2. `vite.config.js`: add `test: { environment: 'jsdom', setupFiles: './src/test/setup.js', globals: true }`. Add the script `"test": "vitest run"`.
3. **Unit tests** (`utils.test.js`): `computeTax` (0 tax at 2.5L, bracket edges, deductions), `budgetTotals`, `computeHealthScore` bounds (0 to 100), `formatCurrency`, `clamp`.
4. **Component tests**: `MoneyInput` (error shows), `ConfirmModal` (confirm and cancel callbacks), `Toast` (message appears).
5. **Integration test**: render `TransactionList` inside `AppProvider`, add a transaction, search for it, delete it.
6. **Hook test**: `useExchangeRates` with a mocked `fetch` for success, failure and retry.

**Extra recheck**
- `npm test` is green.
- Break one function on purpose (for example change a bracket rate), see its test fail, then revert.
- Aim for at least 15 meaningful tests, and note the count for the viva.

**GATE:** standard recheck plus `npm test` green plus the break-and-revert check.
**Commit:** `test: unit, component and integration tests`

---

## Step 9 – Performance

**Goal:** memoization, lazy loading and re-render understanding.

**Tasks**
1. Wrap the chart data and options in `useMemo` in each view. Wrap handlers passed to children in `useCallback`.
2. `React.memo` for `BaseChart`, `MoneyInput` and list rows.
3. Keep the lazy views from `MainApp`. Also lazy-load the Landing page and the route components in the router.
4. Use the React DevTools Profiler on typing in a Budget field: note which components re-render and how many you removed.
5. Run `npm run build` and note the chunk sizes before and after.

**Extra recheck**
- Run the Profiler before and after, and keep screenshots for the viva.
- Run Lighthouse performance and record the score.
- All tests from step 8 still pass.

**GATE:** standard recheck plus `npm test` plus before/after numbers written down.
**Commit:** `perf: memoize charts and handlers, lazy-load routes`

---

## Step 10 – Deployment, env vars, README

**Goal:** a production build live on Netlify.

**Tasks**
1. Check `.gitignore` covers `node_modules`, `dist`, `.env*` except `.env.example`.
2. Rewrite `README.md`: what the app does, screenshots, features mapped to handout topics, setup (`npm i`, `npm run dev`, `npm test`, `npm run build`), env vars, live link.
3. Push to GitHub (the final evaluation needs a Git submission).
4. Import the repo in Netlify, set `VITE_RATES_URL` if you use it, deploy.
5. Confirm `netlify.toml` (SPA rewrite from step 3) is in the repo.

**Extra recheck**
- Open the live URL in a private window: landing, guest login, all views.
- Deep link and refresh on `/app/budget` on the live site (no 404 from Netlify).
- Live site console has no errors. Run Lighthouse on the live URL.
- A fresh clone works: `git clone`, `npm i`, `npm run build`, `npm test`.

**GATE:** live site passes all checks and the fresh clone builds.
**Commit:** `docs: README, deployment config`

---

## Step 11 – Final audit and viva prep

**Goal:** be able to defend every choice.

**Tasks**
1. Walk through the **Handout coverage checklist** below and fix any gaps.
2. Search for leftovers: `grep -rn "console.log\|TODO\|FIXME" src`.
3. Prepare a 6 to 8 slide PPT: problem, features, architecture diagram (Router, Context, hooks, views), state flow, tests, deployment, learnings.
4. Prepare answers: why Context and not Redux, why Vitest instead of Jest, how the protected route works, what `useMemo` saved, why localStorage and what its limits are (plain-text demo login).
5. Final tag: `git tag v1.0`.

### Handout coverage checklist

| Handout topic | Where it lives | Checked |
|---|---|---|
| HTML5 semantics, accessibility | Step 5 | [x] |
| Responsive, mobile-first layout | Existing UI, re-checked in the standard smoke test at 375px width | [x] |
| ES6+, modules, async/await, fetch, storage, JSON | Steps 1, 4, 7 | [x] |
| Components, props, state, lists, conditional rendering | All views | [x] |
| useState, useEffect, useRef | Existing code | [x] |
| useMemo, useCallback, custom hooks | Steps 4, 7, 9 | [x] |
| React Router: nested, dynamic, protected, 404 | Step 3 | [x] |
| Context API, global vs local state | Step 4 | [x] |
| Forms, validation, reusable inputs | Step 5 | [x] |
| Modal, toast, search, filter, sort | Steps 5, 6 | [x] |
| REST API, loading, retry, error, debounce, pagination, CRUD | Steps 6, 7 | [x] |
| Testing (unit, integration, UI) | Step 8 | [x] |
| Memoization, lazy loading, code splitting | Step 9 | [x] |
| Build, env vars, Netlify deployment | Step 10 | [x] |
| Git/GitHub | One commit per step | [x] |

**Final recheck:** run the Standard recheck, `npm test`, and the live site one more time.
**GATE:** every row above is ticked.

---

## Out of scope (do not add)

Next.js or SSR, TypeScript, PWA and service workers, React Server Components, any backend or database. These are beyond-syllabus items in the handout, and the app must stay front-end only.

## Rollback rule

If a step breaks something you cannot fix in about 30 minutes, run `git reset --hard HEAD` to return to the last green commit. Then redo the step in smaller pieces.
