// EV Tunisia — futuristic interactions + Leaflet map
document.addEventListener('DOMContentLoaded', () => {
  // Highlight active nav link on scroll
  const links = document.querySelectorAll('.nav a');
  const sections = ['home', 'map', 'about', 'download'].map(id => document.getElementById(id === 'about' ? 'about' : id)).filter(Boolean);
  // ensure about section id
  const aboutSec = document.getElementById('about');
  if (aboutSec && !sections.includes(aboutSec)) sections.push(aboutSec);

  function setActive() {
    const scrollY = window.scrollY + 140;
    let current = 'home';
    sections.forEach(sec => {
      if (sec && sec.offsetTop <= scrollY) current = sec.id;
    });
    links.forEach(l => {
      l.classList.toggle('active', l.getAttribute('href') === '#' + current);
    });
  }
  window.addEventListener('scroll', setActive);
  setActive();

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // CTA button
  const cta = document.querySelector('.cta-btn');
  if (cta) {
    cta.addEventListener('click', () => {
      const dl = document.getElementById('download');
      if (dl) dl.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Leaflet map
  if (typeof L !== 'undefined' && document.getElementById('tunisia-map')) {
    const map = L.map('tunisia-map', {
      center: [34.0, 9.5],
      zoom: 7,
      minZoom: 7,
      maxZoom: 16,
      maxBounds: [[29.5, 6.5], [38.2, 12.5]],
      maxBoundsViscosity: 1.0,
      zoomControl: true,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16,
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom, Intermap, iPC, USGS, FAO, NPS, NRCAN, GeoBase, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), and the GIS User Community',
    });

    let tileErrors = 0;
    let tileLoads = 0;
    tileLayer.on('tileload', () => { tileLoads++; hideFallback(); });
    tileLayer.on('tileerror', () => {
      tileErrors++;
      if (tileErrors >= 3 && tileLoads === 0) showFallback();
    });
    tileLayer.addTo(map);

    // Fallback when tiles are blocked/unavailable
    const mapEl = document.getElementById('tunisia-map');
    const fallback = document.createElement('div');
    fallback.className = 'map-fallback';
    fallback.innerHTML = '<div class="map-fallback-inner"><span class="map-fallback-icon">🗺️</span><p>Carte hors ligne — bornes affichées sur la grille</p></div>';
    mapEl.appendChild(fallback);

    function showFallback() { fallback.classList.add('visible'); }
    function hideFallback() { fallback.classList.remove('visible'); }

    // Auto-fallback after 4s if no tiles loaded
    setTimeout(() => { if (tileLoads === 0) showFallback(); }, 4000);

    const stations = [
      { name: 'Tunis', lat: 36.8065, lng: 10.1815, kw: 50, status: 'busy', bornes: 4 },
      { name: 'Sousse', lat: 35.8256, lng: 10.6369, kw: 40, status: 'available', bornes: 2 },
      { name: 'Sfax', lat: 34.7406, lng: 10.7603, kw: 80, status: 'available', bornes: 6 },
      { name: 'Kairouan', lat: 35.6781, lng: 10.0963, kw: 60, status: 'available', bornes: 3 },
      { name: 'Gabès', lat: 33.8815, lng: 10.0982, kw: 30, status: 'offline', bornes: 2 },
      { name: 'Médenine', lat: 33.3549, lng: 10.5055, kw: 20, status: 'available', bornes: 2 },
      { name: 'Tabarka', lat: 36.9544, lng: 8.7580, kw: 22, status: 'available', bornes: 1 },
      { name: 'Gafsa', lat: 34.4250, lng: 8.7842, kw: 40, status: 'busy', bornes: 2 },
      { name: 'Bizerte', lat: 37.2744, lng: 9.8739, kw: 35, status: 'available', bornes: 2 },
      { name: 'Tozeur', lat: 33.9197, lng: 8.1335, kw: 50, status: 'available', bornes: 2 },
    ];

    stations.forEach(s => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="neon-marker ${s.status}"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const marker = L.marker([s.lat, s.lng], { icon }).addTo(map);
      const statusLabel = s.status === 'available' ? 'DISPONIBLE' : s.status === 'busy' ? 'OCCUPÉ' : 'HORS LIGNE';
      const statusColor = s.status === 'available' ? '#00ff88' : s.status === 'busy' ? '#ff3c5a' : '#64748b';
      marker.bindPopup(`
        <div style="min-width:160px">
          <div style="font-family:'Orbitron',sans-serif;font-size:0.9rem;color:#00ff88;margin-bottom:6px;letter-spacing:1px">${s.name.toUpperCase()}</div>
          <div style="font-size:0.8rem;color:#94a3b8;margin-bottom:4px">${s.bornes} bornes · ${s.kw} kW · 0.60 TND/kWh</div>
          <div style="font-size:0.7rem;font-weight:600;color:${statusColor};letter-spacing:1px">${statusLabel}</div>
        </div>
      `);
    });
  }
});
