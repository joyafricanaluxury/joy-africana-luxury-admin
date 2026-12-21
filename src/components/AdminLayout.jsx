import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  FolderTree,
  ClipboardList,
  Users,
  MapPin,
  MessageSquare,
  Mail,
  LogOut,
  Menu,
  X,
  Bell,
} from 'lucide-react';
import {
  ADMIN_NOTIFICATIONS_EVENT,
  apiFetch,
  clearAdminSession,
  getAdminToken,
} from '../services/api';
import './AdminLayout.css';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/products', label: 'Products', icon: ShoppingBag },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/delivery', label: 'Delivery Zones', icon: MapPin },
  { to: '/inquiries', label: 'Inquiries', icon: MessageSquare },
  { to: '/newsletter', label: 'Newsletter', icon: Mail },
];

function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState({
    totalUnreadCount: 0,
    pendingOrders: [],
    unreadInquiries: [],
  });
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      const data = await apiFetch('/api/admin/dashboard');
      if (data?.notifications) {
        setNotifications(data.notifications);
      }
    } catch {
      // Handled by apiFetch 401 redirect or silent fallback
    }
  };

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }

    apiFetch('/api/admin/auth/me')
      .then(() => {
        loadNotifications();
      })
      .catch(() => {
        clearAdminSession();
        navigate('/login', { replace: true });
      });

    const onRefresh = () => loadNotifications();
    window.addEventListener(ADMIN_NOTIFICATIONS_EVENT, onRefresh);
    return () => {
      window.removeEventListener(ADMIN_NOTIFICATIONS_EVENT, onRefresh);
    };
  }, [navigate]);

  const pendingOrders = notifications.pendingOrders || [];
  const unreadInquiries = notifications.unreadInquiries || [];
  const totalAlerts = notifications.totalUnreadCount || 0;

  const handleLogout = () => {
    clearAdminSession();
    navigate('/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      {/* Desktop Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <img
            src="/logo_cropped_no_bg.png"
            alt="Joy Africana Luxury"
            className="sidebar-logo"
          />
          <span className="sidebar-admin-pill">Admin</span>
        </div>

        <nav className="sidebar-nav" aria-label="Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'is-active' : ''}`
                }
              >
                <Icon size={17} strokeWidth={1.5} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main-wrap">
        {/* Sticky Top Utility Bar (Desktop & Mobile) */}
        <header className="admin-top-bar">
          <div className="top-bar-left">
            <button
              type="button"
              className="mobile-bar-btn mobile-only"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} strokeWidth={1.5} />
            </button>
            <img
              src="/logo_cropped_no_bg.png"
              alt="Joy Africana Luxury"
              className="mobile-bar-logo mobile-only"
            />
          </div>

          <div className="top-bar-right">
            <div className="notif-wrap">
              <button
                type="button"
                className="notif-bell-btn"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
              >
                <Bell size={18} strokeWidth={1.5} />
                {totalAlerts > 0 && (
                  <span className="notif-badge">{totalAlerts}</span>
                )}
              </button>

              {notifOpen && (
                <div className="notif-popover">
                  <div className="notif-popover-head">
                    <span>Notifications</span>
                  </div>

                  {totalAlerts === 0 ? (
                    <p className="notif-empty">All caught up</p>
                  ) : (
                    <div className="notif-sections">
                      {pendingOrders.length > 0 && (
                        <div className="notif-group">
                          <Link
                            to="/orders"
                            className="notif-group-title"
                            onClick={() => setNotifOpen(false)}
                          >
                            Pending Orders ({pendingOrders.length})
                          </Link>
                          {pendingOrders.slice(0, 3).map((o) => (
                            <Link
                              key={o.id}
                              to="/orders"
                              className="notif-item"
                              onClick={() => setNotifOpen(false)}
                            >
                              #{o.orderNumber} &mdash; {o.customerName || o.customer}
                            </Link>
                          ))}
                        </div>
                      )}

                      {unreadInquiries.length > 0 && (
                        <div className="notif-group">
                          <Link
                            to="/inquiries"
                            className="notif-group-title"
                            onClick={() => setNotifOpen(false)}
                          >
                            Unread Inquiries ({unreadInquiries.length})
                          </Link>
                          {unreadInquiries.slice(0, 3).map((inq) => (
                            <Link
                              key={inq.id}
                              to="/inquiries"
                              className="notif-item"
                              onClick={() => setNotifOpen(false)}
                            >
                              {inq.fullName || inq.name} &mdash; {inq.topic}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="mobile-bar-btn mobile-only"
              aria-label="Sign Out"
              onClick={handleLogout}
            >
              <LogOut size={18} strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      {/* Mobile Slide-Out Drawer */}
      <div
        className={`admin-drawer-backdrop ${drawerOpen ? 'is-open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />
      <aside
        className={`admin-mobile-drawer ${drawerOpen ? 'is-open' : ''}`}
        aria-label="Mobile Admin Navigation"
      >
        <div className="mobile-drawer-head">
          <img
            src="/logo_cropped_no_bg.png"
            alt="Joy Africana Luxury"
            className="sidebar-logo"
          />
          <button
            type="button"
            className="mobile-bar-btn"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'is-active' : ''}`
                }
              >
                <Icon size={17} strokeWidth={1.5} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}

export default AdminLayout;
