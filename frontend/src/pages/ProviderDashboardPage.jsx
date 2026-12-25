import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryApi, serviceApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ServiceCard from '../components/ServiceCard';

const EMPTY_FORM = {
  category: '',
  title: '',
  description: '',
  price: '',
  currency: 'INR',
  priceUnit: 'per_visit',
  durationMinutes: '60',
  tags: '',
  isAvailable: true,
};

export default function ProviderDashboardPage() {
  const { user, providerProfile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, svcRes] = await Promise.all([categoryApi.list(), serviceApi.listMine()]);
      const cats = catRes.data.categories || [];
      setCategories(cats);
      setServices(svcRes.data.services || []);
      setForm((prev) => ({
        ...prev,
        category: prev.category || cats[0]?._id || '',
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function startEdit(service) {
    setEditingId(service._id);
    setForm({
      category: service.category?._id || '',
      title: service.title,
      description: service.description,
      price: String(service.price),
      currency: service.currency || 'INR',
      priceUnit: service.priceUnit || 'per_visit',
      durationMinutes: String(service.durationMinutes || 60),
      tags: (service.tags || []).join(', '),
      isAvailable: service.isAvailable,
    });
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingId('');
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?._id || '',
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      category: form.category,
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      currency: form.currency,
      priceUnit: form.priceUnit,
      durationMinutes: Number(form.durationMinutes),
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isAvailable: form.isAvailable,
    };

    try {
      if (editingId) {
        const res = await serviceApi.update(editingId, payload);
        setServices((prev) => prev.map((s) => (s._id === editingId ? res.data.service : s)));
        setSuccess('Service listing updated successfully.');
      } else {
        const res = await serviceApi.create(payload);
        setServices((prev) => [res.data.service, ...prev]);
        setSuccess('Service listing created successfully.');
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(service) {
    setError('');
    setSuccess('');
    try {
      const res = await serviceApi.update(service._id, { isAvailable: !service.isAvailable });
      setServices((prev) => prev.map((s) => (s._id === service._id ? res.data.service : s)));
      setSuccess(
        res.data.service.isAvailable ? 'Service is now live.' : 'Service paused from discovery.'
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(service) {
    setError('');
    setSuccess('');
    try {
      await serviceApi.remove(service._id);
      setServices((prev) => prev.filter((s) => s._id !== service._id));
      if (editingId === service._id) resetForm();
      setSuccess('Service listing deleted.');
    } catch (err) {
      setError(err.message);
    }
  }

  const activeCount = services.filter((s) => s.isAvailable).length;

  return (
    <section className="page-section">
      <div className="container stack-lg">
        <div className="page-header lc-enter">
          <div>
            <h1>Provider Portal</h1>
            <p className="muted">
              {providerProfile?.businessName || user?.fullName} — Manage your service listings and
              pricing.
            </p>
          </div>
          <div className="row-wrap">
            <span className="badge badge-success">{activeCount} active</span>
            <span className="badge badge-neutral">{services.length} total</span>
            <Link to="/profile" className="btn btn-outline btn-sm">
              Edit Business Profile
            </Link>
          </div>
        </div>

        <Alert type="error" message={error} onDismiss={() => setError('')} />
        <Alert type="success" message={success} onDismiss={() => setSuccess('')} />

        <div className="card">
          <div className="row-between" style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 22 }}>
              {editingId ? 'Edit Service Listing' : 'Create a New Service Listing'}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="field">
                <label htmlFor="svc-title">Service title</label>
                <input
                  id="svc-title"
                  type="text"
                  className="input"
                  placeholder="e.g. Ceiling Fan Installation & Wiring"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  minLength={3}
                />
              </div>

              <div className="field">
                <label htmlFor="svc-cat">Category</label>
                <select
                  id="svc-cat"
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="svc-desc">Description</label>
              <textarea
                id="svc-desc"
                className="textarea"
                placeholder="Describe what is included, materials policy, and service guarantees."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
                minLength={10}
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="svc-price">Price</label>
                <input
                  id="svc-price"
                  type="number"
                  min="0"
                  step="1"
                  className="input"
                  placeholder="499"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="svc-unit">Billing unit</label>
                <select
                  id="svc-unit"
                  className="select"
                  value={form.priceUnit}
                  onChange={(e) => setForm({ ...form, priceUnit: e.target.value })}
                >
                  <option value="per_visit">Per visit</option>
                  <option value="hourly">Hourly</option>
                  <option value="fixed">Fixed price</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="svc-duration">Estimated duration (mins)</label>
                <input
                  id="svc-duration"
                  type="number"
                  min="15"
                  max="1440"
                  className="input"
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="svc-tags">Tags (comma separated, max 10)</label>
                <input
                  id="svc-tags"
                  type="text"
                  className="input"
                  placeholder="e.g. emergency, wiring, certified"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>
            </div>

            <label className="row-wrap" style={{ fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
              />
              Visible to customers immediately
            </label>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving || categories.length === 0}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Service'}
              </button>
            </div>
          </form>
        </div>

        <div className="stack-md">
          <h2 style={{ fontSize: 24 }}>Your Service Listings</h2>

          {loading ? (
            <div className="state-box">
              <p className="muted">Loading your listings...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="state-box">
              <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
                post_add
              </span>
              <p className="muted">You haven&apos;t published any services yet. Use the form above to add one.</p>
            </div>
          ) : (
            <div className="grid-auto">
              {services.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  actions={
                    <>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(service)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleAvailability(service)}
                      >
                        {service.isAvailable ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(service)}
                      >
                        Delete
                      </button>
                    </>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
