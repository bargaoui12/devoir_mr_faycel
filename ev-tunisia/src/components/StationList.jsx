import { useMemo, useState } from 'react'
import StatusBadge from './StatusBadge.jsx'

const COLUMNS = [
  { key: 'name', label: 'Borne', sortable: true },
  { key: 'city', label: 'Ville', sortable: true },
  { key: 'status', label: 'Disponibilité', sortable: true },
  { key: 'powerKw', label: 'Puissance', sortable: true, numeric: true },
  { key: 'connectors', label: 'Connecteurs', sortable: false },
  { key: 'operator', label: 'Opérateur', sortable: true },
  { key: 'price', label: 'Tarif', sortable: true, numeric: true },
]

function connectorSummary(station) {
  return station.connectors.map((c) => `${c.count}×${c.type}`).join(' · ')
}

export default function StationList({ stations, onSelect, selectedId }) {
  const [sortKey, setSortKey] = useState('name')
  const [sortDir, setSortDir] = useState('asc')

  const sorted = useMemo(() => {
    const copy = [...stations]
    copy.sort((a, b) => {
      const av = sortKey === 'connectors' ? connectorSummary(a) : a[sortKey]
      const bv = sortKey === 'connectors' ? connectorSummary(b) : b[sortKey]
      const result = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv), 'fr')
      return sortDir === 'asc' ? result : -result
    })
    return copy
  }, [stations, sortKey, sortDir])

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  if (stations.length === 0) {
    return (
      <div className="empty">
        <p className="empty__title">Aucune borne trouvée</p>
        <p className="empty__text">Essayez un autre nom de borne ou une autre ville.</p>
      </div>
    )
  }

  return (
    <div className="list">
      <div className="list__scroll">
        <table className="table">
          <thead>
            <tr>
              {COLUMNS.map((col) => (
                <th key={col.key} className={col.numeric ? 'is-num' : ''} aria-sort={sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  {col.sortable ? (
                    <button className="table__sort" onClick={() => toggleSort(col.key)}>
                      {col.label}
                      <span className="table__arrow" aria-hidden="true">
                        {sortKey === col.key ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((station) => (
              <tr
                key={station.id}
                className={selectedId === station.id ? 'is-selected' : ''}
                onClick={() => onSelect(station.id)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSelect(station.id)
                }}
              >
                <td>
                  <span className="table__name">{station.name}</span>
                  <span className="table__id mono">{station.id}</span>
                </td>
                <td>{station.city}</td>
                <td>
                  <StatusBadge status={station.status} small />
                </td>
                <td className="is-num mono">{station.powerKw} kW</td>
                <td className="table__connectors">{connectorSummary(station)}</td>
                <td>{station.operator}</td>
                <td className="is-num mono">{station.price.toFixed(2)} TND</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="list__footer mono">
        {sorted.length} borne{sorted.length > 1 ? 's' : ''} affichée{sorted.length > 1 ? 's' : ''}
      </p>
    </div>
  )
}
