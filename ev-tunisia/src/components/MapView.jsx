import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { STATIONS, STATUS_LABELS } from '../data/stations.js'

const STATUS_COLORS = {
  disponible: '#0E9F8E',
  occupe: '#F2A227',
  maintenance: '#E05A33',
  hors_service: '#7A8A93',
}

function markerIcon(station, isSelected) {
  const color = STATUS_COLORS[station.status]
  return L.divIcon({
    className: 'ev-marker-wrap',
    html: `<div class="ev-marker ${isSelected ? 'is-selected' : ''}" style="--marker:${color}">
             <span class="ev-marker__pulse"></span>
             <span class="ev-marker__core"></span>
           </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  })
}

function popupHtml(station) {
  const connectors = station.connectors
    .map((c) => `<li>${c.count} × ${c.type} · ${c.kw} kW</li>`)
    .join('')
  return `
    <div class="ev-popup">
      <p class="ev-popup__city">${station.city} · ${station.governorat}</p>
      <h4 class="ev-popup__name">${station.name}</h4>
      <p class="ev-popup__status" style="color:${STATUS_COLORS[station.status]}">
        ● ${STATUS_LABELS[station.status]}
      </p>
      <ul class="ev-popup__list">${connectors}</ul>
      <p class="ev-popup__meta">
        <strong>${station.powerKw} kW</strong> max · ${station.price} TND/kWh<br/>
        ${station.operator} · ${station.hours}
      </p>
      <button class="ev-popup__btn" data-station="${station.id}">Voir le détail</button>
    </div>`
}

export default function MapView({ stations, onSelect, selectedId }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  useEffect(() => {
    if (mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [34.5, 9.5],
      zoom: 6,
      minZoom: 5,
      maxZoom: 18,
      zoomControl: true,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri, HERE, Garmin, FAO, NOAA, USGS, OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    // Cadrage initial sur l'ensemble du réseau tunisien
    map.fitBounds(
      L.latLngBounds(STATIONS.map((s) => [s.lat, s.lng])).pad(0.15),
      { maxZoom: 9 }
    )

    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    stations.forEach((station) => {
      const marker = L.marker([station.lat, station.lng], {
        icon: markerIcon(station, station.id === selectedId),
        title: station.name,
      })
      marker.bindPopup(popupHtml(station), { closeButton: true, minWidth: 240 })
      marker.on('popupopen', (e) => {
        const btn = e.popup.getElement().querySelector('.ev-popup__btn')
        if (btn) btn.addEventListener('click', () => onSelect(station.id))
      })
      if (station.id === selectedId) marker.openPopup()
      marker.addTo(layer)
    })

    if (stations.length > 0 && stations.length < STATIONS.length) {
      const bounds = L.latLngBounds(stations.map((s) => [s.lat, s.lng]))
      map.fitBounds(bounds.pad(0.35), { maxZoom: 10 })
    }
  }, [stations, selectedId, onSelect])

  return (
    <div className="map-shell">
      <div ref={containerRef} className="map" role="application" aria="Carte des bornes de recharge en Tunisie" />
      <div className="map-legend" aria-hidden="true">
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <span key={value} className="map-legend__item">
            <i style={{ background: STATUS_COLORS[value] }} />
            {label}
          </span>
        ))}
      </div>
      {stations.length === 0 && (
        <div className="map-empty">
          <p className="map-empty__title">Aucune borne ne correspond aux filtres</p>
          <p>Élargissez la recherche : changez de ville ou réinitialisez les filtres.</p>
        </div>
      )}
    </div>
  )
}
