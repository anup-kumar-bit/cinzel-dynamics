import { sectionsText } from './content'

export const SITE_URL = 'https://cinzeldynamics.com'
export const SITE_NAME = 'Cinzel Dynamics'
const SITE_HOST = new URL(SITE_URL).host
const DEFAULT_SHARE_IMAGE = '/images/apps.png'

export const REL_OPTIONS = [
  { value: 'follow', label: 'Follow' },
  { value: 'nofollow', label: 'Nofollow' },
  { value: 'sponsored', label: 'Sponsored' },
  { value: 'ugc', label: 'UGC' },
]
export const REL_HINT = 'Nofollow: pass no ranking. Sponsored: paid or affiliate. UGC: added by users.'

export function isExternal(href = '') {
  const host = href.match(/^https?:\/\/([^/?#]+)/i)?.[1]
  return !!host && host.toLowerCase().replace(/^www\./, '') !== SITE_HOST
}

// A web page, as opposed to #anchor, mailto: or tel:.
export function opensPage(href = '') {
  return /^(https?:\/\/|\/(?!\/))/i.test(href)
}

export function hasExternalLink(html = '') {
  return [...html.matchAll(/\bhref="([^"]*)"/gi)].some((m) => isExternal(m[1]))
}

// Own pages always stay follow, so rel only applies to other websites.
export function linkAttrs(href, rel, newTab) {
  const tokens = []
  const blank = newTab === 'yes' && opensPage(href)
  if (isExternal(href) && rel && rel !== 'follow') tokens.push(rel)
  if (blank) tokens.push('noopener')
  return { href: href || '#', target: blank ? '_blank' : undefined, rel: tokens.length ? tokens.join(' ') : undefined }
}

// Quill 2 saves every space as &nbsp;, which stops lines breaking between words.
export function breakableSpaces(html = '') {
  return html.replace(/&nbsp;/g, (m, i, s) => (s[i - 1] === '>' && s[i + 6] === '<' ? m : ' '))
}

// Rich text links: external ones get the chosen rel; internal ones stay in the same tab.
export function withLinkRel(html, rel) {
  if (!html || !html.includes('<a')) return html
  return html.replace(/<a\b([^>]*)>/gi, (_, attrs) => {
    const href = attrs.match(/\bhref="([^"]*)"/i)?.[1] ?? ''
    const rest = attrs.replace(/\s+rel="[^"]*"/gi, '')
    if (!isExternal(href)) return `<a${rest.replace(/\s+target="[^"]*"/gi, '')}>`
    const tokens = ['noopener', ...(rel && rel !== 'follow' ? [rel] : [])]
    return `<a${rest} rel="${tokens.join(' ')}">`
  })
}

const IMAGES_OF = {
  picture: (p) => [{ image: p.image, alt: p.alt }],
  image: (p) => [{ image: p.image, alt: p.alt }],
  'image-text': (p) => [{ image: p.image, alt: p.alt }],
  hero: (p) => [{ image: p.image, alt: p.imageAlt }],
  gallery: (p) => (p.items ?? []).map((it) => ({ image: it.image, alt: it.alt || it.caption })),
  steps: (p) => (p.items ?? []).map((it) => ({ image: it.image, alt: it.alt })),
}

export function auditSections(sections = []) {
  let h1 = 0
  const images = []
  for (const section of sections) {
    for (const el of section.elements ?? []) {
      const p = el.props ?? {}
      if (el.type === 'hero' && p.heading) h1 += 1
      if (typeof p.html === 'string') h1 += (p.html.match(/<h1[\s>]/gi) ?? []).length
      for (const img of IMAGES_OF[el.type]?.(p) ?? []) if (img.image?.url) images.push({ elementId: el.id, alt: (img.alt ?? '').trim() })
    }
  }
  return { h1, images, missingAlt: images.filter((i) => !i.alt).length, text: sectionsText(sections) }
}

export function absoluteUrl(url) {
  if (!url) return undefined
  return /^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

// Next.js metadata for a page with admin SEO settings. Nested fields replace the layout's, so they are complete here.
export function pageMetadata({ seo = {}, title, description, path, image, openGraph = {} }) {
  const shareTitle = seo.title || title
  const desc = seo.description || description || undefined
  const url = seo.canonical || path
  const shareImage = seo.ogImage?.url || image || DEFAULT_SHARE_IMAGE
  const index = !seo.noindex
  const follow = !seo.nofollow
  return {
    title: seo.title ? { absolute: seo.title } : title,
    description: desc,
    alternates: { canonical: url },
    robots: {
      index,
      follow,
      googleBot: { index, follow, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', url, title: shareTitle, description: desc, images: [{ url: shareImage }], ...openGraph },
    twitter: { card: 'summary_large_image', title: shareTitle, description: desc, images: [shareImage] },
  }
}

export function jsonLdScript(data) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') }
}
