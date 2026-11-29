// Calculs statistiques du réseau — utilisent explicitement map(), filter() et reduce()

/** Filtrage combiné : recherche texte + filtres ville / statut / puissance minimale */
export function filterStations(stations, { query = '', city = '', status = '', minPower = 0 } = {}) {
  const q = query.trim().toLowerCase()
  return stations.filter((station) => {
    const matchesQuery =
      q === '' ||
      station.name.toLowerCase().includes(q) ||
      station.city.toLowerCase().includes(q) ||
      station.operator.toLowerCase().includes(q)
    const matchesCity = city === '' || station.city === city
    const matchesStatus = status === '' || station.status === status
    const matchesPower = station.powerKw >= minPower
    return matchesQuery && matchesCity && matchesStatus && matchesPower
  })
}

/** Liste triée des villes (sans doublon), via map + filter + sort */
export function listCities(stations) {
  return stations
    .map((s) => s.city)
    .filter((city, index, array) => array.indexOf(city) === index)
    .sort((a, b) => a.localeCompare(b, 'fr'))
}

/** Totaux et indicateurs calculés avec reduce() */
export function computeStats(stations) {
  const totals = stations.reduce(
    (acc, station) => {
      acc.stations += 1
      acc.connectors += station.connectors.reduce((sum, c) => sum + c.count, 0)
      acc.capacityKw += station.powerKw
      acc.sumPower += station.powerKw
      acc.sumPrice += station.price
      if (station.status === 'disponible') acc.available += 1
      if (station.status === 'occupe') acc.busy += 1
      if (station.status === 'maintenance') acc.maintenance += 1
      if (station.status === 'hors_service') acc.offline += 1
      return acc
    },
    { stations: 0, connectors: 0, capacityKw: 0, sumPower: 0, sumPrice: 0, available: 0, busy: 0, maintenance: 0, offline: 0 }
  )

  const count = totals.stations || 1

  return {
    totalStations: totals.stations,
    totalConnectors: totals.connectors,
    totalCapacityKw: totals.capacityKw,
    avgPower: Math.round(totals.sumPower / count),
    avgPrice: +(totals.sumPrice / count).toFixed(3),
    available: totals.available,
    busy: totals.busy,
    maintenance: totals.maintenance,
    offline: totals.offline,
    availabilityRate: Math.round((totals.available / count) * 100),
  }
}

/** Nombre de bornes par ville — reduce() avec objet accumulateur */
export function stationsByCity(stations) {
  const grouped = stations.reduce((acc, station) => {
    acc[station.city] = (acc[station.city] || 0) + 1
    return acc
  }, {})

  return Object.entries(grouped)
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
}

/** Répartition par statut — reduce() */
export function stationsByStatus(stations) {
  const grouped = stations.reduce((acc, station) => {
    acc[station.status] = (acc[station.status] || 0) + 1
    return acc
  }, {})

  return ['disponible', 'occupe', 'maintenance', 'hors_service'].map((status) => ({
    status,
    count: grouped[status] || 0,
  }))
}

/** Puissance moyenne par ville (arrondie) — map + filter + reduce */
export function avgPowerByCity(stations) {
  const cities = listCities(stations)
  return cities
    .map((city) => {
      const list = stations.filter((s) => s.city === city)
      const sum = list.reduce((total, s) => total + s.powerKw, 0)
      return { city, avg: Math.round(sum / list.length), count: list.length }
    })
    .sort((a, b) => b.avg - a.avg)
}

/** Bornes par opérateur — reduce() */
export function stationsByOperator(stations) {
  const grouped = stations.reduce((acc, station) => {
    acc[station.operator] = (acc[station.operator] || 0) + 1
    return acc
  }, {})

  return Object.entries(grouped)
    .map(([operator, count]) => ({ operator, count }))
    .sort((a, b) => b.count - a.count)
}

/** Tranches de puissance (fast charging etc.) — reduce() */
export function powerBuckets(stations) {
  const buckets = stations.reduce(
    (acc, station) => {
      if (station.powerKw >= 100) acc.ultra += 1
      else if (station.powerKw >= 50) acc.fast += 1
      else if (station.powerKw >= 22) acc.standard += 1
      else acc.slow += 1
      return acc
    },
    { slow: 0, standard: 0, fast: 0, ultra: 0 }
  )

  return [
    { label: '< 22 kW', count: buckets.slow },
    { label: '22 – 49 kW', count: buckets.standard },
    { label: '50 – 99 kW', count: buckets.fast },
    { label: '≥ 100 kW', count: buckets.ultra },
  ]
}
