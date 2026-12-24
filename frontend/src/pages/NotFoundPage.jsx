import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="page-section">
      <div className="container">
        <div className="state-box" style={{ maxWidth: 520, margin: '0 auto' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 36 }}>
            explore_off
          </span>
          <h1 style={{ fontSize: 28 }}>Page not found</h1>
          <p className="muted">The page you&apos;re looking for doesn&apos;t exist or moved.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
