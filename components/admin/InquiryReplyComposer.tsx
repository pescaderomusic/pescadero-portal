'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

const BLUE  = '#44BEC7'
const GOLD  = '#F5A623'
const CREAM = '#F5EFE0'

type Inquiry = {
  id: string
  status: string | null
  first_name: string | null
  email: string | null
  phone: string | null
  preferred_contact: string | null
  event_name: string | null
  event_date: string | null
  start_time: string | null
  end_time: string | null
  venue_name: string | null
  venue_address: string | null
  attendance: string | null
  wedding_package: string | null
  services_requested: string[] | null
  couple_names?: string | null
}

function fmtTime(t: string | null) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  if (isNaN(h)) return t
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m || 0).padStart(2, '0')} ${ampm}`
}

function fmtLongDate(d: string | null) {
  if (!d) return ''
  const date = new Date(d.includes('T') ? d : d + 'T12:00:00')
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

function daysOut(d: string | null) {
  if (!d) return null
  const date = new Date(d.includes('T') ? d : d + 'T12:00:00')
  return Math.round((date.getTime() - Date.now()) / 86400000)
}

// Who to congratulate. Couple names are saved as "Emily & James".
// If the person writing is one of the couple, it's "you and James";
// if not (a parent or planner), it's "Emily and James".
function congratsTarget(inq: Inquiry) {
  const raw = (inq.couple_names || '').trim()
  if (!raw) return ''
  const names = raw.split(/\s*(?:&|\band\b|,|\+)\s*/i).map(p => p.trim().split(' ')[0]).filter(Boolean)
  if (names.length === 0) return ''
  const me = (inq.first_name || '').trim().toLowerCase()
  const others = names.filter(n => n.toLowerCase() !== me)
  if (others.length < names.length) return others.length ? `you and ${others[0]}` : ''
  // Older inquiries saved just the partner's name ("Tanner Bleak")
  return names.length >= 2 ? `${names[0]} and ${names[1]}` : `you and ${names[0]}`
}

function buildAutoMessage(inq: Inquiry) {
  const first = inq.first_name?.trim() || 'there'
  const congrats = congratsTarget(inq)
  const time = inq.start_time
    ? `${fmtTime(inq.start_time)}${inq.end_time ? ` – ${fmtTime(inq.end_time)}` : ''}`
    : ''
  const pkg = (inq.wedding_package || (inq.services_requested || []).join(', ')).replace(/\s+-\s+\$/, ' – $')
  const isWedding = /wedding|reception/i.test(`${inq.event_name || ''} ${(inq.services_requested || []).join(' ')}`)
  const days = daysOut(inq.event_date)

  const lines = [
    `Hey ${first}! This is DJ Garrett with Pescadero Music. Thanks for reaching out${congrats ? `, and congrats to ${congrats}!` : isWedding ? ', and congrats on the wedding!' : '!'} I\'d love to be part of ${isWedding ? "y'all's big day" : 'your event'}.`,
    ``,
    `Here's what I have so far:`,
    inq.event_date ? `📅 ${fmtLongDate(inq.event_date)}` : null,
    time ? `🕕 ${time}` : null,
    inq.venue_name ? `📍 ${inq.venue_name.trim()}` : null,
    inq.attendance ? `👥 ~${inq.attendance} guests` : null,
    pkg ? `🎶 ${pkg}` : null,
    ``,
    `Dates are booked first come, first served with a signed contract and a small retainer that goes toward your total.` +
      (days !== null && days >= 0 && days <= 42 ? ` Since your date is coming up soon, I'd recommend locking it in quickly.` : '') +
      ` If you're interested, would you be down for a quick 10-minute call to make sure I'm the right fit? After that I'll send everything over to lock in your date.`,
    ``,
    `– Garrett | Pescadero Music`,
  ]
  return lines.filter((l): l is string => typeof l === 'string').join('\n')
}

function prefersText(inq: Inquiry) {
  const p = (inq.preferred_contact || '').toLowerCase()
  if (!inq.phone) return false
  if (!inq.email) return true
  return p.includes('text') || p.includes('phone') || p.includes('call') || p.includes('sms')
}

function openMessage(inq: Inquiry, body: string, subject: string) {
  if (prefersText(inq)) {
    const to = (inq.phone || '').replace(/[^\d+]/g, '')
    const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
    window.location.href = `sms:${to}${isApple ? '&' : '?'}body=${encodeURIComponent(body)}`
  } else {
    window.location.href = `mailto:${inq.email || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }
}

export default function InquiryReplyComposer({ inquiry }: { inquiry: Inquiry }) {
  const router = useRouter()
  const viaText = prefersText(inquiry)
  const first = inquiry.first_name?.trim() || ''
  const [auto, setAuto] = useState(() => buildAutoMessage(inquiry))
  const [personal, setPersonal] = useState(`Hey ${first || 'there'}, Garrett here! `)
  const [sentAuto, setSentAuto] = useState(false)
  const [sentPersonal, setSentPersonal] = useState(false)

  const markReviewed = async () => {
    if (inquiry.status !== 'new') return
    await fetch('/api/admin/update-inquiry-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inquiryId: inquiry.id, status: 'reviewed' }),
    }).catch(() => {})
    router.refresh()
  }

  const sendAuto = () => {
    openMessage(inquiry, auto, `Your inquiry with Pescadero Music${inquiry.event_name ? ` | ${inquiry.event_name}` : ''}`)
    setSentAuto(true)
    markReviewed()
  }

  const sendPersonal = () => {
    openMessage(inquiry, personal, `Re: your ${inquiry.event_name || 'event'}`)
    setSentPersonal(true)
  }

  const label: React.CSSProperties = { margin: '0 0 6px', fontSize: 9, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase' }
  const box: React.CSSProperties = {
    width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 8, padding: '10px 12px', color: CREAM, fontSize: 12, lineHeight: 1.5, fontFamily: 'Poppins, sans-serif', resize: 'vertical',
  }
  const btn = (color: string, done: boolean): React.CSSProperties => ({
    marginTop: 8, width: '100%', minHeight: 40, fontSize: 11, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase',
    borderRadius: 6, cursor: 'pointer', border: `1px solid ${color}55`, background: done ? 'rgba(255,255,255,0.04)' : `${color}18`, color,
  })

  const channel = viaText ? 'Messages' : 'Email'

  return (
    <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
        <p style={{ ...label, margin: 0, color: BLUE }}>Reply</p>
        <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>
          via {viaText ? `text · ${inquiry.phone}` : `email · ${inquiry.email || 'no email on file'}`}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        <div>
          <p style={{ ...label, color: 'rgba(255,255,255,0.35)' }}>1 · Auto message</p>
          <textarea value={auto} onChange={e => setAuto(e.target.value)} rows={12} style={box} />
          <button type="button" onClick={sendAuto} style={btn(BLUE, sentAuto)}>
            {sentAuto ? `Opened in ${channel} ✓` : `Send auto message`}
          </button>
        </div>
        <div>
          <p style={{ ...label, color: 'rgba(255,255,255,0.35)' }}>2 · Personal note</p>
          <textarea value={personal} onChange={e => setPersonal(e.target.value)} rows={12} style={box} placeholder="Write a personal note…" />
          <button type="button" onClick={sendPersonal} style={btn(GOLD, sentPersonal)}>
            {sentPersonal ? `Opened in ${channel} ✓` : `Send personal note`}
          </button>
        </div>
      </div>
    </div>
  )
}
