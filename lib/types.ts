export type PublishStatus = 'draft' | 'published' | 'archived'

export type MediaRef = { id: string; url: string; alt: string }

export type Category = { id: string; slug: string; name: string; position: number }

export type Product = {
  id: string
  slug: string
  name: string
  summary: string
  description: string
  category_id: string | null
  price_mvr: number
  stock: number
  is_physical: boolean
  featured: boolean
  status: PublishStatus
  cover: MediaRef | null
  images: MediaRef[]
  category?: Category | null
  isSample?: boolean
}

export type SyllabusItem = { title: string; detail?: string }

export type CourseSession = {
  id: string
  starts_at: string
  ends_at: string | null
  location: string
  seat_limit: number | null
  notes: string
  status: 'open' | 'closed' | 'cancelled'
  seats_taken?: number
}

export type Course = {
  id: string
  slug: string
  title: string
  summary: string
  description: string
  level: string
  language: string
  format: 'online' | 'in_person'
  pace: 'scheduled' | 'self_paced'
  location: string
  duration: string
  materials: string
  syllabus: SyllabusItem[]
  fee_mvr: number
  seat_limit: number | null
  featured: boolean
  status: PublishStatus
  cover: MediaRef | null
  sessions: CourseSession[]
  isSample?: boolean
}

export type Tutorial = {
  id: string
  title: string
  youtube_id: string
  description: string
  topic: string
  position: number
  featured: boolean
  published: boolean
}

export type SocialPlatform = 'facebook' | 'instagram' | 'youtube'

export type SocialPost = {
  id: string
  platform: SocialPlatform
  external_id: string
  caption: string
  media_type: string
  thumbnail_url: string | null
  permalink: string
  published_at: string
  pinned: boolean
  hidden: boolean
  show_on_home: boolean
}
