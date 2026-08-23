tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
          },
          colors: {
            // Green-and-black theme: green is the primary accent everywhere.
            brand: {
              50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
              400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
              800: '#065f46', 900: '#064e3b', 950: '#022c22',
            },
          },
          keyframes: {
            'fade-in': { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
            'pop-in': { '0%': { opacity: 0, transform: 'scale(0.9)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
            'slide-in': { '0%': { transform: 'translateX(120%)' }, '100%': { transform: 'translateX(0)' } },
            'shimmer': { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
          },
          animation: {
            'fade-in': 'fade-in 0.4s ease-out',
            'pop-in': 'pop-in 0.35s cubic-bezier(0.34,1.56,0.64,1)',
            'slide-in': 'slide-in 0.4s cubic-bezier(0.34,1.56,0.64,1)',
          },
        },
      },
    };

document.addEventListener('DOMContentLoaded', () => {
/* ============================================================
     WealthForge — Financial Literacy Simulator
     Vanilla JS · Chart.js · localStorage-backed state
     ============================================================ */

  const $ = (id) => document.getElementById(id);
  const fmtSigned = (n) => (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Render an inline teaching callout ("insight-box"). html may contain <b>/<em>.
  function setInsight(id, icon, html) {
    const el = $(id); if (!el) return;
    el.innerHTML = `<i data-lucide="${icon}"></i><div>${html}</div>`;
    lucide.createIcons();
  }

  // Generic labeled slider. `display` maps the numeric value → the shown string.
  function labeledRange(label, min, max, step, value, display, onInput) {
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <span class="font-semibold text-sm">${label}</span>
        <span class="rv font-bold text-sm text-brand-500"></span>
      </div>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" class="w-full" />`;
    const rv = div.querySelector('.rv');
    const input = div.querySelector('input');
    const sync = () => { rv.textContent = display(parseFloat(input.value)); };
    sync();
    input.addEventListener('input', () => { sync(); onInput(parseFloat(input.value)); });
    return div;
  }

  /* ============================================================
     CURRENCY — live FX conversion (all model values stay in USD)
     ============================================================ */
  const CURRENCIES = [
    { code: 'INR', symbol: '₹',   name: 'Indian Rupee',   locale: 'en-IN' },
    { code: 'USD', symbol: '$',   name: 'US Dollar',      locale: 'en-US' },
    { code: 'EUR', symbol: '€',   name: 'Euro',           locale: 'de-DE' },
    { code: 'GBP', symbol: '£',   name: 'British Pound',  locale: 'en-GB' },
    { code: 'JPY', symbol: '¥',   name: 'Japanese Yen',   locale: 'ja-JP' },
    { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', locale: 'en-CA' },
    { code: 'AUD', symbol: 'A$',  name: 'Australian Dollar', locale: 'en-AU' },
  ];
  const RATES_KEY = 'finsim_rates';
  const RATE_TTL = 60 * 60 * 1000;            // refetch at most once per hour
  const RATES_URL = 'https://open.er-api.com/v6/latest/USD'; // free, no key, USD base
  let rates = { USD: 1 };                      // code -> multiplier vs USD

  function curInfo() { return CURRENCIES.find(c => c.code === state.currency) || CURRENCIES[0]; }
  function rate() { return rates[state.currency] || 1; }
  function convert(usd) { return usd * rate(); }        // USD -> selected currency
  function toUSD(display) { return display / rate(); }  // selected currency -> USD
  // Format a USD amount in the selected currency (rounded, locale-aware).
  const fmt = (usd) => curInfo().symbol + Math.round(convert(usd)).toLocaleString(curInfo().locale);
  // Compact axis label, e.g. "$12k" — input is USD.
  const fmtK = (usd) => curInfo().symbol + (convert(usd) / 1000).toFixed(0) + 'k';
  // Rupee-native formatters for the Tax module. Tax figures are NOT run through
  // the USD→currency FX conversion: the slabs below are illustrative Indian
  // income-tax figures (Old Regime), so they're stored and shown directly in ₹.
  // en-IN gives lakh/crore digit grouping (e.g. ₹12,00,000).
  const fmtINR  = (v) => '₹' + Math.round(v).toLocaleString('en-IN');
  const fmtINRL = (v) => '₹' + (v / 100000).toFixed(0) + 'L'; // compact, in lakh

  function loadRatesCache() {
    try {
      const c = JSON.parse(localStorage.getItem(RATES_KEY));
      if (c && c.rates) { rates = c.rates; return c.ts || 0; }
    } catch (e) { /* ignore */ }
    return 0;
  }
  async function fetchRates(force = false) {
    const ts = loadRatesCache();
    const haveRates = Object.keys(rates).length > 1;
    if (!force && haveRates && (Date.now() - ts) < RATE_TTL) return; // cache still fresh
    try {
      const res = await fetch(RATES_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.rates || !data.rates.EUR) throw new Error('bad payload');
      rates = data.rates;
      localStorage.setItem(RATES_KEY, JSON.stringify({ rates, ts: Date.now() }));
      refreshAllCurrency();
    } catch (e) {
      if (Object.keys(rates).length > 1) {
        if (state.currency !== 'USD') toast('Using cached rates', 'Could not refresh exchange rates — showing last saved values.', 'warning');
      } else if (state.currency !== 'USD') {
        toast('Rates unavailable', 'Live exchange rates could not load. Values shown in USD.', 'warning');
      }
    }
  }

  // Re-render every currency-bearing surface after currency or rate change.
  function refreshAllCurrency() {
    buildBudgetInputs();
    buildDeductions();
    buildGrowInputs();
    buildGoalInputs();
    buildDebtInputs();
    refreshInvestUI();
    renderBudget();
    renderTax();
    renderGrow();
    renderGoal();
    renderDebt();
    renderDashboard();
    Object.values(charts).forEach(c => c && c.update('none'));
    lucide.createIcons();
  }

  /* -------------------- Asset definitions -------------------- */
  // Green-family palette varied by hue + lightness so series stay distinguishable.
  // Distinct, well-separated hues so each asset line is easy to tell apart on the
  // Performance chart (the brand green is reserved for the "Total Portfolio" line).
  const ASSETS = [
    { key: 'savings', name: 'High-Yield Savings', risk: 'Low',     color: '#3b82f6', meanMonthly: 0.0035, vol: 0.002 },
    { key: 'etf',     name: 'Mutual Funds / ETFs', risk: 'Moderate', color: '#eab308', meanMonthly: 0.008,  vol: 0.035 },
    { key: 'stocks',  name: 'Blue-Chip Stocks',   risk: 'High',     color: '#f97316', meanMonthly: 0.011,  vol: 0.07  },
    { key: 'crypto',  name: 'Volatile Crypto',    risk: 'Extreme',  color: '#a855f7', meanMonthly: 0.02,   vol: 0.22  },
  ];

  /* -------------------- Tax slabs (simplified — India, Old Regime, ₹) -------------------- */
  const BRACKETS = [
    { upTo: 250000,   rate: 0.00 },
    { upTo: 500000,   rate: 0.05 },
    { upTo: 1000000,  rate: 0.20 },
    { upTo: Infinity, rate: 0.30 },
  ];
  const DEDUCTIONS = [
    { key: 'std',    label: 'Standard Deduction', amount: 50000,  fixed: true, checked: true },
    { key: '80c',    label: '80C (PPF/ELSS/EPF)', amount: 150000 },
    { key: '80d',    label: '80D Health Premium', amount: 25000 },
    { key: 'nps',    label: '80CCD(1B) NPS',      amount: 50000 },
  ];

  /* -------------------- Budget field definitions -------------------- */
  const INCOME_FIELDS = [
    { key: 'salary',    label: 'Monthly Salary',   default: 4500 },
    { key: 'sideHustle', label: 'Side Hustle',     default: 600 },
  ];
  const EXPENSE_FIELDS = [
    { key: 'rent',       label: 'Rent / Mortgage', type: 'needs', default: 1500 },
    { key: 'groceries',  label: 'Groceries',       type: 'needs', default: 500 },
    { key: 'insurance',  label: 'Insurance',       type: 'needs', default: 250 },
    { key: 'utilities',  label: 'Utilities',       type: 'needs', default: 200 },
    { key: 'entertainment', label: 'Entertainment', type: 'wants', default: 400 },
    { key: 'dining',     label: 'Dining Out',      type: 'wants', default: 300 },
  ];

  /* -------------------- Default state -------------------- */
  function defaultState() {
    const alloc = {}; ASSETS.forEach(a => alloc[a.key] = 0);
    const income = {}; INCOME_FIELDS.forEach(f => income[f.key] = f.default);
    const expenses = {}; EXPENSE_FIELDS.forEach(f => expenses[f.key] = f.default);
    const ded = {}; DEDUCTIONS.forEach(d => ded[d.key] = !!d.checked);
    return {
      theme: 'dark',
      currency: 'INR',
      invest: {
        startBudget: 10000,
        month: 0,
        alloc,                       // % allocation per asset
        values: null,                // $ value per asset (null = not deployed yet)
        history: [{ month: 0, total: 10000, byAsset: null }],
        started: false,
      },
      budget: { income, expenses },
      tax: { income: 1200000, deductions: ded },
      grow: {
        a: { principal: 1000, monthly: 300, rate: 7, years: 20 },
        b: { principal: 1000, monthly: 500, rate: 7, years: 20 },
        compare: false,
      },
      goal: { target: 50000, years: 5, current: 2000, rate: 6 },
      debt: { balance: 15000, apr: 19, payment: 400, extra: 100 },
      introDismissed: false,
      tourSeen: false,
    };
  }

  /* -------------------- Load / persist -------------------- */
  let state;
  try {
    const saved = JSON.parse(localStorage.getItem('finsim_state'));
    state = saved && saved.invest ? saved : defaultState();
    // migration guard: ensure keys exist
    const d = defaultState();
    state = Object.assign({}, d, state);
    state.invest = Object.assign({}, d.invest, state.invest);
    state.budget = Object.assign({}, d.budget, state.budget);
    state.tax = Object.assign({}, d.tax, state.tax);
    state.grow = Object.assign({}, d.grow, state.grow);
    state.grow.a = Object.assign({}, d.grow.a, state.grow.a);
    state.grow.b = Object.assign({}, d.grow.b, state.grow.b);
    state.goal = Object.assign({}, d.goal, state.goal);
    state.debt = Object.assign({}, d.debt, state.debt);
  } catch (e) { state = defaultState(); }

  function persist() { localStorage.setItem('finsim_state', JSON.stringify(state)); }

  /* ============================================================
     THEME
     ============================================================ */
  function applyTheme() {
    const dark = state.theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    $('themeIcon').setAttribute('data-lucide', dark ? 'moon' : 'sun');
    $('themeLabel').textContent = dark ? 'Dark Mode' : 'Light Mode';
    lucide.createIcons();
    refreshChartsTheme();
  }
  $('themeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    persist(); applyTheme();
  });

  /* ============================================================
     CURRENCY SELECTOR
     ============================================================ */
  function initCurrencyUI() {
    const sel = $('currencySelect');
    sel.innerHTML = CURRENCIES.map(c => `<option value="${c.code}">${c.symbol} ${c.code} · ${c.name}</option>`).join('');
    sel.value = state.currency;
    sel.addEventListener('change', () => {
      state.currency = sel.value;
      persist();
      refreshAllCurrency();
    });
  }

  /* ============================================================
     NAVIGATION
     ============================================================ */
  const nav = $('nav');
  nav.addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-link'); if (!btn) return;
    switchView(btn.dataset.view);
  });
  function switchView(view) {
    document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    $('view-' + view).classList.add('active');
    closeSidebar();
    if (view === 'dashboard') renderDashboard();
    if (view === 'grow') { renderGrow(); renderGoal(); }
    if (view === 'debt') renderDebt();
    if (view === 'budget') renderBudget();
    if (view === 'tax') renderTax();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // mobile sidebar
  function openSidebar() { $('sidebar').classList.remove('-translate-x-full'); $('overlay').classList.remove('hidden'); }
  function closeSidebar() { if (window.innerWidth < 1024) { $('sidebar').classList.add('-translate-x-full'); $('overlay').classList.add('hidden'); } }
  $('burger').addEventListener('click', openSidebar);
  $('overlay').addEventListener('click', closeSidebar);

  /* ============================================================
     TOASTS + EVENT MODAL
     ============================================================ */
  function toast(title, msg, type = 'info') {
    const colors = {
      success: 'from-emerald-500 to-emerald-600', info: 'from-brand-500 to-brand-600',
      warning: 'from-amber-500 to-amber-600', danger: 'from-red-500 to-red-600',
    };
    const icons = { success: 'check-circle', info: 'info', warning: 'alert-triangle', danger: 'alert-octagon' };
    const el = document.createElement('div');
    el.className = 'animate-slide-in rounded-2xl p-4 text-white shadow-xl bg-gradient-to-br ' + (colors[type] || colors.info) + ' flex items-start gap-3';
    el.innerHTML = `<i data-lucide="${icons[type] || 'info'}" class="w-5 h-5 mt-0.5 shrink-0"></i>
      <div class="flex-1 min-w-0"><div class="font-bold text-sm">${title}</div><div class="text-xs text-white/90 mt-0.5">${msg}</div></div>`;
    $('toasts').appendChild(el);
    lucide.createIcons();
    setTimeout(() => { el.style.transition = 'opacity .4s, transform .4s'; el.style.opacity = '0'; el.style.transform = 'translateX(120%)'; setTimeout(() => el.remove(), 400); }, 4200);
  }

  function showEvent(ev) {
    const bg = { danger: 'bg-red-100 dark:bg-red-950 text-red-500', success: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-500', warning: 'bg-amber-100 dark:bg-amber-950 text-amber-500' };
    $('eventIcon').className = 'w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 ' + (bg[ev.type] || bg.warning);
    $('eventIcon').innerHTML = `<i data-lucide="${ev.icon}" class="w-8 h-8"></i>`;
    $('eventTitle').textContent = ev.title;
    $('eventDesc').textContent = ev.desc;
    $('eventImpact').innerHTML = ev.impact;
    $('eventModal').classList.remove('hidden'); $('eventModal').classList.add('flex');
    lucide.createIcons();
  }
  $('eventClose').addEventListener('click', () => { $('eventModal').classList.add('hidden'); $('eventModal').classList.remove('flex'); });

  /* ============================================================
     CHART THEME HELPERS
     ============================================================ */
  const charts = {};
  function gridColor() { return state.theme === 'dark' ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.15)'; }
  function tickColor() { return state.theme === 'dark' ? '#94a3b8' : '#64748b'; }
  function refreshChartsTheme() {
    Object.values(charts).forEach(c => {
      if (!c) return;
      if (c.options.scales) {
        ['x', 'y'].forEach(ax => {
          if (c.options.scales[ax]) {
            if (c.options.scales[ax].grid) c.options.scales[ax].grid.color = gridColor();
            if (c.options.scales[ax].ticks) c.options.scales[ax].ticks.color = tickColor();
          }
        });
      }
      if (c.options.plugins && c.options.plugins.legend && c.options.plugins.legend.labels)
        c.options.plugins.legend.labels.color = tickColor();
      c.update('none');
    });
  }

  /* ============================================================
     MODULE A — INVESTMENT SIMULATOR
     ============================================================ */
  function totalAlloc() { return ASSETS.reduce((s, a) => s + (state.invest.alloc[a.key] || 0), 0); }

  function buildAllocSliders() {
    const wrap = $('allocSliders'); wrap.innerHTML = '';
    ASSETS.forEach(a => {
      const row = document.createElement('div');
      row.innerHTML = `
        <div class="flex items-center justify-between mb-2">
          <span class="flex items-center gap-2 font-semibold text-sm">
            <span class="w-3 h-3 rounded-full" style="background:${a.color}"></span> ${a.name}
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">${a.risk}</span>
          </span>
          <span class="font-bold text-sm" id="pct-${a.key}">${state.invest.alloc[a.key]}%</span>
        </div>
        <input type="range" min="0" max="100" step="5" value="${state.invest.alloc[a.key]}" data-asset="${a.key}" class="w-full alloc-slider" />`;
      wrap.appendChild(row);
    });
    wrap.querySelectorAll('.alloc-slider').forEach(sl => {
      sl.addEventListener('input', () => {
        const key = sl.dataset.asset;
        let val = parseInt(sl.value, 10);
        // cap so total stays <= 100
        const others = totalAlloc() - state.invest.alloc[key];
        if (others + val > 100) { val = 100 - others; sl.value = val; }
        state.invest.alloc[key] = val;
        $('pct-' + key).textContent = val + '%';
        updateAllocTotal();
        deployAllocation();
        persist();
      });
    });
    updateAllocTotal();
  }
  function updateAllocTotal() {
    const t = totalAlloc();
    const el = $('allocTotalPct'); el.textContent = t + '%';
    el.className = 'px-3 py-1 rounded-full ' + (t === 100
      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
      : t > 100 ? 'bg-red-100 dark:bg-red-950 text-red-500'
      : 'bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400');
  }

  // Deploy allocation into $ values, preserving gains proportionally when re-allocating
  function deployAllocation() {
    const inv = state.invest;
    const currentTotal = inv.values ? Object.values(inv.values).reduce((s, v) => s + v, 0) + cashLeft() : inv.startBudget;
    const base = inv.started ? currentTotal : inv.startBudget;
    inv.values = {};
    ASSETS.forEach(a => { inv.values[a.key] = base * (inv.alloc[a.key] / 100); });
    if (totalAlloc() > 0) inv.started = true;
    refreshInvestUI();
  }
  function cashLeft() {
    const inv = state.invest;
    if (!inv.values) return inv.startBudget;
    const invested = Object.values(inv.values).reduce((s, v) => s + v, 0);
    const total = investedPlusCashBase();
    return Math.max(0, total - invested);
  }
  // helper: reconstruct the "total pool" (invested + idle cash) baseline
  function investedPlusCashBase() {
    const inv = state.invest;
    if (!inv.history.length) return inv.startBudget;
    return inv.history[inv.history.length - 1].total;
  }

  // gaussian-ish random via sum of uniforms
  function randNorm() { return ((Math.random() + Math.random() + Math.random() + Math.random()) / 2 - 1); }

  const MACRO_EVENTS = [
    { title: 'Market Recession', desc: 'A broad economic downturn hits equities hard.', type: 'danger', icon: 'trending-down',
      apply: { stocks: -0.20, etf: -0.12, crypto: -0.25 }, impact: '<span class="text-red-500">Stocks −20% · ETFs −12% · Crypto −25%</span>' },
    { title: 'Tech Boom', desc: 'Innovation euphoria sends risk assets soaring.', type: 'success', icon: 'rocket',
      apply: { crypto: 0.50, stocks: 0.15, etf: 0.08 }, impact: '<span class="text-emerald-500">Crypto +50% · Stocks +15% · ETFs +8%</span>' },
    { title: 'Inflation Spike', desc: 'Central banks hike rates. Savings yields jump, growth cools.', type: 'warning', icon: 'flame',
      apply: { savings: 0.03, stocks: -0.06, etf: -0.04 }, impact: '<span class="text-amber-500">Savings +3% · Stocks −6% · ETFs −4%</span>' },
    { title: 'Crypto Crackdown', desc: 'New regulation triggers a sharp digital-asset selloff.', type: 'danger', icon: 'gavel',
      apply: { crypto: -0.35 }, impact: '<span class="text-red-500">Crypto −35%</span>' },
    { title: 'Bull Rally', desc: 'Strong earnings lift the whole market.', type: 'success', icon: 'party-popper',
      apply: { stocks: 0.12, etf: 0.09, crypto: 0.18 }, impact: '<span class="text-emerald-500">Stocks +12% · ETFs +9% · Crypto +18%</span>' },
    { title: 'Rate Cut', desc: 'The Fed eases policy — savings yields dip, equities cheer.', type: 'warning', icon: 'scissors',
      apply: { savings: -0.015, stocks: 0.05, etf: 0.04 }, impact: '<span class="text-amber-500">Savings −1.5% · Stocks +5% · ETFs +4%</span>' },
  ];

  // Advance one simulated month. Market events surface only in the news feed —
  // no blocking popups — so manual stepping and Auto-play both run smoothly.
  function stepMonth() {
    const inv = state.invest;
    if (!inv.values || totalAlloc() === 0) { toast('Allocate first', 'Distribute your capital before running the simulation.', 'warning'); return; }
    inv.month += 1;
    inv.started = true;

    // base drift + volatility per asset
    ASSETS.forEach(a => {
      const shock = a.meanMonthly + randNorm() * a.vol;
      inv.values[a.key] = Math.max(0, inv.values[a.key] * (1 + shock));
    });

    // ~28% chance of a macro event
    let ev = null;
    if (Math.random() < 0.28) {
      ev = MACRO_EVENTS[Math.floor(Math.random() * MACRO_EVENTS.length)];
      Object.entries(ev.apply).forEach(([k, mult]) => { if (inv.values[k] != null) inv.values[k] = Math.max(0, inv.values[k] * (1 + mult)); });
    }

    const total = Object.values(inv.values).reduce((s, v) => s + v, 0) + cashLeft();
    inv.history.push({ month: inv.month, total, byAsset: { ...inv.values } });
    if (inv.history.length > 121) inv.history.shift();

    persist();
    refreshInvestUI();

    // news feed entry
    const feed = $('newsFeed');
    if (feed.querySelector('.text-slate-400') && feed.children.length === 1) feed.innerHTML = '';
    const entry = document.createElement('div');
    const ret = ((total - inv.startBudget) / inv.startBudget) * 100;
    entry.className = 'flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60';
    entry.innerHTML = `<span class="font-medium">Month ${inv.month}${ev ? ' · <span class="font-bold">' + ev.title + '</span>' : ''}</span>
      <span class="font-bold ${ret >= 0 ? 'text-emerald-500' : 'text-red-500'}">${fmt(total)} (${fmtSigned(ret)})</span>`;
    feed.prepend(entry);

    // Market events are logged in the news feed above — no interrupting popup.
    refreshLiveViews();
  }

  let autoTimer = null;
  function toggleAuto() {
    if (autoTimer) {
      clearInterval(autoTimer); autoTimer = null;
      $('autoIcon').setAttribute('data-lucide', 'play'); $('autoLabel').textContent = 'Auto';
    } else {
      $('autoIcon').setAttribute('data-lucide', 'pause'); $('autoLabel').textContent = 'Pause';
      autoTimer = setInterval(() => {
        stepMonth();
        if (state.invest.month >= 120) toggleAuto();
      }, 900);
    }
    lucide.createIcons();
  }

  function resetInvest() {
    if (autoTimer) toggleAuto();
    const d = defaultState();
    state.invest = d.invest;
    persist(); buildAllocSliders(); refreshInvestUI();
    toast('Simulation reset', 'Your portfolio is back to $10,000.', 'info');
  }

  function refreshInvestUI() {
    const inv = state.invest;
    const invested = inv.values ? Object.values(inv.values).reduce((s, v) => s + v, 0) : 0;
    const total = (inv.history[inv.history.length - 1]?.total) || (invested + cashLeft()) || inv.startBudget;
    const ret = ((total - inv.startBudget) / inv.startBudget) * 100;

    $('invTotal').textContent = fmt(total);
    const rEl = $('invReturn');
    rEl.textContent = fmtSigned(ret);
    rEl.className = 'text-2xl font-extrabold mt-1 ' + (Math.abs(ret) < 0.05 ? 'text-slate-400' : ret >= 0 ? 'text-emerald-500' : 'text-red-500');
    $('invMonth').textContent = inv.month;
    // Unallocated cash = the portion of the current total not distributed to assets.
    const unalloc = total * (1 - totalAlloc() / 100);
    $('invCash').textContent = fmt(Math.max(0, unalloc));

    renderInvestInsight(total, ret);
    renderHoldings(total);
    updateInvestChart();
  }

  function renderInvestInsight(total, ret) {
    const inv = state.invest;
    const held = ASSETS.filter(a => inv.values && inv.values[a.key] > 1).length;
    const t = totalAlloc();
    if (t === 0) {
      setInsight('investInsight', 'lightbulb', `You have <b>${fmt(inv.startBudget)}</b> in cash. Drag the sliders to allocate it, then hit <b>Next Month</b> to see how markets treat your mix. Spreading across assets lowers your risk.`);
    } else if (held === 1) {
      setInsight('investInsight', 'alert-triangle', `All your money is in a single asset class. <b>Diversifying</b> across ${ASSETS.length} types would cushion you against any one of them crashing.`);
    } else if (inv.month === 0) {
      setInsight('investInsight', 'lightbulb', `Nicely diversified across <b>${held} asset classes</b>. Advance the months — higher-return assets like crypto also swing hardest, so watch the volatility.`);
    } else {
      const verb = ret >= 0 ? 'up' : 'down';
      setInsight('investInsight', 'trending-up', `Over <b>${inv.month} month${inv.month === 1 ? '' : 's'}</b> your portfolio is ${verb} <b>${fmtSigned(ret)}</b>. Short-term swings are normal — long horizons and diversification are what smooth the ride.`);
    }
  }

  function renderHoldings(total) {
    const inv = state.invest;
    const body = $('holdingsBody'); body.innerHTML = '';
    ASSETS.forEach(a => {
      const val = inv.values ? inv.values[a.key] : 0;
      // per-asset change vs its initial deployed value approximated from history
      let change = 0;
      if (inv.history.length > 1 && inv.history[1].byAsset && inv.history[1].byAsset[a.key] > 0) {
        const first = inv.history.find(h => h.byAsset && h.byAsset[a.key] > 0);
        if (first) change = ((val - first.byAsset[a.key]) / first.byAsset[a.key]) * 100;
      }
      const tr = document.createElement('tr');
      tr.className = 'border-b border-slate-100 dark:border-slate-800/60';
      tr.innerHTML = `
        <td class="py-3 font-semibold"><span class="inline-block w-2.5 h-2.5 rounded-full mr-2" style="background:${a.color}"></span>${a.name}</td>
        <td class="py-3 text-slate-400">${a.risk}</td>
        <td class="py-3 text-right font-bold">${fmt(val)}</td>
        <td class="py-3 text-right font-semibold ${change >= 0 ? 'text-emerald-500' : 'text-red-500'}">${val > 0 ? fmtSigned(change) : '—'}</td>`;
      body.appendChild(tr);
    });
  }

  function initInvestChart() {
    const ctx = $('invChart').getContext('2d');
    charts.invest = new Chart(ctx, {
      type: 'line',
      data: { labels: [], datasets: [
        { label: 'Total Portfolio', data: [], borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.12)', borderWidth: 3, fill: true, tension: 0.35, pointRadius: 0 },
        ...ASSETS.map(a => ({ label: a.name, data: [], borderColor: a.color, borderWidth: 1.5, fill: false, tension: 0.35, pointRadius: 0, hidden: true })),
      ]},
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: tickColor(), usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
          tooltip: { callbacks: { label: (c) => c.dataset.label + ': ' + fmt(c.parsed.y) } } },
        scales: {
          x: { grid: { color: gridColor() }, ticks: { color: tickColor(), maxTicksLimit: 12 } },
          y: { grid: { color: gridColor() }, ticks: { color: tickColor(), callback: (v) => fmtK(v) } },
        },
      },
    });
  }
  function updateInvestChart() {
    const c = charts.invest; if (!c) return;
    const h = state.invest.history;
    c.data.labels = h.map(p => 'M' + p.month);
    c.data.datasets[0].data = h.map(p => p.total);
    ASSETS.forEach((a, i) => {
      c.data.datasets[i + 1].data = h.map(p => p.byAsset ? p.byAsset[a.key] : null);
    });
    c.update('none');
  }

  $('simNext').addEventListener('click', stepMonth);
  $('simAuto').addEventListener('click', toggleAuto);
  $('simReset').addEventListener('click', resetInvest);

  /* ============================================================
     MODULE B — BUDGET PLANNER
     ============================================================ */
  function buildBudgetInputs() {
    const inc = $('incomeInputs'); inc.innerHTML = '';
    INCOME_FIELDS.forEach(f => inc.appendChild(moneyInput(f.key, f.label, state.budget.income[f.key], 'income')));
    const exp = $('expenseInputs'); exp.innerHTML = '';
    EXPENSE_FIELDS.forEach(f => {
      const tag = f.type === 'needs' ? 'Needs' : 'Wants';
      const tagColor = f.type === 'needs' ? 'text-brand-500' : 'text-amber-500';
      exp.appendChild(moneyInput(f.key, f.label, state.budget.expenses[f.key], 'expense', `<span class="text-[10px] font-bold ${tagColor} uppercase">${tag}</span>`));
    });
  }
  function moneyInput(key, label, value, group, badge = '') {
    // `value` is stored in USD; display it converted to the selected currency.
    const div = document.createElement('div');
    const sym = curInfo().symbol;
    const pad = sym.length > 1 ? 'pl-10' : 'pl-7';
    div.innerHTML = `
      <label class="flex items-center justify-between text-sm font-medium mb-1.5 text-slate-500 dark:text-slate-400">${label} ${badge}</label>
      <div class="relative">
        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">${sym}</span>
        <input type="number" min="0" step="50" value="${Math.round(convert(value))}" data-group="${group}" data-key="${key}"
          class="budget-input w-full ${pad} pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none font-semibold transition" />
      </div>`;
    div.querySelector('input').addEventListener('input', (e) => {
      const display = Math.max(0, parseFloat(e.target.value) || 0);
      const v = toUSD(display); // convert back to USD for storage
      if (group === 'income') state.budget.income[key] = v; else state.budget.expenses[key] = v;
      persist(); renderBudget(); refreshLiveViews();
    });
    return div;
  }

  function budgetTotals() {
    const income = Object.values(state.budget.income).reduce((s, v) => s + v, 0);
    let needs = 0, wants = 0;
    EXPENSE_FIELDS.forEach(f => { const v = state.budget.expenses[f.key] || 0; if (f.type === 'needs') needs += v; else wants += v; });
    const expenses = needs + wants;
    const savings = income - expenses;
    return { income, needs, wants, expenses, savings };
  }

  function initBudgetChart() {
    charts.budget = new Chart($('budgetDoughnut').getContext('2d'), {
      type: 'doughnut',
      data: { labels: ['Needs', 'Wants', 'Savings'], datasets: [{ data: [1, 1, 1], backgroundColor: ['#2dd4bf', '#a3e635', '#22c55e'], borderWidth: 0, hoverOffset: 8 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '68%',
        plugins: { legend: { position: 'bottom', labels: { color: tickColor(), usePointStyle: true, boxWidth: 8, padding: 14 } },
          tooltip: { callbacks: { label: (c) => c.label + ': ' + fmt(c.parsed) } } } },
    });
  }

  function initBudgetProjChart() {
    charts.budgetProj = new Chart($('budgetProjChart').getContext('2d'), {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Projected', data: [], backgroundColor: '#10b981', borderRadius: 6, maxBarThickness: 46 }] },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => fmt(c.parsed.y) } } },
        scales: { x: { grid: { display: false }, ticks: { color: tickColor() } },
          y: { grid: { color: gridColor() }, ticks: { color: tickColor(), callback: (v) => fmtK(v) } } } },
    });
  }

  function renderBudget() {
    const t = budgetTotals();
    $('bIncome').textContent = fmt(t.income);
    $('bExpense').textContent = fmt(t.expenses);
    const leftEl = $('bLeft');
    leftEl.textContent = fmt(t.savings);
    leftEl.className = 'font-bold ' + (t.savings >= 0 ? 'text-emerald-500' : 'text-red-500');

    if (charts.budget) {
      charts.budget.data.datasets[0].data = [t.needs, t.wants, Math.max(0, t.savings)];
      charts.budget.update('none');
    }

    // 50/30/20 analyzer
    const base = t.income || 1;
    const actual = { Needs: (t.needs / base) * 100, Wants: (t.wants / base) * 100, Savings: (Math.max(0, t.savings) / base) * 100 };
    const ideal = { Needs: 50, Wants: 30, Savings: 20 };
    const colors = { Needs: '#2dd4bf', Wants: '#a3e635', Savings: '#22c55e' };
    const wrap = $('ruleAnalyzer'); wrap.innerHTML = '';
    Object.keys(ideal).forEach(cat => {
      const a = actual[cat], id = ideal[cat];
      const diff = a - id;
      const status = Math.abs(diff) <= 5 ? 'On track' : diff > 0 ? `${diff.toFixed(0)}% over` : `${Math.abs(diff).toFixed(0)}% under`;
      const statusColor = Math.abs(diff) <= 5 ? 'text-emerald-500' : cat === 'Savings' ? (diff < 0 ? 'text-amber-500' : 'text-emerald-500') : (diff > 0 ? 'text-amber-500' : 'text-emerald-500');
      const row = document.createElement('div');
      row.innerHTML = `
        <div class="flex items-center justify-between text-sm mb-1.5">
          <span class="font-semibold">${cat} <span class="text-slate-400 font-normal">(ideal ${id}%)</span></span>
          <span class="font-bold ${statusColor}">${a.toFixed(0)}% · ${status}</span>
        </div>
        <div class="relative h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" style="width:${clamp(a, 0, 100)}%;background:${colors[cat]}"></div>
          <div class="absolute top-0 h-full w-0.5 bg-slate-900 dark:bg-white opacity-60" style="left:${id}%"></div>
        </div>`;
      wrap.appendChild(row);
    });

    // teaching insight
    const rate = t.income > 0 ? (t.savings / t.income) * 100 : 0;
    if (t.income === 0) {
      setInsight('budgetInsight', 'lightbulb', `Enter your income and expenses to see how your money splits against the <b>50/30/20 rule</b>: 50% needs, 30% wants, 20% savings.`);
    } else if (t.savings < 0) {
      setInsight('budgetInsight', 'alert-triangle', `You're spending <b>${fmt(-t.savings)}/mo more than you earn</b>. Trim "wants" first — they're the easiest to cut without hurting essentials.`);
    } else if (rate < 20) {
      setInsight('budgetInsight', 'lightbulb', `You're saving <b>${rate.toFixed(0)}%</b> of income. Nudging toward the <b>20% target</b> — even 1% at a time — dramatically speeds up your goals thanks to compounding.`);
    } else {
      setInsight('budgetInsight', 'check-circle', `Excellent — you're saving <b>${rate.toFixed(0)}%</b>, at or above the 20% target. Put that surplus to work in the <b>Growth Lab</b> or Investment Sim.`);
    }

    renderBudgetProjection(t);
  }

  // Project the current monthly surplus forward, invested at 7%/yr, monthly compounding.
  function renderBudgetProjection(t) {
    const monthly = Math.max(0, t.savings);
    const r = 0.07 / 12;
    const years = [0, 5, 10, 20, 30];
    const data = years.map(y => {
      const n = y * 12;
      if (monthly === 0 || n === 0) return monthly * n;
      return monthly * ((Math.pow(1 + r, n) - 1) / r);
    });
    if (charts.budgetProj) {
      charts.budgetProj.data.labels = years.map(y => y + 'y');
      charts.budgetProj.data.datasets[0].data = data;
      charts.budgetProj.update('none');
    }
    const note = $('budgetProjNote');
    if (note) {
      if (monthly === 0) note.innerHTML = `With no monthly surplus there's nothing to invest yet. Free up some cash flow above to see this grow.`;
      else note.innerHTML = `Investing your <b>${fmt(monthly)}/mo</b> surplus at 7% could grow to <b>${fmt(data[3])}</b> in 20 years — of which <b>${fmt(monthly * 240)}</b> is your own contributions.`;
    }
  }

  /* ============================================================
     MODULE C — TAX CALCULATOR
     ============================================================ */
  function buildDeductions() {
    const wrap = $('deductions'); wrap.innerHTML = '';
    DEDUCTIONS.forEach(d => {
      const on = state.tax.deductions[d.key];
      const el = document.createElement('label');
      el.className = 'flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition select-none ' +
        (on ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300');
      el.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-semibold text-sm">${d.label}</span>
          <input type="checkbox" data-ded="${d.key}" ${on ? 'checked' : ''} ${d.fixed ? 'disabled' : ''} class="w-4 h-4 accent-brand-500 ${d.fixed ? 'opacity-70' : ''}" />
        </div>
        <span class="text-xs text-slate-400">−${fmtINR(d.amount)}${d.fixed ? ' · always applied' : ''}</span>`;
      el.querySelector('input').addEventListener('change', (e) => {
        state.tax.deductions[d.key] = e.target.checked; persist(); buildDeductions(); renderTax(); refreshLiveViews();
      });
      wrap.appendChild(el);
    });
  }

  function computeTax(gross) {
    const totalDed = DEDUCTIONS.reduce((s, d) => s + (state.tax.deductions[d.key] ? d.amount : 0), 0);
    const taxable = Math.max(0, gross - totalDed);
    let tax = 0, prev = 0, marginal = 0;
    const perBracket = [];
    for (const b of BRACKETS) {
      if (taxable > prev) {
        const inThis = Math.min(taxable, b.upTo) - prev;
        const t = inThis * b.rate;
        tax += t; marginal = b.rate;
        perBracket.push({ rate: b.rate, amount: inThis, tax: t, from: prev, to: Math.min(taxable, b.upTo) });
        prev = b.upTo;
      } else break;
    }
    const effective = gross > 0 ? (tax / gross) * 100 : 0;
    return { totalDed, taxable, tax, marginal, effective, perBracket, net: gross - tax };
  }

  function initTaxChart() {
    charts.tax = new Chart($('taxDoughnut').getContext('2d'), {
      type: 'doughnut',
      data: { labels: ['Take-Home', 'Tax', 'Deductions'], datasets: [{ data: [1, 1, 1], backgroundColor: ['#22c55e', '#ef4444', '#a3e635'], borderWidth: 0, hoverOffset: 8 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '68%',
        plugins: { legend: { position: 'bottom', labels: { color: tickColor(), usePointStyle: true, boxWidth: 8, padding: 14 } },
          tooltip: { callbacks: { label: (c) => c.label + ': ' + fmtINR(c.parsed) } } } },
    });
  }

  function renderTax() {
    const gross = state.tax.income;
    $('taxIncome').value = gross;
    $('taxIncomeLabel').textContent = fmtINR(gross);
    const r = computeTax(gross);
    $('taxTaxable').textContent = fmtINR(r.taxable);
    $('taxTotal').textContent = fmtINR(r.tax);
    $('taxNet').textContent = fmtINR(r.net);
    $('taxDeducted').textContent = fmtINR(r.totalDed);
    $('taxMarginal').textContent = (r.marginal * 100).toFixed(0) + '%';
    $('taxEffective').textContent = r.effective.toFixed(1) + '%';

    // income slider tick labels (₹, in lakh — see fmtINR note)
    $('taxTickMin').textContent = fmtINRL(0);
    $('taxTickMid').textContent = fmtINRL(2500000);
    $('taxTickMax').textContent = fmtINRL(5000000);

    // teaching insight
    if (r.tax === 0) {
      setInsight('taxInsight', 'info', `After <b>${fmtINR(r.totalDed)}</b> in deductions your taxable income is <b>${fmtINR(r.taxable)}</b> — you owe no income tax.`);
    } else {
      setInsight('taxInsight', 'lightbulb', `Your <b>marginal rate</b> is ${(r.marginal * 100).toFixed(0)}% (the tax on your <em>next</em> rupee), but your <b>effective rate</b> is only ${r.effective.toFixed(1)}% — because progressive slabs tax each slice of income separately, not all of it at the top rate.`);
    }

    // bracket bars
    const wrap = $('bracketBars'); wrap.innerHTML = '';
    const bracketColors = ['#4ade80', '#22c55e', '#16a34a', '#a3e635', '#eab308', '#f97316', '#ef4444'];
    const maxAmt = Math.max(...r.perBracket.map(b => b.amount), 1);
    if (r.perBracket.length === 0) {
      wrap.innerHTML = `<p class="text-slate-400 text-sm">No taxable income after deductions — you owe ${fmtINR(0)}.</p>`;
    }
    r.perBracket.forEach((b, i) => {
      const row = document.createElement('div');
      row.innerHTML = `
        <div class="flex items-center justify-between text-xs mb-1">
          <span class="font-semibold">${(b.rate * 100).toFixed(0)}% slab <span class="text-slate-400 font-normal">(${fmtINR(b.from)}–${b.to === Infinity ? '∞' : fmtINR(b.to)})</span></span>
          <span class="text-slate-400">taxed ${fmtINR(b.amount)} → <span class="text-red-500 font-semibold">${fmtINR(b.tax)}</span></span>
        </div>
        <div class="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div class="h-full rounded-full transition-all duration-500" style="width:${(b.amount / maxAmt) * 100}%;background:${bracketColors[i]}"></div>
        </div>`;
      wrap.appendChild(row);
    });

    if (charts.tax) {
      charts.tax.data.datasets[0].data = [r.net, r.tax, r.totalDed];
      charts.tax.update('none');
    }
  }
  $('taxIncome').addEventListener('input', (e) => { state.tax.income = parseInt(e.target.value, 10); persist(); renderTax(); refreshLiveViews(); });

  /* ============================================================
     MODULE — GROWTH LAB (compound interest, what-if, goals)
     ============================================================ */
  // Monthly-compounded projection with regular contributions.
  function projectGrowth(s) {
    const r = s.rate / 100 / 12;
    const months = Math.round(s.years * 12);
    let bal = s.principal, contributed = s.principal;
    const series = [{ year: 0, bal, contrib: contributed }];
    for (let m = 1; m <= months; m++) {
      bal = bal * (1 + r) + s.monthly;
      contributed += s.monthly;
      if (m % 12 === 0) series.push({ year: m / 12, bal, contrib: contributed });
    }
    return { final: bal, contributed, interest: Math.max(0, bal - contributed), series };
  }

  function buildGrowScenario(containerId, key) {
    const wrap = $(containerId); wrap.innerHTML = '';
    const s = state.grow[key];
    wrap.appendChild(labeledRange('Starting amount', 0, 50000, 500, s.principal, (v) => fmt(v), (v) => { s.principal = v; persist(); renderGrow(); }));
    wrap.appendChild(labeledRange('Monthly contribution', 0, 3000, 50, s.monthly, (v) => fmt(v), (v) => { s.monthly = v; persist(); renderGrow(); }));
    wrap.appendChild(labeledRange('Annual return', 0, 15, 0.5, s.rate, (v) => v.toFixed(1) + '%', (v) => { s.rate = v; persist(); renderGrow(); }));
    wrap.appendChild(labeledRange('Time horizon', 1, 40, 1, s.years, (v) => v + ' yr', (v) => { s.years = v; persist(); renderGrow(); }));
  }
  function buildGrowInputs() { buildGrowScenario('growInputsA', 'a'); buildGrowScenario('growInputsB', 'b'); }

  function initGrowChart() {
    charts.grow = new Chart($('growChart').getContext('2d'), {
      type: 'line',
      data: { labels: [], datasets: [
        { label: 'Total (A)', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.18)', borderWidth: 3, fill: true, tension: 0.3, pointRadius: 0 },
        { label: 'Contributions (A)', data: [], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.22)', borderWidth: 2, fill: true, tension: 0.3, pointRadius: 0 },
        { label: 'Total (B)', data: [], borderColor: '#f59e0b', backgroundColor: 'transparent', borderWidth: 2.5, borderDash: [6, 4], fill: false, tension: 0.3, pointRadius: 0, hidden: true },
      ]},
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: tickColor(), usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
          tooltip: { callbacks: { label: (c) => c.dataset.label + ': ' + fmt(c.parsed.y) } } },
        scales: { x: { grid: { color: gridColor() }, ticks: { color: tickColor() } },
          y: { grid: { color: gridColor() }, ticks: { color: tickColor(), callback: (v) => fmtK(v) } } },
      },
    });
  }

  function renderGrow() {
    const a = projectGrowth(state.grow.a);
    $('growFinal').textContent = fmt(a.final);
    $('growContrib').textContent = fmt(a.contributed);
    $('growInterest').textContent = fmt(a.interest);
    $('growMultiple').textContent = (a.contributed > 0 ? (a.final / a.contributed).toFixed(2) : '0') + '×';

    const compare = state.grow.compare;
    $('growPanelB').classList.toggle('hidden', !compare);
    $('growCompare').checked = compare;

    const c = charts.grow;
    if (c) {
      let labels = a.series.map(p => 'Yr ' + p.year);
      c.data.datasets[0].data = a.series.map(p => p.bal);
      c.data.datasets[1].data = a.series.map(p => p.contrib);
      if (compare) {
        const b = projectGrowth(state.grow.b);
        if (b.series.length > a.series.length) labels = b.series.map(p => 'Yr ' + p.year);
        c.data.datasets[2].data = b.series.map(p => p.bal);
        c.data.datasets[2].hidden = false;
      } else {
        c.data.datasets[2].hidden = true;
      }
      c.data.labels = labels;
      c.update('none');
    }

    const pctInterest = a.final > 0 ? (a.interest / a.final) * 100 : 0;
    if (compare) {
      const b = projectGrowth(state.grow.b);
      const diff = b.final - a.final;
      setInsight('growInsight', 'git-compare', `Scenario <b>${diff >= 0 ? 'B' : 'A'}</b> ends <b>${fmt(Math.abs(diff))}</b> ahead. Small tweaks to monthly savings, return rate, or years compound into large gaps over time.`);
    } else {
      setInsight('growInsight', 'lightbulb', `After ${state.grow.a.years} years, <b>${pctInterest.toFixed(0)}%</b> of your balance is growth you never deposited — that's compound interest at work. Starting earlier usually beats saving more later.`);
    }
  }

  function renderGoal() {
    const g = state.goal;
    const r = g.rate / 100 / 12;
    const n = Math.round(g.years * 12);
    const factor = Math.pow(1 + r, n);
    const fvCurrent = g.current * factor;
    const remaining = g.target - fvCurrent;
    let pmt;
    if (remaining <= 0) pmt = 0;
    else if (r === 0) pmt = remaining / n;
    else pmt = remaining * r / (factor - 1);
    $('goalMonthly').textContent = fmt(Math.max(0, pmt));
    const note = $('goalNote');
    if (remaining <= 0) note.innerHTML = `Your current savings alone grow past this goal — you're on track. 🎉`;
    else note.innerHTML = `Your existing <b>${fmt(g.current)}</b> grows to <b>${fmt(fvCurrent)}</b> on its own; the monthly amount covers the rest to hit <b>${fmt(g.target)}</b>.`;
  }

  function buildGoalInputs() {
    const wrap = $('goalInputs'); wrap.innerHTML = '';
    const g = state.goal;
    wrap.appendChild(labeledRange('Goal amount', 1000, 500000, 1000, g.target, (v) => fmt(v), (v) => { g.target = v; persist(); renderGoal(); }));
    wrap.appendChild(labeledRange('Already saved', 0, 200000, 500, g.current, (v) => fmt(v), (v) => { g.current = v; persist(); renderGoal(); }));
    wrap.appendChild(labeledRange('Years to reach it', 1, 40, 1, g.years, (v) => v + ' yr', (v) => { g.years = v; persist(); renderGoal(); }));
    wrap.appendChild(labeledRange('Annual return', 0, 15, 0.5, g.rate, (v) => v.toFixed(1) + '%', (v) => { g.rate = v; persist(); renderGoal(); }));
  }

  $('growCompare').addEventListener('change', (e) => { state.grow.compare = e.target.checked; persist(); renderGrow(); });

  /* ============================================================
     MODULE — DEBT PAYOFF SIMULATOR
     ============================================================ */
  // Amortize a fixed monthly payment. series[m].bal is the balance after month m
  // (array index == month), so lookups by month are just series[m].
  function projectDebt(balance, apr, payment) {
    const r = apr / 100 / 12;
    let bal = balance, interest = 0, month = 0;
    const series = [{ month: 0, bal }];
    const cap = 1200; // 100-year backstop
    if (payment <= bal * r + 1e-6) return { feasible: false, months: Infinity, interest: Infinity, total: Infinity, series };
    while (bal > 0 && month < cap) {
      month++;
      const int = bal * r; interest += int;
      bal = Math.max(0, bal + int - payment);
      series.push({ month, bal });
    }
    return { feasible: true, months: month, interest, total: balance + interest, series };
  }

  function buildDebtInputs() {
    const wrap = $('debtInputs'); wrap.innerHTML = '';
    const d = state.debt;
    wrap.appendChild(labeledRange('Balance owed', 500, 100000, 500, d.balance, (v) => fmt(v), (v) => { d.balance = v; persist(); renderDebt(); }));
    wrap.appendChild(labeledRange('Interest rate (APR)', 0, 36, 0.5, d.apr, (v) => v.toFixed(1) + '%', (v) => { d.apr = v; persist(); renderDebt(); }));
    wrap.appendChild(labeledRange('Monthly payment', 25, 5000, 25, d.payment, (v) => fmt(v), (v) => { d.payment = v; persist(); renderDebt(); }));
    wrap.appendChild(labeledRange('Extra per month', 0, 2000, 25, d.extra, (v) => fmt(v), (v) => { d.extra = v; persist(); renderDebt(); }));
  }

  function initDebtChart() {
    charts.debt = new Chart($('debtChart').getContext('2d'), {
      type: 'line',
      data: { labels: [], datasets: [
        { label: 'Minimum payment', data: [], borderColor: '#ef4444', backgroundColor: 'transparent', borderWidth: 2.5, borderDash: [6, 4], fill: false, tension: 0.2, pointRadius: 0, spanGaps: true },
        { label: 'With extra', data: [], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.15)', borderWidth: 3, fill: true, tension: 0.2, pointRadius: 0 },
      ]},
      options: {
        responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { labels: { color: tickColor(), usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
          tooltip: { callbacks: { title: (items) => 'Month ' + items[0].label, label: (c) => c.parsed.y == null ? null : c.dataset.label + ': ' + fmt(c.parsed.y) } } },
        scales: { x: { grid: { color: gridColor() }, ticks: { color: tickColor(), maxTicksLimit: 12 } },
          y: { grid: { color: gridColor() }, ticks: { color: tickColor(), callback: (v) => fmtK(v) } } },
      },
    });
  }

  function renderDebt() {
    const d = state.debt;
    const base = projectDebt(d.balance, d.apr, d.payment);
    const fast = projectDebt(d.balance, d.apr, d.payment + d.extra);

    if (!fast.feasible) {
      $('debtMonths').textContent = 'Never';
      $('debtInterest').textContent = '∞';
      $('debtTotal').textContent = '∞';
      $('debtSaved').textContent = fmt(0);
      setInsight('debtInsight', 'alert-triangle', `At <b>${fmt(d.payment + d.extra)}/mo</b> your payment barely covers the <b>${d.apr.toFixed(1)}% APR</b> interest — the balance never falls. Raise the payment above the monthly interest to make progress.`);
      if (charts.debt) { charts.debt.data.labels = []; charts.debt.data.datasets[0].data = []; charts.debt.data.datasets[1].data = []; charts.debt.update('none'); }
      return;
    }

    const yrs = fast.months / 12;
    $('debtMonths').textContent = fast.months + ' mo' + (yrs >= 1 ? ` · ${yrs.toFixed(1)}y` : '');
    $('debtInterest').textContent = fmt(fast.interest);
    $('debtTotal').textContent = fmt(fast.total);
    const saved = base.feasible ? Math.max(0, base.interest - fast.interest) : 0;
    $('debtSaved').textContent = fmt(saved);

    if (d.extra > 0 && base.feasible) {
      const monthsSaved = base.months - fast.months;
      setInsight('debtInsight', 'zap', `Paying <b>${fmt(d.extra)}</b> extra each month clears this debt <b>${monthsSaved} month${monthsSaved === 1 ? '' : 's'} sooner</b> and saves <b>${fmt(saved)}</b> in interest — extra payments go straight to principal.`);
    } else {
      const ratio = d.balance > 0 ? (fast.interest / d.balance) * 100 : 0;
      setInsight('debtInsight', 'lightbulb', `At ${d.apr.toFixed(1)}% APR you'll pay <b>${fmt(fast.interest)}</b> in interest — about <b>${ratio.toFixed(0)}%</b> on top of what you borrowed. Add an "extra per month" to watch that shrink.`);
    }

    if (charts.debt) {
      const maxMonths = Math.max(base.feasible ? base.months : 0, fast.months);
      const pts = Math.max(1, Math.min(maxMonths, 80));
      const sample = [];
      for (let i = 0; i <= pts; i++) sample.push(Math.round((i / pts) * maxMonths));
      charts.debt.data.labels = sample;
      charts.debt.data.datasets[0].data = sample.map(m => base.feasible ? (m < base.series.length ? base.series[m].bal : 0) : null);
      charts.debt.data.datasets[1].data = sample.map(m => m < fast.series.length ? fast.series[m].bal : 0);
      charts.debt.update('none');
    }
  }

  /* ============================================================
     MODULE D — DASHBOARD & HEALTH SCORE
     ============================================================ */
  function computeHealthScore() {
    const bt = budgetTotals();
    const savingsRate = bt.income > 0 ? clamp((bt.savings / bt.income) * 100, -100, 100) : 0;

    // 1. Savings component (0-35): 20% savings = full marks
    const savingsScore = clamp((savingsRate / 20) * 35, 0, 35);

    // 2. Diversification (0-25): number of assets held + balance
    const held = ASSETS.filter(a => state.invest.values && state.invest.values[a.key] > 1).length;
    const divScore = (held / ASSETS.length) * 25;

    // 3. Budget balance vs 50/30/20 (0-20)
    const base = bt.income || 1;
    const actual = { n: (bt.needs / base) * 100, w: (bt.wants / base) * 100, s: (Math.max(0, bt.savings) / base) * 100 };
    const dev = Math.abs(actual.n - 50) + Math.abs(actual.w - 30) + Math.abs(actual.s - 20);
    const budgetScore = clamp(20 - (dev / 100) * 20, 0, 20);

    // 4. Portfolio growth (0-20)
    const total = (state.invest.history[state.invest.history.length - 1]?.total) || state.invest.startBudget;
    const growth = ((total - state.invest.startBudget) / state.invest.startBudget) * 100;
    const growthScore = clamp(10 + growth, 0, 20);

    const score = Math.round(savingsScore + divScore + budgetScore + growthScore);
    return { score, savingsRate, components: [
      { label: 'Savings Rate', val: savingsScore, max: 35, color: '#22c55e' },
      { label: 'Diversification', val: divScore, max: 25, color: '#2dd4bf' },
      { label: 'Budget Balance', val: budgetScore, max: 20, color: '#a3e635' },
      { label: 'Portfolio Growth', val: growthScore, max: 20, color: '#14b8a6' },
    ]};
  }

  function initHealthGauge() {
    charts.health = new Chart($('healthGauge').getContext('2d'), {
      type: 'doughnut',
      data: { datasets: [{ data: [0, 100], backgroundColor: ['#ffffff', 'rgba(255,255,255,0.18)'], borderWidth: 0, circumference: 360, cutout: '80%' }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } } },
    });
    charts.dashLine = new Chart($('dashLineChart').getContext('2d'), {
      type: 'line',
      data: { labels: [], datasets: [{ label: 'Portfolio', data: [], borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.12)', borderWidth: 3, fill: true, tension: 0.35, pointRadius: 0 }] },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => fmt(c.parsed.y) } } },
        scales: { x: { grid: { color: gridColor() }, ticks: { color: tickColor(), maxTicksLimit: 10 } },
          y: { grid: { color: gridColor() }, ticks: { color: tickColor(), callback: (v) => fmtK(v) } } } },
    });
  }

  function renderDashboard() {
    const hs = computeHealthScore();
    // gauge
    if (charts.health) {
      charts.health.data.datasets[0].data = [hs.score, 100 - hs.score];
      charts.health.update();
    }
    $('healthScoreNum').textContent = hs.score;
    const grade = hs.score >= 80 ? 'Excellent' : hs.score >= 60 ? 'Good' : hs.score >= 40 ? 'Fair' : 'Building';
    $('healthGrade').textContent = grade;
    const tips = { Excellent: 'Outstanding financial habits — keep it up!', Good: 'Solid footing. Push savings & diversification higher.', Fair: 'Decent start. Tighten your budget balance.', Building: 'Set a budget and start investing to grow your score.' };
    $('healthTip').textContent = tips[grade];

    // metric cards
    const total = (state.invest.history[state.invest.history.length - 1]?.total) || state.invest.startBudget;
    $('dashPortfolio').textContent = fmt(total);
    const growth = ((total - state.invest.startBudget) / state.invest.startBudget) * 100;
    const dEl = $('dashPortfolioDelta');
    if (state.invest.started && state.invest.month > 0) {
      dEl.textContent = fmtSigned(growth) + ' all-time';
      dEl.className = 'text-xs font-semibold mt-1 ' + (growth >= 0 ? 'text-emerald-500' : 'text-red-500');
    } else { dEl.textContent = 'Not started'; dEl.className = 'text-xs font-semibold mt-1 text-slate-400'; }

    $('dashSavingsRate').textContent = hs.savingsRate.toFixed(0) + '%';
    $('dashTaxRate').textContent = computeTax(state.tax.income).effective.toFixed(1) + '%';

    // Emergency fund: how many months of expenses the portfolio would cover.
    const bt = budgetTotals();
    const months = bt.expenses > 0 ? total / bt.expenses : 0;
    $('dashEmergency').textContent = months.toFixed(1) + ' mo';
    const eNote = $('dashEmergencyNote');
    if (bt.expenses === 0) { eNote.textContent = 'Add expenses in Budget'; eNote.className = 'text-xs font-semibold mt-1 text-slate-400'; }
    else if (months >= 6) { eNote.textContent = 'Fully covered ✓'; eNote.className = 'text-xs font-semibold mt-1 text-emerald-500'; }
    else if (months >= 3) { eNote.textContent = 'Solid · aim for 6'; eNote.className = 'text-xs font-semibold mt-1 text-brand-500'; }
    else { eNote.textContent = 'Target: 3–6 months'; eNote.className = 'text-xs font-semibold mt-1 text-amber-500'; }

    // breakdown
    const wrap = $('scoreBreakdown'); wrap.innerHTML = '';
    hs.components.forEach(c => {
      const pct = (c.val / c.max) * 100;
      const row = document.createElement('div');
      row.innerHTML = `
        <div class="flex justify-between text-sm mb-1.5"><span class="font-semibold">${c.label}</span><span class="text-slate-400 font-semibold">${c.val.toFixed(0)}/${c.max}</span></div>
        <div class="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div class="h-full rounded-full transition-all duration-500" style="width:${pct}%;background:${c.color}"></div></div>`;
      wrap.appendChild(row);
    });

    // line
    if (charts.dashLine) {
      const h = state.invest.history;
      charts.dashLine.data.labels = h.map(p => 'M' + p.month);
      charts.dashLine.data.datasets[0].data = h.map(p => p.total);
      charts.dashLine.update('none');
    }
  }

  // Shared post-edit hook: keep the dashboard in sync whenever budget/tax/invest data
  // changes (health score, metrics and charts derive from all three modules).
  function refreshLiveViews() {
    if ($('view-dashboard').classList.contains('active')) renderDashboard();
  }

  /* ============================================================
     INTRO BANNER + GUIDED TOUR
     ============================================================ */
  function applyIntro() { $('introBanner').classList.toggle('hidden', !!state.introDismissed); }
  $('introClose').addEventListener('click', () => { state.introDismissed = true; persist(); applyIntro(); });

  // Buttons outside the <nav> that jump to a view (e.g. the intro CTA).
  document.querySelectorAll('.nav-jump').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));

  const TOUR = [
    { icon: 'trending-up', title: 'Simulate investing', desc: 'In the Investment Sim, split a virtual $10,000 across savings, ETFs, stocks and crypto — then advance month by month and weather real market events.' },
    { icon: 'sprout', title: 'Watch money compound', desc: 'The Growth Lab shows how steady contributions snowball over decades. Compare two "what-if" scenarios side by side, or solve for a savings goal.' },
    { icon: 'wallet', title: 'Plan & budget', desc: 'Map income and expenses against the 50/30/20 rule, model debt payoff, and see how progressive tax brackets really work.' },
    { icon: 'heart-pulse', title: 'One score to rule them all', desc: 'Every decision feeds your Financial Health Score on the dashboard. Try things, break things — it all resets. Have fun learning!' },
  ];
  let tourStep = 0;
  function renderTourStep() {
    const s = TOUR[tourStep];
    $('tourStepBadge').textContent = `Step ${tourStep + 1} / ${TOUR.length}`;
    $('tourIcon').innerHTML = `<i data-lucide="${s.icon}" class="w-8 h-8"></i>`;
    $('tourTitle').textContent = s.title;
    $('tourDesc').textContent = s.desc;
    $('tourNext').textContent = tourStep === TOUR.length - 1 ? 'Start exploring' : 'Next';
    $('tourDots').innerHTML = TOUR.map((_, i) =>
      `<span class="w-2 h-2 rounded-full ${i === tourStep ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-700'}"></span>`).join('');
    lucide.createIcons();
  }
  function openTour() { tourStep = 0; renderTourStep(); $('tourModal').classList.remove('hidden'); $('tourModal').classList.add('flex'); }
  function closeTour() {
    $('tourModal').classList.add('hidden'); $('tourModal').classList.remove('flex');
    state.tourSeen = true; persist();
  }
  $('introTour').addEventListener('click', openTour);
  $('tourSkip').addEventListener('click', closeTour);
  $('tourNext').addEventListener('click', () => {
    if (tourStep < TOUR.length - 1) { tourStep++; renderTourStep(); }
    else closeTour();
  });

  /* ============================================================
     RESET ALL
     ============================================================ */
  $('resetBtn').addEventListener('click', () => {
    if (!confirm('Reset ALL progress? This clears your budget, investments, and taxes.')) return;
    if (autoTimer) toggleAuto();
    localStorage.removeItem('finsim_state');
    state = defaultState();
    persist();
    boot(true);
    toast('Progress reset', 'Everything is back to defaults.', 'info');
  });

  /* ============================================================
     BOOT
     ============================================================ */
  function boot(rebuild = false) {
    applyTheme();
    $('todayDate').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    if (!rebuild) {
      initInvestChart(); initBudgetChart(); initBudgetProjChart(); initTaxChart();
      initGrowChart(); initDebtChart(); initHealthGauge();
    }
    loadRatesCache(); // seed rates from cache so the first render is already converted
    initCurrencyUI();
    buildAllocSliders();
    buildBudgetInputs();
    buildDeductions();
    buildGrowInputs();
    buildGoalInputs();
    buildDebtInputs();

    refreshInvestUI();
    renderBudget();
    renderTax();
    renderGrow();
    renderGoal();
    renderDebt();
    renderDashboard();

    applyIntro();

    lucide.createIcons();
    fetchRates(); // async: refresh live FX rates (uses cache if fresh), then re-render

    if (!state.tourSeen && !rebuild) openTour(); // first-visit welcome
  }

  window.addEventListener('resize', () => { if (window.innerWidth >= 1024) { $('overlay').classList.add('hidden'); } });
  boot();
});
