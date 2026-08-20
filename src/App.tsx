import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { AppProvider, useAppContext } from './context/AppProvider';
import { DrawScreen } from './components/DrawScreen';
import { ParticipantsPage } from './components/ParticipantsPage';
import { PrizesPage } from './components/PrizesPage';
import { AdminLogin } from './components/AdminLogin';
import { Gift, Users, Trophy, LogOut } from 'lucide-react';
import { cn } from './utils';

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdminAuthed, isAuthLoading } = useAppContext();

  if (isAuthLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50 text-slate-700">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-medium">Checking authentication...</p>
      </div>
    );
  }

  if (!isAdminAuthed) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}

function AdminLayout() {
  const { logout } = useAppContext();
  const location = useLocation();

  return (
    <div className="flex h-screen bg-neutral-50 overflow-hidden text-neutral-900">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-neutral-200 flex flex-col">
        <div className="p-6 border-b border-neutral-100 flex items-center gap-3">
          <Trophy className="w-6 h-6 text-indigo-600" />
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
            Lucky Draw
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <Link
            to="/admin/participants"
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors",
              location.pathname === '/admin/participants'
                ? "bg-indigo-50 text-indigo-700"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            )}
          >
            <Users className="w-5 h-5" />
            Participants
          </Link>
          <Link
            to="/admin/prizes"
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors",
              location.pathname === '/admin/prizes'
                ? "bg-indigo-50 text-indigo-700"
                : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
            )}
          >
            <Gift className="w-5 h-5" />
            Prizes
          </Link>
          <Link
            to="/draw"
            className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 transition-colors mt-8"
          >
            <Trophy className="w-5 h-5" />
            Draw Screen
          </Link>
        </nav>

        <div className="p-4 border-t border-neutral-100">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-xl font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-neutral-50 p-8">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/draw" replace />} />
          <Route path="/draw" element={<DrawScreen />} />

          <Route path="/admin/login" element={<AdminLogin />} />

          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route index element={<Navigate to="/admin/participants" replace />} />
            <Route path="participants" element={<ParticipantsPage />} />
            <Route path="prizes" element={<PrizesPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
