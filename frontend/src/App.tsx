import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Products from './pages/Products';
import Deals from './pages/Deals';
import Kanban from './pages/Kanban';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import LeadReport from './pages/LeadReport';
import Kpi from './pages/Kpi';
import Adaptations from './pages/Adaptations';
import Devolucoes from './pages/Devolucoes';
import AlertRules from './pages/AlertRules';
import Users from './pages/Users';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }
  return user ? <>{children}</> : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="clients" element={<Clients />} />
          <Route path="products" element={<Products />} />
          <Route path="deals" element={<Deals />} />
          <Route path="kanban" element={<Kanban />} />
          <Route path="leads" element={<Leads />} />
          <Route path="leads/report" element={<LeadReport />} />
          <Route path="leads/:id" element={<LeadDetail />} />
          <Route path="kpi" element={<Kpi />} />
          <Route path="adaptations" element={<Adaptations />} />
          <Route path="devolucoes" element={<Devolucoes />} />
          <Route path="alertas" element={<AlertRules />} />
          <Route path="utilizadores" element={<Users />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
