'use client'

import { useEffect, useState } from 'react'
import { deleteSavedSection, listSavedSections } from '@/lib/cinzelPanel/db'
import { SECTION_TEMPLATES } from '@/app/_shared/sections/templates'
import { cloneSection, toSections } from '@/app/_shared/sections/content'
import { Spinner } from '../PanelUI'
import Dialog from './Dialog'

export default function AddSectionDialog({ onPick, onClose }) {
  const [group, setGroup] = useState('Layouts')
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState(null)
  const [savedError, setSavedError] = useState('')

  useEffect(() => {
    listSavedSections()
      .then(setSaved)
      .catch((err) => setSavedError(err.message || 'Could not load saved sections'))
  }, [])

  const q = query.trim().toLowerCase()
  const templates = SECTION_TEMPLATES.filter((t) => (q ? `${t.label} ${t.description}`.toLowerCase().includes(q) : t.group === group))
  const savedVisible = (saved ?? []).filter((s) => !q || s.name.toLowerCase().includes(q))

  async function handleDeleteSaved(id) {
    try {
      await deleteSavedSection(id)
      setSaved((current) => current.filter((s) => s.id !== id))
    } catch (err) {
      setSavedError(err.message || 'Could not delete')
    }
  }

  return (
    <Dialog
      title="Add a section"
      onClose={onClose}
      size="max-w-4xl"
      actions={
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          placeholder="Search"
          className="input input-bordered input-sm hidden w-48 rounded-lg sm:block"
        />
      }
    >
      <div className="grid min-h-104 md:grid-cols-[11rem_minmax(0,1fr)]">
        <nav className="flex gap-1 overflow-x-auto border-b border-base-300 p-2 md:flex-col md:border-r md:border-b-0">
          {['Layouts', 'Blocks', 'Saved'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setGroup(t)
                setQuery('')
              }}
              className={`shrink-0 cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition ${
                group === t && !q ? 'bg-base-200 font-semibold text-base-content' : 'text-base-content/60 hover:bg-base-200/60'
              }`}
            >
              {t}
              {t === 'Saved' && saved?.length ? <span className="ml-1 text-base-content/40">({saved.length})</span> : null}
            </button>
          ))}
        </nav>

        <div className="p-4">
          {group === 'Saved' && !q ? (
            savedError ? (
              <p className="text-sm text-rose-600">{savedError}</p>
            ) : saved === null ? (
              <p className="flex items-center gap-2 text-sm text-base-content/50">
                <Spinner className="size-4" /> Loading…
              </p>
            ) : savedVisible.length === 0 ? (
              <p className="py-10 text-center text-sm text-base-content/45">
                Nothing saved yet. Select a section on the page and use the bookmark button in its toolbar.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {savedVisible.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-lg border border-base-300 px-3 py-2.5">
                    <span aria-hidden="true" className="icon-[lucide--bookmark] size-4 text-base-content/50" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{s.name}</span>
                      <span className="block text-xs text-base-content/45">{(s.section.elements ?? []).length} elements</span>
                    </span>
                    <button type="button" onClick={() => handleDeleteSaved(s.id)} aria-label={`Delete ${s.name}`} className="cursor-pointer p-1.5 text-base-content/35 hover:text-rose-600">
                      <span aria-hidden="true" className="icon-[lucide--trash-2] size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const [section] = toSections([s.section])
                        if (section) onPick(cloneSection(section))
                      }}
                      className="btn btn-neutral btn-sm rounded-lg"
                    >
                      Insert
                    </button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => onPick(t.build())}
                  className="flex cursor-pointer flex-col items-start gap-2 rounded-xl border border-base-300 p-4 text-left transition hover:border-base-content/40 hover:bg-base-200/40"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg bg-base-200">
                    <span aria-hidden="true" className={`${t.icon} size-4.5 text-base-content/70`} />
                  </span>
                  <span className="text-sm font-semibold text-base-content">{t.label}</span>
                  <span className="text-xs leading-relaxed text-base-content/55">{t.description}</span>
                </button>
              ))}
              {templates.length === 0 ? <p className="col-span-full py-10 text-center text-sm text-base-content/45">Nothing matches “{query}”.</p> : null}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
