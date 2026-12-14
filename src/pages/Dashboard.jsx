import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatNaira } from '../data/seed';
import './Dashboard.css';

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch('/api/admin/dashboard')
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalRevenue = data?.totalRevenue ?? 0;
  const totalOrders = data?.totalOrders ?? 0;
  const processingOrdersCount = data?.processingOrdersCount ?? 0;
  const activeProductsCount = data?.activeProductsCount ?? 0;
  const recentOrders = data?.recentOrders ?? [];
  const categoryBreakdown = data?.categoryBreakdown ?? [];

  return (
    <div className="dash-page">
      {/* Header Bar */}
      <div className="dash-header">
        <div>
          <span className="dash-eyebrow">Joy Africana Luxury</span>
          <h1 className="dash-title">Dashboard Overview</h1>
        </div>
        <Link to="/products/new" className="btn-primary">
          <Plus size={15} strokeWidth={1.6} />
          <span>Add Product</span>
        </Link>
      </div>

      {error && (
        <p className="admin-login-error" role="alert">
          {error}
        </p>
      )}

      {/* 4 KPI Cards */}
      <section className="dash-kpi-grid" aria-label="Key Metrics">
        <div className="kpi-card">
          <span className="kpi-label">Total Revenue</span>
          <p className="kpi-value">
            {loading ? '—' : formatNaira(totalRevenue)}
          </p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Orders</span>
          <p className="kpi-value">{loading ? '—' : totalOrders}</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active / Processing</span>
          <p className="kpi-value">{loading ? '—' : processingOrdersCount}</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Products</span>
          <p className="kpi-value">{loading ? '—' : activeProductsCount}</p>
        </div>
      </section>

      {/* Lower Two-Column Workspace */}
      <section className="dash-workspace">
        {/* Left: Recent Orders */}
        <div className="dash-panel">
          <div className="panel-head">
            <h2>Recent Orders</h2>
            <Link to="/orders" className="panel-link">
              View All <ArrowRight size={13} />
            </Link>
          </div>
          <div className="orders-list-card">
            {loading ? (
              <p style={{ padding: '20px', fontSize: '13px', color: 'var(--ink-muted)' }}>
                Loading recent orders…
              </p>
            ) : recentOrders.length === 0 ? (
              <p style={{ padding: '20px', fontSize: '13px', color: 'var(--ink-muted)' }}>
                No paid orders yet.
              </p>
            ) : (
              recentOrders.map((order) => {
                const statusSlug = (order.orderStatus || 'processing')
                  .toLowerCase()
                  .replace(/\s+/g, '-');
                const formattedDate = new Date(
                  order.createdAt
                ).toLocaleDateString('en-NG', {
                  month: 'short',
                  day: 'numeric',
                });
                const regionLabel =
                  order.deliveryMethod === 'pickup'
                    ? 'Store Pickup'
                    : order.shippingRegion || 'Doorstep';
                return (
                  <div key={order.id} className="order-list-item">
                    <div className="order-item-left">
                      <div className="order-item-top">
                        <span className="order-item-num">
                          #{order.orderNumber}
                        </span>
                        <span className={`status-pill status-${statusSlug}`}>
                          {order.orderStatus}
                        </span>
                      </div>
                      <p className="order-item-meta">
                        {order.customerName} &middot; {regionLabel} &middot;{' '}
                        {order.itemCount || 1} items
                      </p>
                    </div>
                    <div className="order-item-right">
                      <span className="order-item-total">
                        {formatNaira(order.totalAmount)}
                      </span>
                      <span className="order-item-date">{formattedDate}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Category Breakdown */}
        <div className="dash-panel">
          <div className="panel-head">
            <h2>Category Breakdown</h2>
            <Link to="/categories" className="panel-link">
              Manage <ArrowRight size={13} />
            </Link>
          </div>
          <div className="cat-breakdown-card">
            {loading ? (
              <p style={{ padding: '16px', fontSize: '13px', color: 'var(--ink-muted)' }}>
                Loading categories…
              </p>
            ) : categoryBreakdown.length === 0 ? (
              <p style={{ padding: '16px', fontSize: '13px', color: 'var(--ink-muted)' }}>
                No categories created yet.
              </p>
            ) : (
              categoryBreakdown.map((cat) => (
                <div key={cat.id} className="cat-breakdown-row">
                  <span className="cat-breakdown-name">{cat.name}</span>
                  <span className="cat-breakdown-count">
                    {cat.productCount} {cat.productCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
