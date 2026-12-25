import { useCallback, useEffect, useState } from 'react';
import { adminApi, categoryApi } from '../services/api';
import Alert from '../components/Alert';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview'); // overview | users | categories | requests
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [requests, setRequests] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [newCat, setNewCat] = useState({ name: '', icon: 'home_repair_service', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, usersRes, catsRes, reqsRes] = await Promise.all([
        adminApi.stats(),
        adminApi.listUsers({ role: roleFilter, search: userSearch }),
        adminApi.listCategories(),
        adminApi.listRequests(),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);
      setCategories(catsRes.data.categories || []);
      setRequests(reqsRes.data.requests || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, userSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleToggleUser(u) {
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.setUserStatus(u._id, !u.isActive);
      setUsers((prev) =>
        prev.map((row) => (row._id === u._id ? { ...row, isActive: res.data.user.isActive } : row))
      );
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifyProvider(userId, verificationStatus) {
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.verifyProvider(userId, verificationStatus);
      setUsers((prev) =>
        prev.map((row) =>
          row._id === userId ? { ...row, providerProfile: res.data.providerProfile } : row
        )
      );
      setSuccess(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await categoryApi.create(newCat);
      setCategories((prev) => [...prev, res.data.category].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCat({ name: '', icon: 'home_repair_service', description: '' });
      setSuccess('Category created.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleCategory(cat) {
    setError('');
    setSuccess('');
    try {
      const res = await categoryApi.update(cat._id, { isActive: !cat.isActive });
      setCategories((prev) => prev.map((c) => (c._id === cat._id ? res.data.category : c)));
      setSuccess(`Category ${res.data.category.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="page-section">
      <div className="container stack-lg">
        <div className="page-header lc-enter">
          <div>
            <h1>Admin Dashboard</h1>
            <p className="muted">Platform analytics, user moderation, provider verification, and categories.</p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
            Refresh Data
          </button>
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />
        <Alert type="success" message={success} onDismiss={() => setSuccess('')} />

        <div className="tab-bar" role="tablist">
          {[
            ['overview', 'Overview'],
            ['users', `Users & Providers (${users.length})`],
            ['categories', `Categories (${categories.length})`],
            ['requests', `Requests (${requests.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`tab-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !stats ? (
          <div className="state-box">
            <p className="muted">Loading platform metrics...</p>
          </div>
        ) : tab === 'overview' && stats ? (
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="muted" style={{ fontSize: 13 }}>Total Users</span>
              <span className="kpi-value">{stats.users.total}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {stats.users.customers} customers • {stats.users.providers} providers
              </span>
            </div>
            <div className="kpi-card">
              <span className="muted" style={{ fontSize: 13 }}>Pending Verifications</span>
              <span className="kpi-value">{stats.providers.pendingVerification}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {stats.providers.verified} verified providers
              </span>
            </div>
            <div className="kpi-card">
              <span className="muted" style={{ fontSize: 13 }}>Active Services</span>
              <span className="kpi-value">{stats.services.active}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {stats.categories.active} active categories
              </span>
            </div>
            <div className="kpi-card">
              <span className="muted" style={{ fontSize: 13 }}>Total Requests</span>
              <span className="kpi-value">{stats.requests.total}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {stats.requests.pending} pending • {stats.requests.completed} completed
              </span>
            </div>
            <div className="kpi-card">
              <span className="muted" style={{ fontSize: 13 }}>Verified Revenue</span>
              <span className="kpi-value">₹{Number(stats.payments.totalRevenueINR).toLocaleString()}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {stats.payments.totalPaidCount} paid bookings
              </span>
            </div>
          </div>
        ) : tab === 'users' ? (
          <div className="stack-md">
            <div className="row-wrap">
              <input
                type="text"
                className="input"
                style={{ maxWidth: 280 }}
                placeholder="Search name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
              <select
                className="select"
                style={{ maxWidth: 180 }}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All roles</option>
                <option value="customer">Customer</option>
                <option value="provider">Provider</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Verification</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td><strong>{u.fullName}</strong></td>
                      <td>{u.email}</td>
                      <td><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-success' : 'badge-error'}`}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        {u.role === 'provider' ? (
                          <span
                            className={`badge ${
                              u.providerProfile?.verificationStatus === 'verified'
                                ? 'badge-success'
                                : u.providerProfile?.verificationStatus === 'rejected'
                                  ? 'badge-error'
                                  : 'badge-amber'
                            }`}
                            style={{ textTransform: 'capitalize' }}
                          >
                            {u.providerProfile?.verificationStatus || 'pending'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div className="row-wrap" style={{ gap: 6 }}>
                          {u.role === 'provider' && u.providerProfile?.verificationStatus !== 'verified' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleVerifyProvider(u._id, 'verified')}
                            >
                              Verify
                            </button>
                          )}
                          {u.role === 'provider' && u.providerProfile?.verificationStatus !== 'rejected' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleVerifyProvider(u._id, 'rejected')}
                            >
                              Reject
                            </button>
                          )}
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-outline'}`}
                              onClick={() => handleToggleUser(u)}
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'categories' ? (
          <div className="stack-lg">
            <form className="card form-grid" onSubmit={handleCreateCategory}>
              <h2 style={{ fontSize: 20 }}>Add Service Category</h2>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="cat-name">Category name</label>
                  <input
                    id="cat-name"
                    type="text"
                    className="input"
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    required
                    minLength={2}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cat-icon">Material Symbol icon</label>
                  <input
                    id="cat-icon"
                    type="text"
                    className="input"
                    value={newCat.icon}
                    onChange={(e) => setNewCat({ ...newCat, icon: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor="cat-desc">Description</label>
                <input
                  id="cat-desc"
                  type="text"
                  className="input"
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary btn-sm">
                  Create Category
                </button>
              </div>
            </form>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat._id}>
                      <td><strong>{cat.name}</strong></td>
                      <td><code>{cat.slug}</code></td>
                      <td>
                        <span className={`badge ${cat.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleCategory(cat)}
                        >
                          {cat.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Payment</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="muted" style={{ textAlign: 'center', padding: 24 }}>
                      No service requests yet.
                    </td>
                  </tr>
                ) : (
                  requests.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.serviceSnapshot?.title}</strong></td>
                      <td>{item.customer?.fullName || '—'}</td>
                      <td>{item.provider?.fullName || '—'}</td>
                      <td>₹{Number(item.serviceSnapshot?.price || 0).toLocaleString()}</td>
                      <td><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{item.status.replace('_', ' ')}</span></td>
                      <td><span className={`badge ${item.paymentStatus === 'paid' ? 'badge-success' : 'badge-amber'}`}>{item.paymentStatus}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
