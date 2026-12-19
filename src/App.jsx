import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getAdminToken } from './services/api';
import AdminLayout from './components/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import Dashboard from './pages/Dashboard';
import CategoriesManager from './pages/CategoriesManager';
import ProductsManager from './pages/ProductsManager';
import ProductForm from './pages/ProductForm';
import OrdersManager from './pages/OrdersManager';
import CustomersManager from './pages/CustomersManager';
import DeliveryManager from './pages/DeliveryManager';
import InquiriesManager from './pages/InquiriesManager';
import NewsletterManager from './pages/NewsletterManager';

function RequireAuth({ children }) {
  const token = getAdminToken();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function ModulePlaceholder({ title }) {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center' }}>
      <h1
        style={{
          fontFamily: 'var(--font-serif)',
          fontSize: '34px',
          fontWeight: 400,
          color: 'var(--ink-plum)',
        }}
      >
        {title}
      </h1>
      <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '8px' }}>
        Module ready to be built in the next step.
      </p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AdminLogin />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="products" element={<ProductsManager />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id/edit" element={<ProductForm />} />
          <Route
            path="categories"
            element={<CategoriesManager />}
          />
          <Route path="orders" element={<OrdersManager />} />
          <Route
            path="customers"
            element={<CustomersManager />}
          />
          <Route
            path="delivery"
            element={<DeliveryManager />}
          />
          <Route
            path="inquiries"
            element={<InquiriesManager />}
          />
          <Route
            path="newsletter"
            element={<NewsletterManager />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
