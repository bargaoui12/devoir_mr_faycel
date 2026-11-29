// EV Tunisia — upgraded interactive map
document.addEventListener('DOMContentLoaded', async () => {
  // ---------- Nav highlight ----------
  const links = document.querySelectorAll('.nav a');
  const sections = ['home', 'map', 'about', 'download'].map(id => document.getElementById(id)).filter(Boolean);
  const aboutSec = document.getElementById('about');
  if (aboutSec && !sections.includes(aboutSec)) sections.push(aboutSec);

  function setActive() {
    const scrollY = window.scrollY + 140;
    let current = 'home';
    sections.forEach(sec => { if (sec && sec.offsetTop <= scrollY) current = sec.id; });
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', setActive);
  setActive();

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  });

  // ---------- Station data ----------
  let stations;
  const stationDataNotice = document.getElementById('station-data-notice');
  try {
    const response = await fetch('/api/stations');
    if (!response.ok) throw new Error(`Impossible de charger les stations (${response.status}).`);
    stations = await response.json();
  } catch (error) {
    console.error('Chargement des stations impossible.', error);
    try {
      const response = await fetch('stations.json');
      if (!response.ok) throw new Error(`Impossible de charger la liste de secours (${response.status}).`);
      stations = await response.json();
      if (!Array.isArray(stations)) throw new Error('Le fichier stations.json doit contenir une liste.');
      if (stationDataNotice) {
        stationDataNotice.textContent = 'Mode aperçu : le serveur de données est indisponible. Les stations affichées sont la liste de secours; lancez npm run dev pour charger les données administrées.';
        stationDataNotice.hidden = false;
      }
    } catch (fallbackError) {
      console.error('Chargement de la liste de secours impossible.', fallbackError);
      stations = [];
      if (stationDataNotice) {
        stationDataNotice.textContent = 'Impossible de charger les stations. Lancez npm run dev ou vérifiez que stations.json est disponible.';
        stationDataNotice.hidden = false;
      }
    }
  }

  const verifiedStations = stations.filter(station => station.verified);
  const stationCount = document.getElementById('hero-stations');
  const powerTotal = document.getElementById('hero-power');
  const availableCount = document.getElementById('hero-available');
  const averagePrice = document.getElementById('hero-price');
  if (stationCount) stationCount.textContent = String(verifiedStations.length);
  if (powerTotal) {
    const total = verifiedStations.reduce((sum, station) => sum + station.kw, 0);
    powerTotal.textContent = `${total} kW`;
  }
  if (availableCount) {
    const available = verifiedStations.filter(station => station.status === 'available').length;
    availableCount.textContent = String(available);
  }
  if (averagePrice) {
    averagePrice.textContent = verifiedStations.length
      ? `${(verifiedStations.reduce((sum, station) => sum + station.price, 0) / verifiedStations.length).toFixed(2)} TND`
      : '—';
  }

  // ---------- Map ----------
  if (!document.getElementById('tunisia-map')) return;
  if (typeof L === 'undefined') {
    if (stationDataNotice) {
      stationDataNotice.textContent = 'La carte ne peut pas se charger. Vérifiez votre connexion Internet, puis rechargez la page.';
      stationDataNotice.hidden = false;
    }
    return;
  }

  const TUNISIA_BOUNDS = [[29.5, 6.5], [38.2, 12.5]];

  const map = L.map('tunisia-map', {
    center: [34.0, 9.5],
    zoom: 7,
    minZoom: 7,
    maxZoom: 19,
    maxBounds: TUNISIA_BOUNDS,
    maxBoundsViscosity: 1.0,
    zoomControl: true,
    attributionControl: true,
  });

  // Basemaps
  const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
  });
  const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  });
  const dark = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 16,
    attribution: 'Tiles &copy; Esri',
  });

  satellite.addTo(map);

  // Fallback for blocked tiles
  const mapEl = document.getElementById('tunisia-map');
  const fallback = document.createElement('div');
  fallback.className = 'map-fallback';
  fallback.innerHTML = '<div class="map-fallback-inner"><span class="map-fallback-icon">🗺️</span><p>Carte hors ligne — bornes affichées sur la grille</p></div>';
  mapEl.appendChild(fallback);
  let tileLoads = 0, tileErrors = 0;
  function showFallback() { fallback.classList.add('visible'); }
  function hideFallback() { fallback.classList.remove('visible'); }
  function attachTileEvents(layer) {
    layer.on('tileload', () => { tileLoads++; hideFallback(); });
    layer.on('tileerror', () => { tileErrors++; if (tileErrors >= 3 && tileLoads === 0) showFallback(); });
  }
  attachTileEvents(satellite);
  setTimeout(() => { if (tileLoads === 0) showFallback(); }, 4000);

  // Layer control
  L.control.layers(
    { 'Satellite': satellite, 'Rues': streets, 'Sombre': dark },
    null,
    { position: 'topright', collapsed: true }
  ).addTo(map);
  streets.on('tileload', () => { tileLoads++; hideFallback(); });
  dark.on('tileload', () => { tileLoads++; hideFallback(); });

  // Fullscreen control
  if (L.control.fullscreen) {
    L.control.fullscreen({ position: 'topleft', title: 'Plein écran', titleCancel: 'Quitter' }).addTo(map);
  }

  // Locate me
  const locateBtn = L.control({ position: 'topleft' });
  locateBtn.onAdd = function () {
    const div = L.DomUtil.create('div', 'leaflet-bar leaflet-control locate-control');
    div.innerHTML = '<a href="#" title="Ma position" role="button" aria-label="Ma position">📍</a>';
    div.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!navigator.geolocation) { alert('Géolocalisation non supportée'); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          L.circleMarker([latitude, longitude], { radius: 8, color: '#00d4ff', fillColor: '#00d4ff', fillOpacity: 0.9, weight: 2 }).addTo(map).bindPopup('Vous êtes ici').openPopup();
          map.setView([latitude, longitude], 12);
        },
        () => alert('Impossible d\'obtenir votre position')
      );
    };
    return div;
  };
  locateBtn.addTo(map);

  // Tunisia boundary
  const tunisiaGeoJSON = {"type":"FeatureCollection","features":[{"type":"Feature","id":"TUN","properties":{"name":"Tunisia"},"geometry":{"type":"Polygon","coordinates":[[[9.48214,30.307556],[9.055603,32.102692],[8.439103,32.506285],[8.430473,32.748337],[7.612642,33.344115],[7.524482,34.097376],[8.140981,34.655146],[8.376368,35.479876],[8.217824,36.433177],[8.420964,36.946427],[9.509994,37.349994],[10.210002,37.230002],[10.18065,36.724038],[11.028867,37.092103],[11.100026,36.899996],[10.600005,36.41],[10.593287,35.947444],[10.939519,35.698984],[10.807847,34.833507],[10.149593,34.330773],[10.339659,33.785742],[10.856836,33.76874],[11.108501,33.293343],[11.488787,33.136996],[11.432253,32.368903],[10.94479,32.081815],[10.636901,31.761421],[9.950225,31.37607],[10.056575,30.961831],[9.970017,30.539325],[9.48214,30.307556]]]}}]};
  L.geoJSON(tunisiaGeoJSON, {
    style: { color: '#00ff88', weight: 2, opacity: 0.9, fillColor: '#00ff88', fillOpacity: 0.05, dashArray: '6 4' },
  }).addTo(map);

  // ---------- Stations ----------
  function statusLabel(s) { return s === 'available' ? 'DISPONIBLE' : s === 'busy' ? 'OCCUPÉ' : 'HORS LIGNE'; }
  function statusColor(s) { return s === 'available' ? '#00ff88' : s === 'busy' ? '#ff3c5a' : '#64748b'; }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character]);
  }
  function sourceHtml(value) {
    const match = /^OpenStreetMap \(ODbL\): (https:\/\/www\.openstreetmap\.org\/(?:node|way)\/\d+)$/.exec(value);
    return match
      ? `<a href="${match[1]}" target="_blank" rel="noopener noreferrer">OpenStreetMap (ODbL)</a>`
      : escapeHtml(value);
  }

  // Custom icon
  function makeIcon(station) {
    const status = station.verified ? station.status : 'unverified';
    const html = `<div class="neon-marker ${status}"></div>`;
    return L.divIcon({ className: '', html, iconSize: [20, 20], iconAnchor: [10, 10], popupAnchor: [0, -12] });
  }

  // Cluster group
  const clusterGroup = L.markerClusterGroup({
    iconCreateFunction: (cluster) => {
      const count = cluster.getChildCount();
      return L.divIcon({
        html: `<div class="cluster-icon">${count}</div>`,
        className: '',
        iconSize: [40, 40],
      });
    },
    maxClusterRadius: 50,
  });

  const markersByStation = new Map();

  stations.forEach(s => {
    const isOpenStreetMapStation = s.source.startsWith('OpenStreetMap (ODbL):');
    const marker = L.marker([s.lat, s.lng], { icon: makeIcon(s) });
    const verificationLabel = s.verified ? 'VÉRIFIÉE' : 'À VÉRIFIER';
    const stationStatusColor = s.verified ? statusColor(s.status) : '#fbbf24';
    const powerLabel = isOpenStreetMapStation && !s.kw ? 'À confirmer' : `${s.kw} kW`;
    const chargerCountLabel = isOpenStreetMapStation && !s.bornes ? 'À confirmer' : s.bornes;
    const priceLabel = isOpenStreetMapStation && !s.price ? 'À confirmer' : `${s.price.toFixed(2)} TND/kWh`;
    const popupHtml = `
      <div class="popup-card">
        <div class="popup-title">${escapeHtml(s.name.toUpperCase())}</div>
        <div class="popup-row"><span>⚡ Puissance</span><span>${powerLabel}</span></div>
        <div class="popup-row"><span>🔌 Bornes</span><span>${chargerCountLabel}</span></div>
        <div class="popup-row"><span>🔗 Connecteurs</span><span>${escapeHtml(s.connectors)}</span></div>
        <div class="popup-row"><span>🕐 Horaires</span><span>${escapeHtml(s.hours)}</span></div>
        <div class="popup-row"><span>📍 Adresse</span><span>${escapeHtml(s.address)}</span></div>
        <div class="popup-row"><span>💰 Tarif</span><span>${priceLabel}</span></div>
        ${s.source ? `<div class="popup-row"><span>Source</span><span>${sourceHtml(s.source)}</span></div>` : ''}
        <div class="popup-status" style="color:${stationStatusColor}">${verificationLabel}${s.verified ? ` · ${statusLabel(s.status)}` : ''}</div>
      </div>
    `;
    marker.bindPopup(popupHtml, { maxWidth: 260 });
    marker.stationData = s;
    clusterGroup.addLayer(marker);
    markersByStation.set(s.id, marker);
  });

  map.addLayer(clusterGroup);

  // ---------- Sidebar ----------
  const stationList = document.getElementById('station-list');
  const searchInput = document.getElementById('station-search');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const statTotal = document.getElementById('stat-total');
  const statAvailable = document.getElementById('stat-available');

  function updateStats(filtered) {
    statTotal.textContent = filtered.length;
    statAvailable.textContent = filtered.filter(s => s.verified && s.status === 'available').length;
  }

  function renderList(filterText = '', filterStatus = 'all') {
    const q = filterText.toLowerCase().trim();
    const filtered = stations.filter(s => {
      const matchText = !q || s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q);
      const matchStatus = filterStatus === 'all' ||
        (filterStatus === 'unverified' ? !s.verified : s.verified && s.status === filterStatus);
      return matchText && matchStatus;
    });
    updateStats(filtered);

    stationList.innerHTML = '';
    if (filtered.length === 0) {
      stationList.innerHTML = '<li class="station-empty">Aucune station trouvée</li>';
      return;
    }
    filtered.forEach(s => {
      const li = document.createElement('li');
      li.className = 'station-item';
      const isOpenStreetMapStation = s.source.startsWith('OpenStreetMap (ODbL):');
      const stationStatus = s.verified ? statusLabel(s.status) : 'À VÉRIFIER';
      const stationClass = s.verified ? s.status : 'unverified';
      const stationDetails = isOpenStreetMapStation && (!s.kw || !s.bornes)
        ? `Puissance et bornes à confirmer · ${stationStatus}`
        : `${s.kw} kW · ${s.bornes} bornes · ${stationStatus}`;
      li.innerHTML = `
        <div class="station-item-head">
          <span class="station-name">${escapeHtml(s.name)}</span>
          <span class="station-status-dot ${stationClass}"></span>
        </div>
        <div class="station-item-sub">${stationDetails}</div>
      `;
      li.addEventListener('click', () => {
        map.setView([s.lat, s.lng], 13, { animate: true });
        const m = markersByStation.get(s.id);
        if (m) {
          // open popup even if clustered
          clusterGroup.zoomToShowLayer(m, () => m.openPopup());
        }
      });
      stationList.appendChild(li);
    });
  }

  renderList();
  if (searchInput) searchInput.addEventListener('input', () => {
    const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
    renderList(searchInput.value, activeFilter);
  });
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderList(searchInput ? searchInput.value : '', btn.dataset.filter);
    });
  });
});
