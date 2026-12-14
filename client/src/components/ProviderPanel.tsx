import { useEffect, useState } from 'react'
import { api, Channel, ProviderMode, ProviderModes } from '../api'

const CHANNELS: { key: Channel; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
]

const MODES: { key: ProviderMode; label: string }[] = [
  { key: 'healthy', label: 'Healthy' },
  { key: 'slow', label: 'Slow' },
  { key: 'fail', label: 'Fail' },
]

export default function ProviderPanel() {
  const [modes, setModes] = useState<ProviderModes | null>(null)
  const [saving, setSaving] = useState<Channel | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.getProviders()
      .then(setModes)
      .catch(err => setError(err.message))
  }, [])

  async function change(channel: Channel, mode: ProviderMode) {
    setSaving(channel)
    setError(null)
    try {
      setModes(await api.setProvider(channel, mode))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update provider')
    } finally {
      setSaving(null)
    }
  }

  return (
    <section className="card">
      <h2>Providers</h2>
      <p className="muted small">
        Simulate provider behaviour. Slow adds a 3 second delay, Fail makes every send
        fail so you can watch retries and fallback.
      </p>

      {error && <p className="result error">{error}</p>}
      {!modes && !error && <p className="muted">Loading…</p>}

      {modes && (
        <div className="providers">
          {CHANNELS.map(ch => (
            <div className="provider" key={ch.key}>
              <span className="provider-name">{ch.label}</span>
              <div className="segmented" role="radiogroup" aria-label={`${ch.label} provider mode`}>
                {MODES.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    role="radio"
                    aria-checked={modes[ch.key] === m.key}
                    className={`seg seg-${m.key}${modes[ch.key] === m.key ? ' active' : ''}`}
                    disabled={saving === ch.key}
                    onClick={() => change(ch.key, m.key)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
