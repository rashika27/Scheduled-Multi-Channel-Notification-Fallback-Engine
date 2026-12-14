import {z} from 'zod'

const channel = z.enum(['email', 'sms'])
export const createNotificationSchema= z
.object({
    recipentEmail: z.string().trim().email('Invalid email').optional(),
    recipentPhone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Phone must be 6-9').optional(),
    message:  z.string().trim().min(1, "message is required").max(1000),
    primaryChannel : channel,
    fallbackChannel: channel.nullable().optional(),
    delaySeconds: z.coerce.number().int().min(0).max(604800).default(0),
    istest: z.boolean().optional().default(false)




}).superRefine((v, ctx) => {
    if(v.fallbackChannel && v.fallbackChannel === v.primaryChannel){
        ctx.addIssue({code: 'custom', path: ['fallbackChannel'], message: "fallback must be different from primary"})
    } 
    const used = [v.primaryChannel, v.fallbackChannel]
    if(used.includes('email') && !v.recipentEmail){
         ctx.addIssue({code: 'custom', path: ['recipentEmail'], message: "email must be different for email channel"})

    } 
     if(used.includes('sms') && !v.recipentPhone){
         ctx.addIssue({code: 'custom', path: ['recipentPhone'], message: "Phone must be different for SMS channel"})

    }
})

export const updateProviderSchema = z.object({
    channel: channel,
    mode: z.enum(['healthy', 'slow', 'fail']),
})
