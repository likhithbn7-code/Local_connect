export default function Alert({ type = 'info', message, onDismiss }) {
  if (!message) return null;

  const icon =
    type === 'error' ? 'error' : type === 'success' ? 'check_circle' : 'info';

  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="material-symbols-outlined">{icon}</span>
      <span style={{ flex: 1 }}>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            padding: 0,
            lineHeight: 1,
          }}
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      )}
    </div>
  );
}
