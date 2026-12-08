'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { FormError } from './form-field'

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_BYTES = 5 * 1024 * 1024

export function SlipUpload({ kind, reference, token }: { kind: 'orders' | 'enrolments'; reference: string; token: string }) {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload() {
    if (!file) return
    if (!ALLOWED.includes(file.type)) return setError('Please upload a JPG, PNG, WebP or PDF.')
    if (file.size > MAX_BYTES) return setError('The file must be smaller than 5 MB.')
    setBusy(true)
    setError(null)
    const ext = file.type === 'application/pdf' ? 'pdf' : file.type.split('/')[1]
    const path = `${kind}/${token}/slip-${Date.now()}.${ext}`
    const supabase = createClient()
    const { error: upErr } = await supabase.storage.from('payment-slips').upload(path, file, { contentType: file.type, upsert: false })
    if (upErr) {
      setBusy(false)
      return setError('The slip could not be uploaded. It may already have been received.')
    }
    const { error: rpcErr } = await supabase.rpc('attach_payment_slip', { p_kind: kind, p_reference: reference, p_token: token, p_path: path })
    setBusy(false)
    if (rpcErr) return setError('The slip was uploaded but could not be linked. Please message the studio with your reference.')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border-2 border-dashed border-primary/30 bg-card p-5">
      <label htmlFor="slip" className="flex flex-col gap-1">
        <span className="font-semibold text-primary">Upload your transfer slip</span>
        <span className="text-sm text-muted-foreground">A screenshot or PDF from your banking app. Max 5 MB.</span>
      </label>
      <input
        id="slip"
        type="file"
        accept={ALLOWED.join(',')}
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="text-sm file:mr-4 file:rounded-full file:border-0 file:bg-secondary file:px-4 file:py-2 file:font-semibold file:text-primary"
      />
      <FormError message={error} />
      <Button type="button" onClick={upload} disabled={!file || busy} className="h-11 self-start rounded-full px-6">
        <Upload className="size-4" aria-hidden="true" data-icon="inline-start" />
        {busy ? 'Uploading…' : 'Send slip'}
      </Button>
    </div>
  )
}
