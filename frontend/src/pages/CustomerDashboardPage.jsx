import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoryApi, providerApi, serviceApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import ServiceCard from '../components/ServiceCard';
import ProviderMap from '../components/ProviderMap';
import RequestModal from '../components/RequestModal';

export default function CustomerDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();

  const [viewTab, setViewTab] = useState('providers'); // 'providers' | 'services'
  const [mobileView, setMobileView] = useState('both'); // 'both' | 'list' | 'map'

  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [providerTotal, setProviderTotal] = useState(0);
  const [serviceTotal, setServiceTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [geoMessage, setGeoMessage] = useState({ type: '', text: '' });

  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('rating');

  // Location filter state (null = show all providers regardless of location)
  const [userCenter, setUserCenter] = useState(null);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [bookingTarget, setBookingTarget] = useState(null);
  const [requestNotice, setRequestNotice] = useState('');

  useEffect(() => {
    categoryApi
      .list()
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const loadData = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      setError('');

      const cat = overrides.category !== undefined ? overrides.category : activeCategory;
      const q = overrides.search !== undefined ? overrides.search : search;
      const minP = overrides.minPrice !== undefined ? overrides.minPrice : minPrice;
      const maxP = overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice;
      const minR = overrides.minRating !== undefined ? overrides.minRating : minRating;
      const rad = overrides.radiusKm !== undefined ? overrides.radiusKm : radiusKm;
      const avail = overrides.availableOnly !== undefined ? overrides.availableOnly : availableOnly;
      const s = overrides.sort !== undefined ? overrides.sort : sort;
      const center = overrides.center !== undefined ? overrides.center : userCenter;

      try {
        if (viewTab === 'providers') {
          const params = {
            category: cat,
            search: q,
            minPrice: minP,
            maxPrice: maxP,
            minRating: minR,
            availableOnly: avail ? 'true' : '',
            sort: s,
            limit: 30,
          };
          if (center) {
            params.lat = center.lat;
            params.lng = center.lng;
            params.radiusKm = rad;
          }
          const res = await providerApi.nearby(params);
          setProviders(res.data.providers || []);
          setProviderTotal(res.data.pagination?.total || 0);
        } else {
          const res = await serviceApi.list({
            category: cat,
            search: q,
            minPrice: minP,
            maxPrice: maxP,
            sort: s === 'price_asc' || s === 'price_desc' ? s : 'newest',
            limit: 12,
          });
          setServices(res.data.services || []);
          setServiceTotal(res.data.pagination?.total || 0);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [activeCategory, search, minPrice, maxPrice, minRating, radiusKm, availableOnly, sort, userCenter, viewTab]
  );

  useEffect(() => {
    loadData();
  }, [activeCategory, sort, availableOnly, minRating, viewTab, userCenter]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleCategoryClick(slug) {
    setActiveCategory(slug);
    setSelectedProviderId('');
    if (slug) setSearchParams({ category: slug });
    else setSearchParams({});
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setGeoMessage({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    setGeoMessage({ type: 'info', text: 'Detecting your location...' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCenter = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserCenter(nextCenter);
        setSort('distance');
        setSelectedProviderId('');
        setGeoMessage({
          type: 'success',
          text: `Showing providers within ${radiusKm} km of your location (${nextCenter.lat}, ${nextCenter.lng}).`,
        });
      },
      () => {
        setGeoMessage({
          type: 'error',
          text: 'Location permission denied. You can still browse all providers in the directory.',
        });
      }
    );
  }

  function handleClearLocation() {
    setUserCenter(null);
    setSort('rating');
    setGeoMessage({ type: '', text: '' });
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadData();
  }

  function handleReset() {
    setActiveCategory('');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setRadiusKm(10);
    setAvailableOnly(false);
    setUserCenter(null);
    setSort('rating');
    setSelectedProviderId('');
    setGeoMessage({ type: '', text: '' });
    setSearchParams({});
    loadData({
      category: '',
      search: '',
      minPrice: '',
      maxPrice: '',
      minRating: '',
      radiusKm: 10,
      availableOnly: false,
      sort: 'rating',
      center: null,
    });
  }

  const mappableCount = providers.filter((p) => p.location?.coordinates?.length === 2).length;

  return (
    <section className="page-section">
      <div className="container stack-lg">
        <div className="page-header lc-enter">
          <div>
            <h1>
              {isAuthenticated ? `Welcome back, ${user.fullName.split(' ')[0]}` : 'Discover Local Pros'}
            </h1>
            <p className="muted">
              Find nearby providers on the interactive map, compare prices and ratings, and filter by
              distance.
            </p>
          </div>
          <div className="row-wrap">
            {userCenter ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleClearLocation}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  location_off
                </span>
                Clear Location
              </button>
            ) : (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleUseMyLocation}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  my_location
                </span>
                Use My Location
              </button>
            )}
            <span className="badge badge-primary">
              {viewTab === 'providers'
                ? `${providerTotal} ${providerTotal === 1 ? 'provider' : 'providers'}`
                : `${serviceTotal} ${serviceTotal === 1 ? 'service' : 'services'}`}
            </span>
          </div>
        </div>

        <Alert
          type={geoMessage.type || 'info'}
          message={geoMessage.text}
          onDismiss={() => setGeoMessage({ type: '', text: '' })}
        />

        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'providers'}
            className={`tab-btn ${viewTab === 'providers' ? 'active' : ''}`}
            onClick={() => setViewTab('providers')}
          >
            Nearby Providers &amp; Map
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewTab === 'services'}
            className={`tab-btn ${viewTab === 'services' ? 'active' : ''}`}
            onClick={() => setViewTab('services')}
          >
            All Service Listings
          </button>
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

        <form className="card-subtle stack-md" onSubmit={handleFilterSubmit}>
          <div className="discovery-filters">
            <div className="field">
              <label htmlFor="search">Search</label>
              <input
                id="search"
                type="text"
                className="input"
                placeholder="Trade, provider, neighborhood..."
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
            {viewTab === 'providers' && (
              <div className="field">
                <label htmlFor="minRating">Min Rating</label>
                <select
                  id="minRating"
                  className="select"
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                >
                  <option value="">Any rating</option>
                  <option value="3">3.0+ ★</option>
                  <option value="4">4.0+ ★</option>
                  <option value="4.5">4.5+ ★</option>
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="sort">Sort</label>
              <select id="sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
                {viewTab === 'providers' && userCenter && <option value="distance">Nearest first</option>}
                {viewTab === 'providers' && <option value="rating">Highest rated</option>}
                {viewTab === 'services' && <option value="newest">Newest first</option>}
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="row-between">
            <div className="row-wrap" style={{ gap: 20 }}>
              {viewTab === 'providers' && (
                <>
                  <label className="row-wrap" style={{ gap: 8, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={availableOnly}
                      onChange={(e) => setAvailableOnly(e.target.checked)}
                    />
                    Available now only
                  </label>
                  {userCenter && (
                    <div className="row-wrap" style={{ gap: 10, minWidth: 220 }}>
                      <label htmlFor="radiusRange" style={{ fontSize: 13, fontWeight: 600 }}>
                        Radius: {radiusKm} km
                      </label>
                      <input
                        id="radiusRange"
                        type="range"
                        min="1"
                        max="50"
                        value={radiusKm}
                        className="range-input"
                        style={{ width: 130 }}
                        onChange={(e) => setRadiusKm(Number(e.target.value))}
                        onMouseUp={() => loadData({ radiusKm })}
                        onTouchEnd={() => loadData({ radiusKm })}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="row-wrap">
              <button type="submit" className="btn btn-primary btn-sm">
                Apply Filters
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                Reset
              </button>
            </div>
          </div>
        </form>

        <Alert type="error" message={error} onDismiss={() => setError('')} />
        <Alert type="success" message={requestNotice} onDismiss={() => setRequestNotice('')} />

        {viewTab === 'providers' ? (
          <>
            <div className="mobile-view-toggle row-wrap">
              <button
                type="button"
                className={`cat-pill ${mobileView === 'list' ? 'active' : ''}`}
                onClick={() => setMobileView('list')}
              >
                List
              </button>
              <button
                type="button"
                className={`cat-pill ${mobileView === 'map' ? 'active' : ''}`}
                onClick={() => setMobileView('map')}
              >
                Map
              </button>
              <button
                type="button"
                className={`cat-pill ${mobileView === 'both' ? 'active' : ''}`}
                onClick={() => setMobileView('both')}
              >
                Both
              </button>
            </div>

            <div
              className={`discovery-layout ${
                mobileView === 'list' ? 'hide-map' : mobileView === 'map' ? 'hide-list' : ''
              }`}
            >
              <div className="provider-list-col stack-md">
                {loading ? (
                  <div className="state-box">
                    <p className="muted">Searching local providers...</p>
                  </div>
                ) : providers.length === 0 ? (
                  <div className="state-box">
                    <span className="material-symbols-outlined" style={{ fontSize: 32 }}>
                      location_searching
                    </span>
                    <h3 style={{ fontSize: 20 }}>No matching providers found</h3>
                    <p className="muted" style={{ maxWidth: 420 }}>
                      {userCenter
                        ? `Try expanding your search radius beyond ${radiusKm} km or clearing filters.`
                        : 'No providers have published profiles yet. Register as a provider and save your location in Profile to appear on the map!'}
                    </p>
                    <Link to="/auth?role=provider&mode=register" className="btn btn-secondary btn-sm">
                      Become a Provider
                    </Link>
                  </div>
                ) : (
                  providers.map((provider) => {
                    const hasPin = provider.location?.coordinates?.length === 2;
                    const isSelected = selectedProviderId === provider.userId;
                    return (
                      <article
                        key={provider.userId}
                        className={`provider-card ${isSelected ? 'selected' : ''}`}
                      >
                        <div className="row-between">
                          <div>
                            <h3 style={{ fontSize: 20 }}>
                              {provider.businessName || provider.fullName}
                            </h3>
                            <p className="muted" style={{ fontSize: 13 }}>
                              {provider.fullName}
                              {provider.serviceArea ? ` • ${provider.serviceArea}` : ''}
                            </p>
                          </div>
                          <span
                            className={`badge ${
                              provider.availability?.isAvailable ? 'badge-success' : 'badge-neutral'
                            }`}
                          >
                            {provider.availability?.isAvailable ? 'Available' : 'Busy'}
                          </span>
                        </div>

                        {provider.bio && (
                          <p className="muted" style={{ fontSize: 14 }}>
                            {provider.bio}
                          </p>
                        )}

                        <div className="row-wrap" style={{ gap: 8 }}>
                          <span className="badge badge-amber">
                            {provider.totalReviews > 0
                              ? `★ ${Number(provider.averageRating).toFixed(1)} (${provider.totalReviews})`
                              : 'New pro'}
                          </span>
                          {typeof provider.distanceKm === 'number' && (
                            <span className="badge badge-primary">{provider.distanceKm} km away</span>
                          )}
                          {provider.experienceYears > 0 && (
                            <span className="badge badge-neutral">
                              {provider.experienceYears} yrs exp
                            </span>
                          )}
                          {typeof provider.startingPrice === 'number' && (
                            <span className="badge badge-neutral">
                              From ₹{provider.startingPrice.toLocaleString()}
                            </span>
                          )}
                        </div>

                        {provider.services?.length > 0 && (
                          <div className="row-wrap" style={{ gap: 6 }}>
                            {provider.services.map((svc) => (
                              <span key={svc._id} className="badge badge-neutral" style={{ fontWeight: 500 }}>
                                {svc.title} — ₹{svc.price}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="row-between" style={{ borderTop: '1px solid var(--surface-high)', paddingTop: 10 }}>
                          {hasPin ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setSelectedProviderId(provider.userId);
                                if (mobileView === 'list') setMobileView('map');
                              }}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                                pin_drop
                              </span>
                              Show on Map
                            </button>
                          ) : (
                            <span className="muted" style={{ fontSize: 12 }}>
                              No map pin set yet
                            </span>
                          )}
                          {provider.services?.length > 0 && isAuthenticated && user?.role === 'customer' ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() =>
                                setBookingTarget({
                                  service: provider.services[0],
                                  providerName: provider.businessName || provider.fullName,
                                })
                              }
                            >
                              Request Service
                            </button>
                          ) : provider.services?.length > 0 && !isAuthenticated ? (
                            <Link to="/auth?role=customer" className="btn btn-primary btn-sm">
                              Sign in to Request
                            </Link>
                          ) : null}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              <div className="stack-sm">
                <ProviderMap
                  providers={providers}
                  center={userCenter}
                  radiusKm={radiusKm}
                  selectedProviderId={selectedProviderId}
                  onSelectProvider={setSelectedProviderId}
                />
                <p className="muted" style={{ fontSize: 12 }}>
                  Showing {mappableCount} map {mappableCount === 1 ? 'pin' : 'pins'} via
                  OpenStreetMap. Providers appear on the map after saving coordinates in{' '}
                  <Link to="/profile" style={{ textDecoration: 'underline' }}>
                    Profile
                  </Link>
                  .
                </p>
              </div>
            </div>
          </>
        ) : loading ? (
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
              There are no live service listings matching your current filters.
            </p>
          </div>
        ) : (
          <div className="grid-auto">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                actions={
                  isAuthenticated && user?.role === 'customer' ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setBookingTarget({
                          service,
                          providerName: service.provider?.fullName,
                        })
                      }
                    >
                      Request Service
                    </button>
                  ) : !isAuthenticated ? (
                    <Link to="/auth?role=customer" className="btn btn-primary btn-sm">
                      Sign in to Request
                    </Link>
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </div>

      {bookingTarget && (
        <RequestModal
          service={bookingTarget.service}
          providerName={bookingTarget.providerName}
          onClose={() => setBookingTarget(null)}
          onCreated={() => {
            setBookingTarget(null);
            setRequestNotice('Service request sent! Track its status on your Requests page.');
          }}
        />
      )}
    </section>
  );
}
