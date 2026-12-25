import { Link } from 'react-router-dom';

export default function RoleSelectionPage() {
  return (
    <section className="page-section">
      <div className="container stack-lg" style={{ maxWidth: 860 }}>
        <div style={{ textAlign: 'center' }} className="stack-sm lc-enter">
          <h1 style={{ fontSize: 36 }}>How would you like to use Local Connect?</h1>
          <p className="muted" style={{ fontSize: 16 }}>
            Choose your role to create an account or sign in to the right workspace.
          </p>
        </div>

        <div className="grid-2 lc-enter-delay">
          <div className="card stack-md">
            <span className="icon-box" style={{ width: 52, height: 52 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 26 }}>
                person_search
              </span>
            </span>
            <div className="stack-sm">
              <h2 style={{ fontSize: 24 }}>I need a local service</h2>
              <p className="muted">
                Browse categories, compare real service listings and prices, and manage your
                profile and service requests.
              </p>
            </div>
            <div className="row-wrap" style={{ marginTop: 'auto' }}>
              <Link to="/auth?role=customer&mode=register" className="btn btn-primary">
                Join as Customer
              </Link>
              <Link to="/auth?role=customer&mode=login" className="btn btn-outline">
                Customer Sign In
              </Link>
            </div>
          </div>

          <div className="card stack-md" style={{ borderColor: 'var(--forest-deep)' }}>
            <span
              className="icon-box"
              style={{ width: 52, height: 52, background: 'var(--amber-soft)', color: 'var(--secondary)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 26 }}>
                home_repair_service
              </span>
            </span>
            <div className="stack-sm">
              <h2 style={{ fontSize: 24 }}>I offer a service</h2>
              <p className="muted">
                Create your business profile, set your service area and hours, list services with
                transparent pricing, and control availability.
              </p>
            </div>
            <div className="row-wrap" style={{ marginTop: 'auto' }}>
              <Link to="/auth?role=provider&mode=register" className="btn btn-secondary">
                Join as Provider
              </Link>
              <Link to="/auth?role=provider&mode=login" className="btn btn-outline">
                Provider Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
