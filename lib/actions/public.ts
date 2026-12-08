'use server'

import { z } from 'zod'
import { isSupabaseConfigured } from '@/lib/env'
import { createClient } from '@/lib/supabase/server'

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; fields?: Record<string, string> }

const NOT_CONNECTED = 'The studio database is not connected yet, so this form cannot be submitted.'

const contact = {
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().toLowerCase().email('Please enter a valid email').max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{7,20}$/, 'Please enter a valid phone number'),
}

function fieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.')
    if (!fields[key]) fields[key] = issue.message
  }
  return fields
}

const DB_MESSAGES: Record<string, string> = {
  checkout_disabled: 'Online orders are paused at the moment. Please contact the studio.',
  invalid_items: 'Your basket could not be read. Please refresh and try again.',
  too_many_products: 'Please order fewer different items at once.',
  invalid_quantity: 'One of the quantities is not valid.',
  product_unavailable: 'One of the pieces in your basket is no longer available.',
  insufficient_stock: 'There is not enough stock for one of your pieces.',
  delivery_address_required: 'Please add a delivery address.',
  invalid_name: 'Please enter your name.',
  invalid_email: 'Please enter a valid email.',
  invalid_phone: 'Please enter a valid phone number.',
  course_unavailable: 'This course is not open for enrolment.',
  session_unavailable: 'That class date is no longer available.',
  session_required: 'Please choose a class date.',
  already_enrolled: 'You are already enrolled in this class. Check your email for your reference.',
}

function dbMessage(message: string | undefined) {
  if (!message) return 'Something went wrong. Please try again.'
  const [code, detail] = message.split(':')
  if (code === 'insufficient_stock' && detail) return `There is not enough stock for “${detail}”.`
  return DB_MESSAGES[code] ?? 'Something went wrong. Please try again.'
}

const orderSchema = z.object({
  ...contact,
  notes: z.string().trim().max(1000).default(''),
  items: z
    .array(z.object({ product_id: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1, 'Your basket is empty')
    .max(50),
  delivery: z
    .object({
      line1: z.string().trim().max(200),
      line2: z.string().trim().max(200).default(''),
      island: z.string().trim().max(100),
      atoll: z.string().trim().max(100).default(''),
      postcode: z.string().trim().max(20).default(''),
    })
    .nullable(),
})

export async function placeOrder(input: unknown): Promise<ActionResult<{ reference: string; token: string }>> {
  if (!isSupabaseConfigured) return { ok: false, error: NOT_CONNECTED }
  const parsed = orderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fields: fieldErrors(parsed.error) }
  const { items, delivery, ...customer } = parsed.data

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('place_order', {
    p_items: items,
    p_customer: { ...customer, delivery_address: delivery },
  })
  if (error || !data) {
    console.error('[order] place_order failed', error?.message)
    return { ok: false, error: dbMessage(error?.message) }
  }
  return { ok: true, data: { reference: data.reference, token: data.access_token } }
}

const enrolSchema = z.object({
  ...contact,
  notes: z.string().trim().max(1000).default(''),
  course_id: z.string().uuid(),
  session_id: z.string().uuid().nullable(),
})

export async function createEnrolment(
  input: unknown,
): Promise<ActionResult<{ reference: string; token: string; status: string }>> {
  if (!isSupabaseConfigured) return { ok: false, error: NOT_CONNECTED }
  const parsed = enrolSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fields: fieldErrors(parsed.error) }
  const { course_id, session_id, ...learner } = parsed.data

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_enrolment', {
    p_course_id: course_id,
    p_session_id: session_id,
    p_learner: learner,
  })
  if (error || !data) {
    console.error('[enrol] create_enrolment failed', error?.message)
    return { ok: false, error: dbMessage(error?.message) }
  }
  return { ok: true, data: { reference: data.reference, token: data.access_token, status: data.status } }
}

const enquirySchema = z.object({
  name: contact.name,
  email: contact.email,
  phone: z.string().trim().max(40).default(''),
  subject: z.string().trim().max(160).default(''),
  message: z.string().trim().min(5, 'Please write a short message').max(4000),
  company: z.string().max(0).optional(),
})

export async function submitEnquiry(input: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured) return { ok: false, error: NOT_CONNECTED }
  const parsed = enquirySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Please check the highlighted fields.', fields: fieldErrors(parsed.error) }
  const { company: _honeypot, ...row } = parsed.data

  const supabase = await createClient()
  const { error } = await supabase.from('enquiries').insert(row)
  if (error) {
    console.error('[enquiry] insert failed', error.message)
    return { ok: false, error: 'Your message could not be sent. Please try again.' }
  }
  return { ok: true, data: undefined }
}
