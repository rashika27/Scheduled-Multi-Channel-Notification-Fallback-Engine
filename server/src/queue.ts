import 'dotenv/config'
import {Queue} from 'bullmq'
import {Redis} from 'ioredis'

export const QUEUE_NAME = 'notifications'
export const PRIMARY_ATTEMPTS = 2
export const FALLBACK_ATTEMPTS = 2

export const createRedis = () => 
    new Redis(process.env.REDIS_URL! , {maxRetriesPerRequest: null})
export const notificationQueue = new Queue(QUEUE_NAME, {connection: createRedis()})

export async function enqueueDelivery(id: string, delayMs: number, hasFallback: boolean){
    return notificationQueue.add(
        'deliver',{
            notification: id
        },
        {
            jobId: id,
            delay: delayMs,
            attempts: PRIMARY_ATTEMPTS+ (hasFallback? FALLBACK_ATTEMPTS: 0),
            backoff: {type: 'exponential', delay: 1000
            },
            removeOnComplete: {count: 1000},
            removeOnFail: {count: 1000}

        }
    )
}