import { useState, useEffect } from 'react'
import Landing from './Landing'
import MainApp from './MainApp'

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('finsim_auth'));
      if (u && (u.email || u.guest)) {
        setUser(u);
      }
    } catch (e) {
      // no auth
    }
  }, []);

  const handleLogin = (userData) => {
    localStorage.setItem('finsim_auth', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('finsim_auth');
    setUser(null);
  };

  return user ? <MainApp user={user} onLogout={handleLogout} /> : <Landing onLogin={handleLogin} />;
}

export default App;
