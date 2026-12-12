import { createElement, createGridSection, toSections } from './content'

// Pages saved with the retired Feature split / Story / Card grid templates, rebuilt as builder sections.
const esc = (text = '') => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const picture = (image) => (image?.url ? { url: image.url } : null)

function single(id, type, props, h) {
  const element = { ...createElement(type, { props, layout: { x: 0, y: 0, w: 24, h } }), id: `${id}-e` }
  return { ...createGridSection({ elements: [element] }), id }
}

function convert(template, c) {
  const sections = []
  const hero = { eyebrow: c.eyebrow ?? '', heading: c.heading ?? '', subheading: c.subheading ?? '', imageAlt: '', button: { label: '', href: '' }, button2: { label: '', href: '' } }

  if (template === 'feature-split') {
    sections.push(single('lg-hero', 'hero', { ...hero, image: picture(c.heroImage) }, 10))
    if (c.intro) sections.push(single('lg-intro', 'richtext', { html: `<p>${esc(c.intro)}</p>` }, 4))
    if (c.features?.length) sections.push(single('lg-list', 'features', { heading: '', items: c.features.map((f) => ({ title: f.title ?? '', body: f.body ?? '' })) }, 10))
  } else if (template === 'story') {
    sections.push(single('lg-hero', 'hero', { ...hero, image: null }, 10))
    if (c.sections?.length) {
      const items = c.sections.map((s) => ({ heading: s.heading ?? '', body: s.body ?? '', image: picture(s.image), alt: '' }))
      sections.push(single('lg-list', 'steps', { heading: '', items }, 10))
    }
  } else if (template === 'card-grid') {
    const items = (c.cards ?? []).map((card) => ({ icon: card.icon ?? 'icon-[lucide--sparkles]', title: card.title ?? '', body: card.body ?? '' }))
    sections.push(single('lg-cards', 'cards', { eyebrow: c.eyebrow ?? '', heading: c.heading ?? '', subheading: c.subheading ?? '', columns: 3, items }, 10))
  }

  if (c.cta?.label && c.cta?.href) {
    sections.push(single('lg-cta', 'button', { label: c.cta.label, href: c.cta.href, variant: 'solid', size: 'm', full: 'no' }, 6))
  }
  return sections
}

export function routeSections(template, content) {
  if (template === 'custom' || !template) return toSections(content)
  return convert(template, content ?? {})
}
