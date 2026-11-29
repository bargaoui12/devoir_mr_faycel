const TITLES = {
  carte: { title: 'Carte du réseau', hint: 'Bornes de recharge en Tunisie' },
  bornes: { title: 'Liste des bornes', hint: 'Consultez et triez chaque station' },
  recherche: { title: 'Recherche', hint: 'Trouvez une borne par nom ou par ville' },
  stats: { title: 'Statistiques', hint: 'Indicateurs calculés en direct' },
}

export default function Topbar({ view, filterProps }) {
  const { filters, cities, statuses, updateFilter, resetFilters, hasFilters, resultCount, totalCount } = filterProps
  const { title, hint } = TITLES[view]

  return (
    <header className="topbar">
      <div className="topbar__heading">
        <h1 className="topbar__title">{title}</h1>
        <p className="topbar__hint">{hint}</p>
      </div>

      <div className="filters" role="search">
        <label className="field field--search">
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            placeholder="Nom de la borne ou ville…"
            value={filters.query}
            onChange={(e) => updateFilter({ query: e.target.value })}
            aria-label="Rechercher une borne par nom ou ville"
          />
        </label>

        <label className="field">
          <select
            value={filters.city}
            onChange={(e) => updateFilter({ city: e.target.value })}
            aria-label="Filtrer par ville"
          >
            <option value="">Toutes les villes</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <select
            value={filters.status}
            onChange={(e) => updateFilter({ status: e.target.value })}
            aria-label="Filtrer par disponibilité"
          >
            <option value="">Toute disponibilité</option>
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <select
            value={filters.minPower}
            onChange={(e) => updateFilter({ minPower: Number(e.target.value) })}
            aria-label="Filtrer par puissance minimale"
          >
            <option value={0}>Toutes puissances</option>
            <option value={22}>≥ 22 kW</option>
            <option value={50}>≥ 50 kW</option>
            <option value={100}>≥ 100 kW</option>
          </select>
        </label>

        <span className="filters__count mono">
          {resultCount}/{totalCount}
        </span>

        {hasFilters && (
          <button className="btn-reset" onClick={resetFilters}>
            Réinitialiser
          </button>
        )}
      </div>
    </header>
  )
}
