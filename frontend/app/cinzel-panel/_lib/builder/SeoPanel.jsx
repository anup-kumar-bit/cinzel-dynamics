'use client'
/* eslint-disable @next/next/no-img-element */

import { useContext } from 'react'
import { SITE_URL, auditSections } from '@/app/_shared/sections/seo'
import { Label, inputClass, textareaClass } from '../PanelUI'
import { BuilderContext } from './Inspector'

const TITLE_RANGE = [30, 60]
const DESC_RANGE = [70, 160]

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function LabelRow({ label, count, max }) {
  return (
    <span className="flex items-center justify-between gap-2">
      <Label>{label}</Label>
      {max ? <span className={`font-mono text-[10px] ${count > max ? 'text-rose-600' : 'text-base-content/40'}`}>{count}/{max}</span> : null}
    </span>
  )
}

function checklist({ title, description, keyword, path, audit, titleIsH1, noindex }) {
  const items = []
  const add = (ok, text) => items.push({ ok, text })
  const inRange = (n, [min, max]) => n >= min && n <= max

  add(inRange(title.length, TITLE_RANGE), `Title is ${title.length} characters (aim for 30–60).`)
  add(inRange(description.length, DESC_RANGE), description ? `Description is ${description.length} characters (aim for 70–160).` : 'Add a meta description.')

  if (titleIsH1) add(audit.h1 === 0, audit.h1 === 0 ? 'The post title is the only H1.' : `The text has ${audit.h1} H1 heading(s); the post title is already the H1, so use H2.`)
  else add(audit.h1 === 1, audit.h1 === 1 ? 'The page has one H1 heading.' : audit.h1 === 0 ? 'Add one H1 heading (Text > Heading 1).' : `The page has ${audit.h1} H1 headings; keep one.`)

  if (audit.images.length) add(audit.missingAlt === 0, audit.missingAlt === 0 ? 'Every image has alt text.' : `${audit.missingAlt} of ${audit.images.length} images have no alt text.`)

  const words = audit.text.split(/\s+/).filter(Boolean).length
  add(words >= 300, `${words} words of text (300+ ranks more easily).`)

  if (keyword) {
    const k = keyword.toLowerCase()
    const has = (ok, where) => add(ok, ok ? `Focus keyword is in the ${where}.` : `Add the focus keyword to the ${where}.`)
    has(title.toLowerCase().includes(k), 'title')
    has(description.toLowerCase().includes(k), 'description')
    has(path.includes(slugify(keyword)), 'URL')
    has(audit.text.toLowerCase().includes(k), 'page text')
  }
  if (noindex) add(false, 'Hidden from search engines (noindex is on).')
  return items
}

export default function SeoPanel({ seo, onChange, sections, pageTitle, pageDescription, titleTemplate, path, defaultImage, defaultImageLabel, titleIsH1 = false }) {
  const { openMedia } = useContext(BuilderContext)
  const s = { title: '', description: '', focusKeyword: '', canonical: '', ogImage: null, noindex: false, nofollow: false, ...seo }
  const set = (patch) => onChange({ ...s, ...patch })

  const shownTitle = s.title || titleTemplate.replace('%s', pageTitle || 'Untitled')
  const shownDescription = s.description || pageDescription || ''
  const shareImage = s.ogImage?.url || defaultImage
  const canonicalBad = s.canonical && !/^(https?:\/\/|\/(?!\/))/.test(s.canonical)
  const items = checklist({ title: shownTitle, description: shownDescription, keyword: s.focusKeyword.trim(), path, audit: auditSections(sections), titleIsH1, noindex: s.noindex })
  const passed = items.filter((i) => i.ok).length

  return (
    <section className="flex flex-col gap-4 border-t border-base-300 pt-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold">
        <span aria-hidden="true" className="icon-[lucide--search] size-3.5 text-base-content/50" />
        Search and social
      </p>

      <div className="rounded-md border border-base-300 p-2.5">
        <p className="truncate text-[11px] text-base-content/55">{`${new URL(SITE_URL).host}${path.split('/').join(' › ')}`}</p>
        <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{shownTitle}</p>
        <p className="mt-0.5 line-clamp-3 text-[11px] leading-snug text-base-content/65">{shownDescription || 'No description: Google will pick some text from the page.'}</p>
      </div>

      <label className="block">
        <LabelRow label="SEO title" count={shownTitle.length} max={TITLE_RANGE[1]} />
        <input type="text" value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder={titleTemplate.replace('%s', pageTitle || 'Untitled')} maxLength={120} className={inputClass} />
        <span className="mt-1 block text-[10px] leading-snug text-base-content/45">Shown in the Google result and browser tab. Empty uses the page title.</span>
      </label>

      <label className="block">
        <LabelRow label="Meta description" count={shownDescription.length} max={DESC_RANGE[1]} />
        <textarea value={s.description} onChange={(e) => set({ description: e.target.value })} placeholder={pageDescription || 'One or two sentences on what this page offers.'} rows={3} maxLength={320} className={textareaClass} />
      </label>

      <label className="block">
        <LabelRow label="Focus keyword" />
        <input type="text" value={s.focusKeyword} onChange={(e) => set({ focusKeyword: e.target.value })} placeholder="e.g. backend development" maxLength={80} className={inputClass} />
        <span className="mt-1 block text-[10px] leading-snug text-base-content/45">Only used for the checklist below; not published.</span>
      </label>

      <div>
        <Label>Social share image</Label>
        <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-base-300 bg-base-200/30 p-2">
          {shareImage ? (
            <img src={shareImage} alt="" className="h-10 w-16 shrink-0 rounded border border-base-300 object-cover" />
          ) : (
            <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded border border-dashed border-base-300 bg-base-100">
              <span aria-hidden="true" className="icon-[lucide--image] size-4 text-base-content/25" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-wrap justify-end gap-1">
            <button type="button" onClick={() => openMedia((image) => set({ ogImage: image ? { url: image.url } : null }))} className="btn btn-outline btn-xs rounded-md border-base-300">
              {s.ogImage ? 'Replace' : 'Choose'}
            </button>
            {s.ogImage ? (
              <button type="button" onClick={() => set({ ogImage: null })} className="btn btn-ghost btn-xs rounded-md text-base-content/50 hover:text-rose-600">
                Remove
              </button>
            ) : null}
          </div>
        </div>
        <span className="mt-1 block text-[10px] leading-snug text-base-content/45">
          {s.ogImage ? 'Shown when the link is shared. 1200 × 630 works best.' : `Not set: uses ${defaultImageLabel ?? 'the site default image'}.`}
        </span>
      </div>

      <div>
        <Label>Search engines</Label>
        <div className="mt-1.5 flex flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={s.noindex} onChange={(e) => set({ noindex: e.target.checked })} className="checkbox checkbox-xs mt-0.5" />
            <span>
              Hide from search results <span className="text-base-content/45">(noindex)</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={s.nofollow} onChange={(e) => set({ nofollow: e.target.checked })} className="checkbox checkbox-xs mt-0.5" />
            <span>
              Don&apos;t follow links on this page <span className="text-base-content/45">(nofollow)</span>
            </span>
          </label>
        </div>
      </div>

      <label className="block">
        <LabelRow label="Canonical URL" />
        <input type="text" value={s.canonical} onChange={(e) => set({ canonical: e.target.value })} placeholder={`${SITE_URL}${path}`} maxLength={500} className={`${inputClass} font-mono text-xs`} />
        <span className={`mt-1 block text-[10px] leading-snug ${canonicalBad ? 'text-rose-600' : 'text-base-content/45'}`}>
          {canonicalBad ? 'Use a full https:// link or a path starting with /.' : 'Leave empty unless this content also lives at another address.'}
        </span>
      </label>

      <div>
        <LabelRow label={`SEO checklist · ${passed}/${items.length}`} />
        <ul className="mt-1.5 flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.text} className="flex items-start gap-1.5 text-[11px] leading-snug">
              <span aria-hidden="true" className={`mt-px size-3.5 shrink-0 ${item.ok ? 'icon-[lucide--circle-check] text-emerald-600' : 'icon-[lucide--circle-alert] text-amber-600'}`} />
              <span className={item.ok ? 'text-base-content/60' : 'text-base-content/85'}>{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
