export function formatMVR(value: number | string | null | undefined) {
  const n = Number(value ?? 0)
  return `MVR ${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Indian/Maldives',
  }).format(new Date(value))
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

/** Accepts a YouTube URL or bare 11-character ID. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\.|^m\./, '')
    if (host === 'youtu.be') return url.pathname.slice(1, 12) || null
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v')
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v
      const m = url.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)
      if (m) return m[1]
    }
  } catch {
    return null
  }
  return null
}

/** Only allow site-relative paths or http(s)/mailto/tel/wa links in editable content. */
export function safeHref(href: string | undefined | null): string {
  const value = (href ?? '').trim()
  if (!value) return '#'
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (value.startsWith('#')) return value
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value
  return '#'
}

export function isExternal(href: string) {
  return /^https?:/i.test(href)
}

export function whatsappLink(number: string) {
  const digits = number.replace(/[^0-9]/g, '')
  return digits ? `https://wa.me/${digits}` : ''
}
