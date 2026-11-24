import StatusBadge from './StatusBadge.jsx'

export default function SearchView({ stations, onSelect }) {
  if (stations.length === 0) {
    return (
      <div className="empty">
        <p className="empty__title">Aucune borne ne correspond</p>
        <p className="empty__text">Vérifiez l’orthographe ou élargissez les filtres en haut de page.</p>
      </div>
    )
  }

  return (
    <div className="cards">
      {stations.map((station) => (
        <article key={station.id} className="card" onClick={() => onSelect(station.id)} tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSelect(station.id)}>
          <header className="card__head">
            <span className="card__id mono">{station.id}</span>
            <StatusBadge status={station.status} small />
          </header>

          <h3 className="card__name">{station.name}</h3>
          <p className="card__place">
            {station.city} · {station.governorat}
          </p>

          <dl className="card__specs">
            <div>
              <dt>Puissance max</dt>
              <dd className="mono">{station.powerKw} kW</dd>
            </div>
            <div>
              <dt>Tarif</dt>
              <dd className="mono">{station.price.toFixed(2)} TND</dd>
            </div>
            <div>
              <dt>Connecteurs</dt>
              <dd className="mono">{station.connectors.reduce((s, c) => s + c.count, 0)}</dd>
            </div>
          </dl>

          <footer className="card__foot">
            <span>{station.operator}</span>
            <span className="card__link">Détail →</span>
          </footer>
        </article>
      ))}
    </div>
  )
}
