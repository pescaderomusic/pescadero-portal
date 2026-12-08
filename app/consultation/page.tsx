'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

import { L } from '@/lib/litho'
import PortalBar from '@/components/PortalBar'
const NAVY = '#0D1B2A'
const BLUE = '#44BEC7'
const RED  = '#C8202A'

const DAYS_OF_WEEK = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function fmt12(hour: number) {
  const h = hour % 12 || 12
  return `${h}:00 ${hour < 12 ? 'AM' : 'PM'}`
}

export default function ConsultationPage() {
  const router = useRouter()
  const [availability, setAvailability] = useState<any[]>([])
  const [booking, setBooking]           = useState<any>(null)
  const [loading, setLoading]           = useState(true)
  const [userId, setUserId]             = useState('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [notes, setNotes]               = useState('')
  const [submitting, setSubmitting]     = useState(false)
  const [done, setDone]                 = useState(false)
  const [alreadyRequested, setAlreadyRequested] = useState(false)
  const [viewMonth, setViewMonth]       = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/auth/login'); return }
      setUserId(user.id)
      const [{ data: avail }, { data: book }, { data: existing }] = await Promise.all([
        supabase.from('availability').select('*').eq('active', true).order('day'),
        supabase.from('bookings').select('*').eq('client_id', user.id).single(),
        supabase.from('consultation_requests').select('id,status').eq('client_id', user.id).in('status', ['pending','accepted']).limit(1),
      ])
      setAvailability(avail || [])
      setBooking(book)
      if (existing && existing.length > 0) setAlreadyRequested(true)
      setLoading(false)
    })
  }, [router])

  // Check if a date is available
  const isAvailable = (date: Date) => {
    const now = new Date()
    now.setHours(0,0,0,0)
    if (date <= now) return false
    const dayOfWeek = date.getDay()
    return availability.some(a => a.day === dayOfWeek)
  }

  // Build calendar grid for current view month
  const buildCalendar = () => {
    const { year, month } = viewMonth
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: (Date | null)[] = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))
    return cells
  }

  const toDateStr = (d: Date) => d.toISOString().split('T')[0]

  const getTimeSlots = () => {
    if (!selectedDate) return []
    const dow = new Date(selectedDate + 'T12:00:00').getDay()
    const avail = availability.find(a => a.day === dow)
    if (!avail) return []
    const slots = []
    for (let h = avail.start_hour; h < avail.end_hour; h++) slots.push(fmt12(h))
    return slots
  }

  const handleSubmit = async () => {
    if (!selectedDate || !selectedTime) return
    setSubmitting(true)
    const supabase = createClient()
    const { error } = await supabase.from('consultation_requests').insert({
      client_id: userId, booking_id: booking?.id,
      requested_date: selectedDate, requested_time: selectedTime,
      notes: notes.trim() || null, status: 'pending',
    })
    if (!error) {
      fetch('/api/notify/consultation-request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: userId, date: selectedDate, time: selectedTime }),
      }).catch(() => {})
      setDone(true)
    }
    setSubmitting(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'rgba(7,17,26,0.7)', fontFamily: L.body }}>Loading…</p>
    </div>
  )

  if (done) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: L.body, padding: 24 }}>
      <div style={{ maxWidth: 480, textAlign: 'center' }}>
        <div style={{ fontSize: 56, marginBottom: 20 }}>🎉</div>
        <h2 style={{ fontFamily: L.serif, fontSize: 26, color: L.ink, margin: '0 0 12px' }}>Request Sent!</h2>
        <p style={{ fontSize: 13, color: L.ink2, lineHeight: 1.7, margin: '0 0 8px' }}>
          Your request for <strong style={{ color: L.tealInk }}>{selectedTime} on {new Date(selectedDate! + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</strong> has been sent to Garrett.
        </p>
        <p style={{ fontSize: 12, color: 'rgba(7,17,26,0.6)', margin: '0 0 28px' }}>He'll confirm via your preferred contact method shortly.</p>
        <Link href="/dashboard" style={{ fontFamily: L.label, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', boxShadow: `3px 3px 0 ${L.ink}`, padding: '12px 28px', background: RED, color: L.cream, textDecoration: 'none', fontSize: 13, }}>
          Back to Dashboard →
        </Link>
      </div>
    </div>
  )

  if (alreadyRequested) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: L.body, padding: 24 }}>
      <div style={{ maxWidth: 480, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 20 }}>📞</div>
        <h2 style={{ fontFamily: L.serif, fontSize: 24, color: L.ink, margin: '0 0 12px' }}>Request Already Submitted</h2>
        <p style={{ fontSize: 13, color: L.ink2, lineHeight: 1.7, margin: '0 0 28px' }}>
          You already have a pending request. Garrett will reach out to confirm. Need to change it? Email <a href="mailto:garrett@pescaderomusic.com" style={{ color: L.tealInk }}>garrett@pescaderomusic.com</a>.
        </p>
        <Link href="/dashboard" style={{ fontFamily: L.label, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', boxShadow: `3px 3px 0 ${L.ink}`, padding: '12px 28px', background: RED, color: L.cream, textDecoration: 'none', fontSize: 13, }}>
          Back to Dashboard →
        </Link>
      </div>
    </div>
  )

  const cells = buildCalendar()
  const { year, month } = viewMonth
  const now = new Date()
  const canGoPrev = !(year === now.getFullYear() && month === now.getMonth())

  const prevMonth = () => setViewMonth(v => {
    const d = new Date(v.year, v.month - 1, 1)
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  const nextMonth = () => setViewMonth(v => {
    const d = new Date(v.year, v.month + 1, 1)
    return { year: d.getFullYear(), month: d.getMonth() }
  })

  const timeSlots = getTimeSlots()

  return (
    <div style={{ minHeight: '100vh', background: L.cream, fontFamily: L.body }}>
      <PortalBar />

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '36px 24px 80px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', fontFamily: L.label, color: RED }}>Step 02 — Initial Consultation</p>
          <h1 style={{ margin: '0 0 10px', fontFamily: L.serif, fontSize: 28, color: L.ink }}>Request a Call</h1>
          <p style={{ margin: 0, fontSize: 13, color: 'rgba(7,17,26,0.75)', lineHeight: 1.6, maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
            Pick a day and time. Garrett will confirm and initiate the call.
          </p>
        </div>

        {/* Calendar */}
        <div style={{ background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, overflow: 'hidden', marginBottom: 16 }}>

          {/* Month header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid rgba(7,17,26,0.14)' }}>
            <button onClick={prevMonth} disabled={!canGoPrev} style={{ background: 'none', border: 'none', color: canGoPrev ? 'rgba(7,17,26,0.35)' : 'rgba(7,17,26,0.16)', fontSize: 18, cursor: canGoPrev ? 'pointer' : 'default', padding: '4px 10px' }}>‹</button>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: L.ink }}>{MONTHS[month]} {year}</p>
            <button onClick={nextMonth} style={{ background: 'none', border: 'none', color: L.ink2, fontSize: 18, cursor: 'pointer', padding: '4px 10px' }}>›</button>
          </div>

          {/* Day labels */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', padding: '10px 12px 4px' }}>
            {DAYS_OF_WEEK.map(d => (
              <div key={d} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, color: 'rgba(7,17,26,0.55)', letterSpacing: '0.5px', paddingBottom: 6 }}>{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, padding: '0 12px 14px' }}>
            {cells.map((date, i) => {
              if (!date) return <div key={i} />
              const avail   = isAvailable(date)
              const dateStr = toDateStr(date)
              const selected = selectedDate === dateStr
              const isToday  = toDateStr(date) === toDateStr(new Date())

              return (
                <button
                  key={i}
                  disabled={!avail}
                  onClick={() => { setSelectedDate(dateStr); setSelectedTime(null) }}
                  style={{
                    aspectRatio: '1',
                    border: selected ? `2px solid ${RED}` : isToday ? `1px solid rgba(68,190,199,0.4)` : '1px solid transparent',
                    background: selected ? RED : avail ? 'rgba(68,190,199,0.12)' : 'transparent',
                    color: selected ? L.cream : avail ? L.tealInk : 'rgba(7,17,26,0.32)',
                    fontWeight: avail ? 700 : 400,
                    fontSize: 13,
                    cursor: avail ? 'pointer' : 'default',
                    fontFamily: L.body,
                    transition: 'all 0.1s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, padding: '10px 16px', borderTop: '1px solid rgba(7,17,26,0.14)', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 10, height: 10, background: 'rgba(68,190,199,0.2)', border: `1px solid ${BLUE}` }} />
              <span style={{ fontSize: 10, color: 'rgba(7,17,26,0.65)' }}>Available</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 10, height: 10, background: RED }} />
              <span style={{ fontSize: 10, color: 'rgba(7,17,26,0.65)' }}>Selected</span>
            </div>
          </div>
        </div>

        {/* Time picker */}
        {selectedDate && (
          <div style={{ background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, padding: '20px', marginBottom: 16 }}>
            <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', fontFamily: L.label, color: 'rgba(7,17,26,0.6)' }}>2. Pick a Time</p>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: 'rgba(7,17,26,0.7)' }}>
              {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {timeSlots.map(t => (
                <button key={t} onClick={() => setSelectedTime(t)} style={{ padding: '9px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 600, border: `1px solid ${selectedTime === t ? RED : 'rgba(7,17,26,0.19)'}`, background: selectedTime === t ? RED : 'rgba(7,17,26,0.14)', color: selectedTime === t ? 'white' : 'rgba(7,17,26,0.35)', fontFamily: L.body, transition: 'all 0.15s' }}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {selectedTime && (
          <div style={{ background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, padding: '20px', marginBottom: 20 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', fontFamily: L.label, color: 'rgba(7,17,26,0.6)' }}>3. Anything Garrett Should Know? (Optional)</p>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Questions, event details, anything on your mind…" style={{ width: '100%', height: 80, padding: '11px 14px', background: 'rgba(7,17,26,0.054)', border: '1px solid rgba(7,17,26,0.19)', color: L.ink, fontSize: 13, fontFamily: L.body, resize: 'vertical', outline: 'none', boxSizing: 'border-box' as const }} />
          </div>
        )}

        {/* Submit */}
        {selectedDate && selectedTime && (
          <button onClick={handleSubmit} disabled={submitting} style={{ width: '100%', padding: '14px', border: 'none', background: submitting ? 'rgba(200,32,42,0.5)' : RED, color: L.cream, fontSize: 14, fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: L.body, boxShadow: `3px 3px 0 ${L.ink}`}}>
            {submitting ? 'Submitting…' : `Request Call — ${new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${selectedTime} →`}
          </button>
        )}

        {availability.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px', background: L.card, boxShadow: `4px 4px 0 ${L.ink}` }}>
            <p style={{ fontSize: 13, color: 'rgba(7,17,26,0.7)', margin: 0 }}>No availability set yet. Email <a href="mailto:garrett@pescaderomusic.com" style={{ color: L.tealInk }}>garrett@pescaderomusic.com</a> to schedule directly.</p>
          </div>
        )}
      </div>
    </div>
  )
}
