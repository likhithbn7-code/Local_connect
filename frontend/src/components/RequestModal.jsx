import { useState } from 'react';
import { requestApi } from '../services/api';
import Alert from './Alert';

function defaultScheduleValue() {
  const next = new Date(Date.now() + 2 * 60 * 60 * 1000);
  next.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(
    next.getHours()
  )}:${pad(next.getMinutes())}`;
}

export default function RequestModal({ service, providerName, onClose, onCreated }) {
  const [scheduledFor, setScheduledFor] = useState(defaultScheduleValue);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!service) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await requestApi.create({
        service: service._id,
        scheduledFor: new Date(scheduledFor).toISOString(),
        address: address.trim(),
        notes: notes.trim(),
      });
      onCreated(res.data.request);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="req-modal-title">
      <div className="modal-card stack-md">
        <div className="row-between">
          <div>
            <h2 id="req-modal-title" style={{ fontSize: 22 }}>
              Request Service
            </h2>
            <p className="muted" style={{ fontSize: 13 }}>
              {service.title} {providerName ? `• ${providerName}` : ''} — ₹
              {Number(service.price).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              close
            </span>
          </button>
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="req-date">Preferred date &amp; time</label>
            <input
              id="req-date"
              type="datetime-local"
              className="input"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="req-address">Service address</label>
            <input
              id="req-address"
              type="text"
              className="input"
              placeholder="House/Flat, Street, Neighborhood"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              minLength={5}
            />
          </div>

          <div className="field">
            <label htmlFor="req-notes">Additional notes (optional)</label>
            <textarea
              id="req-notes"
              className="textarea"
              placeholder="Describe the issue, access instructions, or preferred tools."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
