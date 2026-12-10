import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './lib/auth';
import { useI18n } from './lib/i18n';
import { Attendance } from './pages/Attendance';
import { Custody } from './pages/Custody';
import { Dashboard } from './pages/Dashboard';
import { Employees } from './pages/Employees';
import { Leaves } from './pages/Leaves';
import { Login } from './pages/Login';
import { Movements } from './pages/Movements';
import { NotFound } from './pages/NotFound';
import { Products } from './pages/Products';
import { PurchaseOrders } from './pages/PurchaseOrders';
import { Reports } from './pages/Reports';
import { Stock } from './pages/Stock';
import { Suppliers } from './pages/Suppliers';
import { Users } from './pages/Users';
import { Warehouses } from './pages/Warehouses';
import type { Role } from './lib/types';

function Guard({ children, roles }: { children: JSX.Element; roles?: Role[] }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-slate-500">
        {t('common.loading')}
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Guard>
            <Layout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="/products" element={<Products />} />
        <Route path="/stock" element={<Stock />} />
        <Route path="/movements" element={<Movements />} />
        <Route
          path="/purchase-orders"
          element={
            <Guard roles={['admin', 'manager']}>
              <PurchaseOrders />
            </Guard>
          }
        />
        <Route
          path="/employees"
          element={
            <Guard roles={['admin', 'manager', 'hr']}>
              <Employees />
            </Guard>
          }
        />
        <Route path="/attendance" element={<Attendance />} />
        <Route
          path="/leaves"
          element={
            <Guard roles={['admin', 'manager', 'hr']}>
              <Leaves />
            </Guard>
          }
        />
        <Route
          path="/custody"
          element={
            <Guard roles={['admin', 'manager', 'hr']}>
              <Custody />
            </Guard>
          }
        />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/warehouses" element={<Warehouses />} />
        <Route
          path="/reports"
          element={
            <Guard roles={['admin', 'manager']}>
              <Reports />
            </Guard>
          }
        />
        <Route
          path="/users"
          element={
            <Guard roles={['admin']}>
              <Users />
            </Guard>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
