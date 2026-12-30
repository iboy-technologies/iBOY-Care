import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ContractorDashboard } from './pages/ContractorDashboard';
import { TeamPartnersPage } from './pages/TeamPartnersPage';
import type { UserRole } from './types/database';

function RoleRoute({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <p className="text-sm text-slate-500">Loading...</p>;
  if (!user || !profile) return <Navigate to="/auth" replace />;
  if (profile.role !== role) return <Navigate to={`/${profile.role}`} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename="/iBOY-Care">
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/team-partners" element={<TeamPartnersPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/contractor"
              element={
                <RoleRoute role="contractor">
                  <ContractorDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <RoleRoute role="admin">
                  <AdminDashboard />
                </RoleRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
