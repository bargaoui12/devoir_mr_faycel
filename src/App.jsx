import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';

function Logo({ to = '/' }) {
  return (
    <a href={to} className="logo" aria-label="EV Tunisia, accueil">
      <span className="logo-mark" aria-hidden="true">⚡</span>
      <span className="logo-text">EV <strong>TUNISIA</strong></span>
    </a>
  );
}

function Background() {
  return <><div className="bg-grid" aria-hidden="true" /><div className="bg-glow" aria-hidden="true" /></>;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function StationMap({ stations }) {
  const mapNode = useRef(null);
  const mapRef = useRef(null);
  const clusterRef = useRef(null);
  const markersRef = useRef(new Map());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [is3D, setIs3D] = useState(false);

  useEffect(() => {
    if (!mapNode.current || mapRef.current) return;
    const map = L.map(mapNode.current, {
      center: [34, 9.5],
      zoom: 7,
      minZoom: 7,
      maxZoom: 19,
      maxBounds: [[29.5, 6.5], [38.2, 12.5]],
      maxBoundsViscosity: 1,
    });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri',
    }).addTo(map);
    L.geoJSON({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [[[9.48,30.30],[9.05,32.10],[8.43,32.50],[7.61,33.34],[7.52,34.09],[8.14,34.65],[8.37,35.48],[8.21,36.43],[9.51,37.35],[10.21,37.23],[10.18,36.72],[11.10,36.89],[10.60,36.41],[10.94,35.69],[10.80,34.83],[10.15,34.33],[10.33,33.78],[11.48,33.13],[11.43,32.36],[10.94,32.08],[10.63,31.76],[9.95,31.37],[10.05,30.96],[9.97,30.53],[9.48,30.30]]] },
    }, { style: { color: '#00ff88', weight: 2, fillOpacity: 0.05 } }).addTo(map);
    mapRef.current = map;
    clusterRef.current = L.markerClusterGroup({
      iconCreateFunction: cluster => L.divIcon({
        html: `<div class="cluster-icon">${cluster.getChildCount()}</div>`,
        className: '',
        iconSize: [40, 40],
      }),
      maxClusterRadius: 50,
    });
    map.addLayer(clusterRef.current);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => mapRef.current?.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [is3D]);

  const filtered = stations.filter(station => {
    const matchesText = !search || `${station.name} ${station.address}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' ||
      (filter === 'unverified' ? !station.verified : station.verified && station.status === filter);
    return matchesText && matchesFilter;
  });

  useEffect(() => {
    if (!clusterRef.current) return;
    clusterRef.current.clearLayers();
    markersRef.current.clear();
    filtered.forEach(station => {
      const status = station.verified ? station.status : 'unverified';
      const marker = L.marker([station.lat, station.lng], {
        icon: L.divIcon({ className: '', html: `<div class="neon-marker ${status}"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] }),
      });
      const power = !station.kw ? 'À confirmer' : `${station.kw} kW`;
      const bornes = !station.bornes ? 'À confirmer' : station.bornes;
      const name = escapeHtml(station.name);
      const address = escapeHtml(station.address);
      const source = escapeHtml(station.source);
      marker.bindPopup(`
        <div class="popup-card">
          <div class="popup-title">${name}</div>
          <div class="popup-location">${address}</div>
          <div class="popup-row"><span>Puissance</span><span>${power}</span></div>
          <div class="popup-row"><span>Bornes</span><span>${bornes}</span></div>
          <div class="popup-row"><span>Connecteurs</span><span>${escapeHtml(station.connectors || 'À confirmer')}</span></div>
          <div class="popup-row"><span>Horaires</span><span>${escapeHtml(station.hours || 'À confirmer')}</span></div>
          ${source ? `<div class="popup-row"><span>Source</span><span title="${source}">${source}</span></div>` : ''}
          <div class="popup-status ${station.verified ? station.status : 'unverified'}">${station.verified ? 'VÉRIFIÉE' : 'À VÉRIFIER'}</div>
        </div>
      `);
      marker.stationData = station;
      clusterRef.current.addLayer(marker);
      markersRef.current.set(station.id, marker);
    });
  }, [filtered]);

  const openStation = station => {
    mapRef.current?.setView([station.lat, station.lng], 13, { animate: true });
    const marker = markersRef.current.get(station.id);
    if (marker) clusterRef.current.zoomToShowLayer(marker, () => marker.openPopup());
  };

  const resetMap = () => {
    setSearch('');
    setFilter('all');
    mapRef.current?.setView([34, 9.5], 7, { animate: true });
  };

  return (
    <div className="map-layout">
      <aside className="map-sidebar">
        <div className="sidebar-heading">
          <div>
            <span>Bornes trouvées</span>
            <strong>{filtered.length}</strong>
          </div>
          <button type="button" onClick={resetMap}>Voir tout</button>
        </div>
        <div className="sidebar-search">
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher une station..." />
          <span className="search-icon">🔍</span>
        </div>
        <div className="sidebar-filters">
          {[['all', 'Toutes'], ['available', 'Disponibles'], ['busy', 'Occupées'], ['unverified', 'À vérifier']].map(([value, label]) =>
            <button key={value} type="button" className={`filter-btn ${filter === value ? 'active' : ''}`} onClick={() => setFilter(value)}>{label}</button>,
          )}
        </div>
        <div className="sidebar-stats">
          <div className="sidebar-stat"><span>{filtered.length}</span> stations</div>
          <div className="sidebar-stat"><span>{filtered.filter(station => station.verified && station.status === 'available').length}</span> disponibles</div>
        </div>
        <ul className="station-list">
          {filtered.length === 0 && <li className="station-empty">Aucune borne ne correspond à cette recherche.</li>}
          {filtered.map(station => (
            <li key={station.id} className="station-item" onClick={() => openStation(station)}>
              <div className="station-item-head">
                <span className="station-name">{station.name}</span>
                <span className={`station-status-dot ${station.verified ? station.status : 'unverified'}`} />
              </div>
              <div className="station-item-place">{station.address || 'Lieu à confirmer'}</div>
              <div className="station-item-sub">{station.verified ? `${station.kw} kW · ${station.bornes} bornes` : 'Puissance et bornes à confirmer'}</div>
            </li>
          ))}
        </ul>
      </aside>
      <div className={`map-wrapper ${is3D ? 'is-3d' : ''}`}>
        <div id="tunisia-map" ref={mapNode} />
        <div className="map-actions">
          <button className="map-reset" type="button" onClick={() => setIs3D(value => !value)}>
            {is3D ? 'Vue 2D' : 'Vue 3D'}
          </button>
          <button className="map-reset" type="button" onClick={resetMap}>Recentrer</button>
        </div>
        <div className="map-legend">
          <div className="legend-item"><span className="legend-dot available" /> Déclarée disponible</div>
          <div className="legend-item"><span className="legend-dot busy" /> Déclarée occupée</div>
          <div className="legend-item"><span className="legend-dot offline" /> Déclarée hors ligne</div>
          <div className="legend-item"><span className="legend-dot unverified" /> À vérifier</div>
        </div>
      </div>
    </div>
  );
}

function PublicPage() {
  const [stations, setStations] = useState([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetch('/api/stations')
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setStations)
      .catch(async () => {
        try {
          const response = await fetch('/stations.json');
          setStations(await response.json());
          setNotice('Mode aperçu : données de secours affichées.');
        } catch {
          setNotice('Impossible de charger les stations.');
        }
      });
  }, []);

  const verified = stations.filter(station => station.verified);
  const power = verified.reduce((sum, station) => sum + station.kw, 0);
  const available = verified.filter(station => station.status === 'available').length;
  const averagePrice = verified.length ? verified.reduce((sum, station) => sum + station.price, 0) / verified.length : null;

  return (
    <>
      <Background />
      <header className="site-header">
        <div className="container header-inner">
          <Logo />
          <nav className="nav">
            <a href="#home" className="active">Accueil</a>
            <a href="#map">Carte</a>
            <a href="#about">À propos</a>
            <a href="#contact">Contact</a>
          </nav>
          <a className="cta-btn" href="/connexion.html">Accéder</a>
        </div>
      </header>
      <main>
        <section className="hero" id="home">
          <div className="container hero-inner">
            <div className="hero-text">
              <span className="eyebrow">// RÉSEAU DE RECHARGE ÉLECTRIQUE</span>
              <h1>Trouvez les stations de recharge répertoriées <span className="glow-text">en Tunisie.</span></h1>
              <p className="hero-sub">Consultez les stations et leurs informations. Les données non vérifiées sont signalées.</p>
              <div className="hero-actions"><a className="btn btn-primary" href="#map">Explorer la carte</a><a className="btn btn-ghost" href="#download">Télécharger l’app</a></div>
              <div className="hero-stats">
                <div className="stat"><span className="stat-value">{verified.length}</span><span className="stat-label">Stations vérifiées</span></div>
                <div className="stat"><span className="stat-value">{power ? `${power} kW` : '—'}</span><span className="stat-label">Puissance vérifiée</span></div>
                <div className="stat"><span className="stat-value">{available}</span><span className="stat-label">Bornes disponibles</span></div>
                <div className="stat"><span className="stat-value">{averagePrice ? `${averagePrice.toFixed(2)} TND` : '—'}</span><span className="stat-label">Tarif moyen / kWh</span></div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="holo-card">
                <div className="holo-header">
                  <span className="dot green" /><span className="dot" /><span className="dot" />
                  <span className="holo-title">RÉSEAU · TEMPS RÉEL</span>
                </div>
                <div className="hero-network">
                  <div className="network-signal"><span /><span /><span /></div>
                  <div className="network-road" aria-hidden="true" />
                  {stations.slice(0, 4).map((station, index) => (
                    <div className={`network-pin pin-${index + 1}`} key={station.id}>
                      <span className={station.verified ? station.status : 'unverified'} />
                      <div><strong>{station.name}</strong><small>{station.verified ? `${station.kw} kW` : 'À vérifier'}</small></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="map-section" id="map">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">// CARTE INTERACTIVE</span>
              <h2>Réseau de recharge en Tunisie</h2>
              {stations.length > 0 && <p className="network-summary">{stations.length} emplacements cartographiés · données à confirmer avant utilisation</p>}
              {notice && <p className="station-data-notice" role="status">{notice}</p>}
            </div>
            <StationMap stations={stations} />
          </div>
        </section>
        <section className="features" id="about">
          <div className="container"><div className="section-head"><span className="eyebrow">// FONCTIONNALITÉS</span><h2>Pourquoi EV Tunisia ?</h2></div>
            <div className="feature-grid">
              {[['🗺️','Carte interactive','Visualisez les stations répertoriées sur la carte.'],['⚡','Recharge rapide','Trouvez les bornes à haute puissance.'],['💰','Tarifs transparents','Comparez les informations disponibles.'],['📱','Application mobile','Accédez à tout depuis votre téléphone.']].map(([icon,title,text]) =>
                <div className="feature-card" key={title}><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>
        <section className="download" id="download"><div className="container download-inner"><div><h2>Téléchargez l’application</h2><p>Disponible prochainement sur iOS et Android.</p><div className="store-buttons"><a className="store-btn" href="#">App Store</a><a className="store-btn" href="#">Google Play</a></div></div></div></section>
      </main>
      <footer className="site-footer" id="contact"><div className="container footer-inner"><div className="footer-brand"><Logo /><p>La recharge électrique, simplifiée.</p></div><div className="footer-links"><a href="#home">Accueil</a><a href="#map">Carte</a><a href="#about">À propos</a></div><div className="footer-copy">© 2026 EV Tunisia. Tous droits réservés.</div></div></footer>
    </>
  );
}

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setLoading(true);
    setFeedback('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: data.get('email'), password: data.get('password'), remember: data.has('remember') }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Connexion impossible.');
      window.location.assign('/admin');
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <><Background /><main className="auth-page">
      <section className="auth-story"><Logo to="/" /><div className="auth-story-copy"><span className="eyebrow">// VOTRE MOBILITÉ, SANS INTERRUPTION</span><h1>La route électrique commence <span className="glow-text">ici.</span></h1><p>Retrouvez les stations de recharge partout en Tunisie.</p></div><p className="auth-story-note">RÉSEAU DE RECHARGE ÉLECTRIQUE · TUNISIE</p></section>
      <section className="auth-panel"><div className="auth-card"><a className="auth-back" href="/">&larr; Retour à l’accueil</a><div className="auth-kicker">Portail administrateur</div><h2>Bon retour</h2><p className="auth-intro">Gérez les stations EV Tunisia.</p>
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-field"><label htmlFor="email">Adresse e-mail</label><input className="auth-input" type="email" id="email" name="email" required /></div>
          <div className="auth-field"><label htmlFor="password">Mot de passe</label><div className="auth-input-wrap"><input className="auth-input" type={showPassword ? 'text' : 'password'} id="password" name="password" required /><button className="auth-toggle" type="button" onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Masquer' : 'Afficher'}</button></div></div>
          <div className="auth-options"><label className="auth-remember"><input type="checkbox" name="remember" /> Se souvenir de moi</label></div>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Connexion...' : 'Se connecter'}</button><p className="auth-feedback" role="status">{feedback}</p>
        </form>
      </div></section>
    </main></>
  );
}

const emptyStation = { name: '', address: '', lat: '', lng: '', kw: '', bornes: '', connectors: '', hours: '', price: '0.6', status: 'available', source: '', verified: false };

function AdminPage() {
  const [email, setEmail] = useState('');
  const [stations, setStations] = useState([]);
  const [station, setStation] = useState(emptyStation);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const api = async (url, options) => {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    if (response.status === 401) {
      window.location.replace('/connexion.html');
      throw new Error('Votre session a expiré.');
    }
    const body = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error || 'La requête a échoué.');
    return body;
  };

  const loadStations = async () => setStations(await api('/api/admin/stations'));

  useEffect(() => {
    api('/api/auth/me').then(user => setEmail(user.email)).catch(requestError => setError(requestError.message));
    loadStations().catch(requestError => setError(requestError.message));
  }, []);

  const reset = () => { setStation(emptyStation); setEditingId(null); setFeedback(''); };
  const submit = async event => {
    event.preventDefault();
    const payload = { ...station, lat: Number(station.lat), lng: Number(station.lng), kw: Number(station.kw), bornes: Number(station.bornes), price: Number(station.price) };
    try {
      await api(editingId ? `/api/admin/stations/${editingId}` : '/api/admin/stations', { method: editingId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      reset();
      await loadStations();
      setFeedback('Station enregistrée.');
    } catch (requestError) { setFeedback(requestError.message); }
  };

  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); window.location.replace('/connexion.html'); }
    catch (requestError) { setError(requestError.message); }
  };

  return (
    <><Background /><main className="admin-page"><header className="admin-header"><Logo to="/" /><button className="admin-logout" type="button" onClick={logout}>Se déconnecter</button></header>
      <section className="admin-content"><span className="eyebrow">// ESPACE SÉCURISÉ</span><h1>Gestion du réseau <span className="glow-text">EV Tunisia.</span></h1><p>Connecté en tant que <span className="admin-user">{email}</span></p>{error && <p className="admin-error">{error}</p>}
        <section className="admin-card"><div className="admin-section-heading"><h2>{editingId ? `Modifier ${station.name}` : 'Ajouter une station'}</h2></div>
          <form className="admin-station-form" onSubmit={submit}>
            {[
              ['name','Nom de la station','text',''], ['address','Adresse','text',''], ['lat','Latitude','number',''], ['lng','Longitude','number',''],
              ['kw','Puissance (kW)','number',''], ['bornes','Nombre de bornes','number',''], ['connectors','Connecteurs','text','CCS2, Type 2'], ['hours','Horaires','text','24/7'],
              ['price','Tarif (TND/kWh)','number','0.6'], ['source','Source de vérification','text','URL ou référence'],
            ].map(([field,label,type,placeholder]) => <div className="admin-field" key={field}><label>{label}</label><input type={type} placeholder={placeholder} value={station[field]} onChange={event => setStation(value => ({ ...value, [field]: event.target.value }))} required={!['connectors','hours','source'].includes(field)} /></div>)}
            <div className="admin-field"><label>Disponibilité déclarée</label><select value={station.status} onChange={event => setStation(value => ({ ...value, status: event.target.value }))}><option value="available">Disponible</option><option value="busy">Occupée</option><option value="offline">Hors ligne</option></select></div>
            <label className="admin-verify"><input type="checkbox" checked={station.verified} onChange={event => setStation(value => ({ ...value, verified: event.target.checked }))} /> Marquer comme vérifiée</label>
            <p className="admin-feedback admin-field-wide">{feedback}</p><div className="admin-form-actions admin-field-wide"><button className="auth-submit" type="submit">{editingId ? 'Enregistrer' : 'Ajouter la station'}</button>{editingId && <button className="admin-cancel" type="button" onClick={reset}>Annuler</button>}</div>
          </form>
        </section>
        <section className="admin-stations-section"><div className="admin-list-heading"><h2>Stations enregistrées</h2><span className="admin-count">{stations.length}</span></div>
          <ul className="admin-station-list">{stations.map(item => <li className="admin-station-item" key={item.id}><div className="admin-station-details"><div className="admin-station-heading"><h3>{item.name}</h3><span className={`admin-badge ${item.verified ? 'is-verified' : 'is-unverified'}`}>{item.verified ? 'Vérifiée' : 'À vérifier'}</span></div><p>{item.address}</p><p className="admin-station-meta">{item.kw} kW · {item.bornes} bornes · {item.lat}, {item.lng}</p></div><div className="admin-station-actions"><button className="admin-action" type="button" onClick={() => { setStation(item); setEditingId(item.id); }}>Modifier</button><button className="admin-action is-danger" type="button" onClick={async () => { if (confirm(`Supprimer « ${item.name} » ?`)) { await api(`/api/admin/stations/${item.id}`, { method: 'DELETE' }); await loadStations(); } }}>Supprimer</button></div></li>)}</ul>
        </section>
      </section>
    </main></>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path === '/admin') return <AdminPage />;
  if (path === '/connexion.html' || path === '/connexion') return <LoginPage />;
  return <PublicPage />;
}
