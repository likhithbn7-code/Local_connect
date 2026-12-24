import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { notificationApi } from '../services/api';
import Alert from '../components/Alert';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApi.list(unreadOnly);
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function handleMarkRead(id) {
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        unreadOnly
          ? prev.filter((n) => n._id !== id)
          : prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => (unreadOnly ? [] : prev.map((n) => ({ ...n, isRead: true }))));
      setUnreadCount(0);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="page-section">
      <div className="container stack-lg" style={{ maxWidth: 820 }}>
        <div className="page-header lc-enter">
          <div>
            <h1>Notifications</h1>
            <p className="muted">Stay updated on booking requests, status changes, and reviews.</p>
          </div>
          <div className="row-wrap">
            <span className="badge badge-amber">{unreadCount} unread</span>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
                Mark All Read
              </button>
            )}
          </div>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className={`cat-pill ${!unreadOnly ? 'active' : ''}`}
            onClick={() => setUnreadOnly(false)}
          >
            All
          </button>
          <button
            type="button"
            className={`cat-pill ${unreadOnly ? 'active' : ''}`}
            onClick={() => setUnreadOnly(true)}
          >
            Unread Only
          </button>
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        {loading ? (
          <div className="state-box">
            <p className="muted">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="state-box">
            <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
              notifications_none
            </span>
            <p className="muted">
              {unreadOnly ? 'You are all caught up!' : 'No notifications yet.'}
            </p>
          </div>
        ) : (
          <div className="stack-sm" style={{ gap: 12 }}>
            {notifications.map((item) => (
              <article key={item._id} className={`notif-card ${item.isRead ? '' : 'unread'}`}>
                <div className="stack-sm" style={{ gap: 4 }}>
                  <div className="row-wrap" style={{ gap: 8 }}>
                    <strong>{item.title}</strong>
                    {!item.isRead && <span className="badge badge-amber">New</span>}
                  </div>
                  <p className="muted" style={{ fontSize: 14 }}>
                    {item.message}
                  </p>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className="row-wrap" style={{ flexShrink: 0 }}>
                  {item.link && (
                    <Link to={item.link} className="btn btn-outline btn-sm">
                      Open
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleMarkRead(item._id)}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
