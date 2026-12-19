import { useEffect, useState } from 'react';
import { apiFetch } from '../services/api';

function NewsletterManager() {
  const [subscribers, setSubscribers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch('/api/admin/newsletter')
      .then((res) => {
        if (cancelled) return;
        setSubscribers(res?.subscribers || []);
        setTotal(res?.total ?? 0);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load newsletter subscribers.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div className="pm-title-wrap">
          <div>
            <span className="dash-eyebrow">Marketing</span>
            <h1 className="dash-title">Newsletter Subscribers</h1>
          </div>
          <span className="pm-count-badge">{loading ? '—' : total}</span>
        </div>
      </div>

      {error && (
        <p className="admin-login-error" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </p>
      )}

      <div
        style={{
          backgroundColor: '#FFFBFD',
          border: '1px solid #EDD8E4',
          overflowX: 'auto',
        }}
      >
        {loading ? (
          <p style={{ padding: '24px', fontSize: '13px', color: '#634D66' }}>
            Loading subscribers…
          </p>
        ) : subscribers.length === 0 ? (
          <p style={{ padding: '24px', fontSize: '13px', color: '#634D66' }}>
            No newsletter subscribers yet.
          </p>
        ) : (
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13px',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid #EDD8E4', backgroundColor: '#F9EFF4' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600, color: '#261129' }}>
                  Email
                </th>
                <th style={{ padding: '12px 16px', fontWeight: 600, color: '#261129' }}>
                  Date Subscribed
                </th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub) => (
                <tr key={sub.id} style={{ borderBottom: '1px solid #EDD8E4' }}>
                  <td style={{ padding: '12px 16px', color: '#261129' }}>{sub.email}</td>
                  <td style={{ padding: '12px 16px', color: '#634D66' }}>
                    {new Date(sub.subscribedAt).toLocaleDateString('en-NG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default NewsletterManager;
