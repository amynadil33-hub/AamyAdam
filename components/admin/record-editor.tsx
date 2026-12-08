'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getSlipUrl, updateEnrolment, updateOrder } from '@/lib/actions/admin'
import { SelectInput, TextArea } from './editor-bits'

const PAYMENT = [
  { value: 'awaiting_payment', label: 'Awaiting payment' },
  { value: 'slip_submitted', label: 'Slip submitted' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'cancelled', label: 'Cancelled' },
]
const FULFIL = ['unfulfilled', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const ENROL = ['pending', 'confirmed', 'waitlisted', 'cancelled'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))

type Props =
  | { kind: 'orders'; id: string; hasSlip: boolean; payment: string; second: string; notes: string }
  | { kind: 'enrolments'; id: string; hasSlip: boolean; payment: string; second: string; notes: string }

export function RecordEditor(props: Props) {
  const router = useRouter()
  const [payment, setPayment] = useState(props.payment)
  const [second, setSecond] = useState(props.second)
  const [notes, setNotes] = useState(props.notes)
  const [pending, start] = useTransition()

  function save() {
    start(async () => {
      const res =
        props.kind === 'orders'
          ? await updateOrder({ id: props.id, payment_status: payment, fulfilment_status: second, admin_notes: notes })
          : await updateEnrolment({ id: props.id, payment_status: payment, status: second, admin_notes: notes })
      if (!res.ok) return void toast.error(res.error)
      toast.success('Updated')
      router.refresh()
    })
  }

  function openSlip() {
    const win = window.open('', '_blank')
    start(async () => {
      const res = await getSlipUrl(props.kind, props.id)
      if (!res.ok) {
        win?.close()
        return void toast.error(res.error)
      }
      if (win) win.location.href = res.data.url
    })
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-muted/60 p-4">
      <div className="grid gap-4 md:grid-cols-2">
        <SelectInput id={`${props.id}-pay`} label="Payment" value={payment} onChange={setPayment} options={PAYMENT} />
        <SelectInput
          id={`${props.id}-second`}
          label={props.kind === 'orders' ? 'Delivery' : 'Place'}
          value={second}
          onChange={setSecond}
          options={props.kind === 'orders' ? FULFIL : ENROL}
        />
      </div>
      <TextArea id={`${props.id}-notes`} label="Private notes" rows={2} value={notes} onChange={setNotes} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={save} disabled={pending} className="h-10 rounded-full px-5">
          Save
        </Button>
        {props.hasSlip ? (
          <Button type="button" variant="outline" onClick={openSlip} disabled={pending} className="h-10 rounded-full px-5">
            <FileText aria-hidden="true" />
            View payment slip
          </Button>
        ) : null}
      </div>
    </div>
  )
}
