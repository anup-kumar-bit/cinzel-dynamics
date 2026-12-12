'use client'

export default function Dialog({ title, onClose, actions, footer, size = 'max-w-3xl', children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
    >
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-neutral/50" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-full w-full ${size} flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-2xl`}
      >
        <header className="flex items-center gap-3 border-b border-base-300 px-5 py-3">
          <h2 className="min-w-0 flex-1 truncate text-sm font-bold text-base-content">{title}</h2>
          {actions}
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-base-content/50 transition hover:bg-base-200 hover:text-base-content"
          >
            <span aria-hidden="true" className="icon-[lucide--x] size-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
        {footer ? <footer className="flex items-center gap-3 border-t border-base-300 bg-base-200/40 px-5 py-3">{footer}</footer> : null}
      </div>
    </div>
  )
}
