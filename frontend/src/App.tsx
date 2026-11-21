import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { lazy, Suspense } from 'react';
import { ThemeContextProvider } from './contexts/ThemeContext';
import { useThemeContext } from './contexts/useThemeContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { AuthProvider } from './contexts/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Loading } from './components/ui/Loading';

const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const GroupsList = lazy(() => import('./pages/GroupsList').then((module) => ({ default: module.GroupsList })));
const CategoriesList = lazy(() => import('./pages/CategoriesList').then((module) => ({ default: module.CategoriesList })));
const ProductsList = lazy(() => import('./pages/ProductsList').then((module) => ({ default: module.ProductsList })));
const ProductForm = lazy(() => import('./pages/ProductForm').then((module) => ({ default: module.ProductForm })));
const ProductDetails = lazy(() => import('./pages/ProductDetails').then((module) => ({ default: module.ProductDetails })));
const ClientsList = lazy(() => import('./pages/ClientsList').then((module) => ({ default: module.ClientsList })));
const ClientForm = lazy(() => import('./pages/ClientForm').then((module) => ({ default: module.ClientForm })));
const ClientDetails = lazy(() => import('./pages/ClientDetails').then((module) => ({ default: module.ClientDetails })));
const SalesList = lazy(() => import('./pages/SalesList').then((module) => ({ default: module.SalesList })));
const SaleForm = lazy(() => import('./pages/SaleForm').then((module) => ({ default: module.SaleForm })));
const SaleDetails = lazy(() => import('./pages/SaleDetails').then((module) => ({ default: module.SaleDetails })));
const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const NotFound = lazy(() => import('./pages/NotFound').then((module) => ({ default: module.NotFound })));

function AppContent() {
  const { theme } = useThemeContext();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/groups" element={<GroupsList />} />
                    <Route path="/categories" element={<CategoriesList />} />
                    <Route path="/products" element={<ProductsList />} />
                    <Route path="/products/new" element={<ProductForm />} />
                    <Route path="/products/:id/edit" element={<ProductForm />} />
                    <Route path="/products/:id" element={<ProductDetails />} />
                    <Route path="/clients" element={<ClientsList />} />
                    <Route path="/clients/new" element={<ClientForm />} />
                    <Route path="/clients/:id/edit" element={<ClientForm />} />
                    <Route path="/clients/:id" element={<ClientDetails />} />
                    <Route path="/sales" element={<SalesList />} />
                    <Route path="/sales/new" element={<SaleForm />} />
                    <Route path="/sales/:id" element={<SaleDetails />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}

function App() {
  return (
    <ThemeContextProvider>
      <AppContent />
    </ThemeContextProvider>
  );
}

export default App;
