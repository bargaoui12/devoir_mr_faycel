import StatusBadge from './StatusBadge.jsx'

export default function StationDetail({ station, onClose }) {
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`

  return (
    <div className="detail-overlay" onClick={onClose}>
      <aside className="detail" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Détail de ${station.name}`}>
        <button className="detail__close" onClick={onClose} aria-label="Fermer le détail">
          ×
        </button>

        <p className="detail__id mono">{station.id}</p>
        <h2 className="detail__name">{station.name}</h2>
        <p className="detail__address">
          {station.address}
          <br />
          <span className="mono">
            {station.lat.toFixed(4)}° N, {station.lng.toFixed(4)}° E
          </span>
        </p>

        <StatusBadge status={station.status} />

        <dl className="detail__grid">
          <div>
            <dt>Puissance maximale</dt>
            <dd className="mono">{station.powerKw} kW</dd>
          </div>
          <div>
            <dt>Tarif</dt>
            <dd className="mono">{station.price.toFixed(2)} TND/kWh</dd>
          </div>
          <div>
            <dt>Horaires</dt>
            <dd>{station.hours}</dd>
          </div>
          <div>
            <dt>Opérateur</dt>
            <dd>{station.operator}</dd>
          </div>
          <div>
            <dt>Gouvernorat</dt>
            <dd>{station.governorat}</dd>
          </div>
          <div>
            <dt>Connecteurs</dt>
            <dd className="mono">{station.connectors.reduce((sum, c) => sum + c.count, 0)}</dd>
          </div>
        </dl>

        <h3 className="detail__subtitle">Connecteurs disponibles</h3>
        <ul className="detail__connectors">
          {station.connectors.map((c) => (
            <li key={c.type}>
              <span className="detail__connector-type">{c.type}</span>
              <span className="mono">
                {c.count} prise{c.count > 1 ? 's' : ''} · {c.kw} kW
              </span>
            </li>
          ))}
        </ul>

        <h3 className="detail__subtitle">Services</h3>
        <div className="detail__tags">
          {station.amenities.map((a) => (
            <span key={a} className="tag">
              {a}
            </span>
          ))}
        </div>

        <a className="detail__route" href={mapsUrl} target="_blank" rel="noreferrer">
          Itinéraire vers la borne
        </a>
      </aside>
    </div>
  )
}
