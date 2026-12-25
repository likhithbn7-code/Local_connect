import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = searchParams.get('role') === 'provider' ? 'provider' : 'customer';

  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMode(searchParams.get('mode') === 'register' ? 'register' : 'login');
    if (searchParams.get('role') === 'provider') setRole('provider');
    if (searchParams.get('role') === 'customer') setRole('customer');
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const from = location.state?.from;
      const fallback =
        user.role === 'admin'
          ? '/admin'
          : user.role === 'provider'
            ? '/provider/dashboard'
            : '/explore';
      navigate(from || fallback, { replace: true });
    }
  }, [isAuthenticated, user, location.state, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      let signedInUser;
      if (mode === 'login') {
        signedInUser = await login({ email: email.trim(), password });
      } else {
        signedInUser = await register({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          role,
        });
      }

      const from = location.state?.from;
      const fallback =
        signedInUser.role === 'admin'
          ? '/admin'
          : signedInUser.role === 'provider'
            ? '/provider/dashboard'
            : '/explore';
      navigate(from || fallback, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const isProvider = role === 'provider';

  return (
    <section className="page-section">
      <div className="container">
        <div className="auth-layout lc-enter">
          <div className="auth-brand-panel">
            <div className="stack-md">
              <span className="badge badge-amber" style={{ width: 'fit-content' }}>
                {mode === 'register'
                  ? isProvider
                    ? 'Provider Onboarding'
                    : 'Customer Account'
                  : 'Welcome Back'}
              </span>
              <h2>
                {isProvider
                  ? 'Grow your local business with direct customer requests.'
                  : 'Find skilled professionals right in your neighborhood.'}
              </h2>
              <p style={{ opacity: 0.88 }}>
                Your account is secured with bcrypt password hashing and signed JWT tokens stored
                in your local browser session.
              </p>
            </div>
            <div className="stack-sm" style={{ fontSize: 13, opacity: 0.82 }}>
              <span>• Real MongoDB Atlas persistence</span>
              <span>• Role-based dashboards for customers and providers</span>
              <span>• Update profile, password, and service availability anytime</span>
            </div>
          </div>

          <div className="card">
            <div className="tab-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Create Account
              </button>
            </div>

            <form className="form-grid" onSubmit={handleSubmit}>
              <Alert type="error" message={error} onDismiss={() => setError('')} />

              {mode === 'register' && (
                <>
                  <div className="field">
                    <label>Account type</label>
                    <div className="row-wrap">
                      <button
                        type="button"
                        className={`cat-pill ${role === 'customer' ? 'active' : ''}`}
                        onClick={() => setRole('customer')}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 17 }}>
                          person
                        </span>
                        Customer
                      </button>
                      <button
                        type="button"
                        className={`cat-pill ${role === 'provider' ? 'active' : ''}`}
                        onClick={() => setRole('provider')}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 17 }}>
                          home_repair_service
                        </span>
                        Service Provider
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="fullName">Full name</label>
                    <input
                      id="fullName"
                      type="text"
                      className="input"
                      placeholder="e.g. Arjun Nair"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      minLength={2}
                    />
                  </div>
                </>
              )}

              <div className="field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {mode === 'register' && (
                <div className="field">
                  <label htmlFor="phone">Phone number (optional)</label>
                  <input
                    id="phone"
                    type="tel"
                    className="input"
                    placeholder="+91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  className="input"
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : isProvider
                      ? 'Create Provider Account'
                      : 'Create Customer Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
