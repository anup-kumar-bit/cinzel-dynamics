/* eslint-disable @next/next/no-img-element */
import { BUTTON, BUTTON_SIZE, GRID_COLS, ICON_SIZE, RATIO, SOCIAL_ICONS } from './tokens'
import ContactFormElement from './ContactFormElement'
import { REL_HINT, REL_OPTIONS, breakableSpaces, hasExternalLink, isExternal, linkAttrs, opensPage, withLinkRel } from './seo'

const H2 = 'font-cinzel text-2xl leading-tight font-extrabold tracking-tight @3xl:text-4xl'
const BODY = 'font-opensans text-base leading-relaxed opacity-75'
const EYEBROW = 'font-opensans text-sm font-semibold opacity-60'

function Img({ image, alt = '', title, priority, className = '', editing, label = 'Choose an image' }) {
  if (image?.url) {
    return (
      <img
        src={image.url}
        alt={alt}
        title={title || undefined}
        className={className}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
      />
    )
  }
  if (!editing) return null
  return (
    <div className={`flex min-h-40 items-center justify-center rounded-lg border-2 border-dashed border-current/20 text-sm opacity-50 ${className}`}>
      <span aria-hidden="true" className="icon-[lucide--image-plus] mr-2 size-5" />
      {label}
    </div>
  )
}

function Button({ button, className = '' }) {
  if (!button?.label) return null
  return (
    <a {...linkAttrs(button.href, button.rel, button.newTab)} className={`${BUTTON[button.variant] ?? BUTTON.solid} ${className}`}>
      {button.label}
    </a>
  )
}

function Rich({ html, rel }) {
  if (!html) return null
  return (
    <div className="ql-snow page-rich font-opensans">
      <div className="ql-editor h-auto! overflow-visible! p-0! wrap-anywhere text-inherit! [text-align:inherit]!" dangerouslySetInnerHTML={{ __html: withLinkRel(breakableSpaces(html), rel) }} />
    </div>
  )
}

function Heading({ eyebrow, heading, subheading, center }) {
  if (!eyebrow && !heading && !subheading) return null
  return (
    <div className={`mb-10 ${center ? 'mx-auto text-center' : ''} max-w-3xl`}>
      {eyebrow ? <p className={EYEBROW}>{eyebrow}</p> : null}
      {heading ? <h2 className={`${H2} mt-2`}>{heading}</h2> : null}
      {subheading ? <p className={`${BODY} mt-4`}>{subheading}</p> : null}
    </div>
  )
}

function embedUrl(url = '') {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)
  if (yt) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}` }
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}` }
  if (/^https?:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(url)) return { kind: 'video', src: url }
  return null
}

const button = (label = '', href = '', variant = 'solid') => ({ label, href, variant })

const YES_NO = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
]
const ALT_HINT = 'Describe the image for Google and screen readers. Leave empty only for decoration.'
const ALT_FIELD = { key: 'alt', label: 'Alt text', kind: 'text', hint: ALT_HINT }
const TITLE_FIELD = { key: 'title', label: 'Title (shown on hover)', kind: 'text' }
const LOADING_FIELD = {
  key: 'loading',
  label: 'Loading',
  kind: 'select',
  options: [{ value: 'lazy', label: 'Lazy' }, { value: 'eager', label: 'Priority' }],
  hint: 'Priority for the main image near the top of the page; lazy for the rest.',
}
const LINK_FIELDS = [
  { key: 'rel', label: 'Link type for search engines', kind: 'select', options: REL_OPTIONS, hint: REL_HINT, showIf: (p) => isExternal(p.href) },
  { key: 'newTab', label: 'Open in a new tab', kind: 'select', options: YES_NO, showIf: (p) => opensPage(p.href) },
]

const COLS_OPTIONS = [
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
]

const HEADING_FIELDS = [
  { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
  { key: 'heading', label: 'Heading', kind: 'text' },
  { key: 'subheading', label: 'Subheading', kind: 'textarea' },
]

export const ELEMENT_TYPES = {
  hero: {
    label: 'Hero',
    group: 'Intro',
    icon: 'icon-[lucide--panel-top]',
    description: 'Big heading, intro and buttons, with an optional picture.',
    props: () => ({
      eyebrow: 'Web development',
      heading: 'Websites that load fast and bring in leads',
      subheading: 'Designed, built and looked after by one team, from the first sketch to the day you stop needing us.',
      image: null,
      imageAlt: '',
      button: button('Book a call', '#contact'),
      button2: button('See our work', '/portfolio', 'outline'),
    }),
    fields: [
      ...HEADING_FIELDS,
      { key: 'image', label: 'Side picture', kind: 'image' },
      { key: 'imageAlt', label: 'Picture alt text', kind: 'text', hint: ALT_HINT },
      { key: 'button', label: 'Main button', kind: 'button' },
      { key: 'button2', label: 'Second button', kind: 'button' },
    ],
    Render({ p, editing }) {
      const hasImage = p.image?.url || editing
      return (
        <div className={`grid items-center gap-10 ${hasImage ? '@3xl:grid-cols-2' : ''}`}>
          <div>
            {p.eyebrow ? <p className={EYEBROW}>{p.eyebrow}</p> : null}
            <h1 className="font-cinzel mt-3 text-3xl leading-tight font-extrabold tracking-tight @3xl:text-5xl">{p.heading}</h1>
            {p.subheading ? <p className="font-opensans mt-5 max-w-2xl text-lg leading-relaxed opacity-75">{p.subheading}</p> : null}
            {p.button?.label || p.button2?.label ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button button={p.button} />
                <Button button={p.button2} />
              </div>
            ) : null}
          </div>
          <Img image={p.image} alt={p.imageAlt} priority editing={editing} label="Optional side picture" className="w-full rounded-xl object-cover" />
        </div>
      )
    },
  },

  richtext: {
    label: 'Text',
    group: 'Text',
    icon: 'icon-[lucide--text]',
    description: 'Formatted text: headings, lists, links, colours.',
    props: () => ({
      html: '<h2>Why this matters</h2><p>Write your paragraph here. Select text to make it <strong>bold</strong>, add a link, or turn it into a list.</p>',
    }),
    fields: [
      { key: 'html', label: 'Text', kind: 'richtext' },
      { key: 'links', label: 'Links to other websites', kind: 'select', options: REL_OPTIONS, hint: REL_HINT, showIf: (p) => hasExternalLink(p.html) },
    ],
    Render({ p }) {
      return <Rich html={p.html} rel={p.links} />
    },
  },

  image: {
    label: 'Image + caption',
    group: 'Media',
    icon: 'icon-[lucide--image]',
    description: 'One photo with an optional caption and link.',
    props: () => ({ image: null, alt: '', title: '', caption: '', ratio: 'auto', loading: 'lazy', href: '', rel: 'follow', newTab: 'no' }),
    fields: [
      { key: 'image', label: 'Image', kind: 'image' },
      ALT_FIELD,
      TITLE_FIELD,
      { key: 'caption', label: 'Caption', kind: 'text' },
      { key: 'ratio', label: 'Shape', kind: 'select', options: Object.keys(RATIO).map((v) => ({ value: v, label: v === 'auto' ? 'Original' : v })) },
      LOADING_FIELD,
      { key: 'href', label: 'Link (optional)', kind: 'text' },
      ...LINK_FIELDS,
    ],
    Render({ p, editing }) {
      const img = (
        <Img image={p.image} alt={p.alt} title={p.title} priority={p.loading === 'eager'} editing={editing} className={`w-full rounded-xl object-cover ${RATIO[p.ratio] ?? ''}`} />
      )
      return (
        <figure className="m-0">
          {p.href ? <a {...linkAttrs(p.href, p.rel, p.newTab)}>{img}</a> : img}
          {p.caption ? <figcaption className="font-opensans mt-3 text-sm opacity-60">{p.caption}</figcaption> : null}
        </figure>
      )
    },
  },

  'image-text': {
    label: 'Image + text',
    group: 'Media',
    icon: 'icon-[lucide--panels-left-bottom]',
    description: 'Photo beside a heading, text and button.',
    props: () => ({
      image: null,
      alt: '',
      side: 'left',
      eyebrow: 'How we work',
      heading: 'You see something running in week two',
      html: '<p>Not a slide or a prototype: a deployed link you can open on your phone. It exists so feedback is about the real thing.</p>',
      button: button('Talk to us', '#contact'),
    }),
    fields: [
      { key: 'image', label: 'Image', kind: 'image' },
      ALT_FIELD,
      { key: 'side', label: 'Image side', kind: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'html', label: 'Text', kind: 'richtext' },
      { key: 'button', label: 'Button', kind: 'button' },
    ],
    Render({ p, editing }) {
      return (
        <div className="grid items-center gap-10 @3xl:grid-cols-2">
          <div className={p.side === 'right' ? '@3xl:order-2' : ''}>
            <Img image={p.image} alt={p.alt} editing={editing} className="w-full rounded-xl object-cover" />
          </div>
          <div>
            {p.eyebrow ? <p className={EYEBROW}>{p.eyebrow}</p> : null}
            {p.heading ? <h2 className={`${H2} mt-2 mb-4`}>{p.heading}</h2> : null}
            <Rich html={p.html} />
            {p.button?.label ? <div className="mt-6"><Button button={p.button} /></div> : null}
          </div>
        </div>
      )
    },
  },

  gallery: {
    label: 'Gallery',
    group: 'Media',
    icon: 'icon-[lucide--images]',
    description: 'A grid or sideways slider of photos.',
    props: () => ({ heading: '', layout: 'grid', columns: 3, items: [{ image: null, caption: '' }, { image: null, caption: '' }, { image: null, caption: '' }] }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'layout', label: 'Layout', kind: 'select', options: [{ value: 'grid', label: 'Grid' }, { value: 'slider', label: 'Slider' }] },
      { key: 'columns', label: 'Columns', kind: 'select', options: COLS_OPTIONS },
      { key: 'items', label: 'Photos', kind: 'items', itemLabel: 'Photo', newItem: () => ({ image: null, alt: '', caption: '' }), fields: [
        { key: 'image', label: 'Image', kind: 'image' },
        ALT_FIELD,
        { key: 'caption', label: 'Caption', kind: 'text' },
      ] },
    ],
    Render({ p, editing }) {
      const items = (p.items ?? []).filter((it) => it.image?.url || editing)
      const figure = (it, i, cls) => (
        <figure key={i} className={`m-0 ${cls}`}>
          <Img image={it.image} alt={it.alt || it.caption} editing={editing} className="aspect-4/3 w-full rounded-lg object-cover" />
          {it.caption ? <figcaption className="font-opensans mt-2 text-sm opacity-60">{it.caption}</figcaption> : null}
        </figure>
      )
      return (
        <>
          {p.heading ? <h2 className={`${H2} mb-8`}>{p.heading}</h2> : null}
          {p.layout === 'slider' ? (
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
              {items.map((it, i) => figure(it, i, 'w-4/5 shrink-0 snap-start @3xl:w-2/5'))}
            </div>
          ) : (
            <div className={`grid gap-4 ${GRID_COLS[p.columns] ?? GRID_COLS[3]}`}>{items.map((it, i) => figure(it, i, ''))}</div>
          )}
        </>
      )
    },
  },

  cards: {
    label: 'Card grid',
    group: 'Lists & cards',
    icon: 'icon-[lucide--layout-grid]',
    description: 'Icon cards with a title and short text.',
    props: () => ({
      eyebrow: 'What you get',
      heading: 'Everything a launch needs',
      subheading: '',
      columns: 3,
      items: [
        { icon: 'icon-[lucide--gauge]', title: 'Fast on real phones', body: 'Budgeted and measured on mid-range Android hardware, not only the newest phone in the office.' },
        { icon: 'icon-[lucide--search]', title: 'Found on Google', body: 'Clean markup, sitemaps and structured data from day one.' },
        { icon: 'icon-[lucide--shield-check]', title: 'Secure by default', body: 'HTTPS, backups and updates handled, so nothing gets left to chance.' },
      ],
    }),
    fields: [
      ...HEADING_FIELDS,
      { key: 'columns', label: 'Columns', kind: 'select', options: COLS_OPTIONS },
      { key: 'items', label: 'Cards', kind: 'items', itemLabel: 'Card', newItem: () => ({ icon: 'icon-[lucide--sparkles]', title: 'New card', body: '' }), fields: [
        { key: 'icon', label: 'Icon', kind: 'icon' },
        { key: 'title', label: 'Title', kind: 'text' },
        { key: 'body', label: 'Text', kind: 'textarea' },
      ] },
    ],
    Render({ p }) {
      return (
        <>
          <Heading {...p} />
          <div className={`grid gap-4 ${GRID_COLS[p.columns] ?? GRID_COLS[3]}`}>
            {(p.items ?? []).map((it, i) => (
              <div key={i} className="rounded-xl border border-current/12 p-6 text-left">
                {it.icon ? <span aria-hidden="true" className={`${it.icon} size-6 opacity-80`} /> : null}
                <h3 className="font-opensans mt-4 text-base font-bold">{it.title}</h3>
                <p className="font-opensans mt-2 text-sm leading-relaxed opacity-70">{it.body}</p>
              </div>
            ))}
          </div>
        </>
      )
    },
  },

  features: {
    label: 'Feature list',
    group: 'Lists & cards',
    icon: 'icon-[lucide--list-ordered]',
    description: 'Numbered rows with a title and text.',
    props: () => ({
      heading: 'How the project runs',
      items: [
        { title: 'Schema before endpoints', body: 'We model what your business stores before anyone writes a route.' },
        { title: 'One way in', body: 'Auth, roles and rate limits live in a single layer.' },
        { title: 'Failure is planned for', body: 'Retries, timeouts and queues are built in from the start.' },
      ],
    }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Rows', kind: 'items', itemLabel: 'Row', newItem: () => ({ title: 'New row', body: '' }), fields: [
        { key: 'title', label: 'Title', kind: 'text' },
        { key: 'body', label: 'Text', kind: 'textarea' },
      ] },
    ],
    Render({ p }) {
      return (
        <>
          {p.heading ? <h2 className={`${H2} mb-8`}>{p.heading}</h2> : null}
          <ol className="m-0 flex list-none flex-col border-t border-current/12 p-0 text-left">
            {(p.items ?? []).map((it, i) => (
              <li key={i} className="grid gap-x-6 gap-y-1 border-b border-current/12 py-6 @3xl:grid-cols-[3rem_minmax(0,1fr)]">
                <span className="font-opensans text-sm font-semibold opacity-50">{i + 1}</span>
                <div>
                  <h3 className="font-opensans text-base font-bold">{it.title}</h3>
                  <p className="font-opensans mt-1.5 text-sm leading-relaxed opacity-70">{it.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      )
    },
  },

  steps: {
    label: 'Story steps',
    group: 'Text',
    icon: 'icon-[lucide--milestone]',
    description: 'Long-form steps, each with text and an optional picture.',
    props: () => ({
      heading: 'What happens after you say yes',
      items: [
        { heading: 'We cut scope first', body: 'The first week is spent removing the features that would have made the project late.', image: null },
        { heading: 'A working link in week two', body: 'Ugly and half-finished, but real, so feedback is about the real thing.', image: null },
        { heading: 'Launch is a checklist', body: 'Domains, monitoring, backups and a written handover. Never on a Friday.', image: null },
      ],
    }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Steps', kind: 'items', itemLabel: 'Step', newItem: () => ({ heading: 'New step', body: '', image: null }), fields: [
        { key: 'heading', label: 'Heading', kind: 'text' },
        { key: 'body', label: 'Text', kind: 'textarea' },
        { key: 'image', label: 'Picture', kind: 'image' },
        { ...ALT_FIELD, label: 'Picture alt text' },
      ] },
    ],
    Render({ p }) {
      return (
        <>
          {p.heading ? <h2 className={`${H2} mb-10`}>{p.heading}</h2> : null}
          <div className="flex flex-col gap-12 text-left">
            {(p.items ?? []).map((it, i) => (
              <div key={i} className="grid gap-4 @3xl:grid-cols-[4rem_minmax(0,1fr)]">
                <span className="font-cinzel text-3xl font-extrabold opacity-30">{i + 1}</span>
                <div>
                  <h3 className="font-opensans text-xl font-bold">{it.heading}</h3>
                  <p className={`${BODY} mt-2`}>{it.body}</p>
                  {it.image?.url ? <img src={it.image.url} alt={it.alt ?? ''} loading="lazy" decoding="async" className="mt-5 w-full rounded-xl object-cover" /> : null}
                </div>
              </div>
            ))}
          </div>
        </>
      )
    },
  },

  quote: {
    label: 'Quote',
    group: 'Text',
    icon: 'icon-[lucide--quote]',
    description: 'A pull quote or a client testimonial.',
    props: () => ({ quote: 'Launch is a checklist, not an event.', name: '', role: '', image: null }),
    fields: [
      { key: 'quote', label: 'Quote', kind: 'textarea' },
      { key: 'name', label: 'Name', kind: 'text' },
      { key: 'role', label: 'Role or company', kind: 'text' },
      { key: 'image', label: 'Photo', kind: 'image' },
    ],
    Render({ p }) {
      return (
        <figure className="m-0">
          <blockquote className="font-cinzel m-0 text-2xl leading-snug font-bold @3xl:text-3xl">“{p.quote}”</blockquote>
          {p.name ? (
            <figcaption className="font-opensans mt-6 inline-flex items-center gap-3 text-sm">
              {p.image?.url ? <img src={p.image.url} alt="" className="size-10 rounded-full object-cover" /> : null}
              <span className="text-left">
                <span className="block font-semibold">{p.name}</span>
                {p.role ? <span className="block opacity-60">{p.role}</span> : null}
              </span>
            </figcaption>
          ) : null}
        </figure>
      )
    },
  },

  faq: {
    label: 'FAQ',
    group: 'Conversion',
    icon: 'icon-[lucide--circle-help]',
    description: 'Questions that open to show the answer.',
    props: () => ({
      heading: 'Common questions',
      items: [
        { q: 'How long does a website take?', a: 'Most sites go live in four to eight weeks, depending on how much content is ready.' },
        { q: 'Do you look after it after launch?', a: 'Yes. Hosting, updates and small changes are covered by a monthly plan.' },
      ],
    }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Questions', kind: 'items', itemLabel: 'Question', newItem: () => ({ q: 'New question', a: '' }), fields: [
        { key: 'q', label: 'Question', kind: 'text' },
        { key: 'a', label: 'Answer', kind: 'textarea' },
      ] },
    ],
    Render({ p }) {
      return (
        <>
          {p.heading ? <h2 className={`${H2} mb-8`}>{p.heading}</h2> : null}
          <div className="border-t border-current/12 text-left">
            {(p.items ?? []).map((it, i) => (
              <details key={i} className="group border-b border-current/12 py-5">
                <summary className="font-opensans flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
                  {it.q}
                  <span aria-hidden="true" className="icon-[lucide--plus] size-4 shrink-0 transition group-open:rotate-45" />
                </summary>
                <p className={`${BODY} mt-3`}>{it.a}</p>
              </details>
            ))}
          </div>
        </>
      )
    },
  },

  video: {
    label: 'Video',
    group: 'Media',
    icon: 'icon-[lucide--circle-play]',
    description: 'YouTube, Vimeo or a direct MP4 link.',
    props: () => ({ url: '', title: '', caption: '' }),
    fields: [
      { key: 'url', label: 'Video link', kind: 'text', hint: 'Paste a YouTube, Vimeo or .mp4 link.' },
      { key: 'title', label: 'Video title', kind: 'text', hint: 'Read by search engines and screen readers.' },
      { key: 'caption', label: 'Caption', kind: 'text' },
    ],
    Render({ p, editing }) {
      const embed = embedUrl(p.url)
      if (!embed && !editing) return null
      return (
        <figure className="m-0">
          <div className="aspect-video overflow-hidden rounded-xl bg-black/80">
            {embed?.kind === 'iframe' ? (
              <iframe src={embed.src} title={p.title || p.caption || 'Video'} className="size-full" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
            ) : embed?.kind === 'video' ? (
              <video src={embed.src} title={p.title || undefined} controls preload="metadata" className="size-full" />
            ) : (
              <div className="flex size-full items-center justify-center text-sm text-white/60">Paste a video link in the panel</div>
            )}
          </div>
          {p.caption ? <figcaption className="font-opensans mt-3 text-sm opacity-60">{p.caption}</figcaption> : null}
        </figure>
      )
    },
  },

  stats: {
    label: 'Figures',
    group: 'Lists & cards',
    icon: 'icon-[lucide--chart-no-axes-column]',
    description: 'A row of big numbers with labels.',
    props: () => ({ items: [{ value: '120+', label: 'Projects shipped' }, { value: '6 wks', label: 'Typical launch' }, { value: '24 h', label: 'Support reply time' }] }),
    fields: [
      { key: 'items', label: 'Figures', kind: 'items', itemLabel: 'Figure', newItem: () => ({ value: '0', label: 'Label' }), fields: [
        { key: 'value', label: 'Number', kind: 'text' },
        { key: 'label', label: 'Label', kind: 'text' },
      ] },
    ],
    Render({ p }) {
      return (
        <dl className="m-0 grid gap-8 @3xl:grid-cols-3">
          {(p.items ?? []).map((it, i) => (
            <div key={i}>
              <dt className="font-cinzel text-4xl font-extrabold @3xl:text-5xl">{it.value}</dt>
              <dd className="font-opensans m-0 mt-2 text-sm opacity-65">{it.label}</dd>
            </div>
          ))}
        </dl>
      )
    },
  },

  cta: {
    label: 'Call to action',
    group: 'Conversion',
    icon: 'icon-[lucide--mouse-pointer-click]',
    description: 'A short pitch with one or two buttons.',
    props: () => ({
      heading: 'Ready to start?',
      body: 'Tell us what you are building and we will reply within a working day.',
      button: button('Book a call', '#contact', 'light'),
      button2: button(),
    }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'body', label: 'Text', kind: 'textarea' },
      { key: 'button', label: 'Main button', kind: 'button' },
      { key: 'button2', label: 'Second button', kind: 'button' },
    ],
    Render({ p }) {
      return (
        <div>
          <h2 className={H2}>{p.heading}</h2>
          {p.body ? <p className={`${BODY} mt-4`}>{p.body}</p> : null}
          <div className="mt-8 flex flex-wrap items-center gap-3 in-[.text-center]:justify-center">
            <Button button={p.button} />
            <Button button={p.button2} />
          </div>
        </div>
      )
    },
  },

  spacer: {
    label: 'Space / line',
    group: 'Layout',
    icon: 'icon-[lucide--separator-horizontal]',
    description: 'Empty space, optionally with a line.',
    props: () => ({ line: 'yes' }),
    fields: [{ key: 'line', label: 'Show a line', kind: 'select', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] }],
    Render({ p }) {
      return p.line === 'yes' ? <hr className="m-0 border-current/15" /> : <div className="h-px" />
    },
  },
}

const POSITION = { center: 'object-center', top: 'object-top', bottom: 'object-bottom', left: 'object-left', right: 'object-right' }

function Placeholder({ icon, label }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-2 border-2 border-dashed border-current/20 bg-current/5 text-sm opacity-60">
      <span aria-hidden="true" className={`${icon} size-5`} />
      {label}
    </div>
  )
}

Object.assign(ELEMENT_TYPES, {
  picture: {
    label: 'Image',
    icon: 'icon-[lucide--image]',
    fill: true,
    props: () => ({ image: null, alt: '', title: '', caption: '', fit: 'cover', position: 'center', loading: 'lazy', href: '', rel: 'follow', newTab: 'no' }),
    fields: [
      { key: 'image', label: 'Image', kind: 'image' },
      ALT_FIELD,
      TITLE_FIELD,
      { key: 'caption', label: 'Caption (shown under the image)', kind: 'text' },
      { key: 'fit', label: 'Fit', kind: 'select', options: [{ value: 'cover', label: 'Fill box' }, { value: 'contain', label: 'Whole image' }] },
      { key: 'position', label: 'Focus', kind: 'select', options: Object.keys(POSITION).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) },
      LOADING_FIELD,
      { key: 'href', label: 'Link (optional)', kind: 'text' },
      ...LINK_FIELDS,
    ],
    Render({ p, editing }) {
      if (!p.image?.url) return editing ? <Placeholder icon="icon-[lucide--image-plus]" label="Choose an image" /> : null
      const eager = p.loading === 'eager'
      const img = (
        <img
          src={p.image.url}
          alt={p.alt ?? ''}
          title={p.title || undefined}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          className={`absolute inset-0 size-full ${p.fit === 'contain' ? 'object-contain' : 'object-cover'} ${POSITION[p.position] ?? ''}`}
        />
      )
      const media = p.href ? <a {...linkAttrs(p.href, p.rel, p.newTab)} className="absolute inset-0 block">{img}</a> : img
      if (!p.caption) return media
      return (
        <figure className="absolute inset-0 m-0 flex flex-col">
          <div className="relative min-h-0 flex-1">{media}</div>
          <figcaption className="font-opensans pt-2 text-sm opacity-60">{p.caption}</figcaption>
        </figure>
      )
    },
  },

  button: {
    label: 'Button',
    icon: 'icon-[lucide--mouse-pointer-click]',
    props: () => ({ label: 'Get in touch', href: '#contact', rel: 'follow', newTab: 'no', variant: 'solid', size: 'm', full: 'no' }),
    fields: [
      { key: 'label', label: 'Text', kind: 'text' },
      { key: 'href', label: 'Link', kind: 'text', hint: '#contact opens the contact form; /portfolio, https://…' },
      ...LINK_FIELDS,
      { key: 'variant', label: 'Style', kind: 'select', options: [{ value: 'solid', label: 'Solid' }, { value: 'light', label: 'Light' }, { value: 'outline', label: 'Outline' }, { value: 'link', label: 'Link' }] },
      { key: 'size', label: 'Size', kind: 'select', options: [{ value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }] },
      { key: 'full', label: 'Fill the box width', kind: 'select', options: [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }] },
    ],
    Render({ p, editing }) {
      if (!p.label && !editing) return null
      return (
        <div>
          <a {...linkAttrs(p.href, p.rel, p.newTab)} className={`${BUTTON[p.variant] ?? BUTTON.solid} ${BUTTON_SIZE[p.size] ?? ''} ${p.full === 'yes' ? 'w-full' : ''}`}>
            {p.label || 'Button'}
          </a>
        </div>
      )
    },
  },

  link: {
    label: 'Link',
    icon: 'icon-[lucide--link]',
    props: () => ({ text: 'See our work', href: '/portfolio', rel: 'follow', newTab: 'no', icon: '', arrow: 'yes', underline: 'hover' }),
    fields: [
      { key: 'text', label: 'Text', kind: 'text' },
      { key: 'href', label: 'Link to', kind: 'text', hint: '/portfolio, #contact, https://…, mailto:name@site.com or tel:+91…' },
      ...LINK_FIELDS,
      { key: 'icon', label: 'Icon before the text', kind: 'icon', optional: true },
      { key: 'arrow', label: 'Arrow after the text', kind: 'select', options: YES_NO },
      { key: 'underline', label: 'Underline', kind: 'select', options: [{ value: 'hover', label: 'On hover' }, { value: 'always', label: 'Always' }, { value: 'none', label: 'Never' }] },
    ],
    Render({ p, editing }) {
      if (!p.text && !editing) return null
      const underline = { always: 'underline', none: '', hover: 'group-hover/link:underline' }[p.underline] ?? ''
      return (
        <div>
          <a {...linkAttrs(p.href, p.rel, p.newTab)} className="font-opensans group/link inline-flex max-w-full items-center gap-1.5 font-semibold">
            {p.icon ? <span aria-hidden="true" className={`${p.icon} size-[1.1em] shrink-0 opacity-75`} /> : null}
            <span className={`min-w-0 wrap-anywhere underline-offset-4 ${underline}`}>{p.text || 'Link text'}</span>
            {p.arrow === 'yes' ? <span aria-hidden="true" className="icon-[lucide--arrow-right] size-[1em] shrink-0 transition group-hover/link:translate-x-0.5" /> : null}
          </a>
        </div>
      )
    },
  },

  icon: {
    label: 'Icon',
    icon: 'icon-[lucide--smile]',
    props: () => ({ icon: 'icon-[lucide--sparkles]', size: 'm' }),
    fields: [
      { key: 'icon', label: 'Icon', kind: 'icon' },
      { key: 'size', label: 'Size', kind: 'select', options: [{ value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }, { value: 'xl', label: 'XL' }] },
    ],
    Render({ p }) {
      return (
        <div>
          <span aria-hidden="true" className={`${p.icon} ${ICON_SIZE[p.size] ?? ICON_SIZE.m} inline-block`} />
        </div>
      )
    },
  },

  shape: {
    label: 'Box',
    icon: 'icon-[lucide--square]',
    fill: true,
    props: () => ({}),
    fields: [],
    Render() {
      return null
    },
  },

  line: {
    label: 'Line',
    icon: 'icon-[lucide--minus]',
    fill: true,
    props: () => ({ orientation: 'horizontal', thickness: 1, dash: 'solid' }),
    fields: [
      { key: 'orientation', label: 'Direction', kind: 'select', options: [{ value: 'horizontal', label: 'Across' }, { value: 'vertical', label: 'Down' }] },
      { key: 'thickness', label: 'Thickness', kind: 'select', options: [{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 4, label: '4' }] },
      { key: 'dash', label: 'Style', kind: 'select', options: [{ value: 'solid', label: 'Solid' }, { value: 'dashed', label: 'Dashed' }, { value: 'dotted', label: 'Dotted' }] },
    ],
    Render({ p }) {
      const border = `${p.thickness ?? 1}px ${p.dash ?? 'solid'} currentColor`
      return (
        <div className="absolute inset-0 flex items-center justify-center opacity-40">
          {p.orientation === 'vertical' ? <div className="h-full" style={{ borderLeft: border }} /> : <div className="w-full" style={{ borderTop: border }} />}
        </div>
      )
    },
  },

  badge: {
    label: 'Badge',
    icon: 'icon-[lucide--badge]',
    props: () => ({ text: 'New' }),
    fields: [{ key: 'text', label: 'Text', kind: 'text' }],
    Render({ p }) {
      return (
        <div>
          <span className="font-opensans inline-block rounded-full border border-current/25 px-3 py-1 text-xs font-semibold">{p.text}</span>
        </div>
      )
    },
  },

  list: {
    label: 'Checklist',
    icon: 'icon-[lucide--list-checks]',
    props: () => ({ icon: 'icon-[lucide--check]', items: [{ text: 'Fixed price, agreed up front' }, { text: 'Weekly demos you can click' }, { text: 'Handover docs included' }] }),
    fields: [
      { key: 'icon', label: 'Bullet icon', kind: 'icon' },
      { key: 'items', label: 'Points', kind: 'items', itemLabel: 'Point', newItem: () => ({ text: 'New point' }), fields: [{ key: 'text', label: 'Text', kind: 'text' }] },
    ],
    Render({ p }) {
      return (
        <ul className="font-opensans m-0 flex list-none flex-col gap-3 p-0 text-left">
          {(p.items ?? []).map((it, i) => (
            <li key={i} className="flex items-start gap-3">
              <span aria-hidden="true" className={`${p.icon} mt-1 size-4 shrink-0 opacity-80`} />
              <span className="opacity-85">{it.text}</span>
            </li>
          ))}
        </ul>
      )
    },
  },

  map: {
    label: 'Map',
    icon: 'icon-[lucide--map-pin]',
    fill: true,
    props: () => ({ address: 'Connaught Place, New Delhi', zoom: 14 }),
    fields: [
      { key: 'address', label: 'Address or place', kind: 'text' },
      { key: 'zoom', label: 'Zoom', kind: 'select', options: [{ value: 11, label: 'City' }, { value: 14, label: 'Area' }, { value: 17, label: 'Street' }] },
    ],
    Render({ p, editing }) {
      if (!p.address) return editing ? <Placeholder icon="icon-[lucide--map-pin]" label="Type an address" /> : null
      return (
        <iframe
          title={`Map of ${p.address}`}
          src={`https://maps.google.com/maps?q=${encodeURIComponent(p.address)}&z=${Number(p.zoom) || 14}&output=embed`}
          loading="lazy"
          className="absolute inset-0 size-full border-0"
        />
      )
    },
  },

  socials: {
    label: 'Social links',
    icon: 'icon-[lucide--share-2]',
    props: () => ({ size: 'm', items: [{ network: 'linkedin', href: '' }, { network: 'instagram', href: '' }, { network: 'x', href: '' }] }),
    fields: [
      { key: 'size', label: 'Size', kind: 'select', options: [{ value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }] },
      {
        key: 'items',
        label: 'Links',
        kind: 'items',
        itemLabel: 'Link',
        newItem: () => ({ network: 'github', href: '' }),
        fields: [
          { key: 'network', label: 'Network', kind: 'select', options: Object.keys(SOCIAL_ICONS).map((n) => ({ value: n, label: n === 'x' ? 'X' : n[0].toUpperCase() + n.slice(1) })) },
          { key: 'href', label: 'Profile link', kind: 'text' },
        ],
      },
    ],
    Render({ p }) {
      const size = { s: 'size-4', m: 'size-6', l: 'size-8' }[p.size] ?? 'size-6'
      return (
        <div>
          <div className="inline-flex flex-wrap gap-4">
            {(p.items ?? []).map((it, i) => (
              <a key={i} href={it.href || '#'} aria-label={it.network} target="_blank" rel="noopener me" className="opacity-80 transition hover:opacity-100">
                <span aria-hidden="true" className={`${SOCIAL_ICONS[it.network] ?? SOCIAL_ICONS.github} ${size} block`} />
              </a>
            ))}
          </div>
        </div>
      )
    },
  },

  form: {
    label: 'Contact form',
    icon: 'icon-[lucide--text-cursor-input]',
    props: () => ({ button: 'Send message', success: 'Thanks! We will reply within a working day.', company: 'yes', phone: 'no' }),
    fields: [
      { key: 'button', label: 'Button text', kind: 'text' },
      { key: 'success', label: 'Message after sending', kind: 'text' },
      { key: 'company', label: 'Ask for company', kind: 'select', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
      { key: 'phone', label: 'Ask for phone', kind: 'select', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
    ],
    Render({ p, editing }) {
      return <ContactFormElement p={p} editing={editing} />
    },
  },
})

const contactLink = (text, href, icon) => ({ ...ELEMENT_TYPES.link.props(), text, href, icon, arrow: 'no' })

// What the "Add" panel offers. Several entries can share one element type.
export const PALETTE = [
  { group: 'Basics', key: 'heading', type: 'richtext', label: 'Heading', icon: 'icon-[lucide--heading]', size: { w: 14, h: 7 }, props: () => ({ html: '<h2>Your heading here</h2>' }) },
  { group: 'Basics', key: 'paragraph', type: 'richtext', label: 'Paragraph', icon: 'icon-[lucide--text]', size: { w: 12, h: 8 }, props: () => ({ html: '<p>Write a short paragraph. Double-click on the page to edit the words in place.</p>' }) },
  { group: 'Basics', key: 'bullets', type: 'richtext', label: 'List', icon: 'icon-[lucide--list]', size: { w: 10, h: 12 }, props: () => ({ html: '<ul><li>First point</li><li>Second point</li><li>Third point</li></ul>' }) },
  { group: 'Basics', key: 'picture', type: 'picture', label: 'Image', icon: 'icon-[lucide--image]', size: { w: 10, h: 32 } },
  { group: 'Basics', key: 'button', type: 'button', label: 'Button', icon: 'icon-[lucide--mouse-pointer-click]', size: { w: 6, h: 6 } },
  { group: 'Basics', key: 'link', type: 'link', label: 'Link', icon: 'icon-[lucide--link]', size: { w: 5, h: 4 } },
  { group: 'Basics', key: 'email', type: 'link', label: 'Email', icon: 'icon-[lucide--mail]', size: { w: 7, h: 4 }, props: () => contactLink('hello@cinzeldynamics.com', 'mailto:hello@cinzeldynamics.com', 'icon-[lucide--mail]') },
  { group: 'Basics', key: 'phone', type: 'link', label: 'Phone', icon: 'icon-[lucide--phone]', size: { w: 6, h: 4 }, props: () => contactLink('+91 00000 00000', 'tel:+910000000000', 'icon-[lucide--phone]') },
  { group: 'Basics', key: 'icon', type: 'icon', label: 'Icon', icon: 'icon-[lucide--smile]', size: { w: 2, h: 6 } },
  { group: 'Basics', key: 'shape', type: 'shape', label: 'Box', icon: 'icon-[lucide--square]', size: { w: 8, h: 24 }, style: { bg: 'muted', radius: 'm' } },
  { group: 'Basics', key: 'line', type: 'line', label: 'Line', icon: 'icon-[lucide--minus]', size: { w: 12, h: 2 } },
  { group: 'Basics', key: 'badge', type: 'badge', label: 'Badge', icon: 'icon-[lucide--badge]', size: { w: 4, h: 4 } },
  { group: 'Media', key: 'video', type: 'video', label: 'Video', icon: 'icon-[lucide--circle-play]', size: { w: 14, h: 10 } },
  { group: 'Media', key: 'gallery', type: 'gallery', label: 'Gallery', icon: 'icon-[lucide--images]', size: { w: 24, h: 20 } },
  { group: 'Media', key: 'image', type: 'image', label: 'Image + caption', icon: 'icon-[lucide--image-play]', size: { w: 12, h: 20 } },
  { group: 'Media', key: 'map', type: 'map', label: 'Map', icon: 'icon-[lucide--map-pin]', size: { w: 12, h: 36 } },
  { group: 'Blocks', key: 'cards', type: 'cards', label: 'Card grid', icon: 'icon-[lucide--layout-grid]', size: { w: 24, h: 30 } },
  { group: 'Blocks', key: 'features', type: 'features', label: 'Feature list', icon: 'icon-[lucide--list-ordered]', size: { w: 14, h: 30 } },
  { group: 'Blocks', key: 'steps', type: 'steps', label: 'Story steps', icon: 'icon-[lucide--milestone]', size: { w: 16, h: 40 } },
  { group: 'Blocks', key: 'list', type: 'list', label: 'Checklist', icon: 'icon-[lucide--list-checks]', size: { w: 10, h: 14 } },
  { group: 'Blocks', key: 'stats', type: 'stats', label: 'Figures', icon: 'icon-[lucide--chart-no-axes-column]', size: { w: 20, h: 12 } },
  { group: 'Blocks', key: 'quote', type: 'quote', label: 'Quote', icon: 'icon-[lucide--quote]', size: { w: 16, h: 14 } },
  { group: 'Blocks', key: 'faq', type: 'faq', label: 'FAQ', icon: 'icon-[lucide--circle-help]', size: { w: 16, h: 24 } },
  { group: 'Blocks', key: 'socials', type: 'socials', label: 'Social links', icon: 'icon-[lucide--share-2]', size: { w: 6, h: 5 } },
  { group: 'Blocks', key: 'form', type: 'form', label: 'Contact form', icon: 'icon-[lucide--text-cursor-input]', size: { w: 10, h: 40 } },
]

export function paletteElement(key) {
  const item = PALETTE.find((p) => p.key === key)
  const def = ELEMENT_TYPES[item.type]
  return {
    type: item.type,
    props: item.props ? item.props() : def.props(),
    style: item.style ?? {},
    size: item.size,
  }
}
