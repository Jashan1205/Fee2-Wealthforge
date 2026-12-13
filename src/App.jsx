import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { AppProvider } from './context/AppProvider'
import useLocalStorage from './hooks/useLocalStorage'
import MainApp from './MainApp'
import NotFound from './views/NotFound'

const Landing = lazy(() => import('./Landing'));
const DashboardView = lazy(() => import('./views/DashboardView'));
const InvestView = lazy(() => import('./views/InvestView'));
const AssetDetailView = lazy(() => import('./views/AssetDetailView'));
const BudgetView = lazy(() => import('./views/BudgetView'));
const TaxView = lazy(() => import('./views/TaxView'));
const GrowView = lazy(() => import('./views/GrowView'));
const DebtView = lazy(() => import('./views/DebtView'));

function App() {
  const [user, setUser] = useLocalStorage('finsim_auth', null, (u) => (u.email || u.guest ? u : null));
  const navigate = useNavigate();

  const handleLogin = (userData) => {
    setUser(userData);
    navigate('/app/dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    navigate('/');
  };

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>}>
    <Routes>
      <Route path="/" element={user ? <Navigate to="/app/dashboard" replace /> : <Landing onLogin={handleLogin} />} />
      <Route path="/app" element={user ? <AppProvider><MainApp user={user} onLogout={handleLogout} /></AppProvider> : <Navigate to="/" replace />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardView />} />
        <Route path="invest" element={<InvestView />} />
        <Route path="invest/:assetKey" element={<AssetDetailView />} />
        <Route path="budget" element={<BudgetView />} />
        <Route path="tax" element={<TaxView />} />
        <Route path="grow" element={<GrowView />} />
        <Route path="debt" element={<DebtView />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}

export default App;
