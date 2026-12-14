import 'dotenv/config'
import { Worker, Job } from 'bullmq'
import { createRedis, QUEUE_NAME, PRIMARY_ATTEMPTS } from './queue.js'
import { db, getProviderMode, Channel, ProviderMode } from './db.js'

interface DeliveryJob {
    notification: string
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Simulated providers. The mode for each channel comes from the provider_config table:
// healthy = sends right away, slow = takes 3 seconds, fail = throws an error.
async function send(channel: Channel, mode: ProviderMode, to: string, message: string) {
    if (mode === 'fail') throw new Error(`${channel} provider is down`)
    if (mode === 'slow') await sleep(3000)
    console.log(`[${channel}] sent to ${to}: ${message}`)
}

async function processJob(job: Job<DeliveryJob>) {
    const id = job.data.notification
    const row = await db('notifications').where({ id }).first()

    if (!row) {
        console.warn(`Notification ${id} not found, skipping`)
        return
    }
    if (row.status === 'delivered' || row.status === 'failed') return

    // The first PRIMARY_ATTEMPTS tries use the primary channel, the rest use the fallback.
    const useFallback = job.attemptsMade >= PRIMARY_ATTEMPTS && row.fallback_channel
    const channel: Channel = useFallback ? row.fallback_channel : row.primary_channel
    const to: string = channel === 'email' ? row.recipent_email : row.recipent_phone
    const totalAttempts = job.opts.attempts ?? 1
    const isLastAttempt = job.attemptsMade + 1 >= totalAttempts

    await db('notifications').where({ id }).update({
        status: 'processing',
        attempts: db.raw('attempts + 1'),
        updated_at: db.fn.now(3),
    })

    try {
        const modes = await getProviderMode()
        await send(channel, modes[channel], to, row.message)

        await db('notifications').where({ id }).update({
            status: 'delivered',
            delivered_channel: channel,
            delivered_at: db.fn.now(3),
            last_error: null,
            updated_at: db.fn.now(3),
        })
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        await db('notifications').where({ id }).update({
            status: isLastAttempt ? 'failed' : 'retrying',
            last_error: message,
            updated_at: db.fn.now(3),
        })
        throw err // lets BullMQ schedule the next retry
    }
}

const worker = new Worker<DeliveryJob>(QUEUE_NAME, processJob, {
    connection: createRedis(),
    concurrency: 5,
})

worker.on('ready', () => console.log('Worker running, waiting for jobs'))
worker.on('completed', job => console.log(`Job ${job.id} done`))
worker.on('failed', (job, err) =>
    console.log(`Job ${job?.id} attempt ${job?.attemptsMade} failed: ${err.message}`))
worker.on('error', err => console.error('Worker error:', err))

async function shutdown() {
    console.log('Shutting down worker...')
    await worker.close()
    await db.destroy()
    process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
