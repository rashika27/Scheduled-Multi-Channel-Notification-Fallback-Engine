import 'dotenv/config'
import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import path from 'node:path'
import {ZodError} from 'zod'
import {db, getProviderMode, setProviderMode} from './db.js'
import { enqueueDelivery } from './queue.js'
import { createNotificationSchema, updateProviderSchema } from './validation.js'
import {NotificationStatus} from './db.js'


const app = express()
app.use(cors())
app.use(express.json())
app.use(express.static(path.resolve(import.meta.dirname, '../../client/dist')))

interface CreateResponse {
    id: string,
    status: NotificationStatus,
    delaySeconds: number,
    tookMs: number

}
interface ErrorResponse {
    error: string,
    details?: {field: string; message: string} []

}


app.post('/api/notifications', async (req: Request, res: Response<CreateResponse | ErrorResponse>, next:NextFunction)=> {

const started = Date.now()
try {
    const input = createNotificationSchema.parse(req.body)
    const id: string = crypto.randomUUID()
    const status: NotificationStatus = input.delaySeconds> 0 ? 'scheduled' : 'queued'
    await db('notifications').insert({
        id, 
        recipent_email: input.recipentEmail ?? null,
         recipent_phone: input.recipentPhone ?? null,
          message: input.message,
          primary_channel: input.primaryChannel,
        fallback_channel: input.fallbackChannel ?? null,
        delayed_seconds: input.delaySeconds,
        scheduled_at: db.raw('DATE_ADD(NOW(3), INTERVAL ? SECOND)' ,[input.delaySeconds]),
        status,
        is_test: input.istest

    })

    try {

        await enqueueDelivery(id, input.delaySeconds * 1000, Boolean(input.fallbackChannel))
    } catch {
        await db('notifications')
        .where({id})
        .update({status: 'failed', last_error : "could not enqueue", updated_at: db.fn.now(3)})
        res.status(503).json({error: 'Queue unavailbale, try again'})
        return 
    }
    res.status(202).json({
        id, 
        status,
        delaySeconds: input.delaySeconds,
        tookMs: Date.now() -started
    })

} 
catch (err:unknown) {
    next(err)
}

})

app.get('/api/notifications', async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const rows = await db('notifications')
            .select('id', 'recipent_email', 'recipent_phone', 'message', 'primary_channel',
                'fallback_channel', 'status', 'scheduled_at', 'last_error', 'created_at')
            .orderBy('created_at', 'desc')
            .limit(20)
        res.json(rows)
    } catch (err: unknown) {
        next(err)
    }
})

app.get('/api/providers', async (_req: Request, res: Response, next: NextFunction) => {
    try {
        res.json(await getProviderMode())
    } catch (err: unknown) {
        next(err)
    }
})

app.put('/api/providers/:channel', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { channel, mode } = updateProviderSchema.parse({ channel: req.params.channel, mode: req.body?.mode })
        await setProviderMode(channel, mode)
        res.json(await getProviderMode())
    } catch (err: unknown) {
        next(err)
    }
})

app.get('/api/health', (_req: Request, res: Response<{ok: boolean}>)=> {
     res.json({ok:true})
})

app.use((err:unknown, req_: Request, res: Response<ErrorResponse>, next: NextFunction) => {
    if(err instanceof ZodError) {
        res.status(400).json({
        error: 'Validation Failed',
        details: err.issues.map(i => ({field: i.path.join('.'), message: i.message}))
        })
        return
    }
    console.error(err)
    res.status(500).json({error: 'Internal Server eror'})

})

const port: number = Number(process.env.PORT ?? 4000)
app.listen(port, () => console.log(`API running on http://localhost:${port}`))
