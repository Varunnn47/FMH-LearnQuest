import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { ModalHost } from './components/ModalHost';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ModalProvider, useModal } from './context/ModalContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './layouts/AppShell';
import AuthPage from './pages/AuthPage';
import ChallengesPage from './pages/ChallengesPage';
import DashboardPage from './pages/DashboardPage';
import ExplorePage from './pages/ExplorePage';
import LandingPage from './pages/LandingPage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import ProjectsPage from './pages/ProjectsPage';
import ResourcesPage from './pages/ResourcesPage';
import RoadmapPage from './pages/RoadmapPage';

function LegacyHashRedirect() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const hash = location.hash;
    if (!hash || hash.length < 2) return;
    const raw = hash.slice(1).toLowerCase();
    if (raw === 'home') {
      navigate('/', { replace: true });
    } else if (raw.startsWith('roadmap-')) {
      navigate(`/roadmap/${raw.slice(8)}`, { replace: true });
    } else if (
      ['login', 'signup', 'forgot', 'dashboard', 'explore', 'projects', 'resources', 'challenges', 'profile'].includes(
        raw
      )
    ) {
      navigate(`/${raw}`, { replace: true });
    }
  }, [location.hash, navigate]);

  return null;
}

function RouteEffects() {
  const { pathname } = useLocation();
  const { modal, closeModal } = useModal();
  const { authLoading, loggingOutRef } = useAuth();

  useEffect(() => {
    if (pathname === '/') {
      loggingOutRef.current = false;
    }
    if (modal) closeModal();
    window.scrollTo(0, 0);
    // Intentionally run only on pathname change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (authLoading) return undefined;
    const frame = requestAnimationFrame(() => {
      const h1 = document.querySelector('h1');
      if (h1) {
        h1.tabIndex = -1;
        h1.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, authLoading]);

  return null;
}


function ProtectedRoute({ children }) {
  const {
    isAuthenticated,
    authLoading,
    loggingOutRef,
    setAuthNotice,
    setRedirectNext,
  } = useAuth();

  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  const isLoggingOut = loggingOutRef.current;

  useEffect(() => {
    if (!isAuthenticated) {
      if (!loggingOutRef.current) {
        setRedirectNext(from);
        setAuthNotice('Log in to continue.');
      }
    } else {
      setRedirectNext('');
    }
  }, [isAuthenticated, from, loggingOutRef, setAuthNotice, setRedirectNext]);

  if (authLoading) return null;

  if (!isAuthenticated) {
    if (isLoggingOut) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/login" state={{ from }} replace />;
  }

  return children;
}


function GuestRoute({ children }) {
  const { isAuthenticated, authLoading, redirectNext } = useAuth();
  const location = useLocation();
  if (authLoading) return null;
  if (isAuthenticated) {
    const target = location.state?.from || redirectNext || '/dashboard';
    return <Navigate to={target} replace />;
  }
  return children;
}

function LegacyPathRedirect() {
  const { pathname, search } = useLocation();
  if (pathname.startsWith('/roadmap-')) {
    const id = pathname.slice('/roadmap-'.length);
    return <Navigate to={`/roadmap/${id}${search}`} replace />;
  }
  return <NotFoundPage />;
}

function AppRoutes() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleConfirmLogout = async () => {
    const ok = await logout();
    if (ok) {
      navigate('/', { replace: true });
    }
  };

  return (
    <>
      <LegacyHashRedirect />
      <RouteEffects />
      <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<Navigate to="/" replace />} />

          <Route
            path="/login"
            element={
              <GuestRoute>
                <AuthPage mode="login" />
              </GuestRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <GuestRoute>
                <AuthPage mode="signup" />
              </GuestRoute>
            }
          />
          <Route
            path="/forgot"
            element={
              <GuestRoute>
                <AuthPage mode="forgot" />
              </GuestRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/roadmap/:id" element={<RoadmapPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/challenges" element={<ChallengesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route path="*" element={<LegacyPathRedirect />} />
      </Routes>
      <ModalHost onConfirmLogout={handleConfirmLogout} />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <ModalProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </ModalProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
