'use client'
/* eslint-disable @next/next/no-img-element */

import { createContext, useContext, useState } from 'react'
import dynamic from 'next/dynamic'
import { ELEMENT_TYPES } from '@/app/_shared/sections/definitions'
import { COLS, DEFAULT_BOX, DEFAULT_STYLE } from '@/app/_shared/sections/content'
import { REL_HINT, REL_OPTIONS, isExternal, opensPage } from '@/app/_shared/sections/seo'
import { ICONS } from '@/app/_shared/sections/tokens'
import { Label, textareaClass } from '../PanelUI'
import 'react-quill-new/dist/quill.snow.css'

const ReactQuill = dynamic(() => import('react-quill-new').then((mod) => mod.default), {
  ssr: false,
  loading: () => <p className="p-3 text-xs text-base-content/45">Loading editor…</p>,
})

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }, { align: [] }],
    ['link', 'blockquote', 'code-block'],
    ['clean'],
  ],
}

export const BuilderContext = createContext({ openMedia: () => {} })

const smallInput = 'input input-bordered input-sm h-8 w-full rounded-md text-xs focus:outline-none focus:border-base-content/40'

function stopEnter(e) {
  if (e.key === 'Enter') e.preventDefault()
}

function Row({ label, hint, children }) {
  return (
    <div className="block">
      <Label>{label}</Label>
      <div className="mt-1">{children}</div>
      {hint ? <p className="mt-1 text-[10px] leading-snug text-base-content/45">{hint}</p> : null}
    </div>
  )
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="flex flex-wrap gap-0.5 rounded-md bg-base-200 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-w-0 flex-1 cursor-pointer rounded px-1 py-1 text-[11px] font-medium transition ${
            value === o.value ? 'bg-base-100 text-base-content shadow-sm' : 'text-base-content/55 hover:text-base-content'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function MediaField({ value, onChange }) {
  const { openMedia } = useContext(BuilderContext)
  return (
    <div className="flex items-center gap-2 rounded-md border border-base-300 bg-base-200/30 p-1.5">
      {value?.url ? (
        <img src={value.url} alt="" className="h-11 w-16 shrink-0 rounded border border-base-300 object-cover" />
      ) : (
        <span className="flex h-11 w-16 shrink-0 items-center justify-center rounded border border-dashed border-base-300 bg-base-100">
          <span aria-hidden="true" className="icon-[lucide--image] size-4 text-base-content/25" />
        </span>
      )}
      <div className="flex flex-1 flex-wrap justify-end gap-1.5">
        <button type="button" onClick={() => openMedia(onChange)} className="btn btn-outline btn-xs rounded-md border-base-300">
          {value?.url ? 'Replace' : 'Choose'}
        </button>
        {value?.url ? (
          <button type="button" onClick={() => onChange(null)} className="btn btn-ghost btn-xs rounded-md text-base-content/50 hover:text-rose-600">
            Remove
          </button>
        ) : null}
      </div>
    </div>
  )
}

function ButtonField({ value, onChange }) {
  const b = { label: '', href: '', variant: 'solid', rel: 'follow', newTab: 'no', ...value }
  return (
    <div className="grid gap-1.5 rounded-md border border-base-300 p-1.5">
      <input type="text" value={b.label} onKeyDown={stopEnter} onChange={(e) => onChange({ ...b, label: e.target.value })} placeholder="Button text (empty hides it)" className={smallInput} />
      <input type="text" value={b.href} onKeyDown={stopEnter} onChange={(e) => onChange({ ...b, href: e.target.value })} placeholder="#contact, /portfolio or https://…" className={`${smallInput} font-mono text-xs`} />
      <Segmented
        value={b.variant}
        onChange={(variant) => onChange({ ...b, variant })}
        options={[
          { value: 'solid', label: 'Solid' },
          { value: 'light', label: 'Light' },
          { value: 'outline', label: 'Outline' },
          { value: 'link', label: 'Link' },
        ]}
      />
      {isExternal(b.href) ? (
        <>
          <Segmented value={b.rel} onChange={(rel) => onChange({ ...b, rel })} options={REL_OPTIONS} />
          <p className="text-[10px] leading-snug text-base-content/45">{REL_HINT}</p>
        </>
      ) : null}
      {opensPage(b.href) ? (
        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-base-content/65">
          <input type="checkbox" checked={b.newTab === 'yes'} onChange={(e) => onChange({ ...b, newTab: e.target.checked ? 'yes' : 'no' })} className="checkbox checkbox-xs" />
          Open in a new tab
        </label>
      ) : null}
    </div>
  )
}

function IconField({ value, onChange, optional }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full cursor-pointer items-center gap-2 rounded-md border border-base-300 px-2 py-1.5 text-left text-[11px] text-base-content/60 hover:border-base-content/30">
        <span aria-hidden="true" className={`${value || 'icon-[lucide--ban] opacity-40'} size-4 text-base-content`} />
        <span className="flex-1">{open ? 'Pick an icon' : value ? 'Change icon' : 'No icon'}</span>
        <span aria-hidden="true" className={`icon-[lucide--chevron-down] size-3.5 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="mt-1.5 grid grid-cols-6 gap-1 rounded-lg border border-base-300 p-1.5">
          {optional ? (
            <button
              type="button"
              aria-label="No icon"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-md text-base-content/40 hover:bg-base-200 ${!value ? 'bg-base-200 ring-1 ring-base-content/30' : ''}`}
            >
              <span aria-hidden="true" className="icon-[lucide--ban] size-4" />
            </button>
          ) : null}
          {ICONS.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={icon.replace('icon-[lucide--', '').replace(']', '')}
              onClick={() => {
                onChange(icon)
                setOpen(false)
              }}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-md hover:bg-base-200 ${icon === value ? 'bg-base-200 ring-1 ring-base-content/30' : ''}`}
            >
              <span aria-hidden="true" className={`${icon} size-4`} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ItemsField({ field, value, onChange, uid }) {
  const items = value ?? []
  const set = (next) => onChange(next)
  const move = (i, d) => {
    const to = i + d
    if (to < 0 || to >= items.length) return
    const next = [...items]
    ;[next[i], next[to]] = [next[to], next[i]]
    set(next)
  }
  return (
    <div className="flex flex-col gap-2">
      {items.map((item, i) => (
        <details key={i} className="group rounded-md border border-base-300 bg-base-200/30" open={items.length <= 3}>
          <summary className="flex cursor-pointer list-none items-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold text-base-content/70">
            <span aria-hidden="true" className="icon-[lucide--chevron-right] size-3.5 transition group-open:rotate-90" />
            <span className="min-w-0 flex-1 truncate">{item.title || item.heading || item.q || item.caption || item.value || `${field.itemLabel} ${i + 1}`}</span>
            <span className="flex items-center" onClick={(e) => e.preventDefault()}>
            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="cursor-pointer p-0.5 text-base-content/40 hover:text-base-content">
              <span aria-hidden="true" className="icon-[lucide--arrow-up] size-3.5" />
            </button>
            <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="cursor-pointer p-0.5 text-base-content/40 hover:text-base-content">
              <span aria-hidden="true" className="icon-[lucide--arrow-down] size-3.5" />
            </button>
            <button type="button" aria-label={`Remove ${field.itemLabel}`} onClick={() => set(items.filter((_, j) => j !== i))} className="cursor-pointer p-0.5 text-base-content/40 hover:text-rose-600">
              <span aria-hidden="true" className="icon-[lucide--trash-2] size-3.5" />
            </button>
            </span>
          </summary>
          <div className="flex flex-col gap-2.5 border-t border-base-300 p-2">
            {field.fields.map((f) => (
              <FieldControl
                key={f.key}
                field={f}
                uid={`${uid}-${i}`}
                value={item[f.key]}
                onChange={(v) => set(items.map((it, j) => (j === i ? { ...it, [f.key]: v } : it)))}
              />
            ))}
          </div>
        </details>
      ))}
      <button type="button" onClick={() => set([...items, field.newItem()])} className="btn btn-outline btn-xs h-7 gap-1.5 rounded-md border-dashed border-base-300 font-medium text-base-content/65">
        <span aria-hidden="true" className="icon-[lucide--plus] size-3.5" />
        Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  )
}

function FieldControl({ field, value, onChange, uid }) {
  const id = `${uid}-${field.key}`
  let control
  switch (field.kind) {
    case 'textarea':
      control = <textarea id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} rows={3} className={`${textareaClass} mt-0`} />
      break
    case 'richtext':
      control = (
        <div className="overflow-hidden rounded-md border border-base-300 [&_.ql-container]:min-h-32 [&_.ql-container]:border-0! [&_.ql-toolbar]:border-0! [&_.ql-toolbar]:border-b! [&_.ql-toolbar]:border-base-300!">
          <ReactQuill key={id} value={value ?? ''} onChange={onChange} theme="snow" modules={QUILL_MODULES} />
        </div>
      )
      break
    case 'image':
      control = <MediaField value={value} onChange={onChange} />
      break
    case 'select':
      control =
        field.options.length <= 4 ? (
          <Segmented value={value ?? field.options[0]?.value} options={field.options} onChange={onChange} />
        ) : (
          <select id={id} value={value ?? field.options[0]?.value} onChange={(e) => onChange(e.target.value)} className="select select-bordered select-sm h-8 min-h-8 w-full rounded-md text-xs">
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )
      break
    case 'button':
      control = <ButtonField value={value} onChange={onChange} />
      break
    case 'icon':
      control = <IconField value={value} onChange={onChange} optional={field.optional} />
      break
    case 'items':
      control = <ItemsField field={field} value={value} onChange={onChange} uid={id} />
      break
    default:
      control = <input id={id} type="text" value={value ?? ''} onKeyDown={stopEnter} onChange={(e) => onChange(e.target.value)} className={smallInput} />
  }
  return (
    <Row label={field.label} hint={field.hint}>
      {control}
    </Row>
  )
}

const BG_OPTIONS = [
  { value: 'none', label: 'None', swatch: 'bg-base-100 bg-[linear-gradient(135deg,transparent_45%,#e11d48_45%,#e11d48_55%,transparent_55%)]' },
  { value: 'base', label: 'Page', swatch: 'bg-base-100' },
  { value: 'muted', label: 'Soft', swatch: 'bg-base-200' },
  { value: 'dark', label: 'Dark', swatch: 'bg-neutral' },
  { value: 'primary', label: 'Brand', swatch: 'bg-primary' },
  { value: 'accent', label: 'Accent', swatch: 'bg-accent' },
  { value: 'backdrop', label: 'Glow', swatch: 'bg-[radial-gradient(circle_at_25%_30%,#FF7F5066,transparent_60%),radial-gradient(circle_at_75%_30%,#2dd4bf66,transparent_60%)]' },
  { value: 'custom', label: 'Custom', swatch: 'bg-[conic-gradient(#f43f5e,#eab308,#22c55e,#3b82f6,#a855f7,#f43f5e)]' },
  { value: 'image', label: 'Photo', swatch: 'icon' },
]

function DesignTab({ style, onChange }) {
  const s = { ...DEFAULT_STYLE, ...style }
  const set = (patch) => onChange({ ...style, ...patch })
  return (
    <div className="flex flex-col gap-3.5">
      <Row label="Background">
        <div className="grid grid-cols-5 gap-1">
          {BG_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={s.bg === o.value}
              onClick={() => set({ bg: o.value })}
              className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-md p-0.5 text-[9px] font-medium ${s.bg === o.value ? 'bg-base-200 text-base-content' : 'text-base-content/55 hover:bg-base-200/60'}`}
            >
              {o.swatch === 'icon' ? (
                <span className="flex size-6 items-center justify-center rounded border border-base-300 bg-base-100">
                  <span aria-hidden="true" className="icon-[lucide--image] size-3.5" />
                </span>
              ) : (
                <span className={`size-6 rounded border border-base-300 ${o.swatch}`} />
              )}
              {o.label}
            </button>
          ))}
        </div>
      </Row>

      {s.bg === 'custom' ? (
        <Row label="Colour">
          <div className="flex items-center gap-2">
            <input type="color" value={s.bgColor} onChange={(e) => set({ bgColor: e.target.value })} className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-base-300 bg-transparent" />
            <input type="text" value={s.bgColor} onKeyDown={stopEnter} onChange={(e) => set({ bgColor: e.target.value })} className={`${smallInput} font-mono text-xs`} />
          </div>
        </Row>
      ) : null}

      {s.bg === 'image' ? (
        <>
          <Row label="Background photo">
            <MediaField value={s.bgImage} onChange={(bgImage) => set({ bgImage })} />
          </Row>
          <Row label={`Darken photo · ${s.overlay}%`}>
            <input type="range" min={0} max={90} step={5} value={s.overlay} onChange={(e) => set({ overlay: Number(e.target.value) })} className="range range-xs w-full" />
          </Row>
        </>
      ) : null}

      <Row label="Text colour">
        <Segmented value={s.text} onChange={(text) => set({ text })} options={[{ value: 'auto', label: 'Auto' }, { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
      </Row>
      <Row label="Space above and below">
        <Segmented value={s.pad} onChange={(pad) => set({ pad })} options={[{ value: 'none', label: '0' }, { value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }, { value: 'xl', label: 'XL' }]} />
      </Row>
      <Row label="Content width">
        <Segmented value={s.width} onChange={(width) => set({ width })} options={[{ value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }, { value: 'full', label: 'Full' }]} />
      </Row>
      <Row label="Align">
        <Segmented value={s.align} onChange={(align) => set({ align })} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }]} />
      </Row>
      <Row label="Entrance on scroll">
        <Segmented value={s.anim} onChange={(anim) => set({ anim })} options={[{ value: 'none', label: 'None' }, { value: 'fade', label: 'Fade' }, { value: 'up', label: 'Slide up' }]} />
      </Row>
    </div>
  )
}

function AdvancedTab({ style, onChange, uid }) {
  const s = { ...DEFAULT_STYLE, ...style }
  const show = { ...DEFAULT_STYLE.show, ...s.show }
  return (
    <div className="flex flex-col gap-3.5">
      <Row label="Show on">
        <div className="flex flex-col gap-1.5">
          {[
            ['desktop', 'Desktop', 'icon-[lucide--monitor]'],
            ['tablet', 'Tablet', 'icon-[lucide--tablet]'],
            ['mobile', 'Mobile', 'icon-[lucide--smartphone]'],
          ].map(([key, label, icon]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 text-xs">
              <input type="checkbox" checked={show[key]} onChange={(e) => onChange({ ...style, show: { ...show, [key]: e.target.checked } })} className="checkbox checkbox-xs" />
              <span aria-hidden="true" className={`${icon} size-3.5 text-base-content/45`} />
              {label}
            </label>
          ))}
        </div>
      </Row>
      <Row label="Anchor name" hint={s.anchor ? `Link to it with #${s.anchor}` : 'Lets buttons and menus jump to this section.'}>
        <input
          id={`${uid}-anchor`}
          type="text"
          value={s.anchor}
          onKeyDown={stopEnter}
          onChange={(e) => onChange({ ...style, anchor: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })}
          placeholder="pricing"
          className={`${smallInput} font-mono text-xs`}
        />
      </Row>
    </div>
  )
}

function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex border-b border-base-300">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(t)}
          className={`flex-1 cursor-pointer py-2 text-[11px] font-semibold capitalize transition ${value === t ? 'text-base-content shadow-[inset_0_-2px] shadow-base-content' : 'text-base-content/50 hover:text-base-content'}`}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

const BOX_BG_OPTIONS = [
  { value: 'none', label: 'None', swatch: 'bg-base-100 bg-[linear-gradient(135deg,transparent_45%,#e11d48_45%,#e11d48_55%,transparent_55%)]' },
  { value: 'base', label: 'Page', swatch: 'bg-base-100' },
  { value: 'muted', label: 'Soft', swatch: 'bg-base-200' },
  { value: 'dark', label: 'Dark', swatch: 'bg-neutral' },
  { value: 'primary', label: 'Brand', swatch: 'bg-primary' },
  { value: 'accent', label: 'Accent', swatch: 'bg-accent' },
  { value: 'white', label: 'White', swatch: 'bg-white' },
  { value: 'black', label: 'Black', swatch: 'bg-black' },
  { value: 'custom', label: 'Custom', swatch: 'bg-[conic-gradient(#f43f5e,#eab308,#22c55e,#3b82f6,#a855f7,#f43f5e)]' },
]

function ColorInput({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-base-300 bg-transparent" />
      <input type="text" value={value} onKeyDown={stopEnter} onChange={(e) => onChange(e.target.value)} className={`${smallInput} font-mono text-xs`} />
    </div>
  )
}

function BoxDesign({ style, onChange }) {
  const b = { ...DEFAULT_BOX, ...style }
  const set = (patch) => onChange({ ...style, ...patch })
  return (
    <div className="flex flex-col gap-3.5">
      <Row label="Fill">
        <div className="grid grid-cols-5 gap-1">
          {BOX_BG_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={b.bg === o.value}
              onClick={() => set({ bg: o.value })}
              className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-md p-0.5 text-[9px] font-medium ${b.bg === o.value ? 'bg-base-200 text-base-content' : 'text-base-content/55 hover:bg-base-200/60'}`}
            >
              <span className={`size-6 rounded border border-base-300 ${o.swatch}`} />
              {o.label}
            </button>
          ))}
        </div>
      </Row>
      {b.bg === 'custom' ? (
        <Row label="Fill colour">
          <ColorInput value={b.bgColor} onChange={(bgColor) => set({ bgColor })} />
        </Row>
      ) : null}
      <Row label="Text colour">
        <Segmented value={b.text} onChange={(text) => set({ text })} options={[{ value: 'auto', label: 'Auto' }, { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'custom', label: 'Pick' }]} />
      </Row>
      {b.text === 'custom' ? <ColorInput value={b.textColor} onChange={(textColor) => set({ textColor })} /> : null}
      <Row label="Text size">
        <Segmented value={b.size} onChange={(size) => set({ size })} options={[{ value: 's', label: 'S' }, { value: 'base', label: 'M' }, { value: 'l', label: 'L' }, { value: 'xl', label: 'XL' }, { value: '2xl', label: '2XL' }]} />
      </Row>
      <Row label="Align">
        <Segmented value={b.align} onChange={(align) => set({ align })} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }]} />
      </Row>
      <Row label="Vertical position in box">
        <Segmented value={b.valign} onChange={(valign) => set({ valign })} options={[{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }]} />
      </Row>
      <Row label="Inner padding">
        <Segmented value={b.pad} onChange={(pad) => set({ pad })} options={[{ value: 'none', label: '0' }, { value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }]} />
      </Row>
      <Row label="Corners">
        <Segmented value={b.radius} onChange={(radius) => set({ radius })} options={[{ value: 'none', label: 'Square' }, { value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }, { value: 'full', label: 'Round' }]} />
      </Row>
      <Row label="Border">
        <Segmented value={b.border} onChange={(border) => set({ border })} options={[{ value: 'none', label: 'None' }, { value: 'thin', label: 'Thin' }, { value: 'strong', label: 'Strong' }]} />
      </Row>
      <Row label="Shadow">
        <Segmented value={b.shadow} onChange={(shadow) => set({ shadow })} options={[{ value: 'none', label: 'None' }, { value: 's', label: 'S' }, { value: 'm', label: 'M' }, { value: 'l', label: 'L' }]} />
      </Row>
      <Row label={`Opacity · ${b.opacity}%`}>
        <input type="range" min={5} max={100} step={5} value={b.opacity} onChange={(e) => set({ opacity: Number(e.target.value) })} className="range range-xs w-full" />
      </Row>
    </div>
  )
}

const DEVICE_LABEL = { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' }

function NumberBox({ label, value, min, max, onChange }) {
  return (
    <label className="block">
      <span className="text-[9px] font-semibold text-base-content/45">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onKeyDown={stopEnter}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (!Number.isNaN(n)) onChange(Math.max(min, Math.min(max ?? Infinity, Math.round(n))))
        }}
        className={`${smallInput} mt-0.5 px-1.5 font-mono`}
      />
    </label>
  )
}

function ShowOn({ show, onChange }) {
  const s = { ...DEFAULT_BOX.show, ...show }
  return (
    <div className="flex flex-col gap-2">
      {[
        ['desktop', 'Desktop', 'icon-[lucide--monitor]'],
        ['tablet', 'Tablet', 'icon-[lucide--tablet]'],
        ['mobile', 'Mobile', 'icon-[lucide--smartphone]'],
      ].map(([key, label, icon]) => (
        <label key={key} className="flex cursor-pointer items-center gap-2 text-xs">
          <input type="checkbox" checked={s[key]} onChange={(e) => onChange({ ...s, [key]: e.target.checked })} className="checkbox checkbox-xs" />
          <span aria-hidden="true" className={`${icon} size-3.5 text-base-content/45`} />
          {label}
        </label>
      ))}
    </div>
  )
}

function LayoutTab({ element, device, layout, isOverridden, onLayout, onStyle, actions }) {
  const l = layout
  const quick = [
    ['Full width', { x: 0, w: COLS }],
    ['Left half', { x: 0, w: COLS / 2 }],
    ['Right half', { x: COLS / 2, w: COLS / 2 }],
    ['Centre', { x: Math.floor((COLS - l.w) / 2) }],
  ]
  return (
    <div className="flex flex-col gap-3.5">
      <div className="rounded-md border border-base-300 bg-base-200/40 p-2 text-[11px] leading-snug text-base-content/60">
        Editing the <b className="text-base-content">{DEVICE_LABEL[device]}</b> layout.
        {device === 'desktop'
          ? ' Tablet copies it; mobile stacks everything automatically until you arrange it.'
          : isOverridden
            ? ' This section has its own arrangement on this device.'
            : ' Still automatic. Moving anything here gives this section its own arrangement.'}
        {device !== 'desktop' && isOverridden ? (
          <button type="button" onClick={actions.resetDevice} className="mt-2 block cursor-pointer font-semibold text-base-content underline underline-offset-2">
            Go back to automatic for this section
          </button>
        ) : null}
      </div>

      <Row label="Position and size" hint={`The grid is ${COLS} columns wide; each row is 8px and grows to fit content.`}>
        <div className="grid grid-cols-4 gap-1.5">
          <NumberBox label="Column" value={l.x + 1} min={1} max={COLS} onChange={(v) => onLayout({ ...l, x: Math.min(v - 1, COLS - l.w) })} />
          <NumberBox label="Width" value={l.w} min={1} max={COLS} onChange={(v) => onLayout({ ...l, w: v, x: Math.min(l.x, COLS - v) })} />
          <NumberBox label="Row" value={l.y + 1} min={1} max={2000} onChange={(v) => onLayout({ ...l, y: v - 1 })} />
          <NumberBox label="Height" value={l.h} min={1} max={500} onChange={(v) => onLayout({ ...l, h: v })} />
        </div>
      </Row>

      <div className="flex flex-wrap gap-1.5">
        {quick.map(([label, patch]) => (
          <button key={label} type="button" onClick={() => onLayout({ ...l, ...patch })} className="btn btn-outline btn-xs rounded-md border-base-300">
            {label}
          </button>
        ))}
      </div>

      <Row label="Layer order" hint="Higher layers sit on top when elements overlap.">
        <div className="grid grid-cols-4 gap-1.5">
          {[
            ['To front', 'icon-[lucide--bring-to-front]', actions.front],
            ['Forward', 'icon-[lucide--arrow-up]', actions.forward],
            ['Backward', 'icon-[lucide--arrow-down]', actions.backward],
            ['To back', 'icon-[lucide--send-to-back]', actions.back],
          ].map(([label, icon, fn]) => (
            <button key={label} type="button" onClick={fn} className="btn btn-outline btn-xs h-auto flex-col gap-1 rounded-md border-base-300 py-1.5 text-[10px]">
              <span aria-hidden="true" className={`${icon} size-3.5`} />
              {label}
            </button>
          ))}
        </div>
      </Row>

      <Row label="Show on">
        <ShowOn show={element.style?.show} onChange={(show) => onStyle({ ...element.style, show })} />
      </Row>
    </div>
  )
}

export function ElementInspector({ element, device, layout, isOverridden, onChange, onLayout, actions }) {
  const [tab, setTab] = useState('content')
  const def = ELEMENT_TYPES[element.type]
  const hasContent = def.fields.length > 0
  const current = !hasContent && tab === 'content' ? 'design' : tab

  function setProp(key, value) {
    const props = def.onPropChange ? def.onPropChange(element.props, key, value) : { ...element.props, [key]: value }
    onChange({ ...element, props }, `${element.id}:${key}`)
  }

  return (
    <div>
      <Tabs tabs={hasContent ? ['content', 'design', 'layout'] : ['design', 'layout']} value={current} onChange={setTab} />
      <div className="flex flex-col gap-3.5 p-3">
        {current === 'content' ? (
          <>
            {element.type === 'richtext' ? <p className="text-[11px] text-base-content/45">Tip: double-click the text on the page to type straight into it.</p> : null}
            {def.fields.filter((f) => !f.showIf || f.showIf(element.props ?? {})).map((f) => (
              <FieldControl key={`${element.id}-${f.key}`} uid={element.id} field={f} value={element.props?.[f.key]} onChange={(v) => setProp(f.key, v)} />
            ))}
          </>
        ) : current === 'design' ? (
          <BoxDesign style={element.style} onChange={(style) => onChange({ ...element, style }, `${element.id}:style`)} />
        ) : (
          <LayoutTab
            element={element}
            device={device}
            layout={layout}
            isOverridden={isOverridden}
            onLayout={onLayout}
            onStyle={(style) => onChange({ ...element, style }, `${element.id}:show`)}
            actions={actions}
          />
        )}
      </div>
    </div>
  )
}

export function SectionInspector({ section, device, isOverridden, onChange, onResetDevice }) {
  const [tab, setTab] = useState('design')
  const minHeight = section.props?.minHeight ?? 0
  return (
    <div>
      <Tabs tabs={['design', 'layout', 'advanced']} value={tab} onChange={setTab} />
      <div className="flex flex-col gap-3.5 p-3">
        {tab === 'design' ? (
          <DesignTab style={section.style} onChange={(style) => onChange({ ...section, style }, `${section.id}:style`)} />
        ) : tab === 'layout' ? (
          <>
            <Row label={`Minimum height · ${minHeight ? `${minHeight}px` : 'fits content'}`} hint="You can also drag the handle at the bottom of the section.">
              <input
                type="range"
                min={0}
                max={1200}
                step={8}
                value={minHeight}
                onChange={(e) => onChange({ ...section, props: { ...section.props, minHeight: Number(e.target.value) } }, `${section.id}:minh`)}
                className="range range-xs w-full"
              />
            </Row>
            {device !== 'desktop' ? (
              <div className="rounded-md border border-base-300 bg-base-200/40 p-2 text-[11px] leading-snug text-base-content/60">
                {isOverridden ? `This section has its own ${DEVICE_LABEL[device].toLowerCase()} arrangement.` : `The ${DEVICE_LABEL[device].toLowerCase()} arrangement is automatic.`}
                {isOverridden ? (
                  <button type="button" onClick={onResetDevice} className="mt-2 block cursor-pointer font-semibold text-base-content underline underline-offset-2">
                    Go back to automatic
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <AdvancedTab uid={section.id} style={section.style} onChange={(style) => onChange({ ...section, style }, `${section.id}:adv`)} />
        )}
      </div>
    </div>
  )
}
