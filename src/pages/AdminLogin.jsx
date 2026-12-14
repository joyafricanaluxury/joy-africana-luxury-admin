import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALLOWED_ADMIN_EMAIL, GOOGLE_CLIENT_ID } from '../config/env';
import { apiFetch, getAdminToken, setAdminSession } from '../services/api';
import './AdminLogin.css';

function AdminLogin() {
  const navigate = useNavigate();
  const googleBtnRef = useRef(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (getAdminToken()) {
      navigate('/', { replace: true });
      return;
    }

    const handleCredentialResponse = async (response) => {
      if (!response?.credential) {
        setErrorMsg('Google sign-in did not return a valid credential.');
        return;
      }
      setErrorMsg('');
      setVerifying(true);
      try {
        const res = await apiFetch('/api/admin/auth/google', {
          method: 'POST',
          body: JSON.stringify({ idToken: response.credential }),
        });
        if (res?.token && res?.admin) {
          setAdminSession(res.token, res.admin);
          navigate('/', { replace: true });
        } else {
          setErrorMsg('Unexpected response from server.');
        }
      } catch (err) {
        window.google?.accounts?.id?.disableAutoSelect();
        if (err.status === 403 || err.code === 'ADMIN_ACCESS_DENIED') {
          setErrorMsg(
            `Access denied. Only ${ALLOWED_ADMIN_EMAIL} is authorized to access this admin portal.`
          );
        } else {
          setErrorMsg(err.message || 'Google sign-in failed.');
        }
      } finally {
        setVerifying(false);
      }
    };

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [navigate]);

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <img
            src="/logo_cropped_no_bg.png"
            alt="Joy Africana Luxury"
            className="admin-login-logo"
          />
          <span className="admin-portal-label">
            JOY AFRICANA LUXURY — Admin Portal
          </span>
          <h1 className="admin-login-title">Store Administration</h1>
          <p
            style={{
              marginTop: '10px',
              fontSize: '13px',
              lineHeight: 1.5,
              color: 'var(--ink-muted)',
              textAlign: 'center',
            }}
          >
            Sign in with the authorized administrator Google account to manage
            your store.
          </p>
        </div>

        {errorMsg && (
          <p
            className="admin-login-error"
            role="alert"
            style={{ marginBottom: '16px' }}
          >
            {errorMsg}
          </p>
        )}

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            marginTop: '8px',
          }}
        >
          <div ref={googleBtnRef} />
          {verifying && (
            <p style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
              Verifying administrator access…
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

export default AdminLogin;
