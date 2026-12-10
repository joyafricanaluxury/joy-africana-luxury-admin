import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { adminAuth } from '../services/adminStore';
import './AdminLogin.css';

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@joyafricanaluxury.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = adminAuth.login(email, password);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    navigate('/', { replace: true });
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <img
            src="/logo_cropped_no_bg.png"
            alt="Joy Africana Luxury"
            className="admin-login-logo"
          />
          <span className="admin-portal-label">Admin Portal</span>
          <h1 className="admin-login-title">Store Administration</h1>
        </div>

        <form className="admin-login-form" onSubmit={handleSubmit}>
          {errorMsg && (
            <p className="admin-login-error" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="admin-field">
            <label htmlFor="admin-email">Email Address</label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-password">Password</label>
            <div className="admin-input-wrap">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
              <button
                type="button"
                className="admin-eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary admin-login-submit">
            Sign In
          </button>
        </form>

        <p className="admin-demo-hint">
          Demo: <strong>admin@joyafricanaluxury.com</strong> /{' '}
          <strong>admin123</strong>
        </p>
      </div>
    </main>
  );
}

export default AdminLogin;
