import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../lib/api.js'

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function NotificationsPanel({ notifications, unreadCount, onReload, onUnreadChange }) {
  async function markRead(id) {
    try {
      const result = await apiRequest(`/api/portal/notifications/${id}/read`, { method: 'PATCH' })
      onUnreadChange(result.unreadCount || 0)
      await onReload()
    } catch {
      // ignore
    }
  }

  async function markAllRead() {
    try {
      await apiRequest('/api/portal/notifications/read-all', { method: 'PATCH' })
      onUnreadChange(0)
      await onReload()
    } catch {
      // ignore
    }
  }

  return (
    <section className="portal-panel">
      <div className="portal-panel-heading">
        <div>
          <span className="section-kicker"><span>Activity feed</span></span>
          <h2>Notifications <small>{unreadCount} unread</small></h2>
        </div>
        <div className="panel-heading-actions">
          {unreadCount > 0 && (
            <button className="button button-outline button-compact" type="button" onClick={markAllRead}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
          <Bell size={19} />
        </div>
      </div>

      {notifications.length ? (
        <div className="notification-list">
          {notifications.map((note) => (
            <article className={`notification-row${note.isRead ? '' : ' is-unread'}`} key={note._id}>
              <div className="notification-dot" aria-hidden="true" />
              <div className="notification-copy">
                <div className="notification-head">
                  <strong>{note.title}</strong>
                  <time>{formatDateTime(note.createdAt)}</time>
                </div>
                <p>{note.message}</p>
              </div>
              <div className="row-actions">
                {note.link && <Link className="text-link" to={note.link} onClick={() => !note.isRead && markRead(note._id)}>Open</Link>}
                {!note.isRead && (
                  <button className="button button-outline button-compact" type="button" onClick={() => markRead(note._id)}>
                    Mark read
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="portal-empty">You&apos;re all caught up. Updates on requests, milestones, quotes, and reviews will appear here.</p>
      )}
    </section>
  )
}
