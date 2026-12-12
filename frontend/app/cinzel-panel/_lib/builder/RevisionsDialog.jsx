'use client'

import { useEffect, useState } from 'react'
import { listRevisions } from '@/lib/cinzelPanel/db'
import { Spinner } from '../PanelUI'
import Dialog from './Dialog'

function when(iso) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export default function RevisionsDialog({ entityType, id, describe, onRestore, onClose }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listRevisions(entityType, id)
      .then(setItems)
      .catch((err) => setError(err.message || 'Could not load history'))
  }, [entityType, id])

  return (
    <Dialog title="Version history" onClose={onClose} size="max-w-lg">
      <div className="p-4">
        <p className="mb-4 text-xs leading-relaxed text-base-content/55">
          Every save keeps the version it replaced (last 20). Restoring loads it into the editor; nothing changes on the site until you save.
        </p>
        {error ? (
          <p className="text-sm text-rose-600">{error}</p>
        ) : items === null ? (
          <p className="flex items-center gap-2 text-sm text-base-content/50">
            <Spinner className="size-4" /> Loading…
          </p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-base-content/45">No earlier versions yet. They appear after the next save.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-base-300 rounded-lg border border-base-300">
            {items.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{when(r.createdAt)}</span>
                  <span className="block text-xs text-base-content/50">{describe(r.content)}</span>
                </span>
                <button type="button" onClick={() => onRestore(r.content)} className="btn btn-outline btn-sm rounded-lg border-base-300">
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
