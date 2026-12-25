import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Neutral default viewport (India center) used only before user grants geolocation or results load
const DEFAULT_CENTER = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createProviderIcon(isSelected) {
  return L.divIcon({
    className: '',
    html: `<div class="lc-map-pin ${isSelected ? 'active' : ''}"><span>•</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

function createUserIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="lc-user-pin"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

/**
 * Interactive OpenStreetMap view powered by Leaflet.
 * Displays the user's location, optional search radius circle, and clickable provider markers.
 */
export default function ProviderMap({
  providers = [],
  center = null,
  radiusKm = 10,
  selectedProviderId = '',
  onSelectProvider,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const markerMapRef = useRef(new Map());

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: center ? [center.lat, center.lng] : DEFAULT_CENTER,
      zoom: center ? 12 : DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markerMapRef.current.clear();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-render markers and radius circle whenever providers, center, radius, or selection change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markerMapRef.current.clear();

    const bounds = [];

    if (center && Number.isFinite(center.lat) && Number.isFinite(center.lng)) {
      const userLatLng = [center.lat, center.lng];
      L.marker(userLatLng, { icon: createUserIcon() })
        .bindPopup('<strong>Your Search Location</strong>')
        .addTo(layerGroup);

      L.circle(userLatLng, {
        radius: radiusKm * 1000,
        color: '#1a3c34',
        weight: 1.5,
        fillColor: '#1a3c34',
        fillOpacity: 0.08,
      }).addTo(layerGroup);

      bounds.push(userLatLng);
    }

    providers.forEach((provider) => {
      const coords = provider.location?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) return;
      // Convert MongoDB GeoJSON [lng, lat] -> Leaflet [lat, lng]
      const [lng, lat] = coords;
      const latLng = [lat, lng];
      const isSelected = provider.userId === selectedProviderId;

      const displayName = escapeHtml(provider.businessName || provider.fullName);
      const area = escapeHtml(provider.serviceArea || provider.address?.city || '');
      const distanceText =
        typeof provider.distanceKm === 'number' ? `${provider.distanceKm} km away` : '';
      const priceText =
        typeof provider.startingPrice === 'number'
          ? `From ₹${provider.startingPrice.toLocaleString()}`
          : 'No services listed yet';
      const ratingText =
        provider.totalReviews > 0
          ? `★ ${Number(provider.averageRating).toFixed(1)} (${provider.totalReviews})`
          : 'New provider';

      const popupHtml = `
        <div style="min-width:170px;font-family:'Instrument Sans',sans-serif;">
          <strong style="color:#01261f;font-size:14px;">${displayName}</strong><br/>
          ${area ? `<span style="color:#414846;font-size:12px;">${area}</span><br/>` : ''}
          <span style="font-size:12px;color:#855312;font-weight:600;">${ratingText}</span>
          ${distanceText ? `<span style="font-size:12px;color:#414846;"> • ${distanceText}</span>` : ''}
          <div style="margin-top:4px;font-size:12px;font-weight:600;color:#1a3c34;">${priceText}</div>
        </div>
      `;

      const marker = L.marker(latLng, { icon: createProviderIcon(isSelected) })
        .bindPopup(popupHtml)
        .on('click', () => {
          if (onSelectProvider) onSelectProvider(provider.userId);
        })
        .addTo(layerGroup);

      markerMapRef.current.set(provider.userId, marker);
      bounds.push(latLng);
    });

    if (selectedProviderId && markerMapRef.current.has(selectedProviderId)) {
      const targetMarker = markerMapRef.current.get(selectedProviderId);
      map.panTo(targetMarker.getLatLng(), { animate: true });
      targetMarker.openPopup();
    } else if (bounds.length === 1) {
      map.setView(bounds[0], center ? Math.max(10, 14 - Math.floor(radiusKm / 12)) : 12);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  }, [providers, center, radiusKm, selectedProviderId, onSelectProvider]);

  return (
    <div className="map-panel">
      <div
        ref={containerRef}
        className="leaflet-map-canvas"
        aria-label="Interactive map showing nearby service providers"
      />
    </div>
  );
}
