import type { Category, Course, Product, Tutorial } from '@/lib/types'

/*
 * Design-preview content shown only while Supabase is not configured.
 * Every item is flagged isSample and rendered with a "Sample" label.
 * Prices, fees and class dates are deliberately left unset.
 */

export const SAMPLE_CATEGORIES: Category[] = [
  { id: 'sample-cat-hoops', slug: 'hoop-art', name: 'Hoop art', position: 0 },
  { id: 'sample-cat-home', slug: 'home-linen', name: 'Home linen', position: 1 },
  { id: 'sample-cat-wear', slug: 'wearables', name: 'Wearables', position: 2 },
]

const media = (id: string, url: string, alt: string) => ({ id, url, alt })

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'sample-product-leaf',
    slug: 'sample-leaf-hoop',
    name: 'Sample: Island leaf hoop',
    summary: 'Layered greens stitched on cream linen.',
    description:
      'Sample listing for the design preview. Add real pieces, photos, prices and stock from the admin portal.',
    category_id: 'sample-cat-hoops',
    price_mvr: 0,
    stock: 0,
    is_physical: true,
    featured: true,
    status: 'published',
    cover: media('s1', '/images/product-leaf-hoop.png', 'Embroidered leaves in a wooden hoop'),
    images: [
      media('s1', '/images/product-leaf-hoop.png', 'Embroidered leaves in a wooden hoop'),
      media('s2', '/images/coral-hoop.png', 'Close-up of embroidered stitches'),
    ],
    category: SAMPLE_CATEGORIES[0],
    isSample: true,
  },
  {
    id: 'sample-product-cushion',
    slug: 'sample-hibiscus-cushion',
    name: 'Sample: Hibiscus cushion cover',
    summary: 'A free-motion hibiscus on a soft cotton cover.',
    description:
      'Sample listing for the design preview. Add real pieces, photos, prices and stock from the admin portal.',
    category_id: 'sample-cat-home',
    price_mvr: 0,
    stock: 0,
    is_physical: true,
    featured: true,
    status: 'published',
    cover: media('s3', '/images/product-cushion.png', 'Cushion cover with an embroidered hibiscus'),
    images: [
      media('s3', '/images/product-cushion.png', 'Cushion cover with an embroidered hibiscus'),
      media('s4', '/images/hibiscus-hoop.png', 'Close-up of hibiscus stitching'),
    ],
    category: SAMPLE_CATEGORIES[1],
    isSample: true,
  },
  {
    id: 'sample-product-scarf',
    slug: 'sample-border-scarf',
    name: 'Sample: Border-stitched scarf',
    summary: 'A decorative border in straight and zigzag stitches.',
    description:
      'Sample listing for the design preview. Add real pieces, photos, prices and stock from the admin portal.',
    category_id: 'sample-cat-wear',
    price_mvr: 0,
    stock: 0,
    is_physical: true,
    featured: true,
    status: 'published',
    cover: media('s5', '/images/product-scarf.png', 'Scarf with an embroidered border'),
    images: [media('s5', '/images/product-scarf.png', 'Scarf with an embroidered border')],
    category: SAMPLE_CATEGORIES[2],
    isSample: true,
  },
]

export const SAMPLE_COURSES: Course[] = [
  {
    id: 'sample-course-online',
    slug: 'sample-free-motion-foundations',
    title: 'Sample: Free-motion foundations',
    summary: 'Your first leaves, roses and borders on a regular sewing machine.',
    description:
      'Sample course for the design preview. Fees, class dates and seat limits are added by Aamy in the admin portal.',
    level: 'Beginner',
    language: 'Dhivehi & English',
    format: 'online',
    pace: 'scheduled',
    location: 'Live online',
    duration: '',
    materials: 'A regular sewing machine, cotton fabric, an embroidery hoop and threads.',
    syllabus: [
      { title: 'Setting up your machine', detail: 'Dropping the feed dogs, needles, thread and tension.' },
      { title: 'Leaves', detail: 'Guiding fabric with straight stitches.' },
      { title: 'Roses', detail: 'Building petals layer by layer.' },
      { title: 'Borders', detail: 'Combining straight and zigzag stitches.' },
    ],
    fee_mvr: 0,
    seat_limit: null,
    featured: true,
    status: 'published',
    cover: media('s6', '/images/class-teaching.png', 'Learner practising free-motion embroidery'),
    sessions: [],
    isSample: true,
  },
  {
    id: 'sample-course-studio',
    slug: 'sample-studio-workshop',
    title: 'Sample: In-studio hibiscus workshop',
    summary: 'A hands-on class in Malé, stitching a hibiscus hoop together.',
    description:
      'Sample course for the design preview. Fees, class dates and seat limits are added by Aamy in the admin portal.',
    level: 'All levels',
    language: 'Dhivehi',
    format: 'in_person',
    pace: 'scheduled',
    location: 'Malé',
    duration: '',
    materials: 'Machines and materials provided in the studio.',
    syllabus: [
      { title: 'Sketching the hibiscus' },
      { title: 'Filling petals with colour' },
      { title: 'Leaves and finishing' },
    ],
    fee_mvr: 0,
    seat_limit: null,
    featured: true,
    status: 'published',
    cover: media('s7', '/images/hibiscus-hoop.png', 'Hibiscus embroidery in a hoop'),
    sessions: [],
    isSample: true,
  },
]

/** Real lessons from youtube.com/@aamyadam, matching supabase/seed.sql. */
export const SAMPLE_TUTORIALS: Tutorial[] = [
  ['ijOlryk2wss', 'How to Embroider a Rose on a Normal Sewing Machine', 'Roses', true],
  ['TmhWG9ALrBs', 'Stunning Leaf Embroidery Designs: A Step-by-Step Guide', 'Leaves', false],
  ['wB2jB7Vhz_U', 'Border Embroidery with a Regular Sewing Machine', 'Borders', false],
  ['VhCImu6J3A8', 'Hibiscus Embroidery with a Regular Sewing Machine', 'Flowers', false],
  ['yAvVUSMr1Qg', 'Sewing Machine Embroidery for Beginners | Floral Design', 'Beginners', false],
  ['sf15uclpzi8', 'Presser Foot vs No Foot for Machine Embroidery', 'Machine setup', false],
].map(([youtube_id, title, topic, featured], position) => ({
  id: `sample-tutorial-${youtube_id}`,
  youtube_id: youtube_id as string,
  title: title as string,
  topic: topic as string,
  description: '',
  position,
  featured: featured as boolean,
  published: true,
}))
