import { useEffect, useState } from 'react';
import { paymentApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

const STATUS_BADGE = {
  paid: 'badge-success',
  created: 'badge-amber',
  failed: 'badge-error',
  refunded: 'badge-neutral',
};

export default function PaymentsPage() {
  const { user } = useAuth();
  const isProvider = user?.role === 'provider';

  const [payments, setPayments] = useState([]);
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([paymentApi.listMine(), paymentApi.getConfig()])
      .then(([payRes, cfgRes]) => {
        setPayments(payRes.data.payments || []);
        setConfig(cfgRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalPaid = payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <section className="page-section">
      <div className="container stack-lg" style={{ maxWidth: 920 }}>
        <div className="page-header lc-enter">
          <div>
            <h1>{isProvider ? 'Earnings & Payments' : 'Payment History'}</h1>
            <p className="muted">Secured with Razorpay order verification (HMAC-SHA256).</p>
          </div>
          <span className="badge badge-primary">
            {isProvider ? 'Total received' : 'Total paid'}: ₹{totalPaid.toLocaleString()}
          </span>
        </div>

        {config && !config.configured && (
          <Alert
            type="info"
            message="Razorpay test keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env to enable live test checkouts."
          />
        )}

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        {loading ? (
          <div className="state-box">
            <p className="muted">Loading payments...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="state-box">
            <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
              receipt_long
            </span>
            <p className="muted">No payment records yet.</p>
          </div>
        ) : (
          <div className="stack-md">
            {payments.map((payment) => {
              const otherParty = isProvider ? payment.customer : payment.provider;
              return (
                <article key={payment._id} className="card stack-sm">
                  <div className="row-between">
                    <div>
                      <h3 style={{ fontSize: 19 }}>
                        {payment.request?.serviceSnapshot?.title || 'Service Payment'}
                      </h3>
                      <p className="muted" style={{ fontSize: 13 }}>
                        {isProvider ? 'From' : 'To'}: <strong>{otherParty?.fullName || 'User'}</strong>
                        {' • '}
                        Order: <code>{payment.razorpayOrderId}</code>
                      </p>
                    </div>
                    <div className="row-wrap" style={{ gap: 8 }}>
                      <span
                        className={`badge ${STATUS_BADGE[payment.status] || 'badge-neutral'}`}
                        style={{ textTransform: 'capitalize' }}
                      >
                        {payment.status}
                      </span>
                      <span className="service-price">₹{Number(payment.amount).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="row-between muted" style={{ fontSize: 12 }}>
                    <span>
                      {payment.razorpayPaymentId
                        ? `Payment ID: ${payment.razorpayPaymentId}`
                        : 'Awaiting payment completion'}
                    </span>
                    <span>
                      {new Date(payment.paidAt || payment.createdAt).toLocaleString()}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
