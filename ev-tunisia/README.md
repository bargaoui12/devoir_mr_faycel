# ⚡ EV Tunisia

Application web de **localisation et de gestion des bornes de recharge pour voitures électriques en Tunisie**.

Développée avec **React JS** et exploitant les méthodes JavaScript **`map()`**, **`filter()`** et **`reduce()`**
pour manipuler les données et générer dynamiquement les interfaces.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet&logoColor=white)
![Licence](https://img.shields.io/badge/Licence-MIT-yellow.svg)

---

## 🎯 Objectifs couverts

| # | Objectif | Module |
|---|----------|--------|
| 1 | Visualiser les bornes sur une **carte interactive** de la Tunisie | `01 Carte` |
| 2 | Consulter la **liste** des bornes (tableau triable) | `02 Bornes` |
| 3 | **Rechercher** une borne par son nom ou sa ville + **filtrer** par disponibilité | `03 Recherche` |
| 4 | Consulter les **caractéristiques techniques** de chaque borne | Fiche détail |
| 5 | Afficher les **statistiques** du réseau | `04 Statistiques` |
| 6 | **Calculer automatiquement** les indicateurs (`reduce()`) | `04 Statistiques` |

---

## 🚀 Démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement
npm run dev        # → http://localhost:5173

# 3. Build de production
npm run build
npm run preview
```

Prérequis : Node.js ≥ 18.

---

## 🗂️ Modules de l'application

| Module | Description |
|--------|-------------|
| **01 Carte** | Carte Leaflet de la Tunisie, marqueurs colorés par statut (disponible / occupée / maintenance / hors service), popups résumé, légende, zoom automatique sur les résultats filtrés |
| **02 Bornes** | Tableau de toutes les colonnes triables (nom, ville, statut, puissance, opérateur, tarif), clic ligne → fiche détail |
| **03 Recherche** | Recherche texte (nom, ville, opérateur) combinée aux filtres ville / disponibilité / puissance minimale, résultats en cartes |
| **04 Statistiques** | 6 indicateurs calculés en direct + graphiques en barres : bornes par ville, disponibilité, niveaux de puissance, puissance moyenne par ville, opérateurs, périmètre filtré |
| **Fiche détail** | Puissance, tarif, horaires, opérateur, connecteurs (type, nombre, kW), services, lien d'itinéraire |

---

## 🧮 `map()`, `filter()`, `reduce()` — où sont-ils utilisés ?

Toute la logique se trouve dans **`src/utils/stats.js`** (fonctions pures, testables) :

| Fonction | Méthode | Rôle |
|----------|---------|------|
| `filterStations()` | **`filter()`** | Recherche + filtres (ville, statut, puissance) |
| `listCities()` | **`map()` + `filter()`** | Liste des villes sans doublon |
| `computeStats()` | **`reduce()`** | Bornes, connecteurs, capacité cumulée, taux de disponibilité, puissance et tarif moyens |
| `stationsByCity()` | **`reduce()`** | Nombre de bornes par ville |
| `stationsByStatus()` | **`reduce()`** | Répartition par disponibilité |
| `avgPowerByCity()` | **`map()` + `filter()` + `reduce()`** | Puissance moyenne par ville |
| `stationsByOperator()` | **`reduce()`** | Répartition par opérateur |
| `powerBuckets()` | **`reduce()`** | Tranches de puissance (< 22 / 22–49 / 50–99 / ≥ 100 kW) |

Exemple :

```js
export function computeStats(stations) {
  const totals = stations.reduce((acc, station) => {
    acc.stations += 1
    acc.connectors += station.connectors.reduce((sum, c) => sum + c.count, 0)
    if (station.status === 'disponible') acc.available += 1
    return acc
  }, { stations: 0, connectors: 0, available: 0 })

  return {
    totalStations: totals.stations,
    availabilityRate: Math.round((totals.available / totals.stations) * 100),
    // ...
  }
}
```

---

## 🗃️ Données

`src/data/stations.js` : **36 bornes**, **24 villes** (Tunis, Sfax, Sousse, Djerba, Tozeur, Kairouan…),
**4 statuts**, **4 opérateurs**, coordonnées GPS réelles des villes. Jeu de démonstration fictif,
remplaçable par une API REST sans toucher aux composants (tout passe par `STATIONS`).

---

## 📁 Livrables du projet

| Livrable | Chemin |
|----------|--------|
| Application React | `src/` |
| **Conception** (besoins, architecture, modèle de données, UML : cas d'utilisation, classes, séquence, états) | [`docs/conception.md`](docs/conception.md) |
| **Présentation PowerPoint** | `docs/presentation/EV-Tunisia.pptx` |
| Dépôt **GitHub** | voir section ci-dessous |

---

## 🐙 Publier sur GitHub

```bash
git init
git add .
git commit -m "EV Tunisia - application de gestion des bornes de recharge"
git branch -M main
git remote add origin https://github.com/VOTRE-COMTUE/ev-tunisia.git
git push -u origin main
```

> Créez d'abord le dépôt `ev-tunisia` (vide) sur [github.com](https://github.com/new),
> ou utilisez : `gh repo create ev-tunisia --public --source=. --push`

---

## 🏗️ Architecture

```
src/
├── App.jsx                 # état global (vue, filtres, sélection) + filtrage unique
├── main.jsx
├── styles.css              # design system (encre pétrole / turquoise / ambre solaire)
├── data/stations.js        # données + libellés de statut
├── utils/stats.js          # map / filter / reduce
└── components/
    ├── Sidebar.jsx         # navigation 01→04
    ├── Topbar.jsx          # recherche + filtres partagés
    ├── MapView.jsx         # carte Leaflet
    ├── StationList.jsx     # tableau triable
    ├── SearchView.jsx      # cartes de résultats
    ├── StatsView.jsx       # KPI + graphiques CSS
    ├── StationDetail.jsx   # fiche borne
    └── StatusBadge.jsx     # badge de disponibilité
```

## ♿ Accessibilité & qualité

- Navigation clavier complète (tableau, cartes, popups), `aria-sort`, `aria-current`
- Focus visible, contrastes conformes, `prefers-reduced-motion` respecté
- Mise en page adaptative dès 360 px
- `npm run build` : bundle ~98 ko gzip
