import { useState, useEffect } from 'react';
import { Search, X, MessageCircle } from 'lucide-react';
import { apiFetch, resolveImageUrl, triggerNotificationsRefresh } from '../services/api';
import { formatNaira } from '../data/seed';
import './OrdersManager.css';

const STATUS_TABS = [
  'All',
  'Processing',
  'Out for Delivery',
  'Ready for Pickup',
  'Delivered',
  'Cancelled',
];

const ORDER_STATUSES = [
  'Processing',
  'Out for Delivery',
  'Ready for Pickup',
  'Delivered',
  'Cancelled',
];

function OrdersManager() {
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    processing: 0,
    outForDelivery: 0,
    readyForPickup: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [toast, setToast] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusTab !== 'All') params.set('orderStatus', statusTab);
      if (fulfillmentFilter !== 'all') params.set('deliveryMethod', fulfillmentFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const qs = params.toString();
      const res = await apiFetch(`/api/admin/orders${qs ? `?${qs}` : ''}`);
      const mapped = (res?.items || []).map((o) => ({
        ...o,
        customer: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        region: o.shippingRegion,
        total: o.totalAmount,
        status: o.orderStatus,
        date: o.createdAt,
      }));
      setOrders(mapped);
      if (res?.counts) setCounts(res.counts);
    } catch (err) {
      setToast(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadOrders();
    }, 200);
    return () => clearTimeout(t);
  }, [statusTab, fulfillmentFilter, searchQuery]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredOrders = orders;

  const openOrderDrawer = async (order) => {
    setSelectedOrder(order);
    setSelectedStatus(order.status);
    setConfirmOpen(false);
    try {
      const detail = await apiFetch(`/api/admin/orders/${order.id}`);
      if (detail?.order) {
        const o = detail.order;
        setSelectedOrder({
          ...o,
          customer: o.customerName,
          email: o.customerEmail,
          phone: o.customerPhone,
          region: o.shippingRegion,
          shippingAddress:
            o.deliveryMethod === 'doorstep'
              ? {
                  streetAddress: o.shippingStreetAddress || '',
                  region: o.shippingRegion || '',
                  city: o.shippingCity || '',
                  state: o.shippingState || '',
                  country: o.shippingCountry || '',
                  notes: o.deliveryNotes || '',
                }
              : null,
          total: o.totalAmount,
          status: o.orderStatus,
          date: o.createdAt,
          items: (detail.items || []).map((it) => ({
            ...it,
            name: it.productNameSnapshot,
            selectedColor: it.colourNameSnapshot,
            selectedSize: it.sizeLabelSnapshot,
            image: resolveImageUrl(it.imageUrlSnapshot || ''),
            price: it.unitPriceSnapshot,
          })),
          statusHistory: detail.statusHistory || [],
        });
        setSelectedStatus(o.orderStatus);
      }
    } catch (err) {
      setToast(err.message || 'Failed to load order details.');
    }
  };

  const handleConfirmStatusUpdate = async () => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      await apiFetch(`/api/admin/orders/${selectedOrder.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus: selectedStatus }),
      });
      setSelectedOrder((prev) =>
        prev ? { ...prev, status: selectedStatus, orderStatus: selectedStatus } : null
      );
      setConfirmOpen(false);
      setToast(`Order #${selectedOrder.orderNumber} updated to "${selectedStatus}"`);
      triggerNotificationsRefresh();
      await loadOrders();
    } catch (err) {
      setToast(err.message || 'Failed to update order status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="om-page">
      {/* Top Header */}
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Fulfillment</span>
            <h1 className="dash-title">Orders</h1>
          </div>
          <span className="pm-count-badge">{counts.all}</span>
        </div>
      </div>

      {/* Flush-Underline Status Tabs */}
      <div className="om-tabs-bar" role="tablist">
        {STATUS_TABS.map((tab) => {
          const countMap = {
            All: counts.all,
            Processing: counts.processing,
            'Out for Delivery': counts.outForDelivery,
            'Ready for Pickup': counts.readyForPickup,
            Delivered: counts.delivered,
            Cancelled: counts.cancelled,
          };
          const count = countMap[tab] ?? 0;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusTab === tab}
              className={`om-tab ${statusTab === tab ? 'is-active' : ''}`}
              onClick={() => setStatusTab(tab)}
            >
              <span>{tab}</span>
              <span className="cm-tab-badge">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Fulfillment Filter Bar */}
      <div className="pm-filters">
        <div className="pm-search-box">
          <Search size={15} strokeWidth={1.5} className="pm-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order #, Customer Name, or Phone..."
            aria-label="Search orders"
          />
        </div>

        <select
          value={fulfillmentFilter}
          onChange={(e) => setFulfillmentFilter(e.target.value)}
          className="pm-stock-select"
          aria-label="Filter by fulfillment method"
        >
          <option value="all">All Fulfillment</option>
          <option value="doorstep">Doorstep Delivery</option>
          <option value="pickup">Pick Up at the Store</option>
        </select>
      </div>

      {/* Mobile-Friendly Order List Items */}
      <div className="pm-list-card">
        {filteredOrders.length === 0 ? (
          <p className="pm-empty">No orders match your current filters.</p>
        ) : (
          filteredOrders.map((order) => {
            const statusSlug = order.status.toLowerCase().replace(/\s+/g, '-');
            const itemCount =
              order.itemCount ??
              order.items?.reduce((sum, i) => sum + i.quantity, 0) ??
              1;
            const formattedDate = new Date(order.date).toLocaleDateString(
              'en-NG',
              { month: 'short', day: 'numeric', year: 'numeric' }
            );
            const fulfillmentText =
              order.deliveryMethod === 'pickup'
                ? 'Pick Up at the Store'
                : `Doorstep Delivery • ${order.region || 'Abuja'}`;

            return (
              <article key={order.id} className="om-row">
                <div className="om-left">
                  <div className="om-top-line">
                    <span className="om-number">#{order.orderNumber}</span>
                    <span className={`status-pill status-${statusSlug}`}>
                      {order.status}
                    </span>
                  </div>
                  <p className="om-customer">
                    {order.customer} &middot; {order.phone}
                  </p>
                  <p className="om-fulfillment">{fulfillmentText}</p>
                </div>

                <div className="om-right">
                  <div className="om-meta">
                    <span>
                      {itemCount} {itemCount === 1 ? 'item' : 'items'}
                    </span>
                    <span>{formattedDate}</span>
                    <strong className="om-total">
                      {formatNaira(order.total)}
                    </strong>
                  </div>

                  <div className="om-actions">
                    <button
                      type="button"
                      className="cm-action-btn"
                      onClick={() => openOrderDrawer(order)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Order Detail Slide-Over Drawer */}
      <div
        className={`pm-drawer-backdrop ${selectedOrder ? 'is-open' : ''}`}
        onClick={() => setSelectedOrder(null)}
        aria-hidden={!selectedOrder}
      />
      <aside
        className={`pm-drawer ${selectedOrder ? 'is-open' : ''}`}
        aria-label="Order Details"
      >
        {selectedOrder && (
          <>
            <div className="pm-drawer-head">
              <h2>#{selectedOrder.orderNumber}</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <div className="om-drawer-body">
              {/* Order Header & Live Status Updater */}
              <div className="om-drawer-block">
                <div className="om-drawer-meta-row">
                  <span>
                    {new Date(selectedOrder.date).toLocaleDateString('en-NG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="om-paid-pill">
                    Paid via {selectedOrder.paymentMethod || 'Payment Gateway'}
                  </span>
                </div>

                <div className="admin-field" style={{ marginTop: '14px' }}>
                  <label htmlFor="om-detail-status">Update Order Status</label>
                  <div className="om-status-updater-row">
                    <select
                      id="om-detail-status"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="om-detail-select"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn-primary om-update-status-btn"
                      disabled={selectedStatus === selectedOrder.status}
                      onClick={() => setConfirmOpen(true)}
                    >
                      Update Status
                    </button>
                  </div>
                </div>
              </div>

              {/* Customer & Fulfilment Card */}
              <div className="om-fulfillment-card">
                <h3>Customer &amp; Fulfilment</h3>
                <p>
                  <strong>{selectedOrder.customer}</strong>
                </p>
                <p>{selectedOrder.email}</p>
                <p>{selectedOrder.phone}</p>

                {selectedOrder.phone && (
                  <a
                    href={`https://wa.me/${selectedOrder.phone.replace(
                      /[^0-9]/g,
                      ''
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="om-wa-link"
                  >
                    <MessageCircle size={13} />
                    <span>Chat on WhatsApp</span>
                  </a>
                )}

                <div className="om-address-box">
                  {selectedOrder.deliveryMethod === 'pickup' ||
                  !selectedOrder.shippingAddress ? (
                    <p>
                      <strong>Pick Up at the Store</strong> &mdash; Mercigold
                      Plaza, opposite Jedo Housing Estate, Lugbe, Airport Road,
                      Abuja, Nigeria
                    </p>
                  ) : (
                    <>
                      <p>
                        <strong>Doorstep Delivery</strong>
                      </p>
                      <p>{selectedOrder.shippingAddress.streetAddress}</p>
                      <p>
                        {selectedOrder.shippingAddress.region},{' '}
                        {selectedOrder.shippingAddress.city},{' '}
                        {selectedOrder.shippingAddress.state},{' '}
                        {selectedOrder.shippingAddress.country}
                      </p>
                      {selectedOrder.shippingAddress.notes && (
                        <p className="om-note">
                          Note: {selectedOrder.shippingAddress.notes}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Itemized Ordered Pieces */}
              <div className="om-drawer-block">
                <h3>Ordered Pieces</h3>
                <div className="om-items-list">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="om-item-row">
                      <div className="om-item-thumb">
                        <img src={item.image} alt={item.name} />
                      </div>
                      <div className="om-item-info">
                        <strong>{item.name}</strong>
                        <p>
                          Qty: {item.quantity} &times; {formatNaira(item.price)}
                          {item.selectedColor
                            ? ` • ${item.selectedColor}`
                            : ''}
                          {item.selectedSize ? ` • ${item.selectedSize}` : ''}
                        </p>
                      </div>
                      <strong className="om-item-sub">
                        {formatNaira(item.price * item.quantity)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="om-financial-card">
                <div className="om-fin-line">
                  <span>Subtotal</span>
                  <span>
                    {formatNaira(
                      selectedOrder.subtotal ?? selectedOrder.total
                    )}
                  </span>
                </div>
                <div className="om-fin-line">
                  <span>Delivery Fee</span>
                  <span>
                    {selectedOrder.deliveryFee === 0
                      ? 'Free'
                      : formatNaira(selectedOrder.deliveryFee ?? 0)}
                  </span>
                </div>
                <div className="om-fin-line om-fin-total">
                  <span>Total</span>
                  <span>{formatNaira(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </aside>

      {/* Two-Step Confirmation Modal */}
      {confirmOpen && selectedOrder && (
        <div
          className="cm-modal-backdrop"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="cm-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cm-modal-head">
              <h2>Update Order Status?</h2>
              <button
                type="button"
                aria-label="Close confirmation"
                onClick={() => setConfirmOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="om-confirm-body">
              Are you sure you want to change order{' '}
              <strong>#{selectedOrder.orderNumber}</strong> from{' '}
              <strong>{selectedOrder.status}</strong> to{' '}
              <strong>{selectedStatus}</strong>?
            </p>
            <div className="cm-modal-foot" style={{ marginTop: '22px' }}>
              <button
                type="button"
                className="btn-outline-plum"
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={updatingStatus}
                onClick={handleConfirmStatusUpdate}
              >
                {updatingStatus ? 'Updating…' : 'Yes, Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="cm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

export default OrdersManager;
