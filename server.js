const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const session = require('express-session');
const Database = require('better-sqlite3');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const app = express();
const root = __dirname;
const dataDirectory = path.join(root, 'data');
const databasePath = path.join(dataDirectory, 'ev-tunisia.sqlite');
const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;
const publicPort = Number(process.env.PUBLIC_PORT || process.env.PORT) || 8000;
const adminPort = Number(process.env.ADMIN_PORT) || 8001;
const publicOnly = process.argv.includes('--public-only');
const adminOnly = process.argv.includes('--admin-only');

if (publicOnly && adminOnly) {
  throw new Error('Choisissez un seul mode de démarrage : public ou admin.');
}

if (!Number.isInteger(publicPort) || publicPort < 1 || publicPort > 65535 ||
    !Number.isInteger(adminPort) || adminPort < 1 || adminPort > 65535 ||
    publicPort === adminPort) {
  throw new Error('PUBLIC_PORT et ADMIN_PORT doivent être deux ports différents entre 1 et 65535.');
}

if (isProduction && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('En production, SESSION_SECRET doit contenir au moins 32 caractères.');
}

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const db = new Database(databasePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    email TEXT NOT NULL UNIQUE,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    sess TEXT NOT NULL,
    expires INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions(expires);
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS stations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    kw REAL NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('available', 'busy', 'offline')),
    bornes INTEGER NOT NULL,
    connectors TEXT NOT NULL,
    hours TEXT NOT NULL,
    address TEXT NOT NULL,
    price REAL NOT NULL,
    source TEXT NOT NULL DEFAULT '',
    verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1))
  );
`);

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64, {
    N: 1 << 15,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
}

const existingAdmin = db.prepare('SELECT id FROM admins WHERE id = 1').get();
if (!existingAdmin) {
  if (isProduction && !process.env.ADMIN_PASSWORD) {
    throw new Error('Définissez ADMIN_PASSWORD avant le premier démarrage en production.');
  }
  const email = (process.env.ADMIN_EMAIL || 'admin@evtunisia.tn').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL doit être une adresse e-mail valide.');
  }
  const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(24).toString('base64url');
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD doit contenir au moins 12 caractères.');
  }
  const salt = crypto.randomBytes(16);
  const passwordHash = hashPassword(password, salt);
  db.prepare(`
    INSERT INTO admins (id, email, password_salt, password_hash)
    VALUES (1, ?, ?, ?)
  `).run(email, salt.toString('base64url'), passwordHash.toString('base64url'));

  if (!process.env.ADMIN_PASSWORD) {
    console.log('\nCompte administrateur initial créé.');
    console.log(`Adresse e-mail : ${email}`);
    console.log(`Mot de passe   : ${password}`);
    console.log('Conservez ce mot de passe : il ne sera plus affiché.\n');
  } else {
    console.log(`Compte administrateur initial créé pour ${email}.`);
  }
}

const initialStations = [
  { name: 'Tunis', lat: 36.8065, lng: 10.1815, kw: 50, status: 'busy', bornes: 4, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Avenue Habib Bourguiba', price: 0.6 },
  { name: 'Sousse', lat: 35.8256, lng: 10.6369, kw: 40, status: 'available', bornes: 2, connectors: 'CCS2', hours: '06:00–23:00', address: 'Route de la Corniche', price: 0.6 },
  { name: 'Sfax', lat: 34.7406, lng: 10.7603, kw: 80, status: 'available', bornes: 6, connectors: 'CCS2, CHAdeMO, Type 2', hours: '24/7', address: 'Route de Tunis', price: 0.6 },
  { name: 'Kairouan', lat: 35.6781, lng: 10.0963, kw: 60, status: 'available', bornes: 3, connectors: 'CCS2, Type 2', hours: '07:00–22:00', address: 'Boulevard de la République', price: 0.6 },
  { name: 'Gabès', lat: 33.8815, lng: 10.0982, kw: 30, status: 'offline', bornes: 2, connectors: 'Type 2', hours: '08:00–20:00', address: 'Avenue Farhat Hached', price: 0.6 },
  { name: 'Médenine', lat: 33.3549, lng: 10.5055, kw: 20, status: 'available', bornes: 2, connectors: 'Type 2', hours: '07:00–21:00', address: 'Route de Tataouine', price: 0.6 },
  { name: 'Tabarka', lat: 36.9544, lng: 8.7580, kw: 22, status: 'available', bornes: 1, connectors: 'Type 2', hours: '09:00–19:00', address: 'Port de Tabarka', price: 0.6 },
  { name: 'Gafsa', lat: 34.4250, lng: 8.7842, kw: 40, status: 'busy', bornes: 2, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Avenue Habib Bourguiba', price: 0.6 },
  { name: 'Bizerte', lat: 37.2744, lng: 9.8739, kw: 35, status: 'available', bornes: 2, connectors: 'CCS2, Type 2', hours: '06:00–23:00', address: 'Corniche de Bizerte', price: 0.6 },
  { name: 'Tozeur', lat: 33.9197, lng: 8.1335, kw: 50, status: 'available', bornes: 2, connectors: 'CCS2', hours: '07:00–22:00', address: 'Route de Nefta', price: 0.6 },
  { name: 'Monastir', lat: 35.7770, lng: 10.8262, kw: 60, status: 'available', bornes: 4, connectors: 'CCS2, CHAdeMO', hours: '24/7', address: 'Aéroport Habib Bourguiba', price: 0.6 },
  { name: 'Nabeul', lat: 36.4561, lng: 10.7376, kw: 24, status: 'busy', bornes: 2, connectors: 'Type 2', hours: '08:00–22:00', address: 'Avenue Habib Thameur', price: 0.6 },
  { name: 'Hammamet', lat: 36.4000, lng: 10.6167, kw: 50, status: 'available', bornes: 3, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Avenue des Nations Unies', price: 0.6 },
  { name: 'Le Kef', lat: 36.1742, lng: 8.7047, kw: 22, status: 'available', bornes: 2, connectors: 'Type 2', hours: '07:00–22:00', address: 'Route de Tunis', price: 0.6 },
  { name: 'Douz', lat: 33.4664, lng: 9.0203, kw: 40, status: 'available', bornes: 2, connectors: 'CCS2, Type 2', hours: '07:00–23:00', address: 'Route de Tozeur', price: 0.6 },
  { name: 'Zarzis', lat: 33.5039, lng: 11.1121, kw: 40, status: 'offline', bornes: 2, connectors: 'CCS2, Type 2', hours: '24/7', address: 'Route touristique de Zarzis', price: 0.6 },
  { name: 'Tataouine', lat: 32.9297, lng: 10.4517, kw: 22, status: 'available', bornes: 2, connectors: 'Type 2', hours: '07:00–21:00', address: 'Avenue Habib Bourguiba', price: 0.6 },
];

const hasSeededStations = db.prepare('SELECT 1 FROM app_meta WHERE key = ?').get('initial-stations-seeded');
if (!hasSeededStations) {
  const existingStationCount = db.prepare('SELECT COUNT(*) AS count FROM stations').get().count;
  if (existingStationCount === 0) {
    const insertStation = db.prepare(`
      INSERT INTO stations
        (name, lat, lng, kw, status, bornes, connectors, hours, address, price, source, verified)
      VALUES
        (@name, @lat, @lng, @kw, @status, @bornes, @connectors, @hours, @address, @price, '', 0)
    `);
    const seedStations = db.transaction(records => {
      records.forEach(record => insertStation.run(record));
    });
    seedStations(initialStations);
    console.warn('Les stations initiales sont des données de démonstration non vérifiées.');
  }
  db.prepare('INSERT INTO app_meta (key, value) VALUES (?, ?)').run('initial-stations-seeded', '1');
}

const demoStationFind = db.prepare('SELECT id FROM stations WHERE name = ? AND lat = ? AND lng = ?');
const insertDemoStation = db.prepare(`
  INSERT INTO stations
    (name, lat, lng, kw, status, bornes, connectors, hours, address, price, source, verified)
  VALUES
    (@name, @lat, @lng, @kw, @status, @bornes, @connectors, @hours, @address, @price, @source, 0)
`);
const syncDemoStations = db.transaction(records => {
  records.forEach(record => {
    if (!demoStationFind.get(record.name, record.lat, record.lng)) {
      insertDemoStation.run({ ...record, source: record.source || '' });
    }
  });
});
syncDemoStations(initialStations);

const denseDemoLocations = [
  ['Tunis Centre', 36.8065, 10.1815],
  ['Tunis Lac', 36.8322, 10.2399],
  ['La Marsa', 36.8782, 10.3247],
  ['Ariana', 36.8625, 10.1956],
  ['Ben Arous', 36.7531, 10.2189],
  ['Bizerte', 37.2744, 9.8739],
  ['Nabeul', 36.4561, 10.7376],
  ['Hammamet', 36.4000, 10.6167],
  ['Sousse', 35.8256, 10.6369],
  ['Monastir', 35.7770, 10.8262],
  ['Mahdia', 35.5047, 11.0622],
  ['Sfax Nord', 34.7406, 10.7603],
  ['Sfax Sud', 34.7167, 10.7500],
  ['Gabès', 33.8815, 10.0982],
  ['Médenine', 33.3549, 10.5055],
  ['Zarzis', 33.5039, 11.1121],
  ['Djerba', 33.8076, 10.8451],
  ['Gafsa', 34.4250, 8.7842],
  ['Tozeur', 33.9197, 8.1335],
  ['Douz', 33.4664, 9.0203],
  ['Kairouan', 35.6781, 10.0963],
  ['Le Kef', 36.1742, 8.7047],
  ['Jendouba', 36.5011, 8.7802],
  ['Tabarka', 36.9544, 8.7580],
];

const denseDemoStations = [];
denseDemoLocations.forEach(([city, lat, lng], cityIndex) => {
  for (let slot = 1; slot <= 4; slot += 1) {
    const angle = (slot - 1) * Math.PI / 2 + cityIndex * 0.32;
    const distance = 0.018 + (slot % 3) * 0.006;
    const stationLat = Number((lat + Math.sin(angle) * distance).toFixed(6));
    const stationLng = Number((lng + Math.cos(angle) * distance).toFixed(6));
    const kwValues = [22, 50, 120, 150];
    denseDemoStations.push({
      name: `Borne EV – ${city} ${slot}`,
      lat: stationLat,
      lng: stationLng,
      kw: kwValues[(slot + cityIndex) % kwValues.length],
      status: (cityIndex + slot) % 5 === 0 ? 'busy' : 'available',
      bornes: 2 + (slot % 3),
      connectors: slot % 2 === 0 ? 'CCS2, Type 2' : 'Type 2, CCS2',
      hours: '24/7',
      address: `Secteur de démonstration – ${city}`,
      price: 0.6,
      source: 'Données de démonstration – à vérifier',
    });
  }
});
syncDemoStations(denseDemoStations);

const openStreetMapStations = [
  {
    name: 'Charging Station Total Kortoba',
    lat: 34.8391928,
    lng: 10.7647117,
    kw: 0,
    status: 'offline',
    bornes: 0,
    connectors: 'À confirmer',
    hours: 'À confirmer',
    address: 'Adresse à vérifier',
    price: 0,
    source: 'OpenStreetMap (ODbL): https://www.openstreetmap.org/node/12449852375',
    verified: 0,
  },
  {
    name: 'Borne recharge électrique Kia Monastir',
    lat: 35.7451197,
    lng: 10.8230832,
    kw: 0,
    status: 'offline',
    bornes: 0,
    connectors: 'À confirmer',
    hours: 'À confirmer',
    address: 'Adresse à vérifier',
    price: 0,
    source: 'OpenStreetMap (ODbL): https://www.openstreetmap.org/node/14115356211',
    verified: 0,
  },
  {
    name: 'Borne de recharge électrique Marina Monastir',
    lat: 35.7812856,
    lng: 10.8328179,
    kw: 0,
    status: 'offline',
    bornes: 0,
    connectors: 'À confirmer',
    hours: 'À confirmer',
    address: 'Marina Monastir, gouvernorat de Monastir',
    price: 0,
    source: 'OpenStreetMap (ODbL): https://www.openstreetmap.org/node/14115363187',
    verified: 0,
  },
  {
    name: 'Borne de recharge - El Ouardia',
    lat: 36.7807266,
    lng: 10.1937043,
    kw: 0,
    status: 'offline',
    bornes: 0,
    connectors: 'À confirmer',
    hours: 'À confirmer',
    address: 'Bouqtafa, El Ouardia, Tunis',
    price: 0,
    source: 'OpenStreetMap (ODbL): https://www.openstreetmap.org/node/4510850190',
    verified: 0,
  },
  {
    name: 'Shell Sidi Hassine',
    lat: 36.7643006,
    lng: 10.1192249,
    kw: 0,
    status: 'offline',
    bornes: 0,
    connectors: 'À confirmer',
    hours: 'À confirmer',
    address: 'Adresse à vérifier',
    price: 0,
    source: 'OpenStreetMap (ODbL): https://www.openstreetmap.org/way/1159157858',
    verified: 0,
  },
];

const osmStationsSeedKey = 'openstreetmap-charging-stations-seeded';
const insertOsmStation = db.prepare(`
  INSERT INTO stations
    (name, lat, lng, kw, status, bornes, connectors, hours, address, price, source, verified)
  VALUES
    (@name, @lat, @lng, @kw, @status, @bornes, @connectors, @hours, @address, @price, @source, @verified)
`);
const stationSourceExists = db.prepare('SELECT 1 FROM stations WHERE source = ?');
const seedOsmStations = db.transaction(records => {
  records.forEach(record => {
    if (!stationSourceExists.get(record.source)) insertOsmStation.run(record);
  });
  db.prepare('INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)').run(osmStationsSeedKey, '1');
});
seedOsmStations(openStreetMapStations);

class SQLiteSessionStore extends session.Store {
  constructor(database) {
    super();
    this.database = database;
    this.readSession = database.prepare('SELECT sess FROM sessions WHERE sid = ? AND expires > ?');
    this.writeSession = database.prepare(`
      INSERT INTO sessions (sid, sess, expires) VALUES (?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expires = excluded.expires
    `);
    this.updateExpiry = database.prepare('UPDATE sessions SET expires = ? WHERE sid = ?');
    this.deleteSession = database.prepare('DELETE FROM sessions WHERE sid = ?');
  }

  get(sid, callback) {
    try {
      const row = this.readSession.get(sid, Date.now());
      callback(null, row ? JSON.parse(row.sess) : null);
    } catch (error) {
      callback(error);
    }
  }

  set(sid, sess, callback) {
    try {
      const expiry = sess.cookie.expires ? new Date(sess.cookie.expires).getTime() : Date.now() + 8 * 60 * 60 * 1000;
      this.writeSession.run(sid, JSON.stringify(sess), expiry);
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
    }
  }

  touch(sid, sess, callback) {
    try {
      const expiry = sess.cookie.expires ? new Date(sess.cookie.expires).getTime() : Date.now() + 8 * 60 * 60 * 1000;
      this.updateExpiry.run(expiry, sid);
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
    }
  }

  destroy(sid, callback) {
    try {
      this.deleteSession.run(sid);
      if (callback) callback(null);
    } catch (error) {
      if (callback) callback(error);
    }
  }
}

const sessionStore = new SQLiteSessionStore(db);
const cleanupTimer = setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
}, 60 * 60 * 1000);
cleanupTimer.unref();

if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", 'https://unpkg.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://unpkg.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https:'],
    },
  },
}));
app.use(express.json({ limit: '10kb' }));
app.use('/css', express.static(path.join(root, 'css')));
app.use('/js', express.static(path.join(root, 'js')));
app.use(express.static(path.join(root, 'dist')));
app.use(session({
  name: 'evtunisia.sid',
  secret: sessionSecret || crypto.randomBytes(32).toString('hex'),
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'strict',
    secure: isProduction,
    maxAge: 8 * 60 * 60 * 1000,
  },
}));

const publicOrigin = `http://localhost:${publicPort}`;
const adminOrigin = `http://localhost:${adminPort}`;
app.use((req, res, next) => {
  if (req.socket.localPort === publicPort) {
    if (req.path === '/admin' || req.path === '/connexion.html') {
      return res.redirect(`${adminOrigin}${req.path}`);
    }
    if (req.path.startsWith('/api/auth/') || req.path.startsWith('/api/admin/')) {
      return res.status(404).send('Page introuvable.');
    }
  }
  if (req.socket.localPort === adminPort && (req.path === '/' || req.path === '/index.html')) {
    return res.redirect(publicOrigin);
  }
  next();
});

function requireAuthentication(req, res, next) {
  if (req.session.admin) return next();
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  return res.redirect('/connexion.html');
}

function requireSameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin && origin !== `${req.protocol}://${req.get('host')}`) {
    return res.status(403).json({ error: 'Origine de requête invalide.' });
  }
  next();
}

function verifyPassword(password, salt, expectedHash) {
  const actualHash = hashPassword(password, salt);
  return actualHash.length === expectedHash.length && crypto.timingSafeEqual(actualHash, expectedHash);
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans quelques minutes.' },
});

function validateStation(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Les données de la station sont invalides.' };
  }

  const text = (value, label, maxLength, required = true) => {
    if (typeof value !== 'string') return { error: `${label} doit être du texte.` };
    const normalized = value.trim();
    if (required && !normalized) return { error: `${label} est obligatoire.` };
    if (normalized.length > maxLength) return { error: `${label} est trop long.` };
    return { value: normalized };
  };
  const number = (value, label, min, max, integer = false) => {
    const normalized = Number(value);
    if (!Number.isFinite(normalized) || normalized < min || normalized > max ||
        (integer && !Number.isInteger(normalized))) {
      return { error: `${label} est invalide.` };
    }
    return { value: normalized };
  };

  const name = text(input.name, 'Le nom', 120);
  const address = text(input.address, 'L’adresse', 250);
  const connectors = text(input.connectors, 'Les connecteurs', 120, false);
  const hours = text(input.hours, 'Les horaires', 100, false);
  const source = text(input.source, 'La source', 500, false);
  const lat = number(input.lat, 'La latitude', 29.5, 38.2);
  const lng = number(input.lng, 'La longitude', 6.5, 12.5);
  const kw = number(input.kw, 'La puissance', 0.1, 5000);
  const bornes = number(input.bornes, 'Le nombre de bornes', 1, 200, true);
  const price = number(input.price, 'Le tarif', 0, 10000);
  const errors = [name, address, connectors, hours, source, lat, lng, kw, bornes, price]
    .find(result => result.error);
  if (errors) return errors;

  if (!['available', 'busy', 'offline'].includes(input.status)) {
    return { error: 'Le statut de la station est invalide.' };
  }
  if (typeof input.verified !== 'boolean') {
    return { error: 'Le statut de vérification est invalide.' };
  }
  if (input.verified && !source.value) {
    return { error: 'Indiquez une source avant de marquer cette station comme vérifiée.' };
  }

  return {
    value: {
      name: name.value,
      lat: lat.value,
      lng: lng.value,
      kw: kw.value,
      status: input.status,
      bornes: bornes.value,
      connectors: connectors.value,
      hours: hours.value,
      address: address.value,
      price: price.value,
      source: source.value,
      verified: input.verified ? 1 : 0,
    },
  };
}

function stationToApi(station) {
  return { ...station, verified: Boolean(station.verified) };
}

const stationSelectSql = `
  SELECT id, name, lat, lng, kw, status, bornes, connectors, hours, address, price, source, verified
  FROM stations
`;
const stationSelect = db.prepare(stationSelectSql);
const stationById = db.prepare(`${stationSelectSql} WHERE id = ?`);
const stationInsert = db.prepare(`
  INSERT INTO stations
    (name, lat, lng, kw, status, bornes, connectors, hours, address, price, source, verified)
  VALUES
    (@name, @lat, @lng, @kw, @status, @bornes, @connectors, @hours, @address, @price, @source, @verified)
`);
const stationUpdate = db.prepare(`
  UPDATE stations SET
    name = @name, lat = @lat, lng = @lng, kw = @kw, status = @status,
    bornes = @bornes, connectors = @connectors, hours = @hours,
    address = @address, price = @price, source = @source, verified = @verified
  WHERE id = @id
`);

app.get('/', (req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.get('/index.html', (req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.get('/connexion.html', (req, res) => {
  if (req.session.admin) return res.redirect('/admin');
  res.sendFile(path.join(root, 'dist', 'index.html'));
});
app.get('/admin', requireAuthentication, (req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.get('/api/auth/me', requireAuthentication, (req, res) => {
  res.json({ email: req.session.admin.email });
});
app.get('/api/stations', (req, res) => {
  const stations = stationSelect.all().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  res.json(stations.map(stationToApi));
});
app.get('/api/admin/stations', requireAuthentication, (req, res) => {
  const stations = stationSelect.all().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  res.json(stations.map(stationToApi));
});
app.post('/api/admin/stations', requireSameOrigin, requireAuthentication, (req, res) => {
  const result = validateStation(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  const inserted = stationInsert.run(result.value);
  const created = stationById.get(inserted.lastInsertRowid);
  res.status(201).json(stationToApi(created));
});
app.put('/api/admin/stations/:id', requireSameOrigin, requireAuthentication, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Identifiant de station invalide.' });
  }
  const result = validateStation(req.body);
  if (result.error) return res.status(400).json({ error: result.error });

  const updated = stationUpdate.run({ ...result.value, id });
  if (!updated.changes) return res.status(404).json({ error: 'Station introuvable.' });
  res.json(stationToApi(stationById.get(id)));
});
app.delete('/api/admin/stations/:id', requireSameOrigin, requireAuthentication, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Identifiant de station invalide.' });
  }
  const removed = db.prepare('DELETE FROM stations WHERE id = ?').run(id);
  if (!removed.changes) return res.status(404).json({ error: 'Station introuvable.' });
  res.status(204).end();
});

app.post('/api/auth/login', requireSameOrigin, loginLimiter, async (req, res, next) => {
  const { email, password, remember } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' ||
      email.length > 254 || password.length > 1024) {
    return res.status(400).json({ error: 'Veuillez saisir une adresse e-mail et un mot de passe valides.' });
  }

  try {
    const admin = db.prepare(`
      SELECT id, email, password_salt, password_hash FROM admins WHERE id = 1
    `).get();
    const salt = Buffer.from(admin.password_salt, 'base64url');
    const expectedHash = Buffer.from(admin.password_hash, 'base64url');
    const isValid = email.trim().toLowerCase() === admin.email &&
      verifyPassword(password, salt, expectedHash);

    if (!isValid) {
      return res.status(401).json({ error: 'Adresse e-mail ou mot de passe incorrect.' });
    }

    req.session.regenerate(error => {
      if (error) return next(error);
      req.session.admin = { id: admin.id, email: admin.email };
      req.session.cookie.maxAge = remember ? 30 * 24 * 60 * 60 * 1000 : 8 * 60 * 60 * 1000;
      req.session.save(saveError => {
        if (saveError) return next(saveError);
        res.json({ redirect: '/admin' });
      });
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/logout', requireSameOrigin, requireAuthentication, (req, res, next) => {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('evtunisia.sid', {
      httpOnly: true,
      sameSite: 'strict',
      secure: isProduction,
    });
    res.status(204).end();
  });
});

app.use((req, res) => res.status(404).send('Page introuvable.'));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Une erreur serveur est survenue.' });
});

function openUrl(url) {
  const command = process.platform === 'win32'
    ? ['cmd.exe', ['/c', 'start', '', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]];
  execFile(command[0], command[1], error => {
    if (error) console.warn(`Ouverture automatique impossible. Ouvrez ${url}`);
  });
}

const host = process.env.HOST || (isProduction ? '0.0.0.0' : '127.0.0.1');
if (!adminOnly) {
  app.listen(publicPort, host, () => {
    console.log(`Site public EV Tunisia : http://${host}:${publicPort}`);
    if (process.argv.includes('--open-public')) {
      openUrl(`http://${host}:${publicPort}/`);
    }
  });
}
if (!publicOnly) {
  app.listen(adminPort, host, () => {
    console.log(`Administration EV Tunisia : http://${host}:${adminPort}`);
  });
  if (process.argv.includes('--open-login')) {
    const loginUrl = `${adminOrigin}/connexion.html`;
    openUrl(loginUrl);
  }
}
