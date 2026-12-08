'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const NAVY = '#0D1B2A'
const BLUE = '#44BEC7'
const RED  = '#D62828'
const GREEN = '#4CAF50'
const TEAL  = '#4FB9AF'
const GARRETT_ID = '14d81e15-efb6-4a6a-904b-91f9c48899df'

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 13px', borderRadius: 8,
  border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
  color: 'white', fontSize: 14, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 11, fontWeight: 700,
  letterSpacing: '1.5px', textTransform: 'uppercase',
  color: 'rgba(255,255,255,0.4)', marginBottom: 6,
}

export default function ContractEditorPage({ params }: { params: { clientId: string } }) {
  const router  = useRouter()
  const [client,  setClient]  = useState<any>(null)
  const [booking, setBooking] = useState<any>(null)
  const [inquiry, setInquiry] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [sending, setSending] = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [sent,    setSent]    = useState(false)
  const [texting, setTexting] = useState(false)
  const [texted,  setTexted]  = useState(false)
  const [error,   setError]   = useState('')

  const [packagePrice,   setPackagePrice]   = useState('')
  const [packageType,    setPackageType]    = useState('dance_dj')
  const [travelFee,      setTravelFee]      = useState('0')
  const [depositAmount,  setDepositAmount]  = useState('500')
  const [salesTaxRate,   setSalesTaxRate]   = useState('0')
  const [specialNotes,   setSpecialNotes]   = useState('')
  const [garrettMessage, setGarrettMessage] = useState('')

  const pkg     = parseFloat(packagePrice)  || 0
  const travel  = parseFloat(travelFee)     || 0
  const taxRate = parseFloat(salesTaxRate)  || 0
  const deposit = parseFloat(depositAmount) || 0
  const subtotal       = pkg + travel
  const salesTaxAmount = subtotal * (taxRate / 100)
  const totalDue       = subtotal + salesTaxAmount
  const finalPayment   = totalDue - deposit

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || user.id !== GARRETT_ID) { router.push('/dashboard'); return }
      Promise.all([
        supabase.from('profiles').select('*').eq('id', params.clientId).single(),
        supabase.from('bookings').select('*').eq('client_id', params.clientId).single(),
        supabase.from('inquiry_submissions').select('*').eq('client_id', params.clientId).single(),
        supabase.from('contracts').select('*').eq('client_id', params.clientId).single(),
      ]).then(([pRes, bRes, iRes, cRes]) => {
        setClient(pRes.data)
        setBooking(bRes.data)
        setInquiry(iRes.data)
        if (cRes.data) {
          const c = cRes.data
          setPackagePrice(c.package_price?.toString() || '')
          setPackageType(c.package_type || (Number(c.package_price) >= 700 ? 'full_service' : 'dance_dj'))
          setTravelFee(c.travel_fee?.toString() || '0')
          setDepositAmount(c.deposit_amount?.toString() || '500')
          setSalesTaxRate(c.sales_tax_rate?.toString() || '0')
          setSpecialNotes(c.special_notes || '')
          setGarrettMessage(c.garrett_message || '')
        } else if (bRes.data?.event_date) {
          setPackageType('dance_dj')
          setPackagePrice('599')
        }
        setLoading(false)
      })
    })
  }, [params.clientId, router])

  const save = async (): Promise<boolean> => {
    if (!packagePrice) { setError('Package price is required.'); return false }
    setSaving(true); setError('')
    const supabase = createClient()
    const { error: err } = await supabase.from('contracts').upsert({
      client_id:            params.clientId,
      booking_id:           booking?.id,
      package_price:        pkg,
      package_type:         packageType,
      travel_fee:           travel,
      deposit_amount:       deposit,
      final_payment_amount: finalPayment,
      sales_tax_rate:       taxRate,
      sales_tax_amount:     salesTaxAmount,
      total_due:            totalDue,
      special_notes:        specialNotes,
      garrett_message:      garrettMessage,
      status:               'draft',
    }, { onConflict: 'client_id' })
    if (err) { setError('Save failed: ' + err.message); setSaving(false); return false }
    setSaved(true); setSaving(false)
    setTimeout(() => setSaved(false), 3000)
    return true
  }

  // Saves the draft and marks the contract sent. Shared by email and text.
  const markSent = async () => {
    const saveOk = await save()
    if (!saveOk) return false
    setError('')
    const supabase = createClient()

    const { error: contractErr } = await supabase.from('contracts').update({ status: 'sent' }).eq('client_id', params.clientId)
    if (contractErr) { setError('Failed to mark contract as sent: ' + contractErr.message); return false }

    const { error: bookingErr } = await supabase.from('bookings').update({ step_contract: 'sent' }).eq('client_id', params.clientId)
    if (bookingErr) { setError('Contract marked sent, but the booking step failed to update: ' + bookingErr.message); return false }

    if (inquiry?.id) {
      await supabase.from('inquiry_submissions').update({ status: 'converted', contract_sent: true }).eq('id', inquiry.id)
    }
    return true
  }

  const textBody = () => {
    const first = (client?.full_name || '').split(' ')[0] || 'there'
    const msg = garrettMessage.trim() || `Hi ${first}! Your Pescadero Music service agreement is ready to review and sign.`
    return `${msg}\n\nFirst time signing in? Tap "Forgot password" to set one.\n\nReview & sign here:\nhttps://pescaderomusic.com/contract`
  }

  const textToClient = async () => {
    const phone = (inquiry?.phone || client?.phone || '').replace(/[^\d+]/g, '')
    if (!phone) { setError('No phone number on file for this client.'); return }
    setTexting(true)
    const ok = await markSent()
    setTexting(false)
    if (!ok) return
    setTexted(true)
    const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
    window.location.href = `sms:${phone}${isApple ? '&' : '?'}body=${encodeURIComponent(textBody())}`
  }

  const sendToClient = async () => {
    const saveOk = await save()
    if (!saveOk) return

    setSending(true)
    setError('')
    const supabase = createClient()

    const { error: contractErr } = await supabase.from('contracts').update({ status: 'sent' }).eq('client_id', params.clientId)
    if (contractErr) { setError('Failed to mark contract as sent: ' + contractErr.message); setSending(false); return }

    const { error: bookingErr } = await supabase.from('bookings').update({ step_contract: 'sent' }).eq('client_id', params.clientId)
    if (bookingErr) { setError('Contract marked sent, but the booking step failed to update: ' + bookingErr.message); setSending(false); return }

    // Best-effort — an inquiry row may not exist for every client, and this shouldn't block the send.
    if (inquiry?.id) {
      await supabase.from('inquiry_submissions').update({ status: 'converted', contract_sent: true }).eq('id', inquiry.id)
    }

    try {
      const res = await fetch('/api/admin/notify-contract-sent', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: params.clientId }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Request failed: ${res.status}`)
      }
      setSent(true)
    } catch (e: any) {
      setError('Contract saved, but the notification email failed to send: ' + (e?.message || 'unknown error') + '. Text or email the client directly.')
    }
    setSending(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'Poppins, sans-serif' }}>Loading…</p>
    </div>
  )

  const prefersText = /text|sms|phone|call/i.test(inquiry?.preferred_contact || '')

  const eventDate = booking?.event_date
    ? new Date(booking.event_date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : 'Date TBD'
  const dow = booking?.event_date
    ? new Date(booking.event_date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' })
    : null

  return (
    <div style={{ minHeight: '100vh', background: NAVY, fontFamily: 'Poppins, sans-serif', color: 'white' }}>

      <div style={{ background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <button onClick={() => router.push(`/admin/client/${params.clientId}`)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.3)', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
          ← {client?.full_name}
        </button>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>Contract Editor</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={save} disabled={saving} style={{ padding: '8px 18px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: saved ? GREEN : 'rgba(255,255,255,0.55)', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Draft'}
          </button>
          <button onClick={textToClient} disabled={texting} style={{ padding: '8px 18px', borderRadius: 7, border: `1px solid ${prefersText ? RED : 'rgba(255,255,255,0.15)'}`, background: prefersText && !texted ? RED : 'transparent', color: texted ? GREEN : 'white', fontSize: 12, fontWeight: 700, cursor: texting ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {texting ? 'Opening…' : texted ? '✓ Text Opened' : 'Send via Text'}
          </button>
          <button onClick={sendToClient} disabled={sending || sent} style={{ padding: '8px 20px', borderRadius: 7, border: prefersText ? '1px solid rgba(255,255,255,0.15)' : 'none', background: sent ? GREEN : prefersText ? 'transparent' : RED, color: 'white', fontSize: 12, fontWeight: 700, cursor: sending || sent ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
            {sending ? 'Sending…' : sent ? '✓ Emailed' : 'Send via Email'}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 840, margin: '0 auto', padding: '36px 24px' }}>

        {error && <div style={{ padding: '10px 16px', borderRadius: 8, background: 'rgba(214,40,40,0.1)', border: '1px solid rgba(214,40,40,0.25)', color: '#ff6b6b', fontSize: 13, marginBottom: 24 }}>{error}</div>}

        {/* Client & Event Info */}
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '20px 24px', marginBottom: 28 }}>
          <p style={{ margin: '0 0 12px', fontSize: 10, letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Client & Event</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              ['Client', client?.full_name],
              ['Email', inquiry?.email],
              ['Phone', inquiry?.phone],
              ['Preferred Contact', inquiry?.preferred_contact],
              ['Couple / Event Name', inquiry?.couple_names || inquiry?.event_name],
              ['Event Type', Array.isArray(inquiry?.event_types) ? inquiry.event_types.join(', ') : inquiry?.event_type],
              ['Event Date', eventDate],
              ['Start Time', inquiry?.start_time],
              ['End Time', inquiry?.end_time],
              ['Venue', inquiry?.venue_name],
              ['Address', inquiry?.venue_address],
              ['Setting', inquiry?.indoor_outdoor],
              ['Guests', inquiry?.attendance],
              ['How They Found Us', inquiry?.hear_about || inquiry?.how_did_you_hear],
              ['Vendor', inquiry?.vendor_name ? `${inquiry.vendor_name}${inquiry.vendor_type ? ` (${inquiry.vendor_type})` : ''}` : null],
            ].filter(([, v]) => v).map(([label, value]) => (
              <div key={label as string}>
                <p style={{ margin: '0 0 2px', fontSize: 10, color: 'rgba(255,255,255,0.3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>{label}</p>
                <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{value || '—'}</p>
              </div>
            ))}
          </div>
          {dow && (
            <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, background: 'rgba(68,190,199,0.08)', border: '1px solid rgba(68,190,199,0.15)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: BLUE, fontWeight: 600 }}>
                {dow} — Suggested rate: {dow === 'Saturday' ? '$1,500' : (dow === 'Friday' || dow === 'Thursday') ? '$1,400' : '$1,200'}
              </span>
            </div>
          )}
        </div>

        {/* Inquiry Notes & Services */}
        {(inquiry?.additional_details || inquiry?.additional_notes || inquiry?.services_requested?.length) && (
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '16px 20px', marginBottom: 28 }}>
            <p style={{ margin: '0 0 12px', fontSize: 10, letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>Inquiry Notes & Services</p>
            {inquiry?.services_requested?.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: '0 0 6px', fontSize: 10, color: 'rgba(255,255,255,0.25)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>Services Requested</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {inquiry.services_requested.map((s: string) => (
                    <span key={s} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: 'rgba(79,185,175,0.1)', border: '1px solid rgba(79,185,175,0.25)', color: "#4FB9AF" }}>{s}</span>
                  ))}
                </div>
              </div>
            )}
            {(inquiry?.additional_notes || inquiry?.additional_details) && (
              <div>
                <p style={{ margin: '0 0 6px', fontSize: 10, color: 'rgba(255,255,255,0.25)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>Additional Notes</p>
                <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>{inquiry.additional_notes || inquiry.additional_details}</p>
              </div>
            )}
          </div>
        )}

        {/* Investment */}
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '24px', marginBottom: 20 }}>
          <p style={{ margin: '0 0 20px', fontSize: 10, letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>Investment</p>
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Package *</label>
            <select
              style={inputStyle}
              value={packageType}
              onChange={e => {
                const val = e.target.value
                setPackageType(val)
                if (val === 'dance_dj') setPackagePrice('599')
                if (val === 'full_service') setPackagePrice('749')
              }}
            >
              <option value="dance_dj">Dance DJ — $599</option>
              <option value="full_service">Full-Service Sound — $749</option>
              <option value="custom">Custom / Other</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px', marginBottom: 16 }}>
            <div>
              <label style={labelStyle}>Package Price ($) *</label>
              <input style={inputStyle} type="number" value={packagePrice} onChange={e => setPackagePrice(e.target.value)} placeholder="599" />
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>Dance DJ $599 · Full-Service Sound $749</p>
            </div>
            <div>
              <label style={labelStyle}>Travel Fee ($)</label>
              <input style={inputStyle} type="number" value={travelFee} onChange={e => setTravelFee(e.target.value)} placeholder="0" />
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>0 if within 60mi of Provo</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px', marginBottom: 20 }}>
            <div>
              <label style={labelStyle}>Deposit Amount ($)</label>
              <input style={inputStyle} type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} placeholder="500" />
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>Deposit is 50% of package price</p>
            </div>
            <div>
              <label style={labelStyle}>Sales Tax Rate (%)</label>
              <input style={inputStyle} type="number" value={salesTaxRate} onChange={e => setSalesTaxRate(e.target.value)} placeholder="0" step="0.01" />
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 16 }}>
            {[
              ['Package', `$${pkg.toFixed(2)}`],
              ['Travel Fee', `$${travel.toFixed(2)}`],
              taxRate > 0 ? [`Sales Tax (${taxRate}%)`, `$${salesTaxAmount.toFixed(2)}`] : null,
            ].filter(Boolean).map(row => (
              <div key={row![0]} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>{row![0]}</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>{row![1]}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <span style={{ fontSize: 14, color: 'white', fontWeight: 700 }}>Total Due</span>
              <span style={{ fontSize: 14, color: BLUE, fontWeight: 700 }}>${totalDue.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>Deposit</span>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>${deposit.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 0' }}>
              <span style={{ fontSize: 15, color: 'white', fontWeight: 700 }}>Final Payment Due</span>
              <span style={{ fontSize: 15, color: RED, fontWeight: 700 }}>${finalPayment.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Notes & Message */}
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '24px', marginBottom: 28 }}>
          <p style={{ margin: '0 0 16px', fontSize: 10, letterSpacing: '2px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)' }}>Notes & Message</p>
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Special Notes (visible on contract)</label>
            <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={specialNotes} onChange={e => setSpecialNotes(e.target.value)} placeholder="Any special arrangements or additions to the standard service…" />
          </div>
          <div>
            <label style={labelStyle}>Message to Client</label>
            <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={garrettMessage} onChange={e => setGarrettMessage(e.target.value)} placeholder="Hi [Name], excited to work with you! Here's your service agreement…" />
          </div>
        </div>

      </div>
    </div>
  )
}
