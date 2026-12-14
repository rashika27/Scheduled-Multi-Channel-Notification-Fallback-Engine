import { useCallback, useEffect, useState } from 'react'
import { api, Notification } from './api'
import NotificationForm from './components/NotificationForm'
import NotificationList from './components/NotificationList'
import ProviderPanel from './components/ProviderPanel'

const REFRESH_MS = 3000

export default function App() {
  const [notifications, setNotifications] = useState<Notification[] | null>(null)
  const [listError, setListError] = useState<string | null>(null)

  const loadNotifications = useCallback(async () => {
    try {
      setNotifications(await api.listNotifications())
      setListError(null)
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not load notifications')
    }
  }, [])

  useEffect(() => {
    loadNotifications()
    const timer = setInterval(loadNotifications, REFRESH_MS)
    return () => clearInterval(timer)
  }, [loadNotifications])

  return (
    <main className="layout">
      <header className="page-header">
        <h1>Schedule Notifications</h1>
        <p className="muted">Schedule email and SMS messages and watch them get delivered.</p>
      </header>

      <div className="grid">
        <div className="stack">
          <NotificationForm onCreated={loadNotifications} />
          <ProviderPanel />
        </div>
        <NotificationList
          notifications={notifications}
          error={listError}
          onRefresh={loadNotifications}
        />
      </div>
    </main>
  )
}
