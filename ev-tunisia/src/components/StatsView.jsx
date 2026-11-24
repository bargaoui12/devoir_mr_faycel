import {
  computeStats,
  stationsByCity,
  stationsByStatus,
  stationsByOperator,
  powerBuckets,
  avgPowerByCity,
} from '../utils/stats.js'
import { STATUS_LABELS } from '../data/stations.js'

const STATUS_COLORS = {
  disponible: '#0E9F8E',
  occupe: '#F2A227',
  maintenance: '#E05A33',
  hors_service: '#7A8A93',
}

function BarChart({ data, valueKey = 'count', labelKey = 'city', color = '#0E7C86', unit = '' }) {
  const max = Math.max(...data.map((d) => d[valueKey]), 1)
  return (
    <ul className="bars">
      {data.map((item) => (
        <li key={item[labelKey]} className="bars__row">
          <span className="bars__label">{item[labelKey]}</span>
          <span className="bars__track">
            <span
              className="bars__fill"
              style={{ width: `${(item[valueKey] / max) * 100}%`, background: color }}
            />
          </span>
          <span className="bars__value mono">
            {item[valueKey]}
            {unit}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function StatsView({ stations, filtered }) {
  const stats = computeStats(stations)
  const filteredStats = computeStats(filtered)
  const byCity = stationsByCity(stations).slice(0, 10)
  const byStatus = stationsByStatus(stations)
  const byOperator = stationsByOperator(stations)
  const buckets = powerBuckets(stations)
  const powerByCity = avgPowerByCity(stations).slice(0, 8)

  const kpis = [
    { label: 'Bornes référencées', value: stats.totalStations, unit: '' },
    { label: 'Connecteurs au total', value: stats.totalConnectors, unit: '' },
    { label: 'Taux de disponibilité', value: stats.availabilityRate, unit: ' %' },
    { label: 'Puissance moyenne', value: stats.avgPower, unit: ' kW' },
    { label: 'Puissance cumulée', value: stats.totalCapacityKw, unit: ' kW' },
    { label: 'Tarif moyen', value: stats.avgPrice, unit: ' TND' },
  ]

  return (
    <div className="stats">
      <section className="kpis">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="kpi">
            <p className="kpi__value mono">
              {kpi.value}
              <span className="kpi__unit">{kpi.unit}</span>
            </p>
            <p className="kpi__label">{kpi.label}</p>
          </div>
        ))}
      </section>

      <div className="stats__grid">
        <section className="panel">
          <header className="panel__head">
            <h2>Bornes par ville</h2>
            <span className="panel__meta mono">top {byCity.length}</span>
          </header>
          <BarChart data={byCity} />
        </section>

        <section className="panel">
          <header className="panel__head">
            <h2>Disponibilité du réseau</h2>
            <span className="panel__meta mono">{stats.totalStations} bornes</span>
          </header>
          <ul className="bars">
            {byStatus.map((row) => (
              <li key={row.status} className="bars__row">
                <span className="bars__label">{STATUS_LABELS[row.status]}</span>
                <span className="bars__track">
                  <span
                    className="bars__fill"
                    style={{
                      width: `${(row.count / Math.max(stats.totalStations, 1)) * 100}%`,
                      background: STATUS_COLORS[row.status],
                    }}
                  />
                </span>
                <span className="bars__value mono">{row.count}</span>
              </li>
            ))}
          </ul>
          <p className="panel__note">
            <span className="mono">{stats.available}</span> bornes immédiatement disponibles sur{' '}
            <span className="mono">{stats.totalStations}</span> — soit{' '}
            <span className="mono">{stats.availabilityRate} %</span> du réseau.
          </p>
        </section>

        <section className="panel">
          <header className="panel__head">
            <h2>Niveaux de puissance</h2>
            <span className="panel__meta mono">kW</span>
          </header>
          <BarChart data={buckets} labelKey="label" color="#F2A227" />
        </section>

        <section className="panel">
          <header className="panel__head">
            <h2>Puissance moyenne par ville</h2>
            <span className="panel__meta mono">kW</span>
          </header>
          <BarChart data={powerByCity} valueKey="avg" color="#0E7C86" unit=" kW" />
        </section>

        <section className="panel panel--wide">
          <header className="panel__head">
            <h2>Répartition par opérateur</h2>
            <span className="panel__meta mono">{byOperator.length} opérateurs</span>
          </header>
          <div className="operators">
            {byOperator.map((op) => (
              <div key={op.operator} className="operators__item">
                <span className="operators__name">{op.operator}</span>
                <span className="operators__bar">
                  <span
                    className="operators__fill"
                    style={{ width: `${(op.count / byOperator[0].count) * 100}%` }}
                  />
                </span>
                <span className="mono operators__count">{op.count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel panel--wide">
          <header className="panel__head">
            <h2>Périmètre affiché</h2>
            <span className="panel__meta mono">filtré</span>
          </header>
          <dl className="scope">
            <div>
              <dt>Bornes affichées</dt>
              <dd className="mono">
                {filteredStats.totalStations} / {stats.totalStations}
              </dd>
            </div>
            <div>
              <dt>Connecteurs</dt>
              <dd className="mono">{filteredStats.totalConnectors}</dd>
            </div>
            <div>
              <dt>Puissance moyenne</dt>
              <dd className="mono">{filteredStats.avgPower} kW</dd>
            </div>
            <div>
              <dt>Disponibilité</dt>
              <dd className="mono">{filteredStats.availabilityRate} %</dd>
            </div>
          </dl>
          <p className="panel__note">Ces indicateurs se recalculent avec les filtres appliqués en haut de page.</p>
        </section>
      </div>
    </div>
  )
}
