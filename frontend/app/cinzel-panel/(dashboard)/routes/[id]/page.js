'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getRoute, publishRoute, saveRoute, unpublishRoute } from '@/lib/cinzelPanel/db'
import { routeSections } from '@/app/_shared/sections/legacy'
import Builder from '../../../_lib/builder/Builder'
import RevisionsDialog from '../../../_lib/builder/RevisionsDialog'
import SeoPanel from '../../../_lib/builder/SeoPanel'
import { ErrorBanner, Field, Spinner, StatusChip, inputClass, useConfirm, useToast } from '../../../_lib/PanelUI'

function withBuilderContent(route) {
  return { ...route, template: 'custom', content: { version: 3, sections: routeSections(route.template, route.content) } }
}

function updateField(setRoute, field, value) {
  setRoute((r) => ({ ...r, [field]: value }))
}

export default function RouteEditorPage({ params }) {
  const { id } = use(params)
  const router = useRouter()
  const [route, setRoute] = useState(undefined)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedAt, setSavedAt] = useState(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const { confirm, confirmDialog } = useConfirm()
  const { showToast, toastNode } = useToast()

  useEffect(() => {
    getRoute(id).then((found) => {
      if (!found) {
        router.replace('/cinzel-panel/routes')
        return
      }
      setRoute(withBuilderContent(found))
      if (found.template !== 'custom') showToast('Converted from an older template. Save to keep it')
    })
  }, [id, router, showToast])

  if (route === undefined)
    return (
      <p className="flex items-center gap-2 text-sm text-base-content/50">
        <Spinner className="size-4" />
        Loading…
      </p>
    )

  async function persist(next) {
    setSaving(true)
    setError('')
    try {
      const saved = await saveRoute(next)
      setRoute(withBuilderContent(saved))
      setSavedAt(Date.now())
      return saved
    } catch (err) {
      setError(err.message || 'Something went wrong')
      return null
    } finally {
      setSaving(false)
    }
  }

  async function handleSave(event) {
    event.preventDefault()
    const saved = await persist(route)
    if (saved) showToast('Changes saved')
  }

  // Publishing saves everything on screen first — no separate "don't forget
  // to save" step — then flips status via the dedicated endpoint, which also
  // stamps published_at.
  async function handlePublishToggle() {
    const publishing = route.status !== 'published'

    const ok = await confirm({
      title: publishing ? `Publish “${route.navName}”?` : `Unpublish “${route.navName}”?`,
      description: publishing
        ? `This saves your changes and puts the page live at /services/${route.slug}.`
        : 'The page comes off the site immediately and its URL will return a 404.',
      confirmLabel: publishing ? 'Publish page' : 'Unpublish',
      tone: publishing ? 'publish' : 'danger',
    })
    if (!ok) return

    const saved = await persist(route)
    if (!saved) return

    setSaving(true)
    try {
      const updated = await (publishing ? publishRoute(saved.id) : unpublishRoute(saved.id))
      setRoute(withBuilderContent(updated))
      showToast(publishing ? 'Page is live' : 'Page unpublished')
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave}>
      <div className="sticky top-0 z-20 -mx-6 mb-6 border-b border-base-300 bg-base-200/95 px-6 py-3.5 backdrop-blur lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/cinzel-panel/routes"
            aria-label="Back to routes"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-base-300 bg-base-100 text-base-content/55 transition hover:text-base-content"
          >
            <span aria-hidden="true" className="icon-[lucide--arrow-left] size-4" />
          </Link>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-base-content">{route.navName || 'Untitled route'}</p>
            <p className="font-mono truncate text-[11px] text-base-content/45">/services/{route.slug}</p>
          </div>

          <StatusChip status={route.status} />

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="btn btn-ghost btn-sm gap-1.5 rounded-lg px-3 font-medium text-base-content/60"
          >
            <span aria-hidden="true" className="icon-[lucide--history] size-3.5" />
            History
          </button>

          {savedAt && !saving ? (
            <span className="hidden items-center gap-1.5 text-[11px] text-base-content/45 sm:flex">
              <span aria-hidden="true" className="icon-[lucide--check] size-3.5 text-emerald-600" />
              Saved
            </span>
          ) : null}

          <button
            type="button"
            onClick={handlePublishToggle}
            disabled={saving}
            className="btn btn-outline btn-sm rounded-lg border-base-300 px-4 font-medium text-base-content/70 hover:border-base-content/40 hover:bg-base-200"
          >
            {route.status === 'published' ? 'Unpublish' : 'Publish'}
          </button>

          <button type="submit" disabled={saving} className="btn btn-neutral btn-sm gap-1.5 rounded-lg px-5">
            {saving ? (
              <>
                <Spinner className="size-3.5" />
                Saving…
              </>
            ) : (
              <>
                <span aria-hidden="true" className="icon-[lucide--check] size-3.5" />
                Save
              </>
            )}
          </button>
        </div>
      </div>

      {error ? <ErrorBanner className="mb-6">{error}</ErrorBanner> : null}

      <Builder
        sections={route.content?.sections ?? []}
        onChange={(sections) => setRoute((r) => ({ ...r, content: { version: 3, sections } }))}
        notify={showToast}
        pagePanel={
          <>
            <PageDetailFields route={route} setRoute={setRoute} />
            {route.status === 'published' ? (
              <a href={`/services/${route.slug}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm gap-1.5 rounded-lg border-base-300">
                Open live page
                <span aria-hidden="true" className="icon-[lucide--external-link] size-3.5" />
              </a>
            ) : null}
            <SeoPanel
              seo={route.seo}
              onChange={(seo) => updateField(setRoute, 'seo', seo)}
              sections={route.content?.sections ?? []}
              pageTitle={route.title}
              titleTemplate="%s | Services"
              path={`/services/${route.slug || '…'}`}
            />
          </>
        }
      />

      {historyOpen ? (
        <RevisionsDialog
          entityType="route"
          id={route.id}
          describe={(rev) => `${routeSections(rev.template, rev.content).length} sections${rev.template === 'custom' ? '' : ' · older template, converted'}`}
          onClose={() => setHistoryOpen(false)}
          onRestore={(rev) => {
            setRoute((r) => withBuilderContent({ ...r, template: rev.template, content: rev.content }))
            setHistoryOpen(false)
            showToast('Version loaded. Save to keep it')
          }}
        />
      ) : null}
      {confirmDialog}
      {toastNode}
    </form>
  )
}

function PageDetailFields({ route, setRoute }) {
  return (
    <>
      <Field label="Nav name" hint="Shown in the services list.">
        <input type="text" value={route.navName} onChange={(e) => updateField(setRoute, 'navName', e.target.value)} required className={inputClass} />
      </Field>
      <Field label="Page title" hint="Used as the browser tab title.">
        <input type="text" value={route.title} onChange={(e) => updateField(setRoute, 'title', e.target.value)} required className={inputClass} />
      </Field>
      <Field label="Slug" hint={`Lives at /services/${route.slug || '…'}`}>
        <input
          type="text"
          value={route.slug}
          onChange={(e) => updateField(setRoute, 'slug', e.target.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'))}
          required
          className={`${inputClass} font-mono`}
        />
      </Field>
    </>
  )
}
