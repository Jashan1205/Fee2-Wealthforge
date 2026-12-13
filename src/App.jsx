import { useState, lazy } from 'react'
import { Routes, Route, Navigate, useNavigate, useOutletContext } from 'react-router-dom'
import Landing from './Landing'
import MainApp from './MainApp'
import NotFound from './views/NotFound'

const DashboardView = lazy(() => import('./views/DashboardView'));
const InvestView = lazy(() => import('./views/InvestView'));
const AssetDetailView = lazy(() => import('./views/AssetDetailView'));
const BudgetView = lazy(() => import('./views/BudgetView'));
const TaxView = lazy(() => import('./views/TaxView'));
const GrowView = lazy(() => import('./views/GrowView'));
const DebtView = lazy(() => import('./views/DebtView'));

// Views still receive shared state as props from the MainApp layout (replaced by Context in step 4).
const RouteView = ({ Comp }) => <Comp {...useOutletContext()} />;

const readUser = () => {
  try {
    const u = JSON.parse(localStorage.getItem('finsim_auth'));
    return u && (u.email || u.guest) ? u : null;
  } catch {
    return null;
  }
};

function App() {
  const [user, setUser] = useState(readUser);
  const navigate = useNavigate();

  const handleLogin = (userData) => {
    localStorage.setItem('finsim_auth', JSON.stringify(userData));
    setUser(userData);
    navigate('/app/dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('finsim_auth');
    setUser(null);
    navigate('/');
  };

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/app/dashboard" replace /> : <Landing onLogin={handleLogin} />} />
      <Route path="/app" element={user ? <MainApp user={user} onLogout={handleLogout} /> : <Navigate to="/" replace />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<RouteView Comp={DashboardView} />} />
        <Route path="invest" element={<RouteView Comp={InvestView} />} />
        <Route path="invest/:assetKey" element={<RouteView Comp={AssetDetailView} />} />
        <Route path="budget" element={<RouteView Comp={BudgetView} />} />
        <Route path="tax" element={<RouteView Comp={TaxView} />} />
        <Route path="grow" element={<RouteView Comp={GrowView} />} />
        <Route path="debt" element={<RouteView Comp={DebtView} />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
