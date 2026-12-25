const UNIT_LABELS = {
  fixed: 'fixed',
  hourly: '/ hr',
  per_visit: '/ visit',
};

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
};

export default function ServiceCard({ service, actions }) {
  const symbol = CURRENCY_SYMBOLS[service.currency] || `${service.currency} `;
  const unit = UNIT_LABELS[service.priceUnit] || service.priceUnit;

  return (
    <article className="service-card">
      <div className="stack-sm">
        <div className="row-between">
          <span className="badge badge-primary">
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
              {service.category?.icon || 'home_repair_service'}
            </span>
            {service.category?.name || 'Service'}
          </span>
          <span className={`badge ${service.isAvailable ? 'badge-success' : 'badge-neutral'}`}>
            {service.isAvailable ? 'Available' : 'Paused'}
          </span>
        </div>

        <h3 style={{ fontSize: 19, marginTop: 6 }}>{service.title}</h3>
        <p className="muted" style={{ fontSize: 14 }}>
          {service.description}
        </p>

        {service.tags?.length > 0 && (
          <div className="row-wrap" style={{ gap: 6, marginTop: 4 }}>
            {service.tags.map((tag) => (
              <span key={tag} className="badge badge-neutral" style={{ fontWeight: 500 }}>
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="stack-sm" style={{ borderTop: '1px solid var(--surface-high)', paddingTop: 12 }}>
        <div className="row-between">
          <div>
            <span className="service-price">
              {symbol}
              {Number(service.price).toLocaleString()}
            </span>{' '}
            <span className="muted" style={{ fontSize: 13 }}>
              {unit}
            </span>
          </div>
          <span className="muted" style={{ fontSize: 13 }}>
            ~{service.durationMinutes || 60} mins
          </span>
        </div>

        {service.provider?.fullName && (
          <div className="muted" style={{ fontSize: 13 }}>
            Provided by <strong>{service.provider.fullName}</strong>
          </div>
        )}

        {actions && <div className="row-wrap" style={{ marginTop: 6 }}>{actions}</div>}
      </div>
    </article>
  );
}
