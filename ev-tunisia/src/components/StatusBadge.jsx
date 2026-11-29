import { STATUS_LABELS } from '../data/stations.js'

export default function StatusBadge({ status, small = false }) {
  return (
    <span className={`badge badge--${status} ${small ? 'badge--small' : ''}`}>
      <span className="badge__dot" aria-hidden="true" />
      {STATUS_LABELS[status] || status}
    </span>
  )
}
