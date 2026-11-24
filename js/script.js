// EV Tunisia — upgraded interactive map
document.addEventListener('DOMContentLoaded', () => {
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

  const cta = document.querySelector('.cta-btn');
  if (cta) cta.addEventListener('click', () => {
    const dl = document.getElementById('download');
    if (dl) dl.scrollIntoView({ behavior: 'smooth' });
  });

  // ---------- Map ----------
  if (typeof L === 'undefined' || !document.getElementById('tunisia-map')) return;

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
  const stations = [
    { name: 'Tunis', lat: 36.8065, lng: 10.1815, kw: 50, status: 'busy', bornes: 4, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Avenue Habib Bourguiba' },
    { name: 'Sousse', lat: 35.8256, lng: 10.6369, kw: 40, status: 'available', bornes: 2, connectors: 'CCS2', hours: '06:00–23:00', address: 'Route de la Corniche' },
    { name: 'Sfax', lat: 34.7406, lng: 10.7603, kw: 80, status: 'available', bornes: 6, connectors: 'CCS2, CHAdeMO, Type 2', hours: '24/7', address: 'Route de Tunis' },
    { name: 'Kairouan', lat: 35.6781, lng: 10.0963, kw: 60, status: 'available', bornes: 3, connectors: 'CCS2, Type 2', hours: '07:00–22:00', address: 'Boulevard de la République' },
    { name: 'Gabès', lat: 33.8815, lng: 10.0982, kw: 30, status: 'offline', bornes: 2, connectors: 'Type 2', hours: '08:00–20:00', address: 'Avenue Farhat Hached' },
    { name: 'Médenine', lat: 33.3549, lng: 10.5055, kw: 20, status: 'available', bornes: 2, connectors: 'Type 2', hours: '07:00–21:00', address: 'Route de Tataouine' },
    { name: 'Tabarka', lat: 36.9544, lng: 8.7580, kw: 22, status: 'available', bornes: 1, connectors: 'Type 2', hours: '09:00–19:00', address: 'Port de Tabarka' },
    { name: 'Gafsa', lat: 34.4250, lng: 8.7842, kw: 40, status: 'busy', bornes: 2, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Avenue Habib Bourguiba' },
    { name: 'Bizerte', lat: 37.2744, lng: 9.8739, kw: 35, status: 'available', bornes: 2, connectors: 'CCS2, Type 2', hours: '06:00–23:00', address: 'Corniche de Bizerte' },
    { name: 'Tozeur', lat: 33.9197, lng: 8.1335, kw: 50, status: 'available', bornes: 2, connectors: 'CCS2', hours: '07:00–22:00', address: 'Route de Nefta' },
    { name: 'Monastir', lat: 35.7770, lng: 10.8262, kw: 60, status: 'available', bornes: 4, connectors: 'CCS2, CHAdeMO', hours: '24/7', address: 'Aéroport Habib Bourguiba' },
    { name: 'Nabeul', lat: 36.4561, lng: 10.7376, kw: 24, status: 'busy', bornes: 2, connectors: 'Type 2', hours: '08:00–22:00', address: 'Avenue Habib Thameur' },
  ];

  function statusLabel(s) { return s === 'available' ? 'DISPONIBLE' : s === 'busy' ? 'OCCUPÉ' : 'HORS LIGNE'; }
  function statusColor(s) { return s === 'available' ? '#00ff88' : s === 'busy' ? '#ff3c5a' : '#64748b'; }

  // Custom icon
  function makeIcon(status) {
    const color = statusColor(status);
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
    const marker = L.marker([s.lat, s.lng], { icon: makeIcon(s.status) });
    const popupHtml = `
      <div class="popup-card">
        <div class="popup-title">${s.name.toUpperCase()}</div>
        <div class="popup-row"><span>⚡ Puissance</span><span>${s.kw} kW</span></div>
        <div class="popup-row"><span>🔌 Bornes</span><span>${s.bornes}</span></div>
        <div class="popup-row"><span>🔗 Connecteurs</span><span>${s.connectors}</span></div>
        <div class="popup-row"><span>🕐 Horaires</span><span>${s.hours}</span></div>
        <div class="popup-row"><span>📍 Adresse</span><span>${s.address}</span></div>
        <div class="popup-row"><span>💰 Tarif</span><span>0.60 TND/kWh</span></div>
        <div class="popup-status" style="color:${statusColor(s.status)}">${statusLabel(s.status)}</div>
      </div>
    `;
    marker.bindPopup(popupHtml, { maxWidth: 260 });
    marker.stationData = s;
    clusterGroup.addLayer(marker);
    markersByStation.set(s.name, marker);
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
    statAvailable.textContent = filtered.filter(s => s.status === 'available').length;
  }

  function renderList(filterText = '', filterStatus = 'all') {
    const q = filterText.toLowerCase().trim();
    const filtered = stations.filter(s => {
      const matchText = !q || s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q);
      const matchStatus = filterStatus === 'all' || s.status === filterStatus;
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
      li.innerHTML = `
        <div class="station-item-head">
          <span class="station-name">${s.name}</span>
          <span class="station-status-dot ${s.status}"></span>
        </div>
        <div class="station-item-sub">${s.kw} kW · ${s.bornes} bornes · ${statusLabel(s.status)}</div>
      `;
      li.addEventListener('click', () => {
        map.setView([s.lat, s.lng], 13, { animate: true });
        const m = markersByStation.get(s.name);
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
