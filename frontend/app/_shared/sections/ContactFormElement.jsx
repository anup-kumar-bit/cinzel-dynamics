'use client'

import { useState } from 'react'

const field = 'input input-bordered h-11 w-full rounded-lg bg-base-100 text-base text-base-content'

export default function ContactFormElement({ p, editing }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (editing) return
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setStatus('sending')
    setError('')
    try {
      const res = await fetch('/book-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name ?? '',
          email: data.email ?? '',
          company: data.company || null,
          phone: data.phone || null,
          message: data.message || null,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(typeof body.detail === 'string' ? body.detail : 'Could not send. Please try again.')
      }
      setStatus('sent')
    } catch (err) {
      setError(err.message)
      setStatus('idle')
    }
  }

  if (status === 'sent') {
    return (
      <p className="font-opensans flex items-center gap-2 rounded-xl border border-current/15 p-5 text-base">
        <span aria-hidden="true" className="icon-[lucide--circle-check] size-5 shrink-0 text-emerald-600" />
        {p.success}
      </p>
    )
  }

  const Tag = editing ? 'div' : 'form'
  return (
    <Tag onSubmit={editing ? undefined : handleSubmit} className="font-opensans grid gap-3 text-left">
      <input name="name" required placeholder="Your name" autoComplete="name" disabled={editing} className={field} />
      <input name="email" type="email" required placeholder="Email" autoComplete="email" disabled={editing} className={field} />
      {p.company === 'yes' ? <input name="company" placeholder="Company" autoComplete="organization" disabled={editing} className={field} /> : null}
      {p.phone === 'yes' ? <input name="phone" type="tel" placeholder="Phone" autoComplete="tel" disabled={editing} className={field} /> : null}
      <textarea name="message" rows={4} placeholder="What are you building?" disabled={editing} className="textarea textarea-bordered w-full rounded-lg bg-base-100 text-base text-base-content" />
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <button type={editing ? 'button' : 'submit'} disabled={editing || status === 'sending'} className="btn btn-neutral rounded-full">
        {status === 'sending' ? 'Sending…' : p.button}
      </button>
    </Tag>
  )
}
