export type Channel = 'email' | 'sms'
export type ProviderMode = 'healthy' | 'slow' | 'fail'
export type NotificationStatus = 'scheduled' | 'queued' | 'processing' | 'retrying' | 'delivered' | 'failed'
export type ProviderModes = Record<Channel, ProviderMode>

export interface Notification {
  id: string
  recipent_email: string | null
  recipent_phone: string | null
  message: string
  primary_channel: Channel
  fallback_channel: Channel | null
  status: NotificationStatus
  scheduled_at: string
  last_error: string | null
  created_at: string
}

export interface NewNotification {
  primaryChannel: Channel
  fallbackChannel?: Channel
  recipentEmail?: string
  recipentPhone?: string
  message: string
  delaySeconds: number
  istest: boolean
}

export interface CreateResult {
  id: string
  status: NotificationStatus
  delaySeconds: number
  tookMs: number
}

export class ApiError extends Error {
  details: { field: string; message: string }[]
  constructor(message: string, details: { field: string; message: string }[] = []) {
    super(message)
    this.details = details
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError('Could not reach the API. Is npm run dev:api running?')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, data.details)
  return data as T
}

export const api = {
  listNotifications: () => request<Notification[]>('/api/notifications'),
  createNotification: (body: NewNotification) =>
    request<CreateResult>('/api/notifications', { method: 'POST', body: JSON.stringify(body) }),
  getProviders: () => request<ProviderModes>('/api/providers'),
  setProvider: (channel: Channel, mode: ProviderMode) =>
    request<ProviderModes>(`/api/providers/${channel}`, { method: 'PUT', body: JSON.stringify({ mode }) }),
}
