export const COLS = 24
export const ROW = 8
export const DEVICES = ['desktop', 'tablet', 'mobile']

export function newId(prefix = 'e') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export const DEFAULT_STYLE = {
  bg: 'none',
  bgColor: '#f4f4f5',
  bgImage: null,
  overlay: 50,
  text: 'auto',
  pad: 'm',
  width: 'wide',
  align: 'left',
  anim: 'none',
  show: { desktop: true, tablet: true, mobile: true },
  anchor: '',
}

export const DEFAULT_BOX = {
  bg: 'none',
  bgColor: '#ffffff',
  pad: 'none',
  radius: 'none',
  border: 'none',
  shadow: 'none',
  opacity: 100,
  align: 'left',
  valign: 'top',
  text: 'auto',
  textColor: '#18181b',
  size: 'base',
  show: { desktop: true, tablet: true, mobile: true },
}

// Element types whose box size is the picture itself, so mobile keeps their shape.
export const FILL_TYPES = new Set(['picture', 'shape', 'map'])

export function gridArea(l) {
  return `${l.y + 1} / ${l.x + 1} / span ${Math.max(1, l.h)} / span ${Math.max(1, l.w)}`
}

export function bottomOf(section, device) {
  const layouts = resolveLayouts(section)[device]
  return Object.values(layouts).reduce((max, l) => Math.max(max, l.y + l.h), 0)
}

function autoStack(elements) {
  const out = {}
  const visible = elements.filter((e) => e.style?.show?.mobile !== false)
  const sorted = [...visible].sort((a, b) => a.layout.desktop.y - b.layout.desktop.y || a.layout.desktop.x - b.layout.desktop.x)
  let y = 0
  for (const el of sorted) {
    const d = el.layout.desktop
    let h
    if (FILL_TYPES.has(el.type)) h = Math.min(70, Math.max(6, Math.round((7.2 * d.h) / Math.max(1, d.w))))
    else if (el.type === 'line') h = Math.max(1, Math.min(d.h, 3))
    else h = Math.max(2, Math.min(d.h, 8))
    out[el.id] = { x: 0, y, w: COLS, h }
    y += h + 2
  }
  for (const el of elements) if (!out[el.id]) out[el.id] = { x: 0, y: 0, w: COLS, h: 1 }
  return out
}

export function resolveLayouts(section) {
  const elements = section.elements ?? []
  const auto = autoStack(elements)
  const desktop = {}
  const tablet = {}
  const mobile = {}
  for (const el of elements) {
    desktop[el.id] = el.layout.desktop
    tablet[el.id] = el.layout.tablet ?? el.layout.desktop
    mobile[el.id] = el.layout.mobile ?? auto[el.id]
  }
  return { desktop, tablet, mobile }
}

export function hasOverrides(section, device) {
  return device !== 'desktop' && (section.elements ?? []).some((e) => e.layout[device])
}

// Before a tablet/mobile edit, pin every element's current position for that
// device so the untouched ones don't jump when one gets an override.
function materialize(section, device) {
  if (device === 'desktop') return section
  const resolved = resolveLayouts(section)[device]
  return {
    ...section,
    elements: section.elements.map((e) => (e.layout[device] ? e : { ...e, layout: { ...e.layout, [device]: resolved[e.id] } })),
  }
}

export function resetDeviceLayout(sections, sectionId, device) {
  return updateSection(sections, sectionId, (s) => ({
    ...s,
    elements: s.elements.map((e) => {
      const layout = { ...e.layout }
      delete layout[device]
      return { ...e, layout }
    }),
  }))
}

// ---------- Sections ----------

export function createGridSection({ elements = [], style = {}, minHeight = 0 } = {}) {
  return { id: newId('s'), type: 'grid', props: { minHeight }, style: { ...DEFAULT_STYLE, ...style }, elements }
}

export function createElement(type, { props, layout, style } = {}) {
  return {
    id: newId('e'),
    type,
    props: props ?? {},
    style: { ...DEFAULT_BOX, ...style },
    layout: { desktop: { x: 0, y: 0, w: 12, h: 6, ...layout } },
  }
}

export function findSection(sections, id) {
  return sections.find((s) => s.id === id) ?? null
}

export function updateSection(sections, id, fn) {
  return sections.map((s) => (s.id === id ? fn(s) : s))
}

export function insertSection(sections, index, section) {
  const next = [...sections]
  next.splice(index ?? next.length, 0, section)
  return next
}

export function removeSection(sections, id) {
  return sections.filter((s) => s.id !== id)
}

export function moveSectionTo(sections, id, toIndex) {
  const from = sections.findIndex((s) => s.id === id)
  if (from < 0) return sections
  const next = [...sections]
  const [moved] = next.splice(from, 1)
  next.splice(from < toIndex ? toIndex - 1 : toIndex, 0, moved)
  return next
}

export function cloneSection(section) {
  const copy = structuredClone(section)
  copy.id = newId('s')
  copy.elements = (copy.elements ?? []).map((e) => ({ ...e, id: newId('e') }))
  return copy
}

export function duplicateSection(sections, id) {
  const index = sections.findIndex((s) => s.id === id)
  if (index < 0) return { sections, id: null }
  const copy = cloneSection(sections[index])
  return { sections: insertSection(sections, index + 1, copy), id: copy.id }
}

// ---------- Elements ----------

export function findElement(sections, elementId) {
  for (const section of sections) {
    const index = (section.elements ?? []).findIndex((e) => e.id === elementId)
    if (index >= 0) return { section, index, element: section.elements[index] }
  }
  return null
}

export function updateElement(sections, elementId, fn) {
  return sections.map((s) =>
    (s.elements ?? []).some((e) => e.id === elementId) ? { ...s, elements: s.elements.map((e) => (e.id === elementId ? fn(e) : e)) } : s,
  )
}

export function removeElement(sections, elementId) {
  return sections.map((s) => ({ ...s, elements: (s.elements ?? []).filter((e) => e.id !== elementId) }))
}

export function setElementLayout(sections, elementId, device, layout) {
  const found = findElement(sections, elementId)
  if (!found) return sections
  return updateSection(sections, found.section.id, (s) => {
    const pinned = materialize(s, device)
    return {
      ...pinned,
      elements: pinned.elements.map((e) => (e.id === elementId ? { ...e, layout: { ...e.layout, [device]: layout } } : e)),
    }
  })
}

// Adds an element at `layout` for the device being edited; other devices get it at the bottom.
export function addElement(sections, sectionId, element, device = 'desktop', layout = null) {
  return updateSection(sections, sectionId, (s) => {
    const section = device === 'desktop' ? s : materialize(s, device)
    const size = element.layout.desktop
    const below = bottomOf(section, device) + (section.elements.length ? 2 : 0)
    const place = layout ?? (device === 'mobile' ? { x: 0, y: below, w: COLS, h: size.h } : { ...size, y: below })
    const el = { ...element, layout: { desktop: device === 'desktop' ? place : { ...size, y: bottomOf(section, 'desktop') + 2 } } }
    for (const d of ['tablet', 'mobile']) {
      if (d === device) el.layout[d] = place
      else if (hasOverrides(section, d)) el.layout[d] = { x: 0, y: bottomOf(section, d) + 2, w: d === 'mobile' ? COLS : size.w, h: size.h }
    }
    return { ...section, elements: [...section.elements, el] }
  })
}

export function moveElementToSection(sections, elementId, toSectionId, device, layout) {
  const found = findElement(sections, elementId)
  if (!found) return sections
  if (found.section.id === toSectionId) return setElementLayout(sections, elementId, device, layout)
  const element = { ...found.element, layout: { desktop: found.element.layout.desktop } }
  return addElement(removeElement(sections, elementId), toSectionId, element, device, layout)
}

export function reorderElement(sections, elementId, toIndex) {
  const found = findElement(sections, elementId)
  if (!found) return sections
  return updateSection(sections, found.section.id, (s) => {
    const next = [...s.elements]
    const [moved] = next.splice(found.index, 1)
    next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, moved)
    return { ...s, elements: next }
  })
}

export function duplicateElement(sections, elementId) {
  const found = findElement(sections, elementId)
  if (!found) return { sections, id: null }
  const copy = structuredClone(found.element)
  copy.id = newId('e')
  for (const d of DEVICES) {
    const l = copy.layout[d]
    if (l) copy.layout[d] = { ...l, x: Math.min(COLS - l.w, l.x + 1), y: l.y + 2 }
  }
  const next = updateSection(sections, found.section.id, (s) => {
    const elements = [...s.elements]
    elements.splice(found.index + 1, 0, copy)
    return { ...s, elements }
  })
  return { sections: next, id: copy.id }
}

// ---------- Older content ----------

const V2_COLUMN_SPANS = {
  '1-1': [[0, 12], [12, 12]],
  '1-2': [[0, 8], [8, 16]],
  '2-1': [[0, 16], [16, 8]],
  '1-1-1': [[0, 8], [8, 8], [16, 8]],
  '1-1-1-1': [[0, 6], [6, 6], [12, 6], [18, 6]],
}

function blockElement(block, layout) {
  return { id: newId('e'), type: block.type, props: block.props ?? {}, style: { ...DEFAULT_BOX }, layout: { desktop: layout } }
}

function fromV2(s) {
  const { pad, width, ...style } = s.style ?? {}
  const sectionStyle = { ...DEFAULT_STYLE, ...style, pad: pad ?? 'm', width: width ?? 'normal' }
  if (s.type !== 'columns') {
    return { id: newId('s'), type: 'grid', props: { minHeight: 0 }, style: sectionStyle, elements: [blockElement(s, { x: 0, y: 0, w: COLS, h: 10 })] }
  }
  const spans = V2_COLUMN_SPANS[s.props?.layout] ?? V2_COLUMN_SPANS['1-1']
  const elements = []
  ;(s.props?.cols ?? []).forEach((col, i) => {
    const [x, w] = spans[i] ?? spans[spans.length - 1]
    let y = 0
    for (const child of col.sections ?? []) {
      elements.push(blockElement(child, { x, y, w: Math.max(1, w - (i < spans.length - 1 ? 1 : 0)), h: 10 }))
      y += 12
    }
  })
  return { id: newId('s'), type: 'grid', props: { minHeight: 0 }, style: sectionStyle, elements }
}

function textSection(html) {
  return createGridSection({
    style: { width: 'normal' },
    elements: [createElement('richtext', { props: { html }, layout: { x: 0, y: 0, w: COLS, h: 10 } })],
  })
}

// Accepts every shape content has had: v3 grid sections, v2 stacked sections,
// old route {body} and old blog [{type: 'paragraph', text}] blocks.
export function toSections(content) {
  const list = Array.isArray(content) ? content : Array.isArray(content?.sections) ? content.sections : null
  if (list) {
    return list.flatMap((item) => {
      if (item?.type === 'grid') return [{ ...item, elements: item.elements ?? [], props: item.props ?? { minHeight: 0 } }]
      if (item?.props) return [fromV2(item)]
      if (['paragraph', 'heading', 'quote'].includes(item?.type) && item.text) return [textSection(item.text)]
      if (item?.type === 'image' && item.image?.url) {
        return [createGridSection({ elements: [createElement('picture', { props: { image: { url: item.image.url }, alt: item.caption ?? '', fit: 'cover' }, layout: { x: 0, y: 0, w: COLS, h: 50 } })] })]
      }
      return []
    })
  }
  if (typeof content?.body === 'string' && content.body && content.body !== '<h1><br></h1>') return [textSection(content.body)]
  return []
}

const NON_TEXT_PROPS = new Set(['href', 'url', 'icon', 'variant', 'fit', 'position', 'ratio', 'side', 'layout', 'size', 'full', 'rel', 'newTab', 'loading', 'links', 'network', 'orientation', 'dash', 'arrow', 'underline'])

export function sectionsText(sections) {
  const parts = []
  for (const s of sections) {
    for (const el of s.elements ?? []) {
      for (const [key, value] of Object.entries(el.props ?? {})) {
        if (typeof value === 'string' && !NON_TEXT_PROPS.has(key)) parts.push(value)
        if (Array.isArray(value)) value.forEach((item) => item && typeof item === 'object' && parts.push(...Object.values(item).filter((v) => typeof v === 'string')))
      }
    }
  }
  return parts.join(' ').replace(/<[^>]*>/g, ' ').replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e) => ENTITIES[e])
}

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }
