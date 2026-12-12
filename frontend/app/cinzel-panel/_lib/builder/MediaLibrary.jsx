'use client'
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from 'react'
import { deleteMedia, listMedia, uploadMedia } from '@/lib/cinzelPanel/db'
import { ErrorBanner, Spinner, useConfirm } from '../PanelUI'
import Dialog from './Dialog'

function formatBytes(bytes) {
  if (!bytes) return ''
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

export default function MediaLibrary({ onPick, onClose }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [query, setQuery] = useState('')
  const { confirm, confirmDialog } = useConfirm()

  useEffect(() => {
    listMedia()
      .then(setItems)
      .catch((err) => setError(err.message || 'Could not load images'))
  }, [])

  async function handleFiles(fileList) {
    const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    setUploading(true)
    setError('')
    try {
      const added = await uploadMedia(files)
      setItems((current) => [...added, ...(current ?? [])])
      setSelectedId(added[0]?.id ?? null)
    } catch (err) {
      setError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(item) {
    const ok = await confirm({
      title: `Delete “${item.filename || 'this image'}”?`,
      description: 'Any page or post still using it will show an empty space where it was.',
      confirmLabel: 'Delete image',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteMedia(item.id)
      setItems((current) => current.filter((m) => m.id !== item.id))
      setSelectedId(null)
    } catch (err) {
      setError(err.message || 'Could not delete')
    }
  }

  const selected = items?.find((m) => m.id === selectedId) ?? null
  const visible = (items ?? []).filter((m) => m.filename.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <>
    <Dialog
      title="Media library"
      onClose={onClose}
      size="max-w-5xl"
      actions={
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          placeholder="Search by file name"
          className="input input-bordered input-sm hidden w-52 rounded-lg sm:block"
        />
      }
      footer={
        <>
          <span className="min-w-0 flex-1 truncate text-xs text-base-content/55">
            {selected
              ? [selected.filename, selected.width && `${selected.width}×${selected.height}`, formatBytes(selected.bytes)].filter(Boolean).join(' · ')
              : 'Pick an image, or upload new ones.'}
          </span>
          {selected ? (
            <button type="button" onClick={() => handleDelete(selected)} className="btn btn-ghost btn-sm rounded-lg text-rose-600">
              Delete
            </button>
          ) : null}
          <button
            type="button"
            disabled={!selected}
            onClick={() => onPick({ url: selected.url, publicId: selected.publicId })}
            className="btn btn-neutral btn-sm rounded-lg px-5"
          >
            Use image
          </button>
        </>
      }
    >
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`m-4 flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center text-sm transition ${
          dragging ? 'border-base-content/50 bg-base-200' : 'border-base-300 hover:border-base-content/30'
        }`}
      >
        {uploading ? (
          <span className="flex items-center gap-2 text-base-content/60">
            <Spinner className="size-4" /> Uploading…
          </span>
        ) : (
          <>
            <span aria-hidden="true" className="icon-[lucide--upload] size-5 text-base-content/40" />
            <span className="font-medium text-base-content/70">Drop photos here or click to browse</span>
            <span className="text-xs text-base-content/45">JPG, PNG, WebP, GIF or SVG, up to 10 MB each</span>
          </>
        )}
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      </label>

      {error ? <ErrorBanner className="mx-4 mb-4">{error}</ErrorBanner> : null}

      {items === null && !error ? (
        <p className="flex items-center gap-2 px-4 pb-6 text-sm text-base-content/50">
          <Spinner className="size-4" /> Loading images…
        </p>
      ) : visible.length === 0 ? (
        <p className="px-4 pb-8 text-center text-sm text-base-content/45">{items?.length ? 'No images match that search.' : 'No images yet. Upload your first one above.'}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4 lg:grid-cols-6">
          {visible.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              onDoubleClick={() => onPick({ url: m.url, publicId: m.publicId })}
              aria-pressed={selectedId === m.id}
              className={`group relative aspect-square cursor-pointer overflow-hidden rounded-lg border bg-base-200 transition ${
                selectedId === m.id ? 'border-base-content ring-2 ring-base-content/40' : 'border-base-300 hover:border-base-content/40'
              }`}
            >
              <img src={m.url} alt={m.filename} loading="lazy" className="size-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-1 text-left text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                {m.filename}
              </span>
            </button>
          ))}
        </div>
      )}
    </Dialog>
    {confirmDialog}
    </>
  )
}
