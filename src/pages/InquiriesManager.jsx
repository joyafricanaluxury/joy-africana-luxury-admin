import { useState, useEffect } from 'react';
import { Search, X, Copy, Mail, Trash2 } from 'lucide-react';
import { apiFetch, triggerNotificationsRefresh } from '../services/api';
import './InquiriesManager.css';

const STATUS_TABS = ['All', 'Unread', 'Resolved'];
const TOPICS = [
  'All Topics',
  'Order Inquiry',
  'Sizing & Fit Advice',
  'Product & Body Glue Questions',
  'Delivery & Returns',
  'General Inquiry',
];

function InquiriesManager() {
  const [inquiries, setInquiries] = useState([]);
  const [counts, setCounts] = useState({ all: 0, unread: 0, resolved: 0 });
  const [statusTab, setStatusTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('All Topics');
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [toast, setToast] = useState(null);

  const loadInquiries = async () => {
    try {
      const params = new URLSearchParams();
      if (statusTab !== 'All') params.set('status', statusTab);
      if (topicFilter !== 'All Topics') params.set('topic', topicFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      const qs = params.toString();
      const res = await apiFetch(`/api/admin/inquiries${qs ? `?${qs}` : ''}`);
      const mapped = (res?.items || []).map((i) => ({
        ...i,
        name: i.fullName,
        date: i.createdAt,
      }));
      setInquiries(mapped);
      if (res?.counts) setCounts(res.counts);
    } catch (err) {
      setToast(err.message || 'Failed to load inquiries.');
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadInquiries();
    }, 200);
    return () => clearTimeout(t);
  }, [statusTab, topicFilter, searchQuery]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  const unreadCount = counts.unread ?? 0;
  const filteredInquiries = inquiries;

  const handleToggleStatus = async (inq) => {
    const nextStatus = inq.status === 'Unread' ? 'Resolved' : 'Unread';
    try {
      await apiFetch(`/api/admin/inquiries/${inq.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setSelectedInquiry((prev) =>
        prev ? { ...prev, status: nextStatus } : null
      );
      setToast(
        nextStatus === 'Resolved'
          ? 'Inquiry marked as Resolved'
          : 'Inquiry reopened as Unread'
      );
      triggerNotificationsRefresh();
      await loadInquiries();
    } catch (err) {
      setToast(err.message || 'Failed to update inquiry status.');
    }
  };

  const handleDeleteInquiry = async (inq) => {
    if (!window.confirm(`Delete inquiry from "${inq.name}"?`)) return;
    try {
      await apiFetch(`/api/admin/inquiries/${inq.id}`, {
        method: 'DELETE',
      });
      setSelectedInquiry(null);
      setToast('Inquiry deleted');
      triggerNotificationsRefresh();
      await loadInquiries();
    } catch (err) {
      setToast(err.message || 'Failed to delete inquiry.');
    }
  };

  const handleCopyEmail = (email) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    setToast('Email copied to clipboard');
  };

  return (
    <div className="inq-page">
      {/* Top Header */}
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Client Concierge</span>
            <h1 className="dash-title">Customer Inquiries</h1>
          </div>
          {unreadCount > 0 && (
            <span className="inq-unread-badge">{unreadCount} Unread</span>
          )}
        </div>
      </div>

      {/* Flush-Underline Status Tabs */}
      <div className="om-tabs-bar" role="tablist">
        {STATUS_TABS.map((tab) => {
          const countMap = {
            All: counts.all,
            Unread: counts.unread,
            Resolved: counts.resolved,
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

      {/* Search & Topic Filter Bar */}
      <div className="pm-filters">
        <div className="pm-search-box">
          <Search size={15} strokeWidth={1.5} className="pm-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by sender, email, order #, or message..."
            aria-label="Search inquiries"
          />
        </div>

        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="pm-stock-select"
          aria-label="Filter by topic"
        >
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile-Friendly Inquiry List Items */}
      <div className="pm-list-card">
        {filteredInquiries.length === 0 ? (
          <p className="pm-empty">No inquiries match your current filters.</p>
        ) : (
          filteredInquiries.map((inq) => {
            const isUnread = inq.status === 'Unread';
            const formattedDate = new Date(inq.date).toLocaleDateString(
              'en-NG',
              { month: 'short', day: 'numeric', year: 'numeric' }
            );

            return (
              <article key={inq.id} className="inq-row">
                <div className="inq-left">
                  <div className="inq-top-line">
                    <h2 className="inq-sender">{inq.name}</h2>
                    <span
                      className={`inq-status-pill ${
                        isUnread ? 'is-unread' : 'is-resolved'
                      }`}
                    >
                      {inq.status}
                    </span>
                    <span className="inq-topic-pill">{inq.topic}</span>
                    {inq.orderNumber && (
                      <span className="inq-order-pill">{inq.orderNumber}</span>
                    )}
                  </div>
                  <p className="inq-preview">{inq.message}</p>
                </div>

                <div className="inq-right">
                  <span className="inq-date">{formattedDate}</span>
                  <button
                    type="button"
                    className="cm-action-btn"
                    onClick={() => setSelectedInquiry(inq)}
                  >
                    View Message
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Inquiry Detail Drawer */}
      <div
        className={`pm-drawer-backdrop ${selectedInquiry ? 'is-open' : ''}`}
        onClick={() => setSelectedInquiry(null)}
        aria-hidden={!selectedInquiry}
      />
      <aside
        className={`pm-drawer ${selectedInquiry ? 'is-open' : ''}`}
        aria-label="Inquiry Details"
      >
        {selectedInquiry && (
          <>
            <div className="pm-drawer-head">
              <h2>{selectedInquiry.name}</h2>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedInquiry(null)}
              >
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>

            <div className="inq-drawer-body">
              <div className="inq-meta-card">
                <div className="inq-meta-row">
                  <span
                    className={`inq-status-pill ${
                      selectedInquiry.status === 'Unread'
                        ? 'is-unread'
                        : 'is-resolved'
                    }`}
                  >
                    {selectedInquiry.status}
                  </span>
                  <span className="inq-date">
                    {new Date(selectedInquiry.date).toLocaleDateString(
                      'en-NG',
                      { year: 'numeric', month: 'long', day: 'numeric' }
                    )}
                  </span>
                </div>

                <div className="inq-email-row">
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="inq-email-link"
                  >
                    <Mail size={14} />
                    <span>{selectedInquiry.email}</span>
                  </a>
                  <button
                    type="button"
                    className="inq-copy-btn"
                    onClick={() => handleCopyEmail(selectedInquiry.email)}
                  >
                    <Copy size={12} />
                    <span>Copy Email</span>
                  </button>
                </div>

                <div className="inq-badges-row">
                  <span className="inq-topic-pill">
                    {selectedInquiry.topic}
                  </span>
                  {selectedInquiry.orderNumber && (
                    <span className="inq-order-pill">
                      {selectedInquiry.orderNumber}
                    </span>
                  )}
                </div>
              </div>

              <div className="inq-message-box">
                <p>{selectedInquiry.message}</p>
              </div>

              <div className="inq-drawer-actions">
                <button
                  type="button"
                  className="btn-primary inq-toggle-btn"
                  onClick={() => handleToggleStatus(selectedInquiry)}
                >
                  {selectedInquiry.status === 'Unread'
                    ? 'Mark as Resolved'
                    : 'Reopen as Unread'}
                </button>
                <button
                  type="button"
                  className="cm-action-btn cm-delete-btn"
                  onClick={() => handleDeleteInquiry(selectedInquiry)}
                >
                  <Trash2 size={14} />
                  <span>Delete Inquiry</span>
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

      {toast && (
        <div className="cm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

export default InquiriesManager;
