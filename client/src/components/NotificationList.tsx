import { Notification } from '../api'

interface Props {
  notifications: Notification[] | null
  error: string | null
  onRefresh: () => void
}

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

export default function NotificationList({ notifications, error, onRefresh }: Props) {
  return (
    <section className="card list-card">
      <div className="card-head">
        <h2>Recent notifications</h2>
        <button type="button" className="btn-link" onClick={onRefresh}>Refresh</button>
      </div>

      {error && <p className="result error">{error}</p>}
      {!notifications && !error && <p className="muted">Loading…</p>}
      {notifications?.length === 0 && <p className="muted">No notifications yet.</p>}

      {notifications && notifications.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th>Recipient</th>
              <th>Channel</th>
              <th>Message</th>
              <th>Scheduled</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map(n => (
              <tr key={n.id}>
                <td data-label="Recipient">
                  <div>
                    {n.recipent_email && <div>{n.recipent_email}</div>}
                    {n.recipent_phone && <div>{n.recipent_phone}</div>}
                  </div>
                </td>
                <td data-label="Channel">
                  <div>
                    {n.primary_channel}
                    {n.fallback_channel && <div className="muted small">then {n.fallback_channel}</div>}
                  </div>
                </td>
                <td data-label="Message" className="message">
                  <div>
                    {n.message}
                    {n.last_error && <div className="error-text small">{n.last_error}</div>}
                  </div>
                </td>
                <td data-label="Scheduled"><div>{formatTime(n.scheduled_at)}</div></td>
                <td data-label="Status">
                  <div><span className={`badge badge-${n.status}`}>{n.status}</span></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
