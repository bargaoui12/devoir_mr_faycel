import { useMemo, useState } from 'react'
import { STATIONS, STATUSES } from './data/stations.js'
import { filterStations, listCities } from './utils/stats.js'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import MapView from './components/MapView.jsx'
import StationList from './components/StationList.jsx'
import SearchView from './components/SearchView.jsx'
import StatsView from './components/StatsView.jsx'
import StationDetail from './components/StationDetail.jsx'

const EMPTY_FILTERS = { query: '', city: '', status: '', minPower: 0 }

export default function App() {
  const [view, setView] = useState('carte')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [selectedId, setSelectedId] = useState(null)

  const cities = useMemo(() => listCities(STATIONS), [])
  const results = useMemo(() => filterStations(STATIONS, filters), [filters])
  const selected = useMemo(
    () => results.find((s) => s.id === selectedId) || STATIONS.find((s) => s.id === selectedId) || null,
    [results, selectedId]
  )

  const updateFilter = (patch) => setFilters((prev) => ({ ...prev, ...patch }))
  const resetFilters = () => setFilters(EMPTY_FILTERS)
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)

  const filterProps = {
    filters,
    cities,
    statuses: STATUSES,
    updateFilter,
    resetFilters,
    hasFilters,
    resultCount: results.length,
    totalCount: STATIONS.length,
  }

  return (
    <div className="app">
      <Sidebar view={view} setView={setView} stationCount={STATIONS.length} />

      <div className="main">
        <Topbar view={view} filterProps={filterProps} />

        <div className={`content content--${view}`}>
          {view === 'carte' && <MapView stations={results} onSelect={setSelectedId} selectedId={selectedId} />}
          {view === 'bornes' && <StationList stations={results} onSelect={setSelectedId} selectedId={selectedId} />}
          {view === 'recherche' && <SearchView stations={results} onSelect={setSelectedId} />}
          {view === 'stats' && <StatsView stations={STATIONS} filtered={results} />}
        </div>
      </div>

      {selected && <StationDetail station={selected} onClose={() => setSelectedId(null)} />}
    </div>
  )
}
