// Imports recent YouTube videos, Facebook Page posts and Instagram media into
// public.social_posts. Runs on a pg_cron schedule (x-sync-secret header) or
// manually from /admin/social (admin user JWT).
//
// Function secrets (supabase secrets set ...):
//   SOCIAL_SYNC_SECRET   shared secret also stored in Vault for the cron job
//   YOUTUBE_API_KEY      YouTube Data API v3 key
//   META_PAGE_TOKEN      long-lived Facebook Page access token (pages_read_engagement,
//                        instagram_basic) for the Page linked to the Instagram account
//   META_GRAPH_VERSION   optional, defaults to v21.0
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.

import { createClient } from 'npm:@supabase/supabase-js@2'

type Platform = 'youtube' | 'facebook' | 'instagram'

interface ImportedPost {
  platform: Platform
  external_id: string
  caption: string
  media_type: 'image' | 'video' | 'reel' | 'carousel' | 'text' | 'link'
  thumbnail_url: string | null
  permalink: string
  published_at: string
}

interface Account {
  platform: Platform
  external_account_id: string
  enabled: boolean
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-sync-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const syncSecret = Deno.env.get('SOCIAL_SYNC_SECRET') ?? ''
const youtubeKey = Deno.env.get('YOUTUBE_API_KEY') ?? ''
const metaToken = Deno.env.get('META_PAGE_TOKEN') ?? ''
const graphVersion = Deno.env.get('META_GRAPH_VERSION') ?? 'v21.0'

const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function authorise(req: Request): Promise<'schedule' | 'manual' | null> {
  const headerSecret = req.headers.get('x-sync-secret') ?? ''
  if (syncSecret && headerSecret && timingSafeEqual(headerSecret, syncSecret)) return 'schedule'

  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!jwt) return null
  const { data, error } = await admin.auth.getUser(jwt)
  if (error || !data.user) return null
  const { data: role } = await admin
    .from('admin_users')
    .select('user_id')
    .eq('user_id', data.user.id)
    .maybeSingle()
  return role ? 'manual' : null
}

async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = body?.error?.message ?? `HTTP ${res.status}`
    throw new Error(message)
  }
  return body
}

async function fetchYouTube(account: Account): Promise<ImportedPost[]> {
  if (!youtubeKey) throw new Error('YOUTUBE_API_KEY is not set')
  const id = account.external_account_id.trim()
  if (!id) throw new Error('No YouTube channel ID or @handle saved')

  const lookup = id.startsWith('@') ? `forHandle=${encodeURIComponent(id)}` : `id=${encodeURIComponent(id)}`
  const channel = await getJson(
    `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&${lookup}&key=${youtubeKey}`,
  )
  const uploads = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads
  if (!uploads) throw new Error('YouTube channel not found')

  const list = await getJson(
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=25&playlistId=${uploads}&key=${youtubeKey}`,
  )

  return (list.items ?? [])
    .filter((item: any) => item.snippet?.title !== 'Private video')
    .map((item: any) => {
      const videoId = item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId
      const thumbs = item.snippet?.thumbnails ?? {}
      return {
        platform: 'youtube' as const,
        external_id: videoId,
        caption: item.snippet?.title ?? '',
        media_type: 'video' as const,
        thumbnail_url: (thumbs.maxres ?? thumbs.high ?? thumbs.medium ?? thumbs.default)?.url ?? null,
        permalink: `https://www.youtube.com/watch?v=${videoId}`,
        published_at: item.contentDetails?.videoPublishedAt ?? item.snippet?.publishedAt,
      }
    })
    .filter((p: ImportedPost) => p.external_id && p.published_at)
}

async function fetchFacebook(account: Account): Promise<ImportedPost[]> {
  if (!metaToken) throw new Error('META_PAGE_TOKEN is not set')
  const pageId = account.external_account_id.trim()
  if (!pageId) throw new Error('No Facebook Page ID saved')

  const fields = 'id,message,created_time,permalink_url,full_picture,attachments{media_type}'
  const data = await getJson(
    `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(fields)}&limit=25&access_token=${metaToken}`,
  )

  return (data.data ?? [])
    .filter((post: any) => post.permalink_url)
    .map((post: any) => {
      const type = String(post.attachments?.data?.[0]?.media_type ?? '').toLowerCase()
      return {
        platform: 'facebook' as const,
        external_id: post.id,
        caption: post.message ?? '',
        media_type: type === 'video' ? 'video' : type === 'album' ? 'carousel' : post.full_picture ? 'image' : 'text',
        thumbnail_url: post.full_picture ?? null,
        permalink: post.permalink_url,
        published_at: post.created_time,
      }
    })
}

async function fetchInstagram(account: Account): Promise<ImportedPost[]> {
  if (!metaToken) throw new Error('META_PAGE_TOKEN is not set')
  const igUserId = account.external_account_id.trim()
  if (!igUserId) throw new Error('No Instagram account ID saved')

  const fields = 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp'
  const data = await getJson(
    `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(igUserId)}/media?fields=${encodeURIComponent(fields)}&limit=25&access_token=${metaToken}`,
  )

  return (data.data ?? []).map((item: any) => {
    const isReel = item.media_product_type === 'REELS'
    const type = item.media_type === 'VIDEO' ? (isReel ? 'reel' : 'video') : item.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : 'image'
    return {
      platform: 'instagram' as const,
      external_id: item.id,
      caption: item.caption ?? '',
      media_type: type,
      thumbnail_url: item.media_type === 'VIDEO' ? item.thumbnail_url ?? null : item.media_url ?? null,
      permalink: item.permalink,
      published_at: item.timestamp,
    }
  })
}

const fetchers: Record<Platform, (a: Account) => Promise<ImportedPost[]>> = {
  youtube: fetchYouTube,
  facebook: fetchFacebook,
  instagram: fetchInstagram,
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const trigger = await authorise(req)
  if (!trigger) return json({ error: 'unauthorised' }, 401)

  const { data: run } = await admin
    .from('social_sync_runs')
    .insert({ trigger })
    .select('id')
    .single()

  const { data: accounts, error } = await admin
    .from('social_accounts')
    .select('platform, external_account_id, enabled')
  if (error) return json({ error: 'accounts_unavailable' }, 500)

  const results: Record<string, { ok: boolean; imported?: number; error?: string }> = {}

  for (const account of (accounts ?? []) as Account[]) {
    if (!account.enabled) {
      await admin.from('social_accounts').update({ status: 'disabled' }).eq('platform', account.platform)
      results[account.platform] = { ok: true, imported: 0 }
      continue
    }

    const now = new Date().toISOString()
    try {
      const posts = await fetchers[account.platform](account)
      if (posts.length > 0) {
        // Only content columns are sent, so pinned/hidden/show_on_home survive re-imports.
        const { error: upsertError } = await admin
          .from('social_posts')
          .upsert(posts, { onConflict: 'platform,external_id' })
        if (upsertError) throw new Error(upsertError.message)
      }
      const { count } = await admin
        .from('social_posts')
        .select('id', { count: 'exact', head: true })
        .eq('platform', account.platform)
      await admin
        .from('social_accounts')
        .update({ status: 'connected', last_sync_at: now, last_success_at: now, last_error: null, imported_count: count ?? 0 })
        .eq('platform', account.platform)
      results[account.platform] = { ok: true, imported: posts.length }
    } catch (err) {
      const message = err instanceof Error ? err.message.slice(0, 500) : 'Unknown error'
      const missingSetup = /not set|No .* saved/.test(message)
      // Existing posts are left untouched so the site keeps showing the last good feed.
      await admin
        .from('social_accounts')
        .update({ status: missingSetup ? 'setup_required' : 'error', last_sync_at: now, last_error: message })
        .eq('platform', account.platform)
      results[account.platform] = { ok: false, error: message }
    }
  }

  const values = Object.values(results)
  const status = values.every((r) => r.ok) ? 'success' : values.some((r) => r.ok) ? 'partial' : 'failed'
  if (run) {
    await admin
      .from('social_sync_runs')
      .update({ status, finished_at: new Date().toISOString(), results })
      .eq('id', run.id)
  }

  return json({ status, results })
})
