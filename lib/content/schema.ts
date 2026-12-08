export type ImageValue = { url: string; alt: string; media_id?: string | null }
export type LinkValue = { label: string; href: string }
export type ListItem = Record<string, string>

export type FieldType = 'text' | 'textarea' | 'image' | 'link' | 'toggle' | 'list'

export interface FieldDef {
  key: string
  label: string
  type: FieldType
  help?: string
  itemFields?: { key: string; label: string; type: 'text' | 'textarea' }[]
}

export interface SectionDef {
  key: string
  label: string
  description: string
  fields: FieldDef[]
  defaults: Record<string, unknown>
}

export interface PageDef {
  key: string
  label: string
  path: string | null
  sections: SectionDef[]
}

const img = (url: string, alt: string): ImageValue => ({ url, alt, media_id: null })
const link = (label: string, href: string): LinkValue => ({ label, href })

export const PAGES: PageDef[] = [
  {
    key: 'global',
    label: 'Site settings',
    path: null,
    sections: [
      {
        key: 'brand',
        label: 'Logo',
        description: 'The Aamyadam wordmark in the header and footer.',
        fields: [
          { key: 'logo', label: 'Logo image', type: 'image', help: 'Use the supplied wordmark on its deep teal backing.' },
          { key: 'tagline', label: 'Tagline under the logo', type: 'text' },
        ],
        defaults: {
          logo: img('/images/aamyadam-logo.png', 'Aamyadam'),
          tagline: 'Embroidery studio · Maldives',
        },
      },
      {
        key: 'announcement',
        label: 'Announcement banner',
        description: 'A thin banner above the header. Turn the section off to hide it.',
        fields: [
          { key: 'text', label: 'Message', type: 'text' },
          { key: 'link', label: 'Link', type: 'link' },
        ],
        defaults: {
          text: 'Free tutorials every week on YouTube.',
          link: link('Watch now', '/tutorials'),
        },
      },
      {
        key: 'navigation',
        label: 'Navigation',
        description: 'Header menu links, in order.',
        fields: [
          {
            key: 'items',
            label: 'Menu links',
            type: 'list',
            itemFields: [
              { key: 'label', label: 'Label', type: 'text' },
              { key: 'href', label: 'Link', type: 'text' },
            ],
          },
          { key: 'cta', label: 'Header button', type: 'link' },
        ],
        defaults: {
          items: [
            { label: 'Shop', href: '/shop' },
            { label: 'Courses', href: '/courses' },
            { label: 'Tutorials', href: '/tutorials' },
            { label: 'Studio feed', href: '/feed' },
            { label: 'About', href: '/about' },
            { label: 'Contact', href: '/contact' },
          ],
          cta: link('Explore courses', '/courses'),
        },
      },
      {
        key: 'contact',
        label: 'Contact details',
        description: 'Shown on the Contact page and in the footer.',
        fields: [
          { key: 'whatsapp', label: 'WhatsApp number', type: 'text', help: 'International format, e.g. +960 7xx xxxx' },
          { key: 'email', label: 'Email', type: 'text' },
          { key: 'location', label: 'Studio location', type: 'text' },
          { key: 'hours', label: 'Reply times', type: 'text' },
        ],
        defaults: { whatsapp: '', email: '', location: 'Malé, Maldives', hours: '' },
      },
      {
        key: 'social',
        label: 'Social links',
        description: 'Profile links used in the footer, Tutorials and Studio feed.',
        fields: [
          { key: 'youtube', label: 'YouTube', type: 'text' },
          { key: 'tiktok', label: 'TikTok', type: 'text' },
          { key: 'facebook', label: 'Facebook', type: 'text' },
          { key: 'instagram', label: 'Instagram', type: 'text', help: 'Leave empty until the account is connected.' },
        ],
        defaults: {
          youtube: 'https://www.youtube.com/@aamyadam',
          tiktok: 'https://www.tiktok.com/@aamy_adam',
          facebook: 'https://www.facebook.com/sarangujaree',
          instagram: '',
        },
      },
      {
        key: 'footer',
        label: 'Footer',
        description: 'Footer text and copyright line.',
        fields: [
          { key: 'blurb', label: 'Short description', type: 'textarea' },
          { key: 'copyright', label: 'Copyright line', type: 'text' },
        ],
        defaults: {
          blurb:
            'Free-motion machine embroidery, taught warmly from the Maldives by Amila "Aamy" Adam.',
          copyright: 'Aamyadam Embroidery',
        },
      },
      {
        key: 'payment',
        label: 'Bank transfer & checkout',
        description:
          'Checkout and paid enrolments stay closed until this is switched on with an account name and number.',
        fields: [
          { key: 'enabled', label: 'Accept orders and paid enrolments', type: 'toggle' },
          { key: 'bank_name', label: 'Bank', type: 'text' },
          { key: 'account_name', label: 'Account name', type: 'text' },
          { key: 'account_number', label: 'Account number', type: 'text' },
          { key: 'currency', label: 'Account currency', type: 'text' },
          { key: 'instructions', label: 'Payment instructions', type: 'textarea' },
          { key: 'delivery_fee_mvr', label: 'Delivery fee for physical orders (MVR)', type: 'text', help: 'Numbers only, e.g. 50. Leave empty for free delivery.' },
          { key: 'delivery_note', label: 'Delivery note', type: 'textarea' },
        ],
        defaults: {
          enabled: 'false',
          bank_name: '',
          account_name: '',
          account_number: '',
          currency: 'MVR',
          instructions:
            'Transfer the exact total and use your order reference as the payment remark. Then upload a photo or PDF of your transfer slip.',
          delivery_fee_mvr: '',
          delivery_note: '',
        },
      },
    ],
  },
  {
    key: 'home',
    label: 'Home',
    path: '/',
    sections: [
      {
        key: 'hero',
        label: 'Hero',
        description: 'The opening photo and headline.',
        fields: [
          { key: 'eyebrow', label: 'Small heading', type: 'text' },
          { key: 'heading', label: 'Headline', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'primary', label: 'First button', type: 'link' },
          { key: 'secondary', label: 'Second button', type: 'link' },
          { key: 'caption', label: 'Photo caption', type: 'text' },
        ],
        defaults: {
          eyebrow: 'Aamyadam Embroidery · Maldives',
          heading: 'Learn embroidery on the sewing machine you already own.',
          intro:
            'Free-motion embroidery with a regular sewing machine. Roses, leaves and borders, stitched with straight and zigzag stitches and taught step by step.',
          image: img('/images/hero-machine.png', 'Aamy guiding fabric under the needle of a regular sewing machine'),
          primary: link('Explore courses', '/courses'),
          secondary: link('Shop her work', '/shop'),
          caption: 'No embroidery machine needed.',
        },
      },
      {
        key: 'featured_tutorial',
        label: 'Featured tutorial',
        description: 'Plays the tutorial marked "featured" in Tutorials.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'link', label: 'Link', type: 'link' },
        ],
        defaults: {
          heading: 'Start with a rose',
          intro:
            'Watch a full lesson before you join a class. Everything here is stitched on an ordinary domestic machine.',
          link: link('All free tutorials', '/tutorials'),
        },
      },
      {
        key: 'featured_products',
        label: 'Selected work',
        description: 'Shows products marked "featured".',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'link', label: 'Link', type: 'link' },
        ],
        defaults: {
          heading: 'From the studio',
          intro: 'Embroidered pieces made by hand, one at a time, in the Maldives.',
          link: link('Shop her work', '/shop'),
        },
      },
      {
        key: 'teaching',
        label: 'Teaching banner',
        description: 'Light teal teaching section.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'body', label: 'Text', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'link', label: 'Button', type: 'link' },
        ],
        defaults: {
          heading: 'Live classes that feel like sitting beside her',
          body:
            'Beginner-friendly classes with step-by-step guidance, real-time feedback and plenty of time to practise and ask questions.',
          image: img('/images/class-teaching.png', 'Aamy showing a learner how to guide fabric under the needle'),
          link: link('See courses', '/courses'),
        },
      },
      {
        key: 'meet_aamy',
        label: 'Meet Aamy',
        description: 'Short introduction with a link to About.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Italic introduction', type: 'text' },
          { key: 'body', label: 'Text', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'link', label: 'Link', type: 'link' },
        ],
        defaults: {
          heading: 'Hi, I’m Aamy.',
          intro: 'Embroidery educator, maker and storyteller from the Maldives.',
          body:
            'After 30 years in media telling other people’s stories, I tell mine in thread. I teach free-motion machine embroidery so anyone can try it at home.',
          image: img('/images/hibiscus-hoop.png', 'Hibiscus embroidered in pink and green thread in a wooden hoop'),
          link: link('Read my story', '/about'),
        },
      },
      {
        key: 'latest_social',
        label: 'Latest from Aamy',
        description: 'The three newest posts imported from Facebook, Instagram and YouTube.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'link', label: 'Link', type: 'link' },
        ],
        defaults: {
          heading: 'Latest from Aamy',
          intro: 'New lessons, works in progress and studio moments.',
          link: link('Open the studio feed', '/feed'),
        },
      },
    ],
  },
  {
    key: 'about',
    label: 'About',
    path: '/about',
    sections: [
      {
        key: 'intro',
        label: 'Hi, I’m Aamy',
        description: 'Opening photo and introduction.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'subtitle', label: 'Italic introduction', type: 'textarea' },
          { key: 'portrait', label: 'Portrait (shown in a circle)', type: 'image' },
          { key: 'image', label: 'Photo', type: 'image' },
        ],
        defaults: {
          heading: 'Hi, I’m Aamy.',
          subtitle: 'Embroidery educator, maker and storyteller from the Maldives.',
          portrait: img('/images/aamy-portrait.png', 'Portrait of Aamy smiling, wearing a purple hijab and a blue top with embroidered floral sleeves'),
          image: img('/images/class-teaching.png', 'Aamy teaching machine embroidery in her studio'),
        },
      },
      {
        key: 'story',
        label: 'My story',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'body', label: 'Text', type: 'textarea', help: 'Leave a blank line between paragraphs.' },
          { key: 'image', label: 'Photo', type: 'image' },
        ],
        defaults: {
          heading: 'My story',
          body:
            'I’ve spent 30 years in media, telling people’s stories, and that love for storytelling also lives in my embroidery. Today, I teach free-motion machine embroidery: a creative, accessible way to embroider using an ordinary sewing machine, so anyone can try it at home.\n\nThrough my classes, I hope to help more people in the Maldives and beyond discover the joy, calm and confidence that comes from creating with thread.',
          image: img('/images/hibiscus-hoop.png', 'Close-up of a hibiscus embroidered on cream linen'),
        },
      },
      {
        key: 'teaching',
        label: 'What I teach',
        description: 'Light teal teaching section.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'body', label: 'Text', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'link', label: 'Button', type: 'link' },
        ],
        defaults: {
          heading: 'What I teach',
          body:
            'I teach free-motion machine embroidery using a regular sewing machine; no special embroidery machine needed. My beginner-friendly live classes are warm, practical and supportive, with step-by-step guidance, real-time feedback and plenty of time to practise, ask questions and grow your skills.',
          image: img('/images/coral-hoop.png', 'Coral-inspired embroidery in pink and teal thread'),
          link: link('Explore the courses', '/courses'),
        },
      },
      {
        key: 'legacy',
        label: 'A legacy in every stitch',
        description: 'About Aamy’s mother, Sarangu Shameema Easa.',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'body', label: 'Text', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'caption', label: 'Photo caption', type: 'text' },
        ],
        defaults: {
          heading: 'A legacy in every stitch',
          body:
            'My mother, Sarangu Shameema Easa, is the heart of my embroidery journey. Her creativity, patience and love for handcrafted beauty inspired me from a young age. What I teach today is my way of carrying her legacy forward: keeping the craft alive, while making it easy and welcoming for a new generation of makers.',
          image: img('/images/heritage-portrait.png', 'Archival-style portrait of a woman embroidering'),
          caption: 'Sample image. Replace with a family photograph.',
        },
      },
      {
        key: 'highlights',
        label: 'Highlights & audience',
        description: 'Short highlights and social audience figures. Leave a figure empty to hide it.',
        fields: [
          {
            key: 'items',
            label: 'Highlights',
            type: 'list',
            itemFields: [
              { key: 'title', label: 'Title', type: 'text' },
              { key: 'detail', label: 'Detail', type: 'text' },
            ],
          },
          {
            key: 'audience',
            label: 'Audience figures',
            type: 'list',
            itemFields: [
              { key: 'platform', label: 'Platform', type: 'text' },
              { key: 'figure', label: 'Figure', type: 'text' },
            ],
          },
        ],
        defaults: {
          items: [
            { title: '30 years in media', detail: 'A storyteller first' },
            { title: 'Live classes', detail: 'Warm, practical, beginner-friendly' },
            { title: 'Made in the Maldives', detail: 'Inspired by island colour' },
          ],
          audience: [
            { platform: 'YouTube', figure: '' },
            { platform: 'Facebook', figure: '' },
            { platform: 'TikTok', figure: '' },
          ],
        },
      },
      {
        key: 'closing',
        label: 'Closing button',
        description: '',
        fields: [{ key: 'link', label: 'Button', type: 'link' }],
        defaults: { link: link('Explore the courses', '/courses') },
      },
    ],
  },
  {
    key: 'shop',
    label: 'Shop',
    path: '/shop',
    sections: [
      {
        key: 'header',
        label: 'Page header',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'empty', label: 'Message when nothing is for sale', type: 'text' },
        ],
        defaults: {
          heading: 'Shop her work',
          intro: 'Hoops, linens and wearables embroidered by Aamy. Prices in Maldivian rufiyaa.',
          empty: 'New pieces are on the way. Check back soon.',
        },
      },
    ],
  },
  {
    key: 'courses',
    label: 'Courses',
    path: '/courses',
    sections: [
      {
        key: 'header',
        label: 'Page header',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
          { key: 'empty', label: 'Message when no courses are open', type: 'text' },
        ],
        defaults: {
          heading: 'Courses',
          intro:
            'Online and in-person classes in free-motion machine embroidery. Bring the sewing machine you already have.',
          image: img('/images/class-teaching.png', 'A learner practising free-motion embroidery'),
          empty: 'New classes will be announced here soon.',
        },
      },
    ],
  },
  {
    key: 'tutorials',
    label: 'Tutorials',
    path: '/tutorials',
    sections: [
      {
        key: 'header',
        label: 'Page header',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
        ],
        defaults: {
          heading: 'Free tutorials',
          intro:
            'Embroidered roses, leaves and borders on a regular sewing machine. Start at the top if you are new.',
        },
      },
    ],
  },
  {
    key: 'feed',
    label: 'Studio feed',
    path: '/feed',
    sections: [
      {
        key: 'header',
        label: 'Page header',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
        ],
        defaults: {
          heading: 'Studio feed',
          intro: 'Everything Aamy shares on Facebook, Instagram and YouTube, gathered in one place.',
        },
      },
    ],
  },
  {
    key: 'contact',
    label: 'Contact',
    path: '/contact',
    sections: [
      {
        key: 'header',
        label: 'Page header',
        description: '',
        fields: [
          { key: 'heading', label: 'Heading', type: 'text' },
          { key: 'intro', label: 'Introduction', type: 'textarea' },
          { key: 'image', label: 'Photo', type: 'image' },
        ],
        defaults: {
          heading: 'Say hello',
          intro: 'Questions about a class, a custom piece or a workshop for your group? Send a note.',
          image: img('/images/coral-hoop.png', 'Embroidery hoop with coral design'),
        },
      },
      {
        key: 'form',
        label: 'Enquiry form',
        description: '',
        fields: [
          { key: 'submit_label', label: 'Button label', type: 'text' },
          { key: 'success', label: 'Thank-you message', type: 'textarea' },
        ],
        defaults: {
          submit_label: 'Send enquiry',
          success: 'Thank you. Your message has reached Aamy and she will reply soon.',
        },
      },
    ],
  },
]

export function getPageDef(page: string) {
  return PAGES.find((p) => p.key === page)
}

export function getSectionDef(page: string, section: string) {
  return getPageDef(page)?.sections.find((s) => s.key === section)
}
