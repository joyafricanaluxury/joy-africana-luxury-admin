import { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { adminStore } from '../services/adminStore';
import { formatNaira } from '../data/seed';
import './CustomersManager.css';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'JA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function CustomersManager() {
  const [customers] = useState(() => adminStore.getCustomers());
  const [orders] = useState(() => adminStore.getOrders());
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (providerFilter !== 'all' && c.provider !== providerFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery, providerFilter]);

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter(
      (o) =>
        o.customer.toLowerCase() === selectedCustomer.name.toLowerCase()
    );
  }, [orders, selectedCustomer]);

  return (
    <div className="cust-page">
      {/* Top Header */}
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Directory</span>
            <h1 className="dash-title">Registered Customers</h1>
          </div>
          <span className="pm-count-badge">{customers.length}</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="pm-filters">
        <div className="pm-search-box">
          <Search size={15} strokeWidth={1.5} className="pm-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or phone..."
            aria-label="Search customers"
          />
        </div>

        <select
          value={providerFilter}
          onChange={(e) => setProviderFilter(e.target.value)}
          className="pm-stock-select"
          aria-label="Filter by sign-in method"
        >
          <option value="all">All Accounts</option>
          <option value="email">Email &amp; Password</option>
          <option value="google">Google</option>
        </select>
      </div>

      {/* Vertical List Items */}
      <div className="pm-list-card">
        {filteredCustomers.length === 0 ? (
          <p className="pm-empty">No customers match your current search.</p>
        ) : (
          filteredCustomers.map((cust) => {
            const joined = new Date(cust.joinedDate).toLocaleDateString(
              'en-NG',
              { year: 'numeric', month: 'short', day: 'numeric' }
            );

            return (
              <article key={cust.id} className="cust-row">
                <div className="cust-left">
                  <div className="cust-avatar" aria-hidden="true">
                    {getInitials(cust.name)}
                  </div>
                  <div className="cust-info">
                    <div className="cust-name-row">
                      <h2 className="cust-name">{cust.name}</h2>
                      <span className="cust-provider-pill">
                        {cust.provider === 'google' ? 'Google' : 'Email'}
                      </span>
                    </div>
                    <p className="cust-contact">
                      {cust.email} &middot; {cust.phone}
                    </p>
                    <p className="cust-region">
                      {cust.savedAddress?.region}, {cust.savedAddress?.city}
                    </p>
                  </div>
                </div>

                <div className="cust-right">
                  <div className="cust-stats">
                    <span>{cust.ordersCount} Orders</span>
                    <strong>{formatNaira(cust.totalSpent)}</strong>
                    <span className="cust-joined">Joined {joined}</span>
                  </div>
                  <button
                    type="button"
                    className="cm-action-btn"
                    onClick={() => setSelectedCustomer(cust)}
                  >
                    View Details
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Customer Detail Slide-Over Drawer */}
      <div
        className={`pm-drawer-backdrop ${selectedCustomer ? 'is-open' : ''}`}
        onClick={() => setSelectedCustomer(null)}
        aria-hidden={!selectedCustomer}
      />
      <aside
        className={`pm-drawer ${selectedCustomer ? 'is-open' : ''}`}
        aria-label="Customer Details"
      >
        {selectedCustomer && (
          <>
            <div className="pm-drawer-head">
              <h2>{selectedCustomer.name}</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedCustomer(null)}
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <div className="cust-drawer-body">
              <div className="cust-detail-block">
                <h3>Account Information</h3>
                <p>
                  <strong>Email:</strong> {selectedCustomer.email}
                </p>
                <p>
                  <strong>Phone:</strong> {selectedCustomer.phone}
                </p>
                <p>
                  <strong>Sign-In Method:</strong>{' '}
                  {selectedCustomer.provider === 'google'
                    ? 'Google Sign-In'
                    : 'Email & Password'}
                </p>
                <p>
                  <strong>Joined:</strong>{' '}
                  {new Date(selectedCustomer.joinedDate).toLocaleDateString(
                    'en-NG',
                    { year: 'numeric', month: 'long', day: 'numeric' }
                  )}
                </p>
              </div>

              <div className="cust-detail-block">
                <h3>Saved Doorstep Delivery Address</h3>
                <p>{selectedCustomer.savedAddress.streetAddress}</p>
                <p>
                  {selectedCustomer.savedAddress.region},{' '}
                  {selectedCustomer.savedAddress.city},{' '}
                  {selectedCustomer.savedAddress.state},{' '}
                  {selectedCustomer.savedAddress.country}
                </p>
              </div>

              <div className="cust-detail-block">
                <h3>Placed Orders ({customerOrders.length})</h3>
                {customerOrders.length === 0 ? (
                  <p className="empty-note">No orders placed yet.</p>
                ) : (
                  <div className="cust-orders-list">
                    {customerOrders.map((o) => {
                      const statusSlug = o.status
                        .toLowerCase()
                        .replace(/\s+/g, '-');
                      return (
                        <div key={o.id} className="cust-order-mini">
                          <div>
                            <strong>#{o.orderNumber}</strong>
                            <span>
                              {new Date(o.date).toLocaleDateString('en-NG', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="cust-order-mini-right">
                            <span className={`status-pill status-${statusSlug}`}>
                              {o.status}
                            </span>
                            <strong>{formatNaira(o.total)}</strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

export default CustomersManager;
