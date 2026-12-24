import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoryApi, serviceApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ServiceCard from '../components/ServiceCard';

export default function CustomerDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    categoryApi
      .list()
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const loadServices = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError('');
    const params = {
      category: overrides.category !== undefined ? overrides.category : activeCategory,
      search: overrides.search !== undefined ? overrides.search : search,
      minPrice: overrides.minPrice !== undefined ? overrides.minPrice : minPrice,
      maxPrice: overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice,
      sort: overrides.sort !== undefined ? overrides.sort : sort,
      limit: 12,
    };

    try {
      const res = await serviceApi.list(params);
      setServices(res.data.services || []);
      setPagination(res.data.pagination || { total: 0, page: 1, totalPages: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, search, minPrice, maxPrice, sort]);

  useEffect(() => {
    loadServices();
  }, [activeCategory, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleCategoryClick(slug) {
    setActiveCategory(slug);
    if (slug) {
      setSearchParams({ category: slug });
    } else {
      setSearchParams({});
    }
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadServices();
  }

  function handleReset() {
    setActiveCategory('');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearchParams({});
    loadServices({ category: '', search: '', minPrice: '', maxPrice: '', sort: 'newest' });
  }

  return (
    <section className="page-section">
      <div className="container stack-lg">
        <div className="page-header lc-enter">
          <div>
            <h1>
              {isAuthenticated ? `Welcome back, ${user.fullName.split(' ')[0]}` : 'Explore Local Services'}
            </h1>
            <p className="muted">
              Search real listings posted by service providers on Local Connect.
            </p>
          </div>
          <span className="badge badge-primary">
            {pagination.total} {pagination.total === 1 ? 'listing' : 'listings'} available
          </span>
        </div>

        {categories.length > 0 && (
          <div className="pill-row">
            <button
              type="button"
              className={`cat-pill ${activeCategory === '' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('')}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`cat-pill ${activeCategory === cat.slug ? 'active' : ''}`}
                onClick={() => handleCategoryClick(cat.slug)}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  {cat.icon || 'home_repair_service'}
                </span>
                {cat.name}
              </button>
            ))}
          </div>
        )}

        <form className="card-subtle filter-bar" onSubmit={handleFilterSubmit}>
          <div className="field">
            <label htmlFor="search">Search</label>
            <input
              id="search"
              type="text"
              className="input"
              placeholder="e.g. wiring, leak repair, cleaning"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="minPrice">Min Price (₹)</label>
            <input
              id="minPrice"
              type="number"
              min="0"
              className="input"
              placeholder="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="maxPrice">Max Price (₹)</label>
            <input
              id="maxPrice"
              type="number"
              min="0"
              className="input"
              placeholder="Any"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="sort">Sort</label>
            <select id="sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
          <div className="row-wrap" style={{ flexWrap: 'nowrap' }}>
            <button type="submit" className="btn btn-primary">
              Apply
            </button>
            <button type="button" className="btn btn-outline" onClick={handleReset}>
              Clear
            </button>
          </div>
        </form>

        <Alert type="error" message={error} onDismiss={() => setError('')} />

        {loading ? (
          <div className="state-box">
            <p className="muted">Loading service listings...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="state-box">
            <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
              search_off
            </span>
            <h3 style={{ fontSize: 20 }}>No matching services yet</h3>
            <p className="muted" style={{ maxWidth: 460 }}>
              There are no live service listings matching your current filters. Register as a
              service provider to publish your first real listing!
            </p>
            <div className="row-wrap">
              {(activeCategory || search || minPrice || maxPrice) && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                  Reset Filters
                </button>
              )}
              <Link to="/auth?role=provider&mode=register" className="btn btn-secondary btn-sm">
                List a Service
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid-auto">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                actions={
                  <span className="muted" style={{ fontSize: 12 }}>
                    Service booking requests arrive in Phase 6.
                  </span>
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
