import { createElement, createGridSection } from './content'
import { ELEMENT_TYPES } from './definitions'

const el = (type, layout, props = {}, style = {}) =>
  createElement(type, { props: { ...ELEMENT_TYPES[type].props(), ...props }, layout, style })

const text = (html, layout, style) => el('richtext', layout, { html }, style)

const block = (type) => () => createGridSection({ elements: [el(type, { x: 0, y: 0, w: 24, h: 20 })] })

export const SECTION_TEMPLATES = [
  {
    key: 'blank',
    group: 'Layouts',
    label: 'Blank section',
    description: 'An empty canvas. Drag anything into it.',
    icon: 'icon-[lucide--square-dashed]',
    build: () => createGridSection({ minHeight: 320 }),
  },
  {
    key: 'hero',
    group: 'Layouts',
    label: 'Hero',
    description: 'Headline, intro and buttons with a picture on the right.',
    icon: 'icon-[lucide--panel-top]',
    build: () =>
      createGridSection({
        style: { bg: 'backdrop', pad: 'l' },
        elements: [
          el('badge', { x: 0, y: 2, w: 5, h: 4 }, { text: 'Web development' }),
          text('<h1>Websites that load fast and bring in leads</h1>', { x: 0, y: 8, w: 13, h: 14 }),
          text('<p>Designed, built and looked after by one team, from the first sketch to launch day.</p>', { x: 0, y: 23, w: 11, h: 7 }, { size: 'l' }),
          el('button', { x: 0, y: 32, w: 5, h: 6 }, { label: 'Book a call', href: '#contact' }),
          el('button', { x: 5, y: 32, w: 6, h: 6 }, { label: 'See our work', href: '/portfolio', variant: 'outline' }),
          el('picture', { x: 14, y: 0, w: 10, h: 42 }, {}, { radius: 'l', shadow: 'm' }),
        ],
      }),
  },
  {
    key: 'image-left',
    group: 'Layouts',
    label: 'Image left, text right',
    description: 'Picture on the left half, words on the right.',
    icon: 'icon-[lucide--panel-left]',
    build: () =>
      createGridSection({
        elements: [
          el('picture', { x: 0, y: 0, w: 11, h: 40 }, {}, { radius: 'm' }),
          text('<h2>You see something running in week two</h2>', { x: 13, y: 4, w: 11, h: 10 }),
          text('<p>Not a slide or a prototype: a deployed link you can open on your phone, so feedback is about the real thing.</p>', { x: 13, y: 15, w: 10, h: 10 }),
          el('button', { x: 13, y: 28, w: 6, h: 6 }, { label: 'Talk to us', href: '#contact' }),
        ],
      }),
  },
  {
    key: 'image-right',
    group: 'Layouts',
    label: 'Text left, image right',
    description: 'Words on the left, picture on the right half.',
    icon: 'icon-[lucide--panel-right]',
    build: () =>
      createGridSection({
        elements: [
          text('<h2>Launch is a checklist, not an event</h2>', { x: 0, y: 4, w: 11, h: 10 }),
          text('<p>Domains, monitoring, backups and a written handover. We go live on a Tuesday morning, never a Friday afternoon.</p>', { x: 0, y: 15, w: 10, h: 10 }),
          el('list', { x: 0, y: 27, w: 10, h: 12 }),
          el('picture', { x: 13, y: 0, w: 11, h: 42 }, {}, { radius: 'm' }),
        ],
      }),
  },
  {
    key: 'half',
    group: 'Layouts',
    label: 'Half-width text',
    description: 'Text covers the left 50%; the rest stays open.',
    icon: 'icon-[lucide--columns-2]',
    build: () =>
      createGridSection({
        elements: [
          text('<h2>Short and to the point</h2><p>This block takes half the width. Drag it to the right half, or drop an image into the empty side.</p>', { x: 0, y: 0, w: 12, h: 16 }),
        ],
      }),
  },
  {
    key: 'banner',
    group: 'Layouts',
    label: 'Photo banner with text on top',
    description: 'Full-width photo, a dark layer, and a headline above both.',
    icon: 'icon-[lucide--layers-2]',
    build: () =>
      createGridSection({
        style: { pad: 'none', width: 'full' },
        elements: [
          el('picture', { x: 0, y: 0, w: 24, h: 56 }),
          el('shape', { x: 0, y: 0, w: 24, h: 56 }, {}, { bg: 'black', opacity: 45 }),
          text('<h1>Built for the way your customers browse</h1>', { x: 4, y: 18, w: 16, h: 12 }, { align: 'center', text: 'light' }),
          el('button', { x: 9, y: 34, w: 6, h: 6 }, { label: 'Start a project', href: '#contact', variant: 'light' }, { align: 'center' }),
        ],
      }),
  },
  {
    key: 'three',
    group: 'Layouts',
    label: 'Three columns',
    description: 'Three icon + text columns side by side.',
    icon: 'icon-[lucide--columns-3]',
    build: () =>
      createGridSection({
        elements: [
          ...[
            ['icon-[lucide--gauge]', 'Fast on real phones', 'Measured on mid-range Android, not just the newest phone.'],
            ['icon-[lucide--search]', 'Found on Google', 'Clean markup, sitemaps and structured data from day one.'],
            ['icon-[lucide--shield-check]', 'Secure by default', 'HTTPS, backups and updates handled for you.'],
          ].flatMap(([icon, title, body], i) => {
            const x = [0, 8, 16][i]
            return [
              el('icon', { x, y: 0, w: 2, h: 6 }, { icon }),
              text(`<h3>${title}</h3><p>${body}</p>`, { x, y: 7, w: 7, h: 12 }),
            ]
          }),
        ],
      }),
  },
  {
    key: 'two-images',
    group: 'Layouts',
    label: 'Two images',
    description: 'Two pictures side by side.',
    icon: 'icon-[lucide--gallery-horizontal]',
    build: () =>
      createGridSection({
        elements: [el('picture', { x: 0, y: 0, w: 12, h: 36 }, {}, { radius: 'm' }), el('picture', { x: 12, y: 0, w: 12, h: 36 }, {}, { radius: 'm' })],
      }),
  },
  {
    key: 'cta',
    group: 'Layouts',
    label: 'Call to action',
    description: 'Dark band with a centred headline and button.',
    icon: 'icon-[lucide--megaphone]',
    build: () =>
      createGridSection({
        style: { bg: 'dark' },
        elements: [
          text('<h2>Ready to start?</h2>', { x: 4, y: 0, w: 16, h: 7 }, { align: 'center' }),
          text('<p>Tell us what you are building and we will reply within a working day.</p>', { x: 5, y: 8, w: 14, h: 6 }, { align: 'center' }),
          el('button', { x: 8, y: 16, w: 8, h: 6 }, { label: 'Book a call', href: '#contact', variant: 'light' }, { align: 'center' }),
        ],
      }),
  },
  {
    key: 'contact',
    group: 'Layouts',
    label: 'Contact',
    description: 'Text and map on the left, a working form on the right.',
    icon: 'icon-[lucide--mail]',
    build: () =>
      createGridSection({
        elements: [
          text('<h2>Get in touch</h2><p>We reply within a working day.</p>', { x: 0, y: 0, w: 10, h: 12 }),
          el('map', { x: 0, y: 14, w: 11, h: 30 }, {}, { radius: 'm' }),
          el('form', { x: 13, y: 0, w: 11, h: 44 }),
        ],
      }),
  },
  { key: 'cards', group: 'Blocks', label: 'Card grid', description: 'Icon cards with a title and short text.', icon: 'icon-[lucide--layout-grid]', build: block('cards') },
  { key: 'features', group: 'Blocks', label: 'Feature list', description: 'Numbered rows with a title and text.', icon: 'icon-[lucide--list-ordered]', build: block('features') },
  { key: 'steps', group: 'Blocks', label: 'Story steps', description: 'Long-form steps with optional pictures.', icon: 'icon-[lucide--milestone]', build: block('steps') },
  { key: 'gallery', group: 'Blocks', label: 'Gallery', description: 'Grid or slider of photos.', icon: 'icon-[lucide--images]', build: block('gallery') },
  { key: 'stats', group: 'Blocks', label: 'Figures', description: 'Big numbers with labels.', icon: 'icon-[lucide--chart-no-axes-column]', build: block('stats') },
  { key: 'quote', group: 'Blocks', label: 'Quote', description: 'Pull quote or testimonial.', icon: 'icon-[lucide--quote]', build: block('quote') },
  { key: 'faq', group: 'Blocks', label: 'FAQ', description: 'Questions that open to show the answer.', icon: 'icon-[lucide--circle-help]', build: block('faq') },
  { key: 'video', group: 'Blocks', label: 'Video', description: 'YouTube, Vimeo or MP4.', icon: 'icon-[lucide--circle-play]', build: block('video') },
]

export function defaultPage() {
  return ['hero', 'image-left', 'three', 'cta'].map((key) => SECTION_TEMPLATES.find((t) => t.key === key).build())
}
