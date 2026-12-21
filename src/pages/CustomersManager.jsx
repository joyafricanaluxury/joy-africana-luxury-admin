import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatNaira } from '../data/seed';
import './CustomersManager.css';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'JA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function CustomersManager() {
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (providerFilter !== 'all') params.set('provider', providerFilter);
      const qs = params.toString();
      apiFetch(`/api/admin/customers${qs ? `?${qs}` : ''}`)
        .then((res) => {
          const items = (res?.items || []).map((c) => ({
            ...c,
            provider: c.authProvider,
            joinedDate: c.createdAt,
            savedAddress: {
              region: c.savedRegion || '',
              streetAddress: c.savedStreetAddress || '',
            },
          }));
          setCustomers(items);
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(t);
  }, [searchQuery, providerFilter]);

  const filteredCustomers = customers;

  const handleSelectCustomer = async (cust) => {
    setSelectedCustomer(cust);
    setCustomerOrders([]);
    try {
      const res = await apiFetch(`/api/admin/customers/${cust.id}`);
      if (res?.customer) {
        const c = res.customer;
        setSelectedCustomer({
          ...c,
          provider: c.authProvider,
          joinedDate: c.createdAt,
          savedAddress: c.savedDeliveryZone
            ? {
                ...c.savedDeliveryZone,
                streetAddress: c.savedStreetAddress || '',
              }
            : { streetAddress: c.savedStreetAddress || '' },
        });
      }
      setCustomerOrders(
        (res?.orders || []).map((o) => ({
          ...o,
          total: o.totalAmount,
          status: o.orderStatus,
          date: o.createdAt,
        }))
      );
    } catch {
      // ignore
    }
  };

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
                      {cust.email}
                      {cust.phone ? ` · ${cust.phone}` : ''}
                    </p>
                    <p className="cust-region">
                      {cust.savedAddress?.region
                        ? [cust.savedAddress.region, cust.savedAddress.city]
                            .filter(Boolean)
                            .join(', ')
                        : 'No saved address'}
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
                    onClick={() => handleSelectCustomer(cust)}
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
                {selectedCustomer.savedAddress?.streetAddress ||
                selectedCustomer.savedAddress?.region ? (
                  <>
                    {selectedCustomer.savedAddress?.streetAddress && (
                      <p>{selectedCustomer.savedAddress.streetAddress}</p>
                    )}
                    <p>
                      {[
                        selectedCustomer.savedAddress?.region,
                        selectedCustomer.savedAddress?.city,
                        selectedCustomer.savedAddress?.state,
                        selectedCustomer.savedAddress?.country,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </>
                ) : (
                  <p className="empty-note">No saved delivery address yet.</p>
                )}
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
