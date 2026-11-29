const NAV = [
  { id: 'carte', index: '01', label: 'Carte' },
  { id: 'bornes', index: '02', label: 'Bornes' },
  { id: 'recherche', index: '03', label: 'Recherche' },
  { id: 'stats', index: '04', label: 'Statistiques' },
]

export default function Sidebar({ view, setView, stationCount }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand__bolt" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            <path d="M13 2 4.5 13.5h5.2L9 22l9.5-12h-5.6L13 2z" />
          </svg>
        </span>
        <span className="brand__name">
          EV <strong>Tunisia</strong>
        </span>
      </div>

      <nav className="nav" aria-label="Modules de l’application">
        {NAV.map((item) => (
          <button
            key={item.id}
            className={`nav__item ${view === item.id ? 'is-active' : ''}`}
            onClick={() => setView(item.id)}
            aria-current={view === item.id ? 'page' : undefined}
          >
            <span className="nav__index">{item.index}</span>
            <span className="nav__label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar__foot">
        <p className="sidebar__count">
          <span className="mono">{stationCount}</span> bornes référencées
        </p>
        <p className="sidebar__note">Réseau pilote · Données de démonstration</p>
      </div>
    </aside>
  )
}
