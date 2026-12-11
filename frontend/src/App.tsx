import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';

function DashboardPlaceholder() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-surface p-8">
      <div className="max-w-4xl mx-auto bg-surface-container-lowest border-2 border-outline p-6 shadow-[4px_4px_0px_#0F172A] flex items-center justify-between">
        <div>
          <h1 className="font-headline text-headline-md">Welcome, {user?.name}</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Role: {user?.role} • Events Dashboard coming next
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="bg-secondary text-on-secondary border-2 border-outline px-4 py-2 font-label text-label-md shadow-[3px_3px_0px_#0F172A]"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPlaceholder />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
