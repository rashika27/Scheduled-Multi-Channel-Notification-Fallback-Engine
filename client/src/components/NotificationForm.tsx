import { FormEvent, ReactNode, useState } from 'react'
import { api, ApiError, Channel, NewNotification } from '../api'

type Result =
  | { kind: 'ok'; text: string }
  | { kind: 'error'; text: string; details: { field: string; message: string }[] }
  | null

const initial = {
  primaryChannel: 'email' as Channel,
  fallbackChannel: '' as Channel | '',
  recipentEmail: '',
  recipentPhone: '',
  message: '',
  delaySeconds: '0',
  istest: false,
}

export default function NotificationForm({ onCreated }: { onCreated: () => void }) {
  const [form, setForm] = useState(initial)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result>(null)

  const set = <K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) =>
    setForm(f => ({ ...f, [key]: value }))

  const channels = [form.primaryChannel, form.fallbackChannel]
  const needsEmail = channels.includes('email')
  const needsPhone = channels.includes('sms')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const body: NewNotification = {
      primaryChannel: form.primaryChannel,
      message: form.message,
      delaySeconds: Number(form.delaySeconds) || 0,
      istest: form.istest,
    }
    if (form.fallbackChannel) body.fallbackChannel = form.fallbackChannel
    if (form.recipentEmail.trim()) body.recipentEmail = form.recipentEmail.trim()
    if (form.recipentPhone.trim()) body.recipentPhone = form.recipentPhone.trim()

    setSending(true)
    setResult(null)
    try {
      const created = await api.createNotification(body)
      setResult({
        kind: 'ok',
        text: `Saved as ${created.status}` +
          (created.delaySeconds ? `, sends in ${created.delaySeconds}s.` : '.'),
      })
      setForm(f => ({ ...f, message: '' }))
      onCreated()
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : new ApiError('Something went wrong')
      setResult({ kind: 'error', text: apiErr.message, details: apiErr.details })
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="card">
      <h2>New notification</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <Field label="Primary channel" id="primaryChannel">
            <select
              id="primaryChannel"
              value={form.primaryChannel}
              onChange={e => {
                const primary = e.target.value as Channel
                setForm(f => ({ ...f, primaryChannel: primary, fallbackChannel: f.fallbackChannel === primary ? '' : f.fallbackChannel }))
              }}
            >
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </select>
          </Field>
          <Field label="Fallback channel" id="fallbackChannel">
            <select
              id="fallbackChannel"
              value={form.fallbackChannel}
              onChange={e => set('fallbackChannel', e.target.value as Channel | '')}
            >
              <option value="">None</option>
              <option value="email" disabled={form.primaryChannel === 'email'}>Email</option>
              <option value="sms" disabled={form.primaryChannel === 'sms'}>SMS</option>
            </select>
          </Field>
        </div>

        <div className="form-row">
          <Field label={`Email${needsEmail ? '' : ' (optional)'}`} id="recipentEmail">
            <input
              id="recipentEmail"
              type="email"
              placeholder="name@example.com"
              required={needsEmail}
              value={form.recipentEmail}
              onChange={e => set('recipentEmail', e.target.value)}
            />
          </Field>
          <Field label={`Phone${needsPhone ? '' : ' (optional)'}`} id="recipentPhone">
            <input
              id="recipentPhone"
              type="tel"
              inputMode="numeric"
              placeholder="9876543210"
              required={needsPhone}
              value={form.recipentPhone}
              onChange={e => set('recipentPhone', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Message" id="message">
          <textarea
            id="message"
            maxLength={1000}
            required
            value={form.message}
            onChange={e => set('message', e.target.value)}
          />
          <span className="hint">{form.message.length}/1000</span>
        </Field>

        <div className="form-row align-end">
          <Field label="Send after (seconds)" id="delaySeconds">
            <input
              id="delaySeconds"
              type="number"
              min={0}
              max={604800}
              value={form.delaySeconds}
              onChange={e => set('delaySeconds', e.target.value)}
            />
          </Field>
          <label className="check">
            <input
              type="checkbox"
              checked={form.istest}
              onChange={e => set('istest', e.target.checked)}
            />
            Test notification
          </label>
        </div>

        <button type="submit" className="btn-primary" disabled={sending}>
          {sending ? 'Scheduling…' : 'Schedule'}
        </button>

        {result && (
          <div className={`result ${result.kind}`} role="status">
            {result.text}
            {result.kind === 'error' && result.details.length > 0 && (
              <ul>
                {result.details.map(d => (
                  <li key={d.field + d.message}>{d.field}: {d.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </section>
  )
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  )
}
