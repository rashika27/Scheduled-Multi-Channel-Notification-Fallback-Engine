import knex from 'knex';
import config from '../knexfile.js';

export const db = knex(config[process.env.NODE_ENV ?? 'development']!)

export type  Channel = 'email' | 'sms'
export type ProviderMode = 'healthy'| 'slow'| 'fail'
export type NotificationStatus = |"scheduled" | "queued" | "processing" | "retrying" | "delivered" | "failed"

export async function getProviderMode(): Promise <Record<Channel,ProviderMode>> {
    const rows = await db('provider_config').select('channel', 'mode')
    const modes: Record<Channel, ProviderMode> = {email: 'healthy', sms: 'healthy'}
    for (const r of rows) modes[r.channel as Channel] = r.mode
    return modes
    
}

export async function setProviderMode(channel: Channel, mode: ProviderMode) {
    await db('provider_config')
    .insert({channel, mode, updated_at: db.fn.now(3)})
    .onConflict('channel')
    .merge(["mode","updated_at"])
}