import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi } from '../services/api';
import Alert from '../components/Alert';

export default function LandingPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    categoryApi
      .list()
      .then((res) => {
        if (active) setCategories(res.data.categories || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div className="lc-enter">
            <span className="badge badge-amber">
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                verified
              </span>
              Hyperlocal Services Marketplace
            </span>
            <h1 className="hero-title">Local services, connected with people nearby.</h1>
            <p className="hero-subtitle">
              Discover skilled electricians, plumbers, cleaners, carpenters, and mechanics in your
              neighborhood. Compare transparent pricing and connect directly with professionals.
            </p>
            <div className="row-wrap">
              <Link to="/explore" className="btn btn-primary">
                <span className="material-symbols-outlined">search</span>
                Explore Services
              </Link>
              <Link to="/role-selection" className="btn btn-outline">
                Join as Customer or Provider
              </Link>
            </div>
          </div>

          <aside className="hero-panel lc-enter-delay">
            <h3>Built for trust &amp; speed</h3>
            <div className="hero-stat-row">
              <span className="hero-stat-icon">
                <span className="material-symbols-outlined">shield_person</span>
              </span>
              <div>
                <strong>Role-Protected Accounts</strong>
                <p style={{ fontSize: 13, opacity: 0.86 }}>
                  Dedicated customer and provider portals secured with JWT and bcryptjs.
                </p>
              </div>
            </div>
            <div className="hero-stat-row">
              <span className="hero-stat-icon">
                <span className="material-symbols-outlined">sell</span>
              </span>
              <div>
                <strong>Transparent Pricing</strong>
                <p style={{ fontSize: 13, opacity: 0.86 }}>
                  Filter live listings by category, keyword, and price range before reaching out.
                </p>
              </div>
            </div>
            <div className="hero-stat-row">
              <span className="hero-stat-icon">
                <span className="material-symbols-outlined">map</span>
              </span>
              <div>
                <strong>Location-Ready Architecture</strong>
                <p style={{ fontSize: 13, opacity: 0.86 }}>
                  GeoJSON provider coordinates power nearby map discovery and radius filtering.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="page-section" style={{ paddingTop: 24 }}>
        <div className="container stack-lg">
          <div className="row-between">
            <div>
              <h2 style={{ fontSize: 30 }}>Browse Service Categories</h2>
              <p className="muted">Live categories loaded straight from MongoDB Atlas.</p>
            </div>
            <Link to="/explore" className="btn btn-outline btn-sm">
              View All Services
            </Link>
          </div>

          {error && <Alert type="error" message={error} />}

          {loading ? (
            <div className="state-box">
              <p className="muted">Loading categories...</p>
            </div>
          ) : categories.length === 0 && !error ? (
            <div className="state-box">
              <span className="material-symbols-outlined">category</span>
              <p className="muted">No service categories are available yet.</p>
            </div>
          ) : (
            <div className="grid-auto">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="category-card"
                >
                  <span className="icon-box">
                    <span className="material-symbols-outlined">{cat.icon || 'home_repair_service'}</span>
                  </span>
                  <div className="stack-sm" style={{ gap: 4 }}>
                    <strong style={{ color: 'var(--primary)' }}>{cat.name}</strong>
                    <span className="muted" style={{ fontSize: 13 }}>
                      {cat.description || 'Explore nearby providers in this category.'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
