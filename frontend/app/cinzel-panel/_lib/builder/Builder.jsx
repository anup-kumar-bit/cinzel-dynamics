'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import PageSections from '@/app/_shared/sections/PageSections'
import { ELEMENT_TYPES, PALETTE, paletteElement } from '@/app/_shared/sections/definitions'
import { breakableSpaces } from '@/app/_shared/sections/seo'
import {
  COLS,
  ROW,
  addElement,
  createElement,
  createGridSection,
  duplicateElement,
  duplicateSection,
  findElement,
  findSection,
  gridArea,
  hasOverrides,
  insertSection,
  moveElementToSection,
  moveSectionTo,
  newId,
  cloneSection,
  removeElement,
  removeSection,
  reorderElement,
  resetDeviceLayout,
  resolveLayouts,
  setElementLayout,
  updateElement,
  updateSection,
} from '@/app/_shared/sections/content'
import { createSavedSection } from '@/lib/cinzelPanel/db'
import ScaledPreview from '../ScaledPreview'
import AddSectionDialog from './AddSectionDialog'
import Dialog from './Dialog'
import { BuilderContext, ElementInspector, SectionInspector, Segmented } from './Inspector'
import MediaLibrary from './MediaLibrary'
import { clamp, gridMetrics, nearestLine, pointCell, toLocal } from './gridMath'

const DEVICE_WIDTH = { desktop: 1280, tablet: 820, mobile: 390 }
const COALESCE_MS = 1000

function stripHtml(html = '') {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function elementLabel(el) {
  const p = el.props ?? {}
  const text = stripHtml(p.html) || p.label || p.text || p.heading || p.quote || p.address || ''
  return text ? text.slice(0, 34) : ELEMENT_TYPES[el.type]?.label ?? el.type
}

function sectionLabel(section, index) {
  const firstText = (section.elements ?? []).map((e) => stripHtml(e.props?.html)).find(Boolean)
  return firstText ? firstText.slice(0, 30) : `Section ${index + 1}`
}

function isTyping(target) {
  return target.closest?.('input, textarea, select, [contenteditable="true"]')
}

const same = (a, b) => a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h

function applyDrag(base, drag, device) {
  if (!drag?.moved) return base
  if (drag.mode === 'move') return moveElementToSection(base, drag.id, drag.toSection, device, drag.layout)
  if (drag.mode === 'resize') return setElementLayout(base, drag.id, device, drag.layout)
  if (drag.mode === 'height') return updateSection(base, drag.id, (s) => ({ ...s, props: { ...s.props, minHeight: drag.minHeight } }))
  return base
}

function InlineText({ html, onDone }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.focus()
  }, [])
  return (
    <div className="ql-snow page-rich font-opensans">
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        className="ql-editor h-auto! cursor-text overflow-visible! p-0! wrap-anywhere text-inherit! [text-align:inherit]! outline-none"
        dangerouslySetInnerHTML={{ __html: breakableSpaces(html) }}
        onBlur={(e) => onDone(e.currentTarget.innerHTML)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.currentTarget.blur()
          }
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}

const HANDLE_CURSOR = { n: 'cursor-ns-resize', s: 'cursor-ns-resize', e: 'cursor-ew-resize', w: 'cursor-ew-resize', ne: 'cursor-nesw-resize', sw: 'cursor-nesw-resize', nw: 'cursor-nwse-resize', se: 'cursor-nwse-resize' }

export default function Builder({ sections, onChange, pagePanel, pageTitle = 'Page settings', notify }) {
  const [sel, setSel] = useState(null)
  const [device, setDevice] = useState('desktop')
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [leftTab, setLeftTab] = useState('add')
  const [addingAt, setAddingAt] = useState(null)
  const [mediaCallback, setMediaCallback] = useState(null)
  const [saving, setSaving] = useState(null)
  const [drag, setDrag] = useState(null)
  const [paletteDrag, setPaletteDrag] = useState(null)
  const [ghost, setGhost] = useState(null)
  const [editingText, setEditingText] = useState(null)
  const [layerDrag, setLayerDrag] = useState(null)
  const [layerDrop, setLayerDrop] = useState(null)
  const [collapsed, setCollapsed] = useState({})
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const canvasRef = useRef(null)
  const lastCommit = useRef({ key: null, at: 0 })
  const clipboard = useRef(null)
  const justDragged = useRef(false)

  const view = useMemo(() => applyDrag(sections, drag, device), [sections, drag, device])

  const selElement = sel?.kind === 'element' ? findElement(view, sel.id) : null
  const selSection = sel?.kind === 'section' ? findSection(view, sel.id) : selElement?.section ?? null

  // ---------- History ----------

  function commit(next, key = null) {
    const now = Date.now()
    const merge = key && lastCommit.current.key === key && now - lastCommit.current.at < COALESCE_MS
    lastCommit.current = { key, at: now }
    if (!merge) setPast((p) => [...p.slice(-80), sections])
    setFuture([])
    onChange(next)
  }

  function undo() {
    if (!past.length) return
    setFuture((f) => [sections, ...f])
    onChange(past[past.length - 1])
    setPast((p) => p.slice(0, -1))
    lastCommit.current = { key: null, at: 0 }
  }

  function redo() {
    if (!future.length) return
    setPast((p) => [...p, sections])
    onChange(future[0])
    setFuture((f) => f.slice(1))
    lastCommit.current = { key: null, at: 0 }
  }

  // ---------- Actions ----------

  function deleteSelected() {
    if (!sel) return
    commit(sel.kind === 'element' ? removeElement(sections, sel.id) : removeSection(sections, sel.id))
    setSel(null)
  }

  function duplicateSelected() {
    if (!sel) return
    const result = sel.kind === 'element' ? duplicateElement(sections, sel.id) : duplicateSection(sections, sel.id)
    if (!result.id) return
    commit(result.sections)
    setSel({ kind: sel.kind, id: result.id })
  }

  function copySelected() {
    if (sel?.kind === 'element' && selElement) clipboard.current = { kind: 'element', data: structuredClone(selElement.element), from: selElement.section.id }
    if (sel?.kind === 'section' && selSection) clipboard.current = { kind: 'section', data: structuredClone(selSection) }
    if (clipboard.current) notify?.('Copied. Ctrl+V to paste')
  }

  function paste() {
    const clip = clipboard.current
    if (!clip) return
    if (clip.kind === 'section') {
      const index = selSection ? sections.findIndex((s) => s.id === selSection.id) + 1 : sections.length
      const copy = cloneSection(clip.data)
      commit(insertSection(sections, index, copy))
      setSel({ kind: 'section', id: copy.id })
      return
    }
    const targetId = selSection?.id ?? clip.from
    if (!findSection(sections, targetId)) return
    const copy = { ...structuredClone(clip.data), id: newId('e') }
    const original = copy.layout[device] ?? copy.layout.desktop
    copy.layout = { desktop: copy.layout.desktop }
    const place = { ...original, x: Math.min(COLS - original.w, original.x + 1), y: original.y + 2 }
    commit(addElement(sections, targetId, copy, device, place))
    setSel({ kind: 'element', id: copy.id })
  }

  function zOrder(id, where) {
    const found = findElement(sections, id)
    if (!found) return
    const last = found.section.elements.length - 1
    const to = { front: last, back: 0, forward: Math.min(last, found.index + 1), backward: Math.max(0, found.index - 1) }[where]
    commit(reorderElement(sections, id, to))
  }

  function toggleShow(kind, id) {
    const update = (item) => ({ ...item, style: { ...item.style, show: { ...{ desktop: true, tablet: true, mobile: true }, ...item.style?.show, [device]: item.style?.show?.[device] === false } } })
    commit(kind === 'section' ? updateSection(sections, id, update) : updateElement(sections, id, update))
  }

  function addFromPalette(key) {
    const item = paletteElement(key)
    const el = createElement(item.type, { props: item.props, style: item.style, layout: { x: 0, y: 0, ...item.size } })
    let base = sections
    let sectionId = selSection?.id ?? sections[sections.length - 1]?.id
    if (!sectionId) {
      const s = createGridSection()
      base = [s]
      sectionId = s.id
    }
    commit(addElement(base, sectionId, el, device))
    setSel({ kind: 'element', id: el.id })
  }

  function insertSectionAt(section) {
    commit(insertSection(sections, addingAt, section))
    setSel({ kind: 'section', id: section.id })
    setAddingAt(null)
  }

  // ---------- Pointer: move, resize, section height ----------

  function gridOf(sectionId) {
    return canvasRef.current?.querySelector(`[data-grid="${sectionId}"]`) ?? null
  }

  function gridUnder(x, y) {
    for (const node of document.elementsFromPoint(x, y)) {
      const g = node.closest?.('[data-grid]')
      if (g && canvasRef.current?.contains(g)) return g
    }
    return null
  }

  function begin(e, next) {
    setDrag({ ...next, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false })
  }

  function startMove(e, el, section) {
    if (e.button !== 0) return
    e.stopPropagation()
    setSel({ kind: 'element', id: el.id })
    const grid = gridOf(section.id)
    if (!grid) return
    const m = gridMetrics(grid)
    const l = resolveLayouts(section)[device][el.id]
    const { col, row } = pointCell(m, e.clientX, e.clientY)
    begin(e, { mode: 'move', id: el.id, fromSection: section.id, toSection: section.id, grab: { col: clamp(col - l.x, 0, l.w - 1), row: clamp(row - l.y, 0, l.h - 1) }, orig: l, layout: l })
  }

  function startResize(e, el, section, dir) {
    if (e.button !== 0) return
    e.stopPropagation()
    const l = resolveLayouts(section)[device][el.id]
    begin(e, { mode: 'resize', dir, id: el.id, sectionId: section.id, orig: l, layout: l })
  }

  function startHeight(e, section) {
    if (e.button !== 0) return
    e.stopPropagation()
    const grid = gridOf(section.id)
    if (!grid) return
    const m = gridMetrics(grid)
    const origPx = section.props?.minHeight || Math.round(m.rect.height / m.ratio)
    begin(e, { mode: 'height', id: section.id, origPx, ratio: m.ratio, minHeight: origPx })
  }

  // Lowest row a moved element may reach without stretching the section; the last section may grow.
  function moveFloor(sectionId) {
    const index = sections.findIndex((s) => s.id === sectionId)
    if (index < 0 || index === sections.length - 1) return null
    const section = sections[index]
    const layouts = resolveLayouts(section)[device]
    let floor = Math.ceil((section.props?.minHeight || 0) / ROW)
    for (const el of section.elements ?? []) if (el.id !== drag.id) floor = Math.max(floor, layouts[el.id].y + layouts[el.id].h)
    if (sectionId === drag.fromSection) floor = Math.max(floor, drag.orig.y + drag.orig.h)
    return floor
  }

  function handlePointerMove(e) {
    if (!drag) return
    if (!drag.moved) {
      if (e.buttons === 0) return setDrag(null)
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) return
      // Captured only once it is a real drag, so a plain click keeps its own target.
      canvasRef.current?.setPointerCapture(drag.pointerId)
    }

    if (drag.mode === 'move') {
      const grid = gridUnder(e.clientX, e.clientY) ?? gridOf(drag.toSection)
      if (!grid) return
      const m = gridMetrics(grid)
      const { col, row } = pointCell(m, e.clientX, e.clientY)
      const { w, h } = drag.orig
      const toSection = grid.dataset.grid
      const layout = { x: clamp(col - drag.grab.col, 0, COLS - w), y: Math.max(0, row - drag.grab.row), w, h }
      const floor = moveFloor(toSection)
      if (floor != null) layout.y = clamp(layout.y, 0, Math.max(0, floor - h))
      if (drag.moved && toSection === drag.toSection && same(layout, drag.layout)) return
      setDrag({ ...drag, moved: true, toSection, layout })
    } else if (drag.mode === 'resize') {
      const grid = gridOf(drag.sectionId)
      if (!grid) return
      const m = gridMetrics(grid)
      const p = toLocal(m, e.clientX, e.clientY)
      let { x, y, w, h } = drag.orig
      const right = x + w
      const bottom = y + h
      if (drag.dir.includes('e')) w = clamp(nearestLine(m.colEdges, p.x, m.colUnit) - x, 1, COLS - x)
      if (drag.dir.includes('w')) {
        const nx = clamp(nearestLine(m.colEdges, p.x, m.colUnit), 0, right - 1)
        w = right - nx
        x = nx
      }
      if (drag.dir.includes('s')) h = Math.max(1, nearestLine(m.rowEdges, p.y, ROW) - y)
      if (drag.dir.includes('n')) {
        const ny = clamp(nearestLine(m.rowEdges, p.y, ROW), 0, bottom - 1)
        h = bottom - ny
        y = ny
      }
      const layout = { x, y, w, h }
      if (drag.moved && same(layout, drag.layout)) return
      setDrag({ ...drag, moved: true, layout })
    } else if (drag.mode === 'height') {
      const minHeight = Math.max(0, Math.round((drag.origPx + (e.clientY - drag.startY) / drag.ratio) / ROW) * ROW)
      if (drag.moved && minHeight === drag.minHeight) return
      setDrag({ ...drag, moved: true, minHeight })
    }
  }

  function handlePointerUp() {
    if (!drag) return
    if (drag.moved) {
      commit(applyDrag(sections, drag, device))
      justDragged.current = true
    }
    setDrag(null)
  }

  // ---------- Palette drag and drop ----------

  function handleDragOver(e) {
    if (!paletteDrag) return
    e.preventDefault()
    const grid = e.target.closest?.('[data-grid]')
    if (!grid) {
      if (ghost) setGhost(null)
      return
    }
    const size = PALETTE.find((p) => p.key === paletteDrag).size
    const w = device === 'mobile' ? COLS : size.w
    const m = gridMetrics(grid)
    const { col, row } = pointCell(m, e.clientX, e.clientY)
    const layout = { x: clamp(col - Math.floor(w / 2), 0, COLS - w), y: Math.max(0, row - 1), w, h: size.h }
    if (ghost && ghost.sectionId === grid.dataset.grid && same(ghost.layout, layout)) return
    setGhost({ sectionId: grid.dataset.grid, layout })
  }

  function handleDrop(e) {
    if (!paletteDrag) return
    e.preventDefault()
    const item = paletteElement(paletteDrag)
    const el = createElement(item.type, { props: item.props, style: item.style, layout: { x: 0, y: 0, ...item.size } })
    let next
    if (ghost) next = addElement(sections, ghost.sectionId, el, device, ghost.layout)
    else {
      const sectionNode = e.target.closest?.('[data-section]')
      if (sectionNode) next = addElement(sections, sectionNode.dataset.section, el, device)
      else {
        const s = createGridSection()
        next = addElement([...sections, s], s.id, el, device)
      }
    }
    commit(next)
    setSel({ kind: 'element', id: el.id })
    setPaletteDrag(null)
    setGhost(null)
  }

  // ---------- Keyboard ----------

  function handleKeyDown(e) {
    if (isTyping(e.target) || e.target.closest?.('[role="dialog"]')) return
    const mod = e.ctrlKey || e.metaKey
    const k = e.key.toLowerCase()
    if (mod && k === 'z') {
      e.preventDefault()
      e.shiftKey ? redo() : undo()
      return
    }
    if (mod && k === 'y') {
      e.preventDefault()
      redo()
      return
    }
    if (mod && k === 'v') {
      e.preventDefault()
      paste()
      return
    }
    if (!sel) return
    if (mod && k === 'd') {
      e.preventDefault()
      duplicateSelected()
    } else if (mod && k === 'c') {
      e.preventDefault()
      copySelected()
    } else if (k === 'delete' || k === 'backspace') {
      e.preventDefault()
      deleteSelected()
    } else if (k === 'escape') {
      setSel(null)
    } else if (sel.kind === 'element' && k.startsWith('arrow') && selElement) {
      e.preventDefault()
      const step = e.shiftKey ? 4 : 1
      const l = resolveLayouts(selElement.section)[device][sel.id]
      const d = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }[k]
      const layout = { ...l, x: clamp(l.x + d[0], 0, COLS - l.w), y: Math.max(0, l.y + d[1]) }
      commit(setElementLayout(sections, sel.id, device, layout), `nudge:${sel.id}`)
    }
  }

  // ---------- Canvas chrome ----------

  function renderCanvas(scale) {
    const inv = 1 / (scale || 1)
    const px = (n) => `${n * inv}px`

    // Drawn as its own grid item above every element, so overlapping layers never hide the handles.
    function selectionFrame(section) {
      if (!selElement || selElement.section.id !== section.id || editingText === sel.id) return null
      if (drag?.id === sel.id && drag.moved) return null
      const el = selElement.element
      const layout = resolveLayouts(section)[device][el.id]
      const toolbarBelow = sections.findIndex((s) => s.id === section.id) <= 0 && layout.y < 5
      const s = 10 * inv
      const strip = 8 * inv
      return (
        <div
          style={{ gridArea: gridArea(layout), zIndex: 1000 }}
          className="pointer-events-none relative outline-2 -outline-offset-1 outline-blue-600"
          onClick={(e) => e.stopPropagation()}
        >
          {[
            ['nw', { left: -s / 2, top: -s / 2, width: s, height: s }],
            ['ne', { right: -s / 2, top: -s / 2, width: s, height: s }],
            ['sw', { left: -s / 2, bottom: -s / 2, width: s, height: s }],
            ['se', { right: -s / 2, bottom: -s / 2, width: s, height: s }],
          ].map(([dir, pos]) => (
            <div
              key={dir}
              data-handle={dir}
              onPointerDown={(e) => startResize(e, el, section, dir)}
              className={`pointer-events-auto absolute rounded-sm border-2 border-blue-600 bg-white ${HANDLE_CURSOR[dir]}`}
              style={{ ...pos, zIndex: 2 }}
            />
          ))}
          {[
            ['n', { left: s, right: s, top: -strip / 2, height: strip }],
            ['s', { left: s, right: s, bottom: -strip / 2, height: strip }],
            ['e', { top: s, bottom: s, right: -strip / 2, width: strip }],
            ['w', { top: s, bottom: s, left: -strip / 2, width: strip }],
          ].map(([dir, pos]) => (
            <div key={dir} data-handle={dir} onPointerDown={(e) => startResize(e, el, section, dir)} className={`pointer-events-auto absolute ${HANDLE_CURSOR[dir]}`} style={{ ...pos, zIndex: 1 }} />
          ))}
          <div
            style={{ zoom: inv, zIndex: 3, ...(toolbarBelow ? { bottom: -36 } : { top: -36 }) }}
            className="pointer-events-auto absolute left-0 flex items-center gap-0.5 rounded-lg bg-blue-600 p-1 whitespace-nowrap text-white shadow-lg"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="px-2 text-[11px] font-semibold">{ELEMENT_TYPES[el.type]?.label}</span>
            {[
              ...(el.type === 'richtext' ? [['Type in place', 'icon-[lucide--type]', () => setEditingText(el.id)]] : []),
              ['Duplicate', 'icon-[lucide--copy]', duplicateSelected],
              ['Bring to front', 'icon-[lucide--bring-to-front]', () => zOrder(el.id, 'front')],
              ['Send to back', 'icon-[lucide--send-to-back]', () => zOrder(el.id, 'back')],
              ['Delete', 'icon-[lucide--trash-2]', deleteSelected],
            ].map(([label, icon, action]) => (
              <button
                key={label}
                type="button"
                title={label}
                aria-label={label}
                onClick={(e) => {
                  e.stopPropagation()
                  action()
                }}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-white/20"
              >
                <span aria-hidden="true" className={`${icon} size-3.5`} />
              </button>
            ))}
          </div>
        </div>
      )
    }

    const editor = {
      device,
      gridExtras(section) {
        const active =
          selSection?.id === section.id || (drag?.mode === 'move' && drag.moved && drag.toSection === section.id) || ghost?.sectionId === section.id
        return (
          <>
            {active ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  zIndex: 0,
                  backgroundImage: 'linear-gradient(to right, rgba(59,130,246,0.16) 1px, transparent 1px)',
                  backgroundSize: `calc(100% / ${COLS}) 100%`,
                  boxShadow: 'inset -1px 0 rgba(59,130,246,0.16)',
                }}
              />
            ) : null}
            {(section.elements ?? []).length === 0 ? (
              <div
                style={{ gridArea: '1 / 1 / span 16 / span 24' }}
                className="pointer-events-none flex items-center justify-center rounded-lg border-2 border-dashed border-blue-400/40 text-blue-600/70"
              >
                <span style={{ fontSize: px(13) }}>Drag elements here from the Add panel</span>
              </div>
            ) : null}
            {ghost?.sectionId === section.id ? (
              <div style={{ gridArea: gridArea(ghost.layout), zIndex: 999 }} className="pointer-events-none rounded-md border-2 border-dashed border-blue-500 bg-blue-500/10" />
            ) : null}
            {selectionFrame(section)}
          </>
        )
      },

      wrapSection(section, node, index) {
        const isSel = sel?.kind === 'section' && sel.id === section.id
        const holdsSel = selElement?.section.id === section.id
        return (
          <div
            key={section.id}
            data-section={section.id}
            onClick={(e) => {
              e.stopPropagation()
              if (justDragged.current) {
                justDragged.current = false
                return
              }
              setSel({ kind: 'section', id: section.id })
            }}
            className={`group/sec relative ${isSel || holdsSel ? 'z-10' : ''} ${
              isSel ? 'outline-2 -outline-offset-2 outline-blue-500' : holdsSel ? 'outline-1 -outline-offset-1 outline-blue-300' : 'hover:outline-1 hover:-outline-offset-1 hover:outline-dashed hover:outline-blue-300'
            }`}
          >
            {node}
            {isSel ? (
              <div style={{ zoom: inv }} className="absolute top-2 right-2 z-40 flex items-center gap-0.5 rounded-lg bg-blue-600 p-1 text-white shadow-lg">
                <span className="px-2 text-[11px] font-semibold">Section</span>
                {[
                  ['Move up', 'icon-[lucide--arrow-up]', () => commit(moveSectionTo(sections, section.id, Math.max(0, index - 1)))],
                  ['Move down', 'icon-[lucide--arrow-down]', () => commit(moveSectionTo(sections, section.id, index + 2))],
                  ['Duplicate', 'icon-[lucide--copy]', duplicateSelected],
                  ['Save for reuse', 'icon-[lucide--bookmark-plus]', () => setSaving({ section, name: sectionLabel(section, index) })],
                  ['Delete', 'icon-[lucide--trash-2]', deleteSelected],
                ].map(([label, icon, action]) => (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={(e) => {
                      e.stopPropagation()
                      action()
                    }}
                    className="flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-white/20"
                  >
                    <span aria-hidden="true" className={`${icon} size-3.5`} />
                  </button>
                ))}
              </div>
            ) : (
              <span style={{ zoom: inv }} className="pointer-events-none absolute top-2 right-2 z-40 hidden rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white group-hover/sec:block">
                Section {index + 1}
              </span>
            )}
            <div className={`absolute inset-x-0 bottom-0 z-40 h-0 ${isSel ? '' : 'hidden group-hover/sec:block'}`}>
              <button
                type="button"
                style={{ zoom: inv }}
                onClick={(e) => {
                  e.stopPropagation()
                  setAddingAt(index + 1)
                }}
                className="absolute bottom-0 left-3 flex translate-y-1/2 cursor-pointer items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white shadow-lg hover:bg-blue-700"
              >
                <span aria-hidden="true" className="icon-[lucide--plus] size-3.5" />
                Section
              </button>
              <div className="absolute inset-x-0 bottom-0 flex justify-center">
                <div
                  role="separator"
                  aria-label="Drag to change the section height"
                  title="Drag to change the section height"
                  onPointerDown={(e) => startHeight(e, section)}
                  onClick={(e) => e.stopPropagation()}
                  style={{ zoom: inv }}
                  className="flex h-4 w-14 translate-y-1/2 cursor-ns-resize items-center justify-center rounded-full bg-blue-600 shadow-lg"
                >
                  <span aria-hidden="true" className="icon-[lucide--grip-horizontal] size-3.5 text-white" />
                </div>
              </div>
            </div>
          </div>
        )
      },

      elementChrome(el, section) {
        const isSel = sel?.kind === 'element' && sel.id === el.id
        const dragging = drag?.id === el.id && drag.moved
        if (editingText === el.id) {
          return {
            className: 'group/el z-900!',
            props: { onClick: (e) => e.stopPropagation() },
            content: (
              <InlineText
                html={el.props?.html ?? ''}
                onDone={(html) => {
                  if (html !== el.props?.html) commit(updateElement(sections, el.id, (x) => ({ ...x, props: { ...x.props, html } })))
                  setEditingText(null)
                }}
              />
            ),
            overlay: <div aria-hidden="true" className="pointer-events-none absolute inset-0 outline-2 -outline-offset-1 outline-blue-600" style={{ zIndex: 2 }} />,
          }
        }
        const layout = dragging ? drag.layout : resolveLayouts(section)[device][el.id]
        return {
          className: `group/el ${dragging ? 'pointer-events-none' : ''}`,
          props: { onClick: (e) => e.stopPropagation() },
          overlay: (
            <>
              <div
                onPointerDown={(e) => startMove(e, el, section)}
                onDoubleClick={() => el.type === 'richtext' && setEditingText(el.id)}
                className={`absolute inset-0 cursor-move ${
                  isSel ? '' : 'group-hover/el:outline-1 group-hover/el:-outline-offset-1 group-hover/el:outline-dashed group-hover/el:outline-blue-400'
                }`}
                style={{ zIndex: 2 }}
              />
              {dragging ? (
                <span style={{ zoom: inv, zIndex: 5, bottom: 4, left: 4 }} className="absolute rounded bg-blue-600 px-1.5 py-0.5 font-mono text-[11px] text-white">
                  {layout.w}/{COLS} wide · {layout.h * ROW}px
                </span>
              ) : null}
            </>
          ),
        }
      },
    }

    return (
      <div className="min-h-112 bg-base-100 text-base-content">
        <PageSections sections={view} editor={editor} />
        <div
          className={`flex items-center justify-center gap-3 border-t border-dashed border-base-300 text-base-content/50 ${paletteDrag ? 'bg-blue-500/5' : ''}`}
          style={{ minHeight: 120 * inv, fontSize: 13 * inv }}
        >
          {paletteDrag ? (
            'Drop here to start a new section'
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setAddingAt(sections.length)
              }}
              className="btn btn-outline btn-sm gap-1.5 rounded-lg border-base-300"
              style={{ zoom: inv }}
            >
              <span aria-hidden="true" className="icon-[lucide--plus] size-3.5" />
              Add a section
            </button>
          )}
        </div>
      </div>
    )
  }

  // ---------- Layers ----------

  function layerOver(e, target) {
    e.preventDefault()
    e.stopPropagation()
    if (!layerDrag) return
    const rect = e.currentTarget.getBoundingClientRect()
    const upper = e.clientY < rect.top + rect.height / 2
    let next = null
    if (layerDrag.kind === 'section' && target.kind === 'section') next = { kind: 'section', index: target.index + (upper ? 0 : 1) }
    if (layerDrag.kind === 'element' && target.kind === 'section') next = { kind: 'element', sectionId: target.id, index: Infinity }
    if (layerDrag.kind === 'element' && target.kind === 'element') next = { kind: 'element', sectionId: target.sectionId, index: target.index + (upper ? 1 : 0) }
    if (next && JSON.stringify(next) !== JSON.stringify(layerDrop)) setLayerDrop(next)
  }

  function layerDropHere(e) {
    e.preventDefault()
    e.stopPropagation()
    if (layerDrag && layerDrop) {
      if (layerDrop.kind === 'section') commit(moveSectionTo(sections, layerDrag.id, layerDrop.index))
      else {
        const found = findElement(sections, layerDrag.id)
        if (found) {
          if (found.section.id === layerDrop.sectionId) {
            const to = layerDrop.index === Infinity ? found.section.elements.length - 1 : layerDrop.index > found.index ? layerDrop.index - 1 : layerDrop.index
            commit(reorderElement(sections, layerDrag.id, to))
          } else {
            const moved = moveElementToSection(sections, layerDrag.id, layerDrop.sectionId, device, null)
            commit(layerDrop.index === Infinity ? moved : reorderElement(moved, layerDrag.id, layerDrop.index))
          }
        }
      }
    }
    setLayerDrag(null)
    setLayerDrop(null)
  }

  const Line = ({ on }) => <div aria-hidden="true" className={`mx-1 h-0.5 rounded-full ${on ? 'bg-blue-500' : 'bg-transparent'}`} />

  function EyeButton({ kind, item }) {
    const hidden = item.style?.show?.[device] === false
    return (
      <button
        type="button"
        onClick={() => toggleShow(kind, item.id)}
        title={hidden ? `Hidden on ${device}. Click to show` : `Hide on ${device}`}
        aria-label={hidden ? `Show on ${device}` : `Hide on ${device}`}
        className={`shrink-0 cursor-pointer p-1 ${hidden ? 'text-base-content/60' : 'text-base-content/25 opacity-0 group-hover/row:opacity-100'}`}
      >
        <span aria-hidden="true" className={`${hidden ? 'icon-[lucide--eye-off]' : 'icon-[lucide--eye]'} size-3.5`} />
      </button>
    )
  }

  function renderLayers() {
    if (!sections.length) return <p className="p-3 text-xs text-base-content/45">No sections yet.</p>
    return (
      <div onDragOver={(e) => e.preventDefault()} onDrop={layerDropHere}>
        {sections.map((section, si) => {
          const open = !collapsed[section.id]
          const elements = section.elements ?? []
          return (
            <div key={section.id}>
              <Line on={layerDrop?.kind === 'section' && layerDrop.index === si} />
              <div
                draggable
                onDragStart={(e) => {
                  e.stopPropagation()
                  setLayerDrag({ kind: 'section', id: section.id })
                }}
                onDragEnd={() => {
                  setLayerDrag(null)
                  setLayerDrop(null)
                }}
                onDragOver={(e) => layerOver(e, { kind: 'section', index: si, id: section.id })}
                onDrop={layerDropHere}
                className={`group/row flex items-center gap-1 rounded-md py-1 pr-1 pl-1 text-xs font-semibold ${
                  sel?.kind === 'section' && sel.id === section.id
                    ? 'bg-blue-500/10 ring-1 ring-blue-500/50'
                    : layerDrop?.kind === 'element' && layerDrop.sectionId === section.id && layerDrop.index === Infinity
                      ? 'bg-blue-500/10'
                      : 'hover:bg-base-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => ({ ...c, [section.id]: open }))}
                  aria-label={open ? 'Collapse' : 'Expand'}
                  className="cursor-pointer p-0.5 text-base-content/40"
                >
                  <span aria-hidden="true" className={`icon-[lucide--chevron-right] size-3.5 transition ${open ? 'rotate-90' : ''}`} />
                </button>
                <button type="button" onClick={() => setSel({ kind: 'section', id: section.id })} className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left">
                  <span aria-hidden="true" className="icon-[lucide--rows-3] size-3.5 shrink-0 text-base-content/45" />
                  <span className="min-w-0 flex-1 truncate">{sectionLabel(section, si)}</span>
                </button>
                <EyeButton kind="section" item={section} />
              </div>
              {open
                ? [...elements.keys()].reverse().map((i) => {
                    const el = elements[i]
                    const def = ELEMENT_TYPES[el.type]
                    const dropHere = layerDrop?.kind === 'element' && layerDrop.sectionId === section.id
                    return (
                      <div key={el.id}>
                        <Line on={dropHere && layerDrop.index === i + 1} />
                        <div
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation()
                            setLayerDrag({ kind: 'element', id: el.id })
                          }}
                          onDragEnd={() => {
                            setLayerDrag(null)
                            setLayerDrop(null)
                          }}
                          onDragOver={(e) => layerOver(e, { kind: 'element', sectionId: section.id, index: i })}
                          onDrop={layerDropHere}
                          className={`group/row flex items-center gap-1 rounded-md py-0.5 pr-1 pl-5 text-[11px] ${
                            sel?.kind === 'element' && sel.id === el.id ? 'bg-blue-500/10 ring-1 ring-blue-500/50' : 'text-base-content/75 hover:bg-base-200'
                          } ${layerDrag?.id === el.id ? 'opacity-40' : ''}`}
                        >
                          <span aria-hidden="true" className="icon-[lucide--grip-vertical] size-3 shrink-0 cursor-grab text-base-content/25" />
                          <button type="button" onClick={() => setSel({ kind: 'element', id: el.id })} className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left">
                            <span aria-hidden="true" className={`${def?.icon ?? 'icon-[lucide--box]'} size-3.5 shrink-0 text-base-content/45`} />
                            <span className="min-w-0 flex-1 truncate">{elementLabel(el)}</span>
                          </button>
                          <EyeButton kind="element" item={el} />
                        </div>
                        {i === 0 ? <Line on={dropHere && layerDrop.index === 0} /> : null}
                      </div>
                    )
                  })
                : null}
            </div>
          )
        })}
        <Line on={layerDrop?.kind === 'section' && layerDrop.index === sections.length} />
      </div>
    )
  }

  function renderAddPanel() {
    const groups = [...new Set(PALETTE.map((p) => p.group))]
    return (
      <div className="flex flex-col gap-3 p-2">
        <button type="button" onClick={() => setAddingAt(selSection ? sections.findIndex((s) => s.id === selSection.id) + 1 : sections.length)} className="btn btn-neutral btn-xs h-7 gap-1.5 rounded-md">
          <span aria-hidden="true" className="icon-[lucide--rows-3] size-3.5" />
          Add a section
        </button>
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-1 text-[10px] font-semibold text-base-content/45">{g}</p>
            <div className="grid grid-cols-3 gap-1">
              {PALETTE.filter((p) => p.group === g).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copy'
                    e.dataTransfer.setData('text/plain', p.key)
                    setPaletteDrag(p.key)
                  }}
                  onDragEnd={() => {
                    setPaletteDrag(null)
                    setGhost(null)
                  }}
                  onClick={() => addFromPalette(p.key)}
                  title={`Drag onto the page, or click to add to the ${selSection ? 'selected' : 'last'} section`}
                  className="flex cursor-grab flex-col items-center gap-0.5 rounded-md border border-base-300 px-0.5 py-1.5 text-center text-[10px] leading-tight font-medium text-base-content/70 transition hover:border-base-content/35 hover:bg-base-200/50 active:cursor-grabbing"
                >
                  <span aria-hidden="true" className={`${p.icon} size-4 text-base-content/60`} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-[10px] leading-snug text-base-content/45">Drag onto the page to place it exactly, or click to add it to the selected section.</p>
      </div>
    )
  }

  // ---------- Inspector ----------

  function renderInspector() {
    if (selElement) {
      const { element, section } = selElement
      const layout = resolveLayouts(section)[device][element.id]
      return (
        <ElementInspector
          key={element.id}
          element={element}
          device={device}
          layout={layout}
          isOverridden={hasOverrides(section, device)}
          onChange={(next, key) => commit(updateElement(sections, element.id, () => next), key)}
          onLayout={(l) => commit(setElementLayout(sections, element.id, device, l), `layout:${element.id}`)}
          actions={{
            front: () => zOrder(element.id, 'front'),
            back: () => zOrder(element.id, 'back'),
            forward: () => zOrder(element.id, 'forward'),
            backward: () => zOrder(element.id, 'backward'),
            resetDevice: () => commit(resetDeviceLayout(sections, section.id, device)),
          }}
        />
      )
    }
    if (selSection) {
      return (
        <SectionInspector
          key={selSection.id}
          section={selSection}
          device={device}
          isOverridden={hasOverrides(selSection, device)}
          onChange={(next, key) => commit(updateSection(sections, selSection.id, () => next), key)}
          onResetDevice={() => commit(resetDeviceLayout(sections, selSection.id, device))}
        />
      )
    }
    return (
      <div className="flex flex-col gap-4 p-3">
        {pagePanel}
        <p className="text-[10px] leading-snug text-base-content/45">Click anything on the page to edit it. Click a section&apos;s empty space to style the whole section.</p>
      </div>
    )
  }

  const toolbarButton =
    'flex size-8 cursor-pointer items-center justify-center rounded-lg border border-base-300 bg-base-100 text-base-content/60 transition hover:text-base-content disabled:cursor-not-allowed disabled:opacity-40'

  const inspectorTitle = selElement ? ELEMENT_TYPES[selElement.element.type]?.label : selSection ? 'Section' : pageTitle

  const columns = leftOpen
    ? rightOpen
      ? 'xl:grid-cols-[12.5rem_minmax(0,1fr)_16.5rem]'
      : 'xl:grid-cols-[12.5rem_minmax(0,1fr)_2.5rem]'
    : rightOpen
      ? 'xl:grid-cols-[2.5rem_minmax(0,1fr)_16.5rem]'
      : 'xl:grid-cols-[2.5rem_minmax(0,1fr)_2.5rem]'
  const panel = 'overflow-hidden rounded-lg border border-base-300 bg-base-100 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-auto'
  const railButton = 'flex size-8 cursor-pointer items-center justify-center rounded-md text-base-content/55 transition hover:bg-base-200 hover:text-base-content'

  return (
    <BuilderContext.Provider value={{ openMedia: (cb) => setMediaCallback(() => cb) }}>
      <div tabIndex={-1} onKeyDown={handleKeyDown} className={`grid gap-3 outline-none ${columns}`}>
        {leftOpen ? (
          <aside className={panel}>
            <div className="sticky top-0 z-10 flex border-b border-base-300 bg-base-100">
              {[
                ['add', 'Add', 'icon-[lucide--plus]'],
                ['layers', 'Layers', 'icon-[lucide--layers]'],
              ].map(([key, label, icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLeftTab(key)}
                  className={`flex flex-1 cursor-pointer items-center justify-center gap-1 py-2 text-[11px] font-semibold transition ${
                    leftTab === key ? 'text-base-content shadow-[inset_0_-2px] shadow-base-content' : 'text-base-content/50 hover:text-base-content'
                  }`}
                >
                  <span aria-hidden="true" className={`${icon} size-3.5`} />
                  {label}
                </button>
              ))}
              <button type="button" onClick={() => setLeftOpen(false)} title="Collapse panel" aria-label="Collapse panel" className="cursor-pointer px-2 text-base-content/40 hover:text-base-content">
                <span aria-hidden="true" className="icon-[lucide--panel-left-close] size-3.5" />
              </button>
            </div>
            {leftTab === 'add' ? renderAddPanel() : <div className="p-1">{renderLayers()}</div>}
            <p className="border-t border-base-300 px-2 py-1.5 text-[10px] leading-snug text-base-content/45">
              Arrows nudge · Ctrl+Z undo · Ctrl+C/V copy, paste · Ctrl+D duplicate · Del removes
            </p>
          </aside>
        ) : (
          <aside className={`flex items-center gap-1 p-1 xl:flex-col ${panel}`}>
            <button type="button" onClick={() => setLeftOpen(true)} title="Expand panel" aria-label="Expand panel" className={railButton}>
              <span aria-hidden="true" className="icon-[lucide--panel-left-open] size-4" />
            </button>
            {[
              ['add', 'Add', 'icon-[lucide--plus]'],
              ['layers', 'Layers', 'icon-[lucide--layers]'],
            ].map(([key, label, icon]) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => {
                  setLeftTab(key)
                  setLeftOpen(true)
                }}
                className={railButton}
              >
                <span aria-hidden="true" className={`${icon} size-4`} />
              </button>
            ))}
          </aside>
        )}

        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <div className="w-56">
              <Segmented
                value={device}
                onChange={(d) => {
                  setDevice(d)
                  setGhost(null)
                  setEditingText(null)
                }}
                options={[
                  { value: 'desktop', label: 'Desktop' },
                  { value: 'tablet', label: 'Tablet' },
                  { value: 'mobile', label: 'Mobile' },
                ]}
              />
            </div>
            {device !== 'desktop' ? (
              <span className="text-[11px] text-base-content/50">Moves and resizes here only change the {device} layout.</span>
            ) : null}
            <span className="flex-1" />
            <button type="button" onClick={undo} disabled={!past.length} title="Undo (Ctrl+Z)" aria-label="Undo" className={toolbarButton}>
              <span aria-hidden="true" className="icon-[lucide--undo-2] size-4" />
            </button>
            <button type="button" onClick={redo} disabled={!future.length} title="Redo (Ctrl+Y)" aria-label="Redo" className={toolbarButton}>
              <span aria-hidden="true" className="icon-[lucide--redo-2] size-4" />
            </button>
          </div>

          <div
            ref={canvasRef}
            onClick={() => {
              if (justDragged.current) {
                justDragged.current = false
                return
              }
              setSel(null)
              setEditingText(null)
            }}
            onClickCapture={(e) => {
              if (e.target.closest?.('a')) e.preventDefault()
            }}
            onPointerDownCapture={() => {
              justDragged.current = false
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => setDrag(null)}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setGhost(null)
            }}
            className={`overflow-hidden rounded-lg border border-base-300 bg-base-200/60 p-2 ${drag ? 'select-none' : ''}`}
          >
            <div className="mx-auto overflow-visible rounded-lg shadow-sm" style={{ maxWidth: DEVICE_WIDTH[device] }}>
              <ScaledPreview width={DEVICE_WIDTH[device]}>{renderCanvas}</ScaledPreview>
            </div>
          </div>
        </div>

        {rightOpen ? (
          <aside className={panel}>
            <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-base-300 bg-base-100 py-1.5 pr-1.5 pl-3">
              <h2 className="min-w-0 flex-1 truncate text-xs font-semibold">{inspectorTitle}</h2>
              {sel ? (
                <>
                  <button type="button" onClick={deleteSelected} title="Delete" aria-label="Delete" className="cursor-pointer p-1 text-base-content/40 hover:text-rose-600">
                    <span aria-hidden="true" className="icon-[lucide--trash-2] size-3.5" />
                  </button>
                  <button type="button" onClick={() => setSel(null)} className="btn btn-ghost btn-xs h-6 min-h-6 rounded-md px-1.5 text-[10px] text-base-content/55">
                    {pageTitle}
                  </button>
                </>
              ) : null}
              <button type="button" onClick={() => setRightOpen(false)} title="Collapse panel" aria-label="Collapse panel" className="cursor-pointer p-1 text-base-content/40 hover:text-base-content">
                <span aria-hidden="true" className="icon-[lucide--panel-right-close] size-3.5" />
              </button>
            </header>
            {renderInspector()}
          </aside>
        ) : (
          <aside className={`flex items-center gap-1 p-1 xl:flex-col ${panel}`}>
            <button type="button" onClick={() => setRightOpen(true)} title={`Expand panel · ${inspectorTitle}`} aria-label="Expand panel" className={railButton}>
              <span aria-hidden="true" className="icon-[lucide--panel-right-open] size-4" />
            </button>
            {sel ? (
              <button type="button" onClick={deleteSelected} title="Delete selected" aria-label="Delete selected" className={`${railButton} hover:text-rose-600`}>
                <span aria-hidden="true" className="icon-[lucide--trash-2] size-4" />
              </button>
            ) : null}
          </aside>
        )}
      </div>

      {addingAt !== null ? <AddSectionDialog onPick={insertSectionAt} onClose={() => setAddingAt(null)} /> : null}

      {mediaCallback ? (
        <MediaLibrary
          onClose={() => setMediaCallback(null)}
          onPick={(image) => {
            mediaCallback(image)
            setMediaCallback(null)
          }}
        />
      ) : null}

      {saving ? (
        <SaveForReuseDialog
          initialName={saving.name}
          onClose={() => setSaving(null)}
          onSave={async (name) => {
            await createSavedSection(name, saving.section)
            setSaving(null)
            notify?.(`Saved “${name}” for reuse`)
          }}
        />
      ) : null}
    </BuilderContext.Provider>
  )
}

function SaveForReuseDialog({ initialName, onSave, onClose }) {
  const [name, setName] = useState(initialName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      await onSave(name.trim())
    } catch (err) {
      setError(err.message || 'Could not save')
      setBusy(false)
    }
  }

  return (
    <Dialog
      title="Save section for reuse"
      onClose={onClose}
      size="max-w-md"
      footer={
        <>
          <span className="flex-1 text-xs text-rose-600">{error}</span>
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm rounded-lg">
            Cancel
          </button>
          <button type="button" disabled={busy || !name.trim()} onClick={submit} className="btn btn-neutral btn-sm rounded-lg px-5">
            Save
          </button>
        </>
      }
    >
      <label className="block p-5">
        <span className="text-xs font-semibold text-base-content/55">Name</span>
        <input
          id="saved-section-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
          }}
          className="input input-bordered mt-1.5 h-10 w-full rounded-lg text-sm"
        />
        <span className="mt-2 block text-xs text-base-content/45">It will appear under “Saved” when you add a section to any page or post.</span>
      </label>
    </Dialog>
  )
}
