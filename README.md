# EV Tunisia

Site web présentant **EV Tunisia**, une application pour trouver facilement les bornes de recharge pour voitures électriques en Tunisie.

## Contenu

- `index.html` — page principale
- `css/style.css` — styles
- `js/script.js` — interactions + carte Leaflet
- `package.json` — scripts npm

## Lancer le site

### Avec npm (recommandé)

```bash
npm install
npm run dev
```

Puis ouvrez http://localhost:8000

Scripts disponibles :
- `npm run dev` — serveur de développement (port 8000, ouvre le navigateur)
- `npm start` — identique à dev
- `npm run serve` — port 3000

### Sans npm

Ouvrez `index.html` dans votre navigateur, ou :

```bash
python -m http.server 8000
```

## Git

```bash
git init
git add .
git commit -m "Initial commit: EV Tunisia website"
```
