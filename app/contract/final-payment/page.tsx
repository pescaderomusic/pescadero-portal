'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

import { L } from '@/lib/litho'
const NAVY = '#0D1B2A'
const BLUE = '#44BEC7'
const RED  = '#C8202A'

export default function FinalPaymentPage() {
  const router = useRouter()
  const [contract, setContract] = useState<any>(null)
  const [loading, setLoading]   = useState(true)
  const [paying, setPaying]     = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/auth/login'); return }
      const { data } = await supabase.from('contracts').select('*').eq('client_id', user.id).order('created_at', { ascending: false }).limit(1).single()
      setContract(data)
      setLoading(false)
    })
  }, [router])

  const handlePay = async () => {
    if (!contract) return
    setPaying(true)
    setError('')
    try {
      const res = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractId: contract.id, type: 'final' }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (data.alreadyPaid) {
          // Already paid (likely just hadn't refreshed) — resync instead of letting them retry
          const supabase = createClient()
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            const { data: fresh } = await supabase.from('contracts').select('*').eq('client_id', user.id).order('created_at', { ascending: false }).limit(1).single()
            if (fresh) setContract(fresh)
          }
          setPaying(false)
          return
        }
        throw new Error(data.error || 'Failed')
      }
      if (data.url) window.location.href = data.url
    } catch (err: any) {
      setError(err.message)
      setPaying(false)
    }
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'rgba(7,17,26,0.7)', fontFamily: L.body }}>Loading…</p>
    </div>
  )

  const finalPaid   = contract?.status === 'fully_paid'
  const depositPaid = contract?.status === 'deposit_paid' || contract?.status === 'fully_paid' || !!contract?.deposit_paid_at
  const finalAmt    = contract?.final_payment_amount ?? 0
  const dueDate     = contract?.final_payment_due
    ? new Date(contract.final_payment_due + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '7 days before your event'

  return (
    <div style={{ minHeight: '100vh', background: L.cream, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: L.body, padding: 24 }}>
      <div style={{ maxWidth: 500, width: '100%' }}>

        <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'rgba(7,17,26,0.65)', textDecoration: 'none', fontSize: 11, marginBottom: 28, letterSpacing: '1px' }}>
          ← Dashboard
        </Link>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', fontFamily: L.label, color: RED }}>Step 06 — Final Payment</p>
          <h1 style={{ margin: '0 0 8px', fontFamily: L.serif, fontSize: 28, color: L.ink }}>Balance Due</h1>
          <p style={{ margin: 0, fontSize: 13, color: 'rgba(7,17,26,0.75)' }}>Due by {dueDate}</p>
        </div>

        {finalPaid ? (
          <div style={{ background: 'rgba(76,175,80,0.08)', border: '1px solid rgba(76,175,80,0.25)', padding: '32px', textAlign: 'center' }}>
            <p style={{ fontSize: 48, margin: '0 0 16px' }}>✅</p>
            <h2 style={{ fontFamily: L.serif, color: L.ink, fontSize: 22, margin: '0 0 8px' }}>Fully Paid!</h2>
            <p style={{ fontSize: 13, color: L.ink2, margin: '0 0 24px' }}>Your booking is completely confirmed. See you on event day!</p>
            <Link href="/dashboard" style={{ fontFamily: L.label, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', boxShadow: `3px 3px 0 ${L.ink}`, display: 'inline-block', padding: '12px 28px', background: RED, color: L.cream, textDecoration: 'none', fontSize: 13, }}>
              Back to Dashboard →
            </Link>
          </div>
        ) : !depositPaid ? (
          <div style={{ background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, padding: '32px', textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: 'rgba(7,17,26,0.7)', margin: '0 0 20px' }}>Final payment is available after your deposit is paid.</p>
            <Link href="/contract/payment" style={{ fontFamily: L.label, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', boxShadow: `3px 3px 0 ${L.ink}`, display: 'inline-block', padding: '12px 24px', background: RED, color: L.cream, textDecoration: 'none', fontSize: 13, }}>
              Pay Deposit First →
            </Link>
          </div>
        ) : (
          <div style={{ background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, padding: '28px 32px' }}>

            {/* Amount */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid rgba(7,17,26,0.14)' }}>
              <div>
                <p style={{ margin: '0 0 2px', fontSize: 13, color: L.ink2 }}>Final Balance</p>
                <p style={{ margin: 0, fontSize: 11, color: 'rgba(7,17,26,0.6)' }}>{contract?.event_type || 'Live Sound Service'}</p>
              </div>
              <span style={{ fontSize: 32, fontWeight: 700, color: L.ink }}>${finalAmt}</span>
            </div>

            {/* Security note */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 22, padding: '12px 14px', background: 'rgba(68,190,199,0.06)', border: '1px solid rgba(68,190,199,0.15)' }}>
              <span style={{ fontSize: 16 }}>🔒</span>
              <p style={{ margin: 0, fontSize: 11, color: 'rgba(7,17,26,0.75)', lineHeight: 1.6 }}>
                Redirects to <strong style={{ color: L.tealInk }}>Stripe</strong> — your card is never stored by Pescadero Music.
              </p>
            </div>

            {error && (
              <div style={{ background: 'rgba(214,40,40,0.1)', border: '1px solid rgba(214,40,40,0.3)', padding: '10px 14px', marginBottom: 16, color: '#FF8A80', fontSize: 12 }}>
                {error}
              </div>
            )}

            <button onClick={handlePay} disabled={paying || finalAmt === 0} style={{ width: '100%', padding: '14px', border: 'none', background: paying ? 'rgba(200,32,42,0.5)' : RED, color: L.cream, fontSize: 14, fontFamily: L.label, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', boxShadow: `3px 3px 0 ${L.ink}`, cursor: paying ? 'not-allowed' : 'pointer' }}>
              {paying ? 'Redirecting to Stripe…' : `Pay $${finalAmt} Final Balance →`}
            </button>

            <p style={{ textAlign: 'center', marginTop: 14, fontSize: 11, color: 'rgba(7,17,26,0.55)' }}>
              Questions? Email garrett@pescaderomusic.com
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
