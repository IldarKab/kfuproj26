import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './Pages/Dashboard';
import Garage from './Pages/Garage';
import Expenses from './Pages/Expenses';
import Statistics from './Pages/Statistics';
import AuthPage from './Pages/AuthPage';
import { supabase } from './lib/supabase';
import './App.css';

function AppLayout() {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    setError('');
    setIsSigningOut(true);

    try {
      const result = await supabase.auth.signOut({ scope: 'local' });
      if (result.error) {
        setError('Не удалось выйти. Попробуйте ещё раз.');
      }
    } catch {
      setError('Не удалось выйти. Проверьте подключение.');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
      <div className="app">
        <Sidebar />

        <main className="main-content">
          <Header />
          <div className="page-content">
            <div className="account-actions">
              {error && <span className="auth-error" role="alert">{error}</span>}
              <button
                  type="button"
                  className="logout-button"
                  onClick={handleSignOut}
                  disabled={isSigningOut}
              >
                {isSigningOut ? 'Выходим…' : 'Выйти'}
              </button>
            </div>

            <Outlet />
          </div>
        </main>
      </div>
  );
}

function ProtectedLayout({ session }) {
  const location = useLocation();

  if (!session) {
    return (
        <Navigate
            to="/login"
            state={{ from: location }}
            replace
        />
    );
  }

  return <AppLayout />;
}

function AuthRoute({ mode, session }) {
  const location = useLocation();
  const returnLocation = location.state?.from;

  if (session) {
    return <Navigate to={returnLocation ?? '/'} replace />;
  }

  return <AuthPage key={mode} mode={mode} returnLocation={returnLocation} />;
}

function App() {
  const [session, setSession] = useState(null);
  const [isLoadingSession, setIsLoadingSession] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (_event, currentSession) => {
          setSession(currentSession);
          setIsLoadingSession(false);
        },
    );

    return () => subscription.unsubscribe();
  }, []);

  if (isLoadingSession) {
    return (
        <main className="auth-page">
          <p role="status">Проверяем сессию…</p>
        </main>
    );
  }

  return (
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthRoute mode="login" session={session} />} />
          <Route path="/register" element={<AuthRoute mode="register" session={session} />} />

          <Route element={<ProtectedLayout session={session} />}>
            <Route index element={<Dashboard />} />
            <Route path="/garage" element={<Garage />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/statistics" element={<Statistics />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
  );
}

export default App;