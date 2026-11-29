# EV Tunisia — Dossier de conception

Application web de localisation et de gestion des bornes de recharge pour voitures électriques en Tunisie.
Stack : **React 18 + Vite + Leaflet**, données de démonstration en JavaScript pur.

---

## 1. Analyse des besoins

### 1.1 Contexte

Avec l'essor de la mobilité électrique, le conducteur d'un véhicule électrique doit répondre à trois
questions en quelques secondes : **où** se trouve la borne la plus proche, **est-elle disponible**,
et **quelle est sa puissance / son tarif**. En Tunisie, l'information est dispersée entre plusieurs
opérateurs (STEG, concessions privées) : une plateforme centralisée réduit la charge mentale du
conducteur et favorise les déplacements inter-régionaux.

### 1.2 Acteurs

| Acteur | Rôle |
|---|---|
| **Conducteur VE** (utilisateur principal) | Consulte la carte, recherche une borne, filtre, consulte les statistiques |
| **Gestionnaire de station** (futur) | Met à jour le statut, la puissance, les tarifs d'une borne |
| **Système de données** | Fournit le jeu de bornes (`STATIONS`) — pour ce projet, un fichier JS statique |

### 1.3 Besoins fonctionnels

| ID | Besoin | Module |
|----|--------|--------|
| BF01 | Visualiser les bornes sur une carte interactive de la Tunisie | Carte |
| BF02 | Consulter la liste complète des bornes avec tri sur colonnes | Bornes |
| BF03 | Rechercher une borne par **nom**, **ville** ou opérateur | Recherche |
| BF04 | Filtrer selon la **disponibilité**, la ville et la puissance minimale | Transverse |
| BF05 | Consulter les caractéristiques techniques (connecteurs, kW, tarif, horaires, services) | Détail |
| BF06 | Afficher les statistiques du réseau (effectifs, disponibilité, puissance) | Statistiques |
| BF07 | Calculer automatiquement les indicateurs à partir des données | Statistiques |

### 1.4 Besoins non fonctionnels

- **Réactivité** : tous les filtres recalculés en `< 16 ms` (jeu de données en mémoire, `useMemo`).
- **Accessibilité** : navigation clavier (tableau, cartes), `aria-*`, focus visible, respect de `prefers-reduced-motion`.
- **Adaptatif** : mise en page fluide de 360 px à 1920 px (barre latérale transformée en barre supérieure).
- **Hors-ligne partiel** : la carte nécessite le réseau pour les tuiles ; toutes les autres vues fonctionnent sur les données locales.
- **Français** : interface entièrement en français.

---

## 2. Architecture de l'application

Quatre modules principaux plus un volet transversal (barre de filtres partagée) :

```
┌────────────────────────────────────────────────────────────────────┐
│                         EV Tunisia (App)                          │
│  état global : view · filters{query,city,status,minPower} · sel   │
├──────────────┬─────────────────────────────────────────────────────┤
│              │  Topbar : titre + filtres (recherche / ville /      │
│   Sidebar    │          disponibilité / puissance)                 │
│  01 Carte    ├─────────────────────────────────────────────────────┤
│  02 Bornes   │                                                     │
│  03 Recherche│   ┌──────────┬──────────┬───────────┬────────────┐  │
│  04 Stats    │   │ Carte    │ Bornes   │ Recherche │ Statist.   │  │
│              │   │ MapView  │ List     │ Cards     │ KPI+Charts │  │
│              │   └──────────┴──────────┴───────────┴────────────┘  │
│              │                     ▲                               │
│              │          StationDetail (panneau latéral)            │
└──────────────┴─────────────────────────────────────────────────────┘
```

- **`App.jsx`** : détient l'état (vue, filtres, sélection) et le *filtrage unique* des données ;
  toutes les vues reçoivent le **même résultat filtré** → cohérence garantie entre modules.
- **`data/stations.js`** : source unique de vérité (36 bornes, 24 villes, 4 statuts, 4 opérateurs).
- **`utils/stats.js`** : toute la logique de calcul, isolée et testable.

### Arborescence

```
ev-tunisia/
├── index.html
├── package.json
├── vite.config.js
├── docs/
│   ├── conception.md          ← ce document
│   └── presentation/          ← présentation PowerPoint
├── src/
│   ├── main.jsx
│   ├── App.jsx                ← état + routage des vues
│   ├── styles.css             ← design system
│   ├── data/
│   │   └── stations.js        ← données + libellés de statut
│   ├── utils/
│   │   └── stats.js           ← map / filter / reduce
│   └── components/
│       ├── Sidebar.jsx
│       ├── Topbar.jsx         ← recherche + filtres
│       ├── MapView.jsx        ← Leaflet
│       ├── StationList.jsx    ← tableau triable
│       ├── SearchView.jsx     ← cartes de résultats
│       ├── StatsView.jsx      ← KPI + graphiques CSS
│       ├── StationDetail.jsx  ← fiche borne
│       └── StatusBadge.jsx
└── dist/                      ← build de production
```

---

## 3. Modèle de données

### 3.1 Entité `Station`

| Attribut | Type | Contrainte / rôle |
|---|---|---|
| `id` | string | PK, format `TN-001` |
| `name` | string | obligatoire, objet de la recherche |
| `city` | string | obligatoire, clé de regroupement |
| `governorat` | string | gouvernorat |
| `lat` / `lng` | number | coordonnées WGS84 (Tunisie : 30–38° N, 7–12° E) |
| `address` | string | adresse postale |
| `operator` | string | STEG, GreenWay TN, MedWatt, SolTech E-Mobility |
| `status` | enum | `disponible` \| `occupe` \| `maintenance` \| `hors_service` |
| `powerKw` | number | puissance maximale en kW |
| `price` | number | TND / kWh |
| `hours` | string | horaires d'ouverture |
| `connectors[]` | object[] | `{ type, count, kw }` : Type 2, CCS2, CHAdeMO, Schuko |
| `amenities[]` | string[] | services sur place |

### 3.2 Modèle entité-association (simplifié)

```
┌──────────────┐       ┌──────────────────┐
│   Station    │       │    Connecteur    │
├──────────────┤ 1   * ├──────────────────┤
│ id (PK)      │───────│ stationId (FK)   │
│ name         │       │ type (PK comp.)  │
│ city         │       │ count            │
│ lat, lng     │       │ kw               │
│ status       │       └──────────────────┘
│ powerKw      │
│ price        │       ┌──────────────────┐
│ operator     │   *   │    Service       │
└──────────────┘───────┤ (amenities)      │
                 1..* └──────────────────┘
```

---

## 4. Diagrammes UML

### 4.1 Diagramme de cas d'utilisation

```mermaid
useCaseDiagram
    actor Conducteur as C
    package "EV Tunisia" {
      useCase "Consulter la carte des bornes" as UC1
      useCase "Lister les bornes" as UC2
      useCase "Rechercher une borne (nom / ville)" as UC3
      useCase "Filtrer par disponibilité / puissance" as UC4
      useCase "Consulter le détail d'une borne" as UC5
      useCase "Afficher les statistiques" as UC6
      useCase "Calculer les indicateurs" as UC7
    }
    C --> UC1
    C --> UC2
    C --> UC3
    C --> UC4
    C --> UC5
    C --> UC6
    UC6 ..> UC7 : <<include>>
    UC1 ..> UC4 : <<include>>
    UC2 ..> UC4 : <<include>>
    UC3 ..> UC4 : <<include>>
    UC5 ..> UC1 : <<extend>>
    UC5 ..> UC2 : <<extend>>
```

### 4.2 Diagramme de classes

```mermaid
classDiagram
    class App {
      -string view
      -object filters
      -string selectedId
      +updateFilter(patch)
      +resetFilters()
    }
    class MapView {
      -mapRef
      -layerRef
      +renderMarkers(stations)
    }
    class StationList {
      -string sortKey
      -string sortDir
      +toggleSort(key)
    }
    class StatsView {
      +computeStats()
      +stationsByCity()
      +stationsByStatus()
    }
    class StationDetail {
      +station
      +onClose()
    }
    class Station {
      <<data>>
      +id
      +name
      +city
      +status
      +powerKw
      +connectors[]
    }
    class statsUtils {
      <<utility>>
      +filterStations()
      +computeStats()
      +stationsByCity()
      +stationsByStatus()
      +powerBuckets()
      +stationsByOperator()
    }

    App "1" *-- "1" Sidebar
    App "1" *-- "1" Topbar
    App "1" *-- "1" MapView
    App "1" *-- "1" StationList
    App "1" *-- "1" StatsView
    App "1" *-- "1" StationDetail
    MapView --> Station : affiche
    StationList --> Station : affiche
    StatsView --> statsUtils : utilise
    App --> statsUtils : filterStations()
```

### 4.3 Diagramme de séquence — recherche et affichage

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant T as Topbar
    participant A as App
    participant S as stats.js
    participant V as Vue active

    U->>T saisit "sousse" dans la recherche
    T->>A updateFilter({query:"sousse"})
    A->>S filterStations(STATIONS, filters)
    Note over S: stations.filter()<br/>+ .toLowerCase().includes()
    S-->>A résultats (array)
    A->>A setSelectedId(null) si sélection hors périmètre
    A->>V re-render avec les résultats
    V-->>U liste / marqueurs / cartes mis à jour
    U->>V clique sur une borne
    V->>A setSelectedId(id)
    A-->>U StationDetail (panneau latéral)
```

### 4.4 Diagramme d'états — statut d'une borne

```mermaid
stateDiagram-v2
    [*] --> hors_service : création
    hors_service --> disponible : mise en service
    disponible --> occupe : début de charge
    occupe --> disponible : fin de charge
    disponible --> maintenance : panne signalée
    occupe --> maintenance : panne en charge
    maintenance --> disponible : réparation OK
    maintenance --> hors_service : réparation impossible
    hors_service --> [*]
```

---

## 5. Traitement des données — `map()`, `filter()`, `reduce()`

| Besoin | Méthode | Localisation |
|---|---|---|
| Filtrer (recherche + ville + statut + puissance) | **`filter()`** | `filterStations()` |
| Liste des villes sans doublon | **`map()` + `filter()`** | `listCities()` |
| Totaux : bornes, connecteurs, capacité, disponibilité | **`reduce()`** | `computeStats()` |
| Bornes par ville (objets accumulateurs) | **`reduce()`** | `stationsByCity()` |
| Répartition par statut | **`reduce()`** | `stationsByStatus()` |
| Puissance moyenne par ville | **`map()` + `filter()` + `reduce()`** | `avgPowerByCity()` |
| Bornes par opérateur | **`reduce()`** | `stationsByOperator()` |
| Tranches de puissance (< 22 / 22–49 / 50–99 / ≥ 100 kW) | **`reduce()`** | `powerBuckets()` |
| Tri du tableau | **`sort()`** sur copie (`[...stations]`) | `StationList` |

Exemple de calcul des indicateurs :

```js
const totals = stations.reduce((acc, s) => {
  acc.stations += 1
  acc.connectors += s.connectors.reduce((sum, c) => sum + c.count, 0)
  if (s.status === 'disponible') acc.available += 1
  return acc
}, { stations: 0, connectors: 0, available: 0 })

const availabilityRate = Math.round((totals.available / totals.stations) * 100)
```

---

## 6. Interfaces (maquettes textuelles)

### Module 01 — Carte

```
┌────────────┬──────────────────────────────────────────────────┐
│ EV TUNISIA │ Carte du réseau          [🔍 nom ou ville][ville▾]│
│            │                                  [statut▾][kW▾] │
│ 01 Carte ● ├──────────────────────────────────────────────────┤
│ 02 Bornes  │                                                  │
│ 03 Rech.   │            📍 Tunis   📍 Sousse                  │
│ 04 Stats   │        📍 Sfax            📍 Djerba              │
│            │                                                  │
│ 36 bornes  │  ● Disponible  ● Occupée  ● Maintenance  ● H/S  │
└────────────┴──────────────────────────────────────────────────┘
   Clic sur marqueur → popup résumé → « Voir le détail »
```

### Module 02 — Bornes (tableau triable)

```
│ Nom de la borne        │ Ville   │ Statut      │ kW  │ Connecteurs   │ Opérateur │ Tarif   │
│ Lac 2 Business Center  │ Tunis   │ ● Dispo     │ 60  │ 2×CCS2·2×T2   │ STEG      │ 0.45    │
│ Sousse Médina          │ Sousse  │ ● Dispo     │ 60  │ 2×CCS2·2×T2   │ STEG      │ 0.46    │
```

### Module 04 — Statistiques

```
┌─────────────┬─────────────┬──────────────┬─────────────┬──────────────┬─────────────┐
│ 36          │ 112         │ 56 %         │ 54 kW       │ 1 960 kW     │ 0,47 TND    │
│ Bornes      │ Connecteurs │ Dispo.       │ Puiss. moy. │ Cumulée      │ Tarif moy.  │
├─────────────┴─────────────┴──────────────┴─────────────┴──────────────┴─────────────┤
│ Bornes par ville (barres)   │ Disponibilité (barres)   │ Niveaux de puissance        │
│ Puissance moyenne / ville   │ Répartition opérateurs   │ Périmètre filtré            │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Choix technologiques

| Choix | Justification |
|---|---|
| **React 18** | Composants, `useState`/`useMemo`, exigence du cahier des charges |
| **Vite** | Démarrage instantané, build optimisé (~98 ko gzip) |
| **Leaflet + tuiles CARTO** | Carte légère, sans clé API, marqueurs personnalisables (`divIcon`) |
| **Données JS locales** | Aucun backend requis ; remplaçable par une API REST plus tard |
| **CSS unique + variables** | Design system explicite, pas de dépendance de style |
| **Graphiques CSS** | Barres en `width:%` calculées — aucune librairie de charts |

---

## 8. Évolution possible

1. **Backend** : API REST (Node/Express ou Spring) + base PostgreSQL/PostGIS pour les coordonnées.
2. **Comptes utilisateurs** : favoris, historique de charge, notifications de disponibilité.
3. **Temps réel** : WebSocket pour le statut des bornes (`disponible` ↔ `occupe`).
4. **Itinéraires** : calcul d'itinéraire intégré (OSRM) avec arrêt recharge planifié.
5. **Tests** : Vitest sur `utils/stats.js` (les fonctions sont déjà pures et isolées).
