import React, { useState, useEffect, useRef } from 'react';
import Icon from './components/Icon';
import useDialog from './hooks/useDialog';

const Landing = ({ onLogin }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  // Intersection Observer for scroll reveal
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          e.target.style.animationDelay = `${(i % 3) * 80}ms`;
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    
  });

  // Canvas Graph Background
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    let W, H, dpr;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = c.width = Math.floor(window.innerWidth * dpr);
      H = c.height = Math.floor(window.innerHeight * dpr);
    }
    resize();
    window.addEventListener('resize', resize);

    let N = 90;
    function seed() {
      let p = [], v = 0.5;
      for (let i = 0; i < N; i++) { v += (Math.random() - 0.5) * 0.06; v = Math.max(0.14, Math.min(0.86, v)); p.push(v); }
      return p;
    }
    let lines = [
      { color: '52,211,153', a: 0.85, pts: seed() },
      { color: '16,185,129', a: 0.55, pts: seed() }
    ];

    let M = 28, cv = 0.5;
    function mkCandle() {
      let o = cv;
      cv += (Math.random() - 0.5) * 0.14; cv = Math.max(0.2, Math.min(0.8, cv));
      let close = cv;
      return { o: o, close: close, hi: Math.max(o, close) + Math.random() * 0.07, lo: Math.min(o, close) - Math.random() * 0.07 };
    }
    let candles = [];
    for (let i = 0; i < M; i++) candles.push(mkCandle());

    let acc = 0, last = 0, STEP = 380;
    let animationId;

    function draw(prog) {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(148,163,184,0.06)';
      ctx.lineWidth = 1 * dpr;
      for (let r = 0; r <= 8; r++) { let y = H * r / 8; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (let cix = 0; cix <= 12; cix++) { let x = W * cix / 12; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }

      let dxC = W / (M - 3), cw = dxC * 0.5;
      let yBot = H * 0.92, yTop = H * 0.5;
      let mapC = function (v) { return yBot - v * (yBot - yTop); };
      ctx.globalAlpha = 0.45;
      candles.forEach(function (cd, k) {
        let cx = (k - 1) * dxC - dxC * prog;
        let up = cd.close >= cd.o;
        let col = up ? '16,185,129' : '244,63,94';
        ctx.strokeStyle = 'rgba(' + col + ',0.8)';
        ctx.fillStyle = 'rgba(' + col + ',0.6)';
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath(); ctx.moveTo(cx, mapC(cd.hi)); ctx.lineTo(cx, mapC(cd.lo)); ctx.stroke();
        let yo = mapC(cd.o), yc = mapC(cd.close);
        ctx.fillRect(cx - cw / 2, Math.min(yo, yc), cw, Math.max(2 * dpr, Math.abs(yc - yo)));
      });
      ctx.globalAlpha = 1;

      let dxL = W / (N - 3);
      let base = H * 0.64;
      let mapL = function (v) { return base - v * (H * 0.52); };
      lines.forEach(function (l) {
        let grad = ctx.createLinearGradient(0, 0, 0, base);
        grad.addColorStop(0, 'rgba(' + l.color + ',' + (0.18 * l.a) + ')');
        grad.addColorStop(1, 'rgba(' + l.color + ',0)');
        ctx.beginPath();
        l.pts.forEach(function (v, k) {
          let px = (k - 1) * dxL - dxL * prog, py = mapL(v);
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        });
        ctx.lineTo(W + dxL, base); ctx.lineTo(-dxL, base); ctx.closePath();
        ctx.fillStyle = grad; ctx.fill();

        ctx.beginPath();
        l.pts.forEach(function (v, k) {
          let px = (k - 1) * dxL - dxL * prog, py = mapL(v);
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        });
        ctx.strokeStyle = 'rgba(' + l.color + ',' + l.a + ')';
        ctx.lineWidth = 2 * dpr;
        ctx.shadowColor = 'rgba(' + l.color + ',0.5)';
        ctx.shadowBlur = 8 * dpr;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
    }

    function frame(t) {
      let dt = last ? Math.min(60, t - last) : 16; last = t; acc += dt;
      if (acc >= STEP) {
        acc -= STEP;
        lines.forEach(function (l) {
          l.pts.shift();
          let v = l.pts[l.pts.length - 1] + (Math.random() - 0.5) * 0.06;
          l.pts.push(Math.max(0.14, Math.min(0.86, v)));
        });
        candles.shift(); candles.push(mkCandle());
      }
      draw(acc / STEP);
      animationId = requestAnimationFrame(frame);
    }
    animationId = requestAnimationFrame(frame);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  // Custom Cursor
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    
    document.body.classList.add('wf-cursor');

    let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my, shown = false;
    let animationId;

    const onMouseMove = function (e) {
      mx = e.clientX; my = e.clientY;
      if (!shown) { shown = true; dot.style.opacity = ring.style.opacity = 1; }
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)';
    };

    const loop = function() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      animationId = requestAnimationFrame(loop);
    };
    animationId = requestAnimationFrame(loop);

    const HOVER = 'a,button,input,textarea,select,label,[role="button"],[data-auth]';
    const onMouseOver = function (e) { if (e.target.closest && e.target.closest(HOVER)) ring.classList.add('hover'); };
    const onMouseOut = function (e) { if (e.target.closest && e.target.closest(HOVER)) ring.classList.remove('hover'); };
    const onMouseDown = function () { ring.classList.add('click'); };
    const onMouseUp = function () { ring.classList.remove('click'); };
    const onMouseLeave = function () { dot.style.opacity = ring.style.opacity = 0; };
    const onMouseEnter = function () { if (shown) dot.style.opacity = ring.style.opacity = 1; };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseover', onMouseOver);
    document.addEventListener('mouseout', onMouseOut);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    return () => {
      document.body.classList.remove('wf-cursor');
      cancelAnimationFrame(animationId);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
    };
  }, []);

  const features = [
    { icon: 'trending-up',  title: 'Investment Simulator', desc: 'Allocate your virtual capital across assets and ride the market month by month with live news events.' },
    { icon: 'sprout',       title: 'Growth Lab',           desc: 'See how compounding turns small, steady contributions into serious long-term wealth.' },
    { icon: 'credit-card',  title: 'Debt Payoff',          desc: 'Watch interest stretch a loan — and how a little extra each month crushes it faster.' },
    { icon: 'wallet',       title: 'Budget Planner',       desc: 'Map your cash flow and measure it against the classic 50/30/20 rule.' },
    { icon: 'receipt',      title: 'Tax Calculator',       desc: 'See exactly how each dollar is taxed and how deductions change the outcome.' },
    { icon: 'heart-pulse',  title: 'Health Score',         desc: 'One 0–100 score reacts to every decision, so you learn what truly moves the needle.' },
  ];

  const openModal = (m) => {
    setMode(m);
    setModalOpen(true);
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      if (m === 'signup' && nameRef.current) nameRef.current.focus();
      else if (emailRef.current) emailRef.current.focus();
    }, 60);
  };

  const closeModal = () => {
    setModalOpen(false);
    document.body.style.overflow = '';
  };

  useEffect(() => () => { document.body.style.overflow = ''; }, []);
  const dialogRef = useDialog(modalOpen, closeModal);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const n = name.trim();
    const em = email.trim();
    const pw = password;

    const errs = {};
    if (mode === 'signup' && !n) errs.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) errs.email = 'Please enter a valid email.';
    if (pw.length < 6) errs.password = 'Password must be at least 6 characters.';
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    let users = {};
    try { users = JSON.parse(localStorage.getItem('finsim_users') || '{}'); } catch {}

    if (mode === 'signup') {
      if (users[em]) return setError('That email is already registered. Try logging in.');
      users[em] = { name: n, pw };
      localStorage.setItem('finsim_users', JSON.stringify(users));
    } else {
      const rec = users[em];
      if (!rec) return setError('No account found for that email. Sign up first.');
      if (rec.pw !== pw) return setError('Incorrect password. Try again.');
    }

    const displayName = mode === 'signup' ? n : (users[em]?.name || em);
    onLogin({ name: displayName, email: em });
  };

  const handleGuest = () => {
    onLogin({ name: 'Guest', email: '', guest: true });
  };

  return (
    <>
      <style>{`
        html { scroll-behavior: smooth; }
        body { font-feature-settings: "cv11", "ss01"; }
        ::-webkit-scrollbar { width: 10px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #47556955; border-radius: 9999px; }
        .glass { -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
        .bg-video { position: fixed; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; opacity: 0; transition: opacity 1.2s ease; filter: saturate(1.25) contrast(1.08) brightness(1.05); }
        .bg-video.ready { opacity: .9; }
        .aurora-wrap { position: fixed; inset: 0; z-index: -3; overflow: hidden; background: #020617; }
        .aurora-blob { position: absolute; border-radius: 9999px; filter: blur(90px); opacity: .55; }
        .aurora-1 { width: 46vw; height: 46vw; left: -8vw; top: -10vw; background: #059669; animation: aurora 16s ease-in-out infinite; }
        .aurora-2 { width: 40vw; height: 40vw; right: -6vw; top: 8vw; background: #10b981; animation: aurora 20s ease-in-out infinite reverse; }
        .aurora-3 { width: 44vw; height: 44vw; left: 22vw; bottom: -16vw; background: #065f46; animation: aurora 22s ease-in-out infinite; }
        .veil { position: fixed; inset: 0; z-index: -1; background: radial-gradient(120% 90% at 50% 0%, rgba(2,6,23,0), rgba(2,6,23,.45) 75%), linear-gradient(180deg, rgba(2,6,23,.28), rgba(6,78,59,.12) 45%, rgba(2,6,23,.68)); }
        .hero-title { background: linear-gradient(120deg,#ecfdf5 10%,#6ee7b7 45%,#34d399 90%); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .stat-grad { background: linear-gradient(135deg,#34d399,#059669); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .reveal { opacity: 0; }
        .reveal.in { animation: fade-up .8s cubic-bezier(.16,1,.3,1) both; }
        @keyframes fade-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes aurora { 0%, 100% { transform: translate(0, 0) scale(1); } 33% { transform: translate(30px, -50px) scale(1.1); } 66% { transform: translate(-20px, 20px) scale(0.9); } }
        .graph-bg { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -2; opacity: .35; pointer-events: none; }
        @media (pointer: fine) { body.wf-cursor, body.wf-cursor * { cursor: none !important; } }
        .cursor-dot, .cursor-ring { position: fixed; top: 0; left: 0; pointer-events: none; z-index: 9999; border-radius: 9999px; will-change: transform; mix-blend-mode: screen; opacity: 0; }
        .cursor-dot { width: 9px; height: 9px; background: #34d399; box-shadow: 0 0 14px 2px rgba(16,185,129,.7); }
        .cursor-ring { width: 38px; height: 38px; border: 2px solid rgba(52,211,153,.6); transition: width .18s ease, height .18s ease, border-color .18s ease, background-color .18s ease, opacity .3s ease; }
        .cursor-ring.hover { width: 60px; height: 60px; border-color: #6ee7b7; background: rgba(16,185,129,.12); }
        .cursor-ring.click { width: 30px; height: 30px; border-color: #ecfdf5; }
      `}</style>

      {/* ===== Background stack ===== */}
      <div className="aurora-wrap" aria-hidden="true">
        <div className="aurora-blob aurora-1"></div>
        <div className="aurora-blob aurora-2"></div>
        <div className="aurora-blob aurora-3"></div>
      </div>
      <video ref={videoRef} className="bg-video" autoPlay muted loop playsInline
             poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
             onLoadedData={(e) => e.target.classList.add('ready')}
             onError={(e) => e.target.classList.remove('ready')}>
        <source src="https://cdn.coverr.co/videos/coverr-financial-charts-on-a-screen-1573/1080p.mp4" type="video/mp4" />
        <source src="https://cdn.pixabay.com/video/2020/08/12/46613-449787977_large.mp4" type="video/mp4" />
      </video>
      <canvas ref={canvasRef} className="graph-bg" aria-hidden="true"></canvas>
      <div className="veil" aria-hidden="true"></div>

      {/* ===== Navbar ===== */}
      <header className="fixed top-0 inset-x-0 z-40">
        <nav className="max-w-7xl mx-auto flex items-center justify-between px-5 sm:px-8 h-18 py-4">
          <a href="#top" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xl font-black shadow-lg shadow-brand-500/40">₹</div>
            <div>
              <div className="font-black text-xl tracking-tight leading-none">WealthForge</div>
              <div className="text-[11px] text-brand-300/80 tracking-wide">Literacy Simulator</div>
            </div>
          </a>
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#how" className="hover:text-white transition">How it works</a>
            <a href="#stats" className="hover:text-white transition">Why it works</a>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => openModal('login')} className="px-4 py-2 rounded-xl font-semibold text-sm text-slate-200 hover:bg-white/10 transition">Log in</button>
            <button onClick={() => openModal('signup')} className="px-4 py-2.5 rounded-xl font-semibold text-sm bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/30 hover:brightness-110 transition">Get started</button>
          </div>
        </nav>
      </header>

      {/* ===== Hero ===== */}
      <main id="top" className="relative">
        <section className="min-h-screen flex flex-col items-center justify-center text-center px-5 pt-28 pb-16">
          <span className="animate-fade-up inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-white/10 glass border border-white/15 px-4 py-1.5 rounded-full text-brand-200">
            <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse"></span> Learn money by doing — zero risk
          </span>

          <h1 className="hero-title animate-fade-up [animation-delay:.08s] font-black tracking-tight mt-6 text-5xl sm:text-6xl lg:text-7xl leading-[1.05] max-w-4xl">
            Master your money before it matters.
          </h1>

          <p className="animate-fade-up [animation-delay:.16s] text-slate-300 text-lg sm:text-xl mt-6 max-w-2xl leading-relaxed">
            Simulate investing, budgeting, debt and taxes with a virtual portfolio worth lakhs.
            Watch every decision move one <span className="text-brand-300 font-semibold">Financial Health Score</span> — no jargon, no consequences.
          </p>

          <div className="animate-fade-up [animation-delay:.24s] flex flex-col sm:flex-row items-center gap-4 mt-10">
            <button onClick={() => openModal('signup')} className="group flex items-center gap-2 px-7 py-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white font-bold text-lg shadow-xl shadow-brand-500/30 hover:brightness-110 transition">
              <Icon name="rocket" className="w-5 h-5" /> Start free
              <Icon name="arrow-right" className="w-5 h-5 group-hover:translate-x-1 transition" />
            </button>
            <button onClick={() => openModal('login')} className="flex items-center gap-2 px-7 py-4 rounded-2xl bg-white/10 glass border border-white/15 text-white font-bold text-lg hover:bg-white/20 transition">
              <Icon name="log-in" className="w-5 h-5" /> I have an account
            </button>
          </div>

          <div className="animate-fade-up [animation-delay:.32s] flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-12 text-sm text-slate-400">
            <span className="flex items-center gap-2"><Icon name="check-circle-2" className="w-4 h-4 text-brand-400" /> No credit card</span>
            <span className="flex items-center gap-2"><Icon name="shield" className="w-4 h-4 text-brand-400" /> Runs in your browser</span>
            <span className="flex items-center gap-2"><Icon name="globe" className="w-4 h-4 text-brand-400" /> 6 built-in simulators</span>
          </div>

          <a href="#features" className="animate-float mt-16 text-slate-400 hover:text-white transition" aria-label="Scroll down">
            <Icon name="chevrons-down" className="w-7 h-7" />
          </a>
        </section>

        {/* ===== About ===== */}
        <section id="about" className="max-w-5xl mx-auto px-5 py-16">
          <div className="reveal flex flex-col md:flex-row items-center gap-10 bg-white/5 glass border border-white/10 rounded-3xl p-8 md:p-12">
            <div className="flex-1">
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">Why WealthForge?</h2>
              <p className="text-slate-400 text-lg leading-relaxed mb-6">
                Most people learn about money through expensive mistakes. We built WealthForge to give you a sandbox where you can experiment with real-world financial scenarios without any real-world risk.
              </p>
              <p className="text-slate-400 text-lg leading-relaxed">
                Whether you're trying to figure out how compounding works, the best way to pay off debt, or how to allocate your first paycheck, WealthForge provides the tools to build your financial intuition.
              </p>
            </div>
            <div className="w-full md:w-1/3 flex justify-center">
              <div className="w-48 h-48 rounded-full bg-gradient-to-br from-brand-500/20 to-brand-700/20 border border-brand-500/30 flex items-center justify-center relative">
                 <div className="absolute inset-0 bg-brand-400/20 blur-2xl rounded-full"></div>
                 <Icon name="book-open" className="w-20 h-20 text-brand-300 relative z-10" />
              </div>
            </div>
          </div>
        </section>

        {/* ===== Stats ===== */}
        <section id="stats" className="max-w-6xl mx-auto px-5 py-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10 text-center">
              <div className="stat-grad text-4xl font-black">₹8L</div>
              <div className="text-slate-400 text-sm mt-2 font-medium">Virtual capital to play with</div>
            </div>
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10 text-center">
              <div className="stat-grad text-4xl font-black">6</div>
              <div className="text-slate-400 text-sm mt-2 font-medium">Interactive simulators</div>
            </div>
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10 text-center">
              <div className="stat-grad text-4xl font-black">100</div>
              <div className="text-slate-400 text-sm mt-2 font-medium">Point health score to grow</div>
            </div>
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10 text-center">
              <div className="stat-grad text-4xl font-black">₹0</div>
              <div className="text-slate-400 text-sm mt-2 font-medium">Real money at risk</div>
            </div>
          </div>
        </section>

        {/* ===== Features ===== */}
        <section id="features" className="max-w-6xl mx-auto px-5 py-16">
          <div className="text-center max-w-2xl mx-auto reveal">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Six ways to get money-smart</h2>
            <p className="text-slate-400 mt-4 text-lg">Each simulator is hands-on. Change an input, see the outcome instantly — and see how it feeds your overall score.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-12">
            {features.map((f, i) => (
              <div key={i} className="reveal group rounded-3xl p-7 bg-white/5 glass border border-white/10 hover:border-brand-400/40 hover:bg-white/[.07] transition">
                <div className="w-12 h-12 rounded-2xl bg-brand-500/15 border border-brand-400/25 flex items-center justify-center text-brand-300 group-hover:scale-110 transition">
                  <Icon name={f.icon} className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg mt-5">{f.title}</h3>
                <p className="text-slate-400 text-sm mt-2 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== How it works ===== */}
        <section id="how" className="max-w-5xl mx-auto px-5 py-16">
          <div className="text-center reveal">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Up and running in 60 seconds</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-black text-lg">1</div>
              <h3 className="font-bold text-lg mt-5">Create your account</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">Sign up in seconds. Your progress saves right in your browser.</p>
            </div>
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-black text-lg">2</div>
              <h3 className="font-bold text-lg mt-5">Simulate real decisions</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">Allocate capital, plan a budget, crush debt, model taxes — with instant feedback.</p>
            </div>
            <div className="reveal rounded-3xl p-7 bg-white/5 glass border border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 font-black text-lg">3</div>
              <h3 className="font-bold text-lg mt-5">Watch your score climb</h3>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">Every choice moves your Financial Health Score so you learn what actually matters.</p>
            </div>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="max-w-5xl mx-auto px-5 py-16">
          <div className="reveal relative overflow-hidden rounded-[2rem] p-10 sm:p-14 text-center bg-gradient-to-br from-brand-600 via-brand-700 to-slate-900 border border-brand-500/30 shadow-2xl shadow-brand-500/20">
            <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10"></div>
            <div className="absolute -left-16 bottom-0 w-64 h-64 rounded-full bg-white/5"></div>
            <div className="relative">
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Your starting capital is on us.</h2>
              <p className="text-brand-100 mt-4 text-lg max-w-xl mx-auto">Start building real financial intuition today — completely free, completely risk-free.</p>
              <button onClick={() => openModal('signup')} className="mt-8 inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white text-brand-700 font-bold text-lg hover:bg-brand-50 transition shadow-xl">
                <Icon name="rocket" className="w-5 h-5" /> Get started free
              </button>
            </div>
          </div>
        </section>

        <footer className="border-t border-white/10 mt-8">
          <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xs font-black">₹</div>
              <span className="font-semibold text-slate-300">WealthForge</span>
              <span>· Educational simulator</span>
            </div>
            <span>Built for learning by <span className="text-brand-300 font-semibold">Jashanpreet Singh, Kushagr Taneja, Harry Sharma and Krishan</span></span>
          </div>
        </footer>
      </main>

      {/* ===== Auth modal ===== */}
      <div className={`fixed inset-0 z-[80] items-center justify-center p-4 bg-black/70 glass ${modalOpen ? 'flex' : 'hidden'}`} onClick={(e) => { if (e.target.classList.contains('fixed')) closeModal(); }}>
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative bg-slate-900/95 glass rounded-3xl max-w-md w-full p-8 shadow-2xl border border-white/10 animate-pop-in">
          <button onClick={closeModal} title="Close" aria-label="Close" className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition">
            <Icon name="x" className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-1">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xl font-black shadow-lg shadow-brand-500/40">₹</div>
            <div>
              <div id="auth-title" className="font-black text-lg leading-none">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</div>
              <div className="text-xs text-slate-400 mt-1">{mode === 'signup' ? 'Start with virtual capital in ₹' : 'Log in to continue your progress'}</div>
              <div className="text-[11px] text-amber-400/80 mt-0.5">Demo account: stored only in this browser</div>
            </div>
          </div>

          <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit}>
            <div className={mode === 'signup' ? 'block' : 'hidden'}>
              <label htmlFor="auth-name" className="block text-sm font-semibold text-slate-300 mb-1.5">Name</label>
              <div className="relative">
                <Icon name="user" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input ref={nameRef} id="auth-name" aria-invalid={fieldErrors.name ? 'true' : undefined} aria-describedby={fieldErrors.name ? 'auth-name-err' : undefined} type="text" autoComplete="name" placeholder="Jane Investor"
                  value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 transition" />
              </div>
              {fieldErrors.name && <p id="auth-name-err" role="alert" className="mt-1.5 text-xs text-red-400">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="auth-email" className="block text-sm font-semibold text-slate-300 mb-1.5">Email</label>
              <div className="relative">
                <Icon name="mail" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input ref={emailRef} id="auth-email" aria-invalid={fieldErrors.email ? 'true' : undefined} aria-describedby={fieldErrors.email ? 'auth-email-err' : undefined} type="email" autoComplete="email" placeholder="you@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 transition" />
              </div>
              {fieldErrors.email && <p id="auth-email-err" role="alert" className="mt-1.5 text-xs text-red-400">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-semibold text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Icon name="lock" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input id="auth-password" aria-invalid={fieldErrors.password ? 'true' : undefined} aria-describedby={fieldErrors.password ? 'auth-password-err' : undefined} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="••••••••"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-100 placeholder-slate-500 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 transition" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} title={showPassword ? 'Hide password' : 'Show password'} aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 transition">
                  <Icon name={showPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
                </button>
              </div>
              {fieldErrors.password && <p id="auth-password-err" role="alert" className="mt-1.5 text-xs text-red-400">{fieldErrors.password}</p>}
            </div>

            {error && <p role="alert" className="text-sm text-red-400 flex items-center gap-1.5"><Icon name="alert-circle" className="w-4 h-4" /> {error}</p>}

            <button type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white font-bold shadow-lg shadow-brand-500/30 hover:brightness-110 transition flex items-center justify-center gap-2">
              <span>{mode === 'signup' ? 'Create account' : 'Log in'}</span>
              <Icon name="arrow-right" className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-400">
            <span>{mode === 'signup' ? 'Already have an account?' : 'New to WealthForge?'}</span>
            <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="font-semibold text-brand-400 hover:text-brand-300 transition ml-1">
              {mode === 'signup' ? 'Log in' : 'Create an account'}
            </button>
          </div>

          <div className="mt-5 pt-5 border-t border-white/10 text-center">
            <button onClick={handleGuest} className="text-xs text-slate-500 hover:text-slate-300 transition">Skip — explore as guest</button>
          </div>
        </div>
      </div>

      {/* ===== Custom cursor elements ===== */}
      <div className="cursor-ring" ref={ringRef} aria-hidden="true"></div>
      <div className="cursor-dot" ref={dotRef} aria-hidden="true"></div>
    </>
  );
};

export default Landing;
