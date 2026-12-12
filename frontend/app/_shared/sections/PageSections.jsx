/* eslint-disable @next/next/no-img-element */
import 'react-quill-new/dist/quill.snow.css'
import ServiceHeroBackdrop from '../service-templates/ServiceHeroBackdrop'
import { ELEMENT_TYPES } from './definitions'
import { DEFAULT_BOX, DEFAULT_STYLE, gridArea, resolveLayouts } from './content'
import { ALIGN, ANIM, BG, BORDER, BOX_ALIGN, BOX_BG, BOX_PAD, FONT_SIZE, HIDE, PAD, RADIUS, SHADOW, TEXT, VJUSTIFY, WIDTH } from './tokens'

function hiddenClasses(show) {
  return Object.entries(show)
    .filter(([, visible]) => !visible)
    .map(([device]) => HIDE[device])
    .join(' ')
}

// `editor` is only passed by the admin canvas; the live site renders plain markup.
// `wide` lets a page widen the "Wide" content width without changing it site-wide.
export default function PageSections({ sections, editor, wide }) {
  const widths = wide ? { ...WIDTH, wide } : WIDTH
  return (
    <div className="@container">
      {(sections ?? []).map((section, index) => {
        const node = <GridSection key={section.id} section={section} editor={editor} widths={widths} />
        return editor ? editor.wrapSection(section, node, index) : node
      })}
    </div>
  )
}

function GridSection({ section, editor, widths }) {
  const s = { ...DEFAULT_STYLE, ...section.style, show: { ...DEFAULT_STYLE.show, ...section.style?.show } }
  const hasBgImage = s.bg === 'image' && s.bgImage?.url
  const text = s.text === 'auto' && hasBgImage ? TEXT.light : TEXT[s.text]
  const visibility = editor ? (s.show[editor.device] === false ? 'opacity-40' : '') : hiddenClasses(s.show)
  const layouts = resolveLayouts(section)

  return (
    <section
      id={s.anchor || undefined}
      className={`relative isolate ${editor ? '' : 'overflow-hidden'} ${BG[s.bg] ?? ''} ${text ?? ''} ${PAD[s.pad] ?? ''} ${ALIGN[s.align] ?? ''} ${ANIM[s.anim] ?? ''} ${visibility}`}
      style={s.bg === 'custom' ? { backgroundColor: s.bgColor } : undefined}
    >
      {hasBgImage ? (
        <>
          <img src={s.bgImage.url} alt="" aria-hidden="true" className="absolute inset-0 -z-10 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black" style={{ opacity: (s.overlay ?? 0) / 100 }} />
        </>
      ) : null}
      {s.bg === 'backdrop' ? <ServiceHeroBackdrop /> : null}

      <div className={`mx-auto ${widths[s.width] ?? widths.wide} ${s.width === 'full' ? '' : 'px-4 @3xl:px-8 @5xl:px-12'}`}>
        <div
          data-grid={section.id}
          className="relative grid grid-cols-24 auto-rows-[minmax(8px,auto)] content-start"
          style={{ minHeight: section.props?.minHeight || undefined }}
        >
          {editor?.gridExtras?.(section)}
          {(section.elements ?? []).map((el, i) => (
            <ElementBox
              key={el.id}
              el={el}
              z={i + 1}
              areas={{ d: layouts.desktop[el.id], t: layouts.tablet[el.id], m: layouts.mobile[el.id] }}
              editor={editor}
              section={section}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function ElementBox({ el, z, areas, editor, section }) {
  const def = ELEMENT_TYPES[el.type]
  if (!def) return null

  const b = { ...DEFAULT_BOX, ...el.style, show: { ...DEFAULT_BOX.show, ...el.style?.show } }
  const chrome = editor?.elementChrome?.(el, section) ?? {}
  const visibility = editor ? (b.show[editor.device] === false ? 'opacity-30' : '') : hiddenClasses(b.show)
  const textClass = b.text === 'dark' ? 'text-zinc-900' : b.text === 'light' ? 'text-white' : ''

  const style = {
    '--ga-d': gridArea(areas.d),
    '--ga-t': gridArea(areas.t),
    '--ga-m': gridArea(areas.m),
    zIndex: z,
    opacity: b.opacity < 100 ? b.opacity / 100 : undefined,
    backgroundColor: b.bg === 'custom' ? b.bgColor : undefined,
    color: b.text === 'custom' ? b.textColor : undefined,
  }

  const content = chrome.content ?? <def.Render p={el.props ?? {}} editing={!!editor} />

  return (
    <div
      {...chrome.props}
      data-el={el.id}
      className={`relative flex min-w-0 flex-col [grid-area:var(--ga-m)] @3xl:[grid-area:var(--ga-t)] @5xl:[grid-area:var(--ga-d)] ${BOX_BG[b.bg] ?? ''} ${BOX_PAD[b.pad] ?? ''} ${RADIUS[b.radius] ?? ''} ${BORDER[b.border] ?? ''} ${SHADOW[b.shadow] ?? ''} ${BOX_ALIGN[b.align] ?? ''} ${VJUSTIFY[b.valign] ?? ''} ${FONT_SIZE[b.size] ?? ''} ${textClass} ${visibility} ${chrome.className ?? ''}`}
      style={style}
    >
      {def.fill ? <div className="absolute inset-0 overflow-hidden rounded-[inherit]">{content}</div> : content}
      {chrome.overlay}
    </div>
  )
}
