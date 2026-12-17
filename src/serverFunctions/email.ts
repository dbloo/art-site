import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { emailSubmissions } from '../db/schema'
import { getDb } from '../db'
import { render } from 'react-email'
import { z } from 'zod'
import { Resend } from 'resend'
import { WelcomeEmail } from '@/components/ui/emailtemplates'

const emailSchema = z.object({
  email: z.email('Please enter a valid email address.'),
})

const notificationSchema = z.object({

  itemType: z.string(),
  item: z.string(),
})

const resend = new Resend(process.env.RESEND_API_KEY)
const db = getDb()

export const submitNotificationAlerts = createServerFn ({method: 'POST'}).handler (
  async (ctx: any) => {

    const parsed = notificationSchema.parse(ctx.data)

    const itemType = parsed.itemType.trim().toLowerCase()
    const item = parsed.item.trim()

    try{
      
      //await submitEmail({data: ctx})
      const {data, error} = await resend.segments.list({
        limit: 10,
      });

      if(error){
        console.log(error)
      }

      if(!(data?.data.find((d)=>d.name === ctx.item))){
        console.log(true);
          const {error: segmentCreateError} = await resend.segments.create({
            name: item + " " + itemType,
        });
        if(segmentCreateError){
          console.log(segmentCreateError)
          return { success: false , reason: "error"} as const
        }
      }
      

      if (ctx.itemType == "Print"){

      }
    } catch (e: any) {
      console.error('Failed to send welcome email:', e.message, e.code, e.detail)
    }

    return { success: true , reason: "duplicate"} as const


  }
)
export const submitEmail = createServerFn({ method: 'POST' }).handler(
  async (ctx: any) => {
    const parsed = emailSchema.parse(ctx.data)

    const email = parsed.email.trim().toLowerCase()

    const existing = await db
      .select({ id: emailSubmissions.email })
      .from(emailSubmissions)
      .where(eq(emailSubmissions.email, email))
      .limit(1)

    if (existing.length > 0) {
      return { success: false, reason: 'duplicate' } as const
    }

    const inserted = await db
      .insert(emailSubmissions)
      .values({ email })
      .onConflictDoNothing()
      .returning()

    if (inserted.length === 0) {
      return { success: false, reason: 'duplicate' } as const
    }


    
    
     

    try {
      const html = await render(
        WelcomeEmail({
          firstName: '',
          siteUrl: 'https://dominicbloomfield.com',
          unsubscribeUrl: '{{{RESEND_UNSUBSCRIBE_URL}}}',
        }),
      )

      await resend.emails.send({
        from: 'Dominic Bloomfield Art <art@dominicbloomfield.com>',
        to: [email],
        subject: "You're in!",
        html,
      })

      const { error: contactError } = await resend.contacts.create({
          email,
          unsubscribed: false,
          segments: [{ id: '02b053b7-d7b5-4e49-979b-6957c6038e5d' }],
        })
        if (contactError) console.error('Contact create failed:', contactError)

       

      

      


    } catch (e: any) {
      console.error('Failed to send welcome email:', e.message, e.code, e.detail)
    }

    return { success: true } as const
  },
)