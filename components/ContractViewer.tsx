'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import PortalBar from '@/components/PortalBar'
import { L, btnRed, btnLine } from '@/lib/litho'

const GARRETT_ID = '14d81e15-efb6-4a6a-904b-91f9c48899df'

const NAVY  = '#07111A'
const BLUE  = '#44BEC7'
const RED   = '#C8202A'
const GREEN    = '#4CAF50'
const CREAM    = '#F5EFE0'
const UI_FONT  = "'futura-pt-condensed', 'Barlow Condensed', sans-serif"
const BODY     = "'inter', system-ui, sans-serif"
const WORDMARK = "'RetroFloral', 'Barlow Condensed', sans-serif"

export default function ContractViewer() {
  const router = useRouter()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSig,    setHasSig]    = useState(false)
  const [contract,   setContract]   = useState<any>(null)
  const [garrettSig, setGarrettSig] = useState<string | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [signed,     setSigned]     = useState(false)
  const [error,      setError]      = useState('')
  const [userEmail,  setUserEmail]  = useState('')
  const [profile,    setProfile]    = useState<any>(null)
  const [userId,     setUserId]     = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/auth/login'); return }
      const [{ data: c }, { data: s }, { data: p }] = await Promise.all([
        supabase.from('contracts').select('*').eq('client_id', user.id).single(),
        supabase.from('admin_settings').select('value').eq('key', 'garrett_signature').single(),
        supabase.from('profiles').select('full_name, phone').eq('id', user.id).single(),
      ])
      setContract(c)
      setGarrettSig(s?.value || null)
      setProfile(p)
      setUserEmail(user.email || '')
      setUserId(user.id)
      if (c?.status === 'signed' || c?.status === 'client_signed') setSigned(true)
      setLoading(false)
    })
  }, [router])

  const getPos = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    if ('touches' in e) return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY }
    return { x: ((e as React.MouseEvent).clientX - rect.left) * scaleX, y: ((e as React.MouseEvent).clientY - rect.top) * scaleY }
  }

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { x, y } = getPos(e, canvas)
    ctx.beginPath(); ctx.moveTo(x, y)
    setIsDrawing(true); e.preventDefault()
  }

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { x, y } = getPos(e, canvas)
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = L.ink
    ctx.lineTo(x, y); ctx.stroke()
    setHasSig(true); e.preventDefault()
  }

  const stopDraw = () => setIsDrawing(false)

  const clearSig = () => {
    const canvas = canvasRef.current; if (!canvas) return
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height)
    setHasSig(false)
  }

  const handleSign = async () => {
    if (!hasSig) { setError('Please sign above before continuing.'); return }
    const canvas = canvasRef.current; if (!canvas) return
    const sigData = canvas.toDataURL('image/png')
    setSubmitting(true); setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('contracts').update({
      client_signature: sigData,
      client_signed_at: new Date().toISOString(),
      status: 'client_signed',
    }).eq('client_id', user.id)
    await supabase.from('bookings').update({ step_contract: 'client_signed' }).eq('client_id', user.id)
    window.location.href = '/contract/payment'
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: L.ink2, fontFamily: BODY }}>Loading your contract...</p>
    </div>
  )

  if (!contract && userId !== GARRETT_ID) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: BODY }}>
      <div style={{ textAlign: 'center', padding: '0 24px' }}>
        <p style={{ color: L.ink2, marginBottom: 20 }}>Your contract is not ready yet. Garrett will send it soon.</p>
        <button onClick={() => router.push('/dashboard')} style={btnLine}>Back to Dashboard</button>
      </div>
    </div>
  )

  const fmtDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const eventDate  = contract?.event_date       ? fmtDate(contract?.event_date) : null
  const signedDate = contract?.client_signed_at ? new Date(contract?.client_signed_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : null
  const mockContract = !contract ? { package_price: 0, travel_fee: 0, sales_tax_rate: 0, sales_tax_amount: 0, total_due: 0, deposit_amount: 0, final_payment_amount: 0 } : null
  const c = contract || mockContract

  return (
    <div style={{ minHeight: '100vh', background: L.cream, color: L.ink, fontFamily: BODY }}>
      <style>{`
        @media (max-width: 640px) {
          .cv-parties-grid { grid-template-columns: 1fr !important; gap: 12px !important; }
          .cv-sig-grid { grid-template-columns: 1fr !important; gap: 20px !important; }
          .cv-doc-padding { padding: 20px 18px !important; }
          .cv-header-padding { padding: 22px 20px !important; }
          .cv-outer-padding { padding: 16px 10px 60px !important; }
          .cv-header-row { flex-direction: column !important; gap: 8px !important; }
          .cv-cancel-table div { flex-direction: column !important; }
        }
      `}</style>

      {/* Nav */}
      <PortalBar />

      <div className="cv-outer-padding" style={{ maxWidth: 760, margin: '0 auto', padding: '24px 16px 80px' }}>
        <div style={{ background: 'white', border: `2px solid ${L.ink}`, boxShadow: `6px 6px 0 ${L.ink}`, overflow: 'hidden' }}>

          <div className="cv-header-padding" style={{ background: L.cream, borderBottom: `2px solid ${L.ink}`, padding: '28px 32px' }}>
            <div className="cv-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ margin: '0 0 4px', fontFamily: L.serif, fontSize: 26, lineHeight: 1.1, color: L.ink }}>Pescadero Music</p>
                <p style={{ margin: 0, fontFamily: UI_FONT, fontSize: 12, letterSpacing: '0.16em', textTransform: 'uppercase', color: RED }}>Wedding Sound Service Agreement</p>
              </div>
              {signed && (
                <div style={{ padding: '4px 10px', background: L.okBg, flexShrink: 0 }}>
                  <span style={{ fontFamily: UI_FONT, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: L.okInk }}>Signed ✓</span>
                </div>
              )}
            </div>
            {contract?.garrett_message && (
              <div style={{ marginTop: 18, padding: '12px 14px', background: L.paper, borderLeft: `3px solid ${RED}` }}>
                <p style={{ margin: '0 0 4px', fontFamily: UI_FONT, fontSize: 11, color: L.ink2, textTransform: 'uppercase', letterSpacing: '0.16em' }}>Message from Garrett</p>
                <p style={{ margin: 0, fontSize: 14, color: L.ink, lineHeight: 1.6 }}>{contract?.garrett_message}</p>
              </div>
            )}
          </div>

          <div className="cv-doc-padding" style={{ padding: '28px 32px' }}>

            <section style={{ marginBottom: 28 }}>
              <SH>Parties</SH>
              <div className="cv-parties-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <IC title="Service Provider">
                  <p style={il}><strong>Garrett Eldredge</strong></p>
                  <p style={il}>Pescadero Music</p>
                  <p style={il}>garrett@pescaderomusic.com</p>
                  <p style={il}>(210) 727-9328</p>
                </IC>
                <IC title="Client">
                  <p style={il}><strong>{profile?.full_name || contract?.client_name || 'Client'}</strong></p>
                  {contract?.couple_names && <p style={il}>{contract?.couple_names}</p>}
                  <p style={il}>{userEmail}</p>
                  {profile?.phone && <p style={il}>{profile.phone}</p>}
                </IC>
              </div>
            </section>

            {(contract?.event_date || contract?.venue_name) && (
              <section style={{ marginBottom: 28 }}>
                <SH>Event Details</SH>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                  {[['Event Date', eventDate], ['Venue', contract?.venue_name], ['Address', contract?.venue_address], ['Attendance', contract?.attendance]].filter(([, v]) => v).map(([k, v]) => (
                    <div key={k as string}>
                      <p style={{ margin: '0 0 2px', fontSize: 10, fontWeight: 700, color: '#5B5E63', textTransform: 'uppercase', letterSpacing: '1px' }}>{k}</p>
                      <p style={{ margin: 0, fontSize: 13, color: '#07111A' }}>{v}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section style={{ marginBottom: 28 }}>
              <SH>{c?.package_type === 'full_service' ? 'Full-Service Sound' : c?.package_type === 'custom' ? 'Your Package' : 'Dance DJ'}</SH>
              <p style={bt}>This agreement covers the following services included in your investment — no add-ons, no hidden fees.</p>
              <div style={{ background: '#F9F3E4', padding: '16px 18px', marginBottom: 12 }}>
                {/* Package terms changed 2026-11-12 (3 hours; one wireless + one wired mic).
                    Contracts created before then keep the terms they were written with. */}
                {(() => { const newTerms = !c?.created_at || new Date(c.created_at) >= new Date('2026-11-12T00:00:00-07:00'); return c?.package_type === 'full_service' ? [
                  [newTerms ? 'Up to 3 Hours' : 'Up to 4 Hours', 'Dedicated DJ service for your reception'],
                  ['Two Independent Sound Systems', 'One for ceremony & speeches, one for the dance floor'],
                  newTerms ? ['One Wireless + One Wired Microphone', 'For vows, toasts, and announcements'] : ['Two Wireless Microphones', 'For vows, toasts, and speeches'],
                  ['DJ-Curated or Custom Playlist', 'Your call — as much or as little input as you want'],
                  ['Dance Floor Lighting', 'Handcrafted, venue-matching lighting design'],
                ] : [
                  [newTerms ? 'Up to 3 Hours' : 'Up to 4 Hours', 'Dedicated DJ service for your reception'],
                  ['One Professional Sound System', 'For your dance floor'],
                  newTerms ? ['One Wireless + One Wired Microphone', 'For toasts and announcements'] : ['Wired MC Microphone', 'For announcements and toasts'],
                  ['DJ-Curated or Custom Playlist', 'Your call — as much or as little input as you want'],
                  ['Dance Floor Lighting', 'Handcrafted, venue-matching lighting design'],
                ] })().map(([title, desc]) => (
                  <div key={title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 10 }}>
                    <span style={{ color: RED, fontWeight: 700, fontSize: 14, flexShrink: 0, marginTop: 1 }}>&#10003;</span>
                    <div><span style={{ fontSize: 13, fontWeight: 700, color: '#07111A' }}>{title}</span><span style={{ fontSize: 13, color: '#44474B' }}> — {desc}</span></div>
                  </div>
                ))}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#5B5E63', lineHeight: 1.6 }}>Travel is included within 60 miles of Provo, UT. Any travel beyond 60 miles will be noted as a travel fee in the payment schedule below.
              <p style={{ margin: '10px 0 0', fontSize: 12, color: '#5B5E63', lineHeight: 1.6, fontStyle: 'italic' }}>These services can be tailored to your specific event. Some celebrations may not require every element — we will work through the details together during your consultation.</p></p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Rates & Payment Schedule</SH>
              <div style={{ border: '1.5px solid rgba(7,17,26,0.12)', overflow: 'hidden' }}>
                {[
                  [c?.package_type === 'full_service' ? 'Full-Service Sound' : c?.package_type === 'custom' ? 'Package' : 'Dance DJ', `$${Number(contract?.package_price || 0).toFixed(2)}`],
                  Number(contract?.travel_fee) > 0 ? ['Travel Fee', `$${Number(contract?.travel_fee).toFixed(2)}`] : null,
                  Number(contract?.sales_tax_rate) > 0 ? [`Sales Tax (${contract?.sales_tax_rate}%)`, `$${Number(contract?.sales_tax_amount || 0).toFixed(2)}`] : null,
                ].filter(Boolean).map((row, i, arr) => (
                  <div key={row![0]} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: i < arr.length - 1 ? '1px solid rgba(7,17,26,0.12)' : 'none', gap: 8 }}>
                    <span style={{ fontSize: 13, color: '#07111A' }}>{row![0]}</span>
                    <span style={{ fontSize: 13, color: '#07111A', fontWeight: 600, flexShrink: 0 }}>{row![1]}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '13px 16px', background: '#F9F3E4', borderTop: '2px solid rgba(7,17,26,0.25)', gap: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#07111A' }}>Total Due</span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: L.ink, flexShrink: 0 }}>${Number(contract?.total_due || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(200,32,42,0.05)', gap: 8 }}>
                  <span style={{ fontSize: 13, color: '#44474B' }}>Deposit (due now — non-refundable)</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: RED, flexShrink: 0 }}>${Number(contract?.deposit_amount || 0).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(200,32,42,0.05)', borderTop: '1px solid rgba(214,40,40,0.1)', gap: 8 }}>
                  <span style={{ fontSize: 13, color: '#44474B' }}>Final Payment (due after planning form)</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#07111A', flexShrink: 0 }}>${Number(contract?.final_payment_amount || 0).toFixed(2)}</span>
                </div>
              </div>
            </section>

            {Number(contract?.sales_tax_rate) > 0 && (
              <section style={{ marginBottom: 28 }}>
                <SH>Sales Tax</SH>
                <p style={{ ...bt, margin: 0 }}>In accordance with applicable state and local tax regulations, sales tax may be required on services rendered by Pescadero Music. Where applicable, the tax rate is calculated based on the total service amount and itemized in the payment schedule above.</p>
              </section>
            )}

            <section style={{ marginBottom: 28 }}>
              <SH>Playlist & Program Consultation</SH>
              <p style={bt}>After your booking is confirmed, Garrett will reach out to schedule a consultation to go over your playlist and the order of events. All playlists are curated in collaboration with you — your input and song selections guide everything that gets played.</p>
              <p style={{ ...bt, margin: 0 }}>As a general rule, Pescadero Music steers away from explicit content. If you have specific preferences or questions around music content, please bring them up during your consultation and we will find the right fit together.</p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Final Planning Deadline</SH>
              <p style={bt}>To give your event the preparation it deserves, all major event details are due no later than 7 days before your event date, unless otherwise agreed upon in writing. This includes:</p>
              <div style={{ background: '#F9F3E4', padding: '14px 16px', marginBottom: 12 }}>
                {['Event timeline and schedule of moments', 'Venue address(es) and ceremony/reception layout', 'Music preferences, must-plays, and do-not-plays', 'Introductions, special announcements, and dedications', 'Vendor contacts (photographer, planner, catering, etc.)', 'Any other special requests or considerations'].map(item => (
                  <div key={item} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 6 }}>
                    <span style={{ color: RED, fontWeight: 700, flexShrink: 0, fontSize: 13 }}>—</span>
                    <span style={{ fontSize: 13, color: '#44474B', lineHeight: 1.6 }}>{item}</span>
                  </div>
                ))}
              </div>
              <p style={{ ...bt, margin: 0 }}>Your event details will be submitted via the Event Planning Form, accessible through your step tracker dashboard.</p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Venue Logistics, Site Readiness & Power</SH>
              <p style={bt}>To ensure a seamless setup, the client is responsible for providing accurate venue logistics in advance, including setup location, load-in access, stair or elevator availability, indoor/outdoor placement, power outlet locations, and any venue-specific sound restrictions or requirements.</p>
              <p style={bt}>The client and/or venue agrees to provide safe, reliable, grounded electrical power reasonably near the setup area, along with timely access for setup and teardown.</p>
              <p style={{ ...bt, margin: 0 }}>If setup location has not been finalized prior to the event, or if conflicting instructions are received, Pescadero Music may use professional judgment to determine the most suitable placement.</p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Equipment Policy</SH>
              <p style={{ ...bt, margin: 0 }}>All sound operations will remain under the supervision and control of the Pescadero Music technician at all times. Pescadero Music does not rent out or leave equipment unattended. Any damage or tampering by individuals other than the on-site technician will result in financial liability for the responsible parties.</p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Vendor Coordination</SH>
              <p style={bt}>Pescadero Music is committed to working professionally and cooperatively with all event vendors — including venue staff, photographers, videographers, planners, and caterers.</p>
              <p style={{ ...bt, margin: 0 }}>Please note that while we coordinate closely with your team, Pescadero Music is not responsible for managing or supervising third-party vendors unless specifically contracted to do so.</p>
            </section>

            <section style={{ marginBottom: 28 }}>
              <SH>Designated Day-of Contact</SH>
              <p style={{ ...bt, margin: 0 }}>The client is responsible for designating a day-of contact — a person who will be on-site and reachable during the event to coordinate with the Pescadero Music technician on logistics, setup, and any real-time decisions.</p>
            </section>

            {contract?.special_notes && (
              <section style={{ marginBottom: 28 }}>
                <SH>Special Notes</SH>
                <div style={{ background: '#F9F3E4', padding: '14px 16px', borderLeft: `3px solid ${BLUE}` }}>
                  <p style={{ margin: 0, fontSize: 13, color: '#44474B', lineHeight: 1.7 }}>{contract?.special_notes}</p>
                </div>
              </section>
            )}

            <section style={{ marginBottom: 28 }}>
              <SH>Terms & Conditions</SH>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 12, color: '#44474B', lineHeight: 1.8 }}>
                <div><strong style={{ color: '#07111A' }}>1. Deposit:</strong> The deposit is non-refundable under all circumstances and is required to secure your event date. No date is held without a paid deposit. The sole exception is in the event that Pescadero Music must cancel — in which case the deposit will be refunded in full.</div>
                <div>
                  <strong style={{ color: '#07111A' }}>2. Final Payment & Cancellation:</strong> The remaining balance is due after the planning form is submitted. In the event of cancellation, the following refund schedule applies to the final payment only — the deposit is never refunded:
                  <div className="cv-cancel-table" style={{ background: '#F9F3E4', overflow: 'hidden', marginTop: 10 }}>
                    {[['14 days – 72 hours before event', '100% refund'], ['72 – 24 hours before event', '80% refund'], ['Less than 24 hours before event', '50% refund']].map(([w, r], i) => (
                      <div key={w} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 14px', borderBottom: i < 2 ? '1px solid rgba(7,17,26,0.12)' : 'none', gap: 8 }}>
                        <span>{w}</span><span style={{ fontWeight: 700, color: '#07111A', flexShrink: 0 }}>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div><strong style={{ color: '#07111A' }}>3. Rescheduling:</strong> Events may be rescheduled between 14 days and 24 hours before the event with minimal or no additional fees, subject to availability.</div>
                <div><strong style={{ color: '#07111A' }}>4. Event Changes:</strong> Any significant changes to the event scope — including venue, date, or format — must be communicated at least 14 days in advance and may be subject to an updated agreement.</div>
                <div><strong style={{ color: '#07111A' }}>5. Weather, Safety & Incidents:</strong> For outdoor events, the client is responsible for providing a safe, covered, weather-appropriate setup area for all audio equipment.</div>
                <div><strong style={{ color: '#07111A' }}>6. Force Majeure:</strong> In the event of circumstances beyond either party's control, both parties will work together in good faith to reschedule or find a resolution.</div>
                <div><strong style={{ color: '#07111A' }}>7. Governing Agreement:</strong> The full Pescadero Music Service Policy is incorporated by reference into this agreement. By signing below, you confirm you have read and agree to all terms outlined in this document.</div>
              </div>
            </section>

            {/* Signatures */}
            <section style={{ marginBottom: signed ? 0 : 28 }}>
              <SH>Agreement & Signatures</SH>
              <div style={{ background: '#F9F3E4', padding: '14px 16px', marginBottom: 20, borderLeft: `3px solid ${BLUE}` }}>
                <p style={{ margin: 0, fontSize: 12, color: '#44474B', lineHeight: 1.7 }}>By signing below, both parties confirm they have read and agree to all terms outlined in this agreement. This contract becomes binding upon receipt of the signed document and deposit payment.</p>
              </div>
              <div className="cv-sig-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                  <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#5B5E63', textTransform: 'uppercase', letterSpacing: '1px' }}>Garrett Eldredge</p>
                  <div style={{ height: 80, border: '1.5px solid rgba(7,17,26,0.25)', background: '#F9F3E4', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {garrettSig ? <img src={garrettSig} alt="Garrett signature" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} /> : <p style={{ fontSize: 12, color: '#6B6E72', fontStyle: 'italic' }}>Garrett Eldredge</p>}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 11, color: '#6B6E72' }}>Pescadero Music — Service Provider</p>
                </div>
                <div>
                  <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#5B5E63', textTransform: 'uppercase', letterSpacing: '1px' }}>Client Signature</p>
                  {signed ? (
                    <div style={{ height: 80, border: '1.5px solid rgba(7,17,26,0.25)', background: '#F9F3E4', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {contract?.client_signature ? <img src={contract?.client_signature} alt="Client signature" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} /> : <span style={{ color: '#5B5E63', fontStyle: 'italic', fontSize: 14 }}>Signed</span>}
                    </div>
                  ) : (
                    <div style={{ border: '1.5px solid rgba(7,17,26,0.25)', overflow: 'hidden', background: 'white', cursor: 'crosshair' }}>
                      {/* Canvas height fixed at 90, width fills container — scaling handled in getPos */}
                      <canvas ref={canvasRef} width={600} height={90} onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw} onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw} style={{ display: 'block', width: '100%', height: 90, touchAction: 'none' }} />
                    </div>
                  )}
                  {!signed && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                      <p style={{ margin: 0, fontSize: 11, color: '#6B6E72' }}>Draw your signature above</p>
                      <button onClick={clearSig} style={{ fontSize: 10, color: '#5B5E63', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Clear</button>
                    </div>
                  )}
                  {signed && signedDate && <p style={{ margin: '4px 0 0', fontSize: 11, color: '#6B6E72' }}>Signed {signedDate}</p>}
                </div>
              </div>
            </section>

            {!signed && (
              <div>
                {error && <div style={{ padding: '10px 14px', background: 'rgba(200,32,42,0.08)', border: '1px solid rgba(200,32,42,0.2)', color: RED, fontSize: 13, marginBottom: 16 }}>{error}</div>}
                <div style={{ background: '#F9F3E4', border: '1.5px solid rgba(7,17,26,0.25)', padding: '16px 18px', marginBottom: 16 }}>
                  <p style={{ margin: 0, fontSize: 12, color: '#44474B', lineHeight: 1.6 }}>Upon submission of this form, you will be directed to a secure Stripe payment page to submit your <strong>${Number(contract?.deposit_amount || 0).toFixed(2)} deposit</strong>, which secures your event date.</p>
                </div>
                <button onClick={handleSign} disabled={submitting} style={{ ...btnRed, width: '100%', minHeight: 52, fontSize: 15, opacity: submitting ? 0.6 : 1, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                  {submitting ? 'Processing...' : `Sign & Pay $${Number(contract?.deposit_amount || 0).toFixed(2)} Deposit`}
                </button>
              </div>
            )}

            {signed && (
              <div style={{ textAlign: 'center', padding: '24px 0 8px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: L.okBg }}>
                  <span style={{ color: L.okInk, fontSize: 16 }}>&#10003;</span>
                  <span style={{ fontSize: 14, color: L.okInk, fontWeight: 600 }}>Signed and deposit paid — your date is secured!</span>
                </div>
                <div style={{ marginTop: 16 }}>
                  <button onClick={() => router.push('/dashboard')} style={btnLine}>Back to Dashboard</button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}

const il: React.CSSProperties = { margin: '0 0 2px', fontSize: 13, color: '#07111A' }
const bt: React.CSSProperties = { margin: '0 0 12px', fontSize: 13, color: '#44474B', lineHeight: 1.75 }

function SH({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <h3 style={{ margin: 0, fontFamily: UI_FONT, fontSize: 13, fontWeight: 500, color: '#07111A', textTransform: 'uppercase', letterSpacing: '0.16em', whiteSpace: 'nowrap' }}>{children}</h3>
      <div style={{ flex: 1, height: 1, background: 'rgba(7,17,26,0.12)' }} />
    </div>
  )
}

function IC({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#F9F3E4', padding: '14px 16px' }}>
      <p style={{ margin: '0 0 8px', fontSize: 10, fontWeight: 700, color: '#5B5E63', textTransform: 'uppercase', letterSpacing: '1px' }}>{title}</p>
      {children}
    </div>
  )
}
