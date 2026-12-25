import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { paymentApi, requestApi, reviewApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { loadRazorpayScript } from '../utils/loadRazorpay';
import Alert from '../components/Alert';
import ReviewModal from '../components/ReviewModal';

const STATUS_BADGE = {
  pending: 'badge-amber',
  accepted: 'badge-primary',
  in_progress: 'badge-primary',
  completed: 'badge-success',
  rejected: 'badge-error',
  cancelled: 'badge-neutral',
};

const FILTER_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Rejected' },
];

function formatLabel(status) {
  return String(status || '').replace('_', ' ');
}

export default function RequestsPage() {
  const { user } = useAuth();
  const isProvider = user?.role === 'provider';

  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [reviewedIds, setReviewedIds] = useState(new Set());
  const [reviewTarget, setReviewTarget] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const reqPromise = requestApi.listMine(statusFilter);
      const revPromise = !isProvider ? reviewApi.listMine().catch(() => null) : Promise.resolve(null);
      const [res, revRes] = await Promise.all([reqPromise, revPromise]);
      setRequests(res.data.requests || []);
      if (revRes?.data?.reviews) {
        setReviewedIds(new Set(revRes.data.reviews.map((rev) => String(rev.request))));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, isProvider]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleStatusChange(reqId, nextStatus, note = '') {
    setBusyId(reqId);
    setError('');
    setSuccess('');
    try {
      const res = await requestApi.updateStatus(reqId, { status: nextStatus, note });
      const updated = res.data.request;
      setRequests((prev) =>
        statusFilter && updated.status !== statusFilter
          ? prev.filter((item) => item._id !== reqId)
          : prev.map((item) => (item._id === reqId ? updated : item))
      );
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handlePayNow(reqItem) {
    setBusyId(reqItem._id);
    setError('');
    setSuccess('');

    try {
      const orderRes = await paymentApi.createOrder(reqItem._id);
      const { keyId, order } = orderRes.data;
      await loadRazorpayScript();

      const checkout = new window.Razorpay({
        key: keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Local Connect',
        description: reqItem.serviceSnapshot?.title || 'Local Service Booking',
        order_id: order.id,
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#1A3C34' },
        handler: async (response) => {
          try {
            await paymentApi.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setRequests((prev) =>
              prev.map((item) =>
                item._id === reqItem._id ? { ...item, paymentStatus: 'paid' } : item
              )
            );
            setSuccess('Payment verified! Thank you for booking with Local Connect.');
          } catch (verifyErr) {
            setError(verifyErr.message);
          }
        },
      });

      checkout.on('payment.failed', (failure) => {
        setError(failure.error?.description || 'Payment failed. Please try again.');
      });
      checkout.open();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="page-section">
      <div className="container stack-lg" style={{ maxWidth: 960 }}>
        <div className="page-header lc-enter">
          <div>
            <h1>{isProvider ? 'Incoming Service Requests' : 'My Service Requests'}</h1>
            <p className="muted">
              {isProvider
                ? 'Accept, decline, start, and complete customer requests with full status history.'
                : 'Track every request from submission to completion.'}
            </p>
          </div>
          <span className="badge badge-primary">
            {requests.length} {requests.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        <div className="pill-row">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value || 'all'}
              type="button"
              className={`cat-pill ${statusFilter === opt.value ? 'active' : ''}`}
              onClick={() => setStatusFilter(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />
        <Alert type="success" message={success} onDismiss={() => setSuccess('')} />

        {loading ? (
          <div className="state-box">
            <p className="muted">Loading requests...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="state-box">
            <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
              inbox
            </span>
            <h3 style={{ fontSize: 20 }}>No service requests found</h3>
            <p className="muted">
              {isProvider
                ? 'Incoming requests from customers will appear here automatically.'
                : 'Browse nearby services and click Request Service to place your first booking.'}
            </p>
            {!isProvider && (
              <Link to="/explore" className="btn btn-primary btn-sm">
                Explore Services
              </Link>
            )}
          </div>
        ) : (
          <div className="stack-md">
            {requests.map((reqItem) => {
              const otherParty = isProvider ? reqItem.customer : reqItem.provider;
              const isBusy = busyId === reqItem._id;
              const isExpanded = expandedId === reqItem._id;

              return (
                <article key={reqItem._id} className="card stack-md">
                  <div className="row-between">
                    <div className="stack-sm" style={{ gap: 4 }}>
                      <h3 style={{ fontSize: 20 }}>{reqItem.serviceSnapshot?.title}</h3>
                      <p className="muted" style={{ fontSize: 13 }}>
                        {isProvider ? 'Customer' : 'Provider'}:{' '}
                        <strong>{otherParty?.fullName || 'Account'}</strong>
                        {otherParty?.phone ? ` • ${otherParty.phone}` : ''}
                      </p>
                    </div>
                    <div className="row-wrap" style={{ gap: 8 }}>
                      <span
                        className={`badge ${STATUS_BADGE[reqItem.status] || 'badge-neutral'}`}
                        style={{ textTransform: 'capitalize' }}
                      >
                        {formatLabel(reqItem.status)}
                      </span>
                      <span className="badge badge-neutral">
                        ₹{Number(reqItem.serviceSnapshot?.price || 0).toLocaleString()}
                      </span>
                      {reqItem.paymentStatus === 'paid' && (
                        <span className="badge badge-success">Paid ✓</span>
                      )}
                    </div>
                  </div>

                  <div className="form-row" style={{ fontSize: 14 }}>
                    <div>
                      <span className="muted">Scheduled for: </span>
                      <strong>{new Date(reqItem.scheduledFor).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span className="muted">Address: </span>
                      <strong>{reqItem.address}</strong>
                    </div>
                  </div>

                  {reqItem.notes && (
                    <p className="muted" style={{ fontSize: 14 }}>
                      Notes: {reqItem.notes}
                    </p>
                  )}

                  <div
                    className="row-between"
                    style={{ borderTop: '1px solid var(--surface-high)', paddingTop: 12 }}
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setExpandedId(isExpanded ? '' : reqItem._id)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        history
                      </span>
                      {isExpanded ? 'Hide Timeline' : `Timeline (${reqItem.statusHistory?.length || 0})`}
                    </button>

                    <div className="row-wrap">
                      {isProvider && reqItem.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reqItem._id, 'accepted')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reqItem._id, 'rejected')}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {isProvider && reqItem.status === 'accepted' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reqItem._id, 'in_progress')}
                          >
                            Start Work
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reqItem._id, 'completed')}
                          >
                            Mark Completed
                          </button>
                        </>
                      )}

                      {isProvider && reqItem.status === 'in_progress' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(reqItem._id, 'completed')}
                        >
                          Mark Completed
                        </button>
                      )}

                      {!isProvider &&
                        (reqItem.status === 'pending' || reqItem.status === 'accepted') && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reqItem._id, 'cancelled')}
                          >
                            Cancel Request
                          </button>
                        )}

                      {!isProvider &&
                        reqItem.paymentStatus !== 'paid' &&
                        ['accepted', 'in_progress', 'completed'].includes(reqItem.status) && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handlePayNow(reqItem)}
                          >
                            Pay ₹{Number(reqItem.serviceSnapshot?.price || 0).toLocaleString()}
                          </button>
                        )}

                      {!isProvider && reqItem.status === 'completed' && (
                        reviewedIds.has(String(reqItem._id)) ? (
                          <span className="badge badge-success">Reviewed ✓</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setReviewTarget(reqItem)}
                          >
                            Leave Review
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="status-timeline">
                      {(reqItem.statusHistory || []).map((entry, idx) => (
                        <div key={`${entry.status}-${idx}`} className="timeline-item">
                          <strong style={{ textTransform: 'capitalize' }}>
                            {formatLabel(entry.status)}
                          </strong>{' '}
                          <span className="muted">
                            — {entry.changedBy?.fullName || 'User'} •{' '}
                            {new Date(entry.changedAt).toLocaleString()}
                          </span>
                          {entry.note && <div className="muted">{entry.note}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          requestItem={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onCreated={(_review, requestId) => {
            setReviewedIds((prev) => new Set([...prev, String(requestId)]));
            setReviewTarget(null);
            setSuccess('Thank you! Your review has been published.');
          }}
        />
      )}
    </section>
  );
}
