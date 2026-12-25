import { useState } from 'react';
import { reviewApi } from '../services/api';
import Alert from './Alert';

export default function ReviewModal({ requestItem, onClose, onCreated }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!requestItem) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await reviewApi.create({
        request: requestItem._id,
        rating,
        comment: comment.trim(),
      });
      onCreated(res.data.review, requestItem._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rev-modal-title">
      <div className="modal-card stack-md">
        <div className="row-between">
          <div>
            <h2 id="rev-modal-title" style={{ fontSize: 22 }}>
              Rate &amp; Review
            </h2>
            <p className="muted" style={{ fontSize: 13 }}>
              {requestItem.serviceSnapshot?.title} • {requestItem.provider?.fullName}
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
            <label>Your rating ({rating} / 5)</label>
            <div className="star-picker">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`star-btn ${value <= rating ? 'active' : ''}`}
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} stars`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="rev-comment">Review comment (optional)</label>
            <textarea
              id="rev-comment"
              className="textarea"
              placeholder="Share how the service went — punctuality, quality, and pricing fairness."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
            />
          </div>

          <div className="row-wrap" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
