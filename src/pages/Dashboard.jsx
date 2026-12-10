import { Link } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { adminStore } from '../services/adminStore';
import { formatNaira } from '../data/seed';
import './Dashboard.css';

function Dashboard() {
  const products = adminStore.getProducts();
  const categories = adminStore.getCategories();
  const orders = adminStore.getOrders();
  const inquiries = adminStore.getInquiries();

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const activeOrdersCount = orders.filter(
    (o) => o.status === 'Processing' || o.status === 'Out for Delivery'
  ).length;
  const unreadInquiries = inquiries.filter((i) => i.status === 'Unread');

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

      {/* 4 KPI Cards */}
      <section className="dash-kpi-grid" aria-label="Key Metrics">
        <div className="kpi-card">
          <span className="kpi-label">Total Revenue</span>
          <p className="kpi-value">{formatNaira(totalRevenue)}</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Orders</span>
          <p className="kpi-value">{orders.length}</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active / Processing</span>
          <p className="kpi-value">{activeOrdersCount}</p>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Products</span>
          <p className="kpi-value">{products.length}</p>
        </div>
      </section>

      {/* Lower Two-Column Workspace */}
      <section className="dash-workspace">
        {/* Left: Recent Orders Table */}
        <div className="dash-panel">
          <div className="panel-head">
            <h2>Recent Orders</h2>
            <Link to="/orders" className="panel-link">
              View All <ArrowRight size={13} />
            </Link>
          </div>
          <div className="orders-list-card">
            {orders.slice(0, 5).map((order) => {
              const statusSlug = order.status
                .toLowerCase()
                .replace(/\s+/g, '-');
              const formattedDate = new Date(order.date).toLocaleDateString(
                'en-NG',
                { month: 'short', day: 'numeric' }
              );
              return (
                <div key={order.id} className="order-list-item">
                  <div className="order-item-left">
                    <div className="order-item-top">
                      <span className="order-item-num">
                        #{order.orderNumber}
                      </span>
                      <span className={`status-pill status-${statusSlug}`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="order-item-meta">
                      {order.customer} &middot; {order.region} &middot;{' '}
                      {order.itemCount || 1} items
                    </p>
                  </div>
                  <div className="order-item-right">
                    <span className="order-item-total">
                      {formatNaira(order.total)}
                    </span>
                    <span className="order-item-date">{formattedDate}</span>
                    <Link to="/orders" className="table-view-link">
                      View &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Catalog & Recent Inquiries Summary */}
        <div className="dash-side-stack">
          <div className="dash-panel">
            <div className="panel-head">
              <h2>Catalog Breakdown</h2>
              <Link to="/categories" className="panel-link">
                Categories <ArrowRight size={13} />
              </Link>
            </div>
            <div className="cat-breakdown-list">
              {categories.map((cat) => {
                const count = products.filter(
                  (p) => p.category === cat.name
                ).length;
                return (
                  <div key={cat.id} className="cat-breakdown-row">
                    <span>{cat.name}</span>
                    <strong>{count} items</strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="dash-panel">
            <div className="panel-head">
              <h2>Unread Inquiries</h2>
              <Link to="/inquiries" className="panel-link">
                Inbox <ArrowRight size={13} />
              </Link>
            </div>
            {unreadInquiries.length === 0 ? (
              <p className="empty-note">All customer inquiries are resolved.</p>
            ) : (
              <div className="inquiries-preview-list">
                {unreadInquiries.slice(0, 3).map((inq) => (
                  <Link
                    key={inq.id}
                    to="/inquiries"
                    className="inquiry-preview-item"
                  >
                    <div className="inquiry-preview-top">
                      <strong>{inq.name}</strong>
                      <span>{inq.topic}</span>
                    </div>
                    <p>{inq.message}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
