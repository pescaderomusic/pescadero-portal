'use client'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import { L } from '@/lib/litho'


const GARRETT_ID = '14d81e15-efb6-4a6a-904b-91f9c48899df'

interface Props {
  userName: string
  userInitials: string
}

export default function DashboardNav({ userName, userInitials }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email === 'garrett@pescaderomusic.com') setIsAdmin(true)
    })
  }, [])

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  const onAdmin = pathname === '/admin'

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: L.cream,
      borderBottom: `2px solid ${L.ink}`,
      padding: '0 16px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      height: 60,
    }}>
      <style>{`
        @media (min-width: 641px) {
          .dn-home { display: flex !important; }
          .dn-signout-label { display: inline !important; }
        }
      `}</style>

      {/* Left: Logo + wordmark + home */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: L.ink }}>
          <img src={L.logo} alt="Pescadero Music" style={{ height: 34, width: 34, objectFit: 'contain', flexShrink: 0 }} />
          <span style={{ fontFamily: L.serif, fontSize: 18, color: L.ink }}>Pescadero Music</span>
        </Link>
        <Link className="dn-home" href="/" style={{
          display: 'none',
          fontSize: 11, color: L.ink2,
          textDecoration: 'none', letterSpacing: '0.16em',
          textTransform: 'uppercase', fontFamily: L.label,
          borderLeft: `1px solid ${L.rule}`,
          paddingLeft: 14, alignItems: 'center',
        }}>
          ← Home
        </Link>
      </div>

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

        {/* Admin/Client toggle */}
        {isAdmin && (
          <button
            onClick={() => router.push(onAdmin ? '/dashboard' : '/admin')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: onAdmin ? L.tealBg : 'transparent',
              border: `1px solid ${onAdmin ? L.tealInk : L.rule}`,
              padding: '6px 10px',
              fontSize: 11, fontFamily: L.label, letterSpacing: '0.14em', textTransform: 'uppercase',
              color: onAdmin ? L.tealInk : L.ink2,
              cursor: 'pointer', whiteSpace: 'nowrap',
            }}
          >
            {onAdmin ? 'Client View' : 'Admin View'}
          </button>
        )}

        {/* Avatar */}
        <div title={userName} style={{
          width: 32, height: 32, borderRadius: '50%',
          background: L.ink,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12, fontFamily: L.label, letterSpacing: '0.08em',
          fontWeight: 500, color: L.cream, flexShrink: 0,
        }}>
          {userInitials}
        </div>

        {/* Sign out — icon on mobile, text on desktop */}
        <button
          onClick={handleSignOut}
          aria-label="Sign out"
          style={{
            background: 'transparent',
            border: `1px solid ${L.rule}`,
            padding: '6px 10px', minHeight: 32,
            fontSize: 11, fontFamily: L.label, letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: L.ink2,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <span className="dn-signout-label" style={{ display: 'none' }}>Sign Out </span>
          <span style={{ fontSize: 13 }}>↪</span>
        </button>
      </div>
    </header>
  )
}
