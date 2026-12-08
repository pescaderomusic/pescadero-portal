import Link from 'next/link'
import { L } from '@/lib/litho'

/** Cream top bar shared by the client portal pages (agreement, payments, forms). */
export default function PortalBar({ backHref = '/dashboard', backLabel = '← Dashboard', right }: {
  backHref?: string
  backLabel?: string
  right?: React.ReactNode
}) {
  return (
    <div className="no-print" style={{
      background: L.cream, borderBottom: `2px solid ${L.ink}`, padding: '0 16px', height: 60,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', color: L.ink, minWidth: 0 }}>
        <img src={L.logo} alt="Pescadero Music" style={{ height: 34, width: 34, objectFit: 'contain', flexShrink: 0 }} />
        <span style={{ fontFamily: L.serif, fontSize: 18, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Pescadero Music</span>
      </Link>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        {right}
        {backHref && (
          <Link href={backHref} style={{ fontFamily: L.label, fontSize: 12, letterSpacing: '0.14em', textTransform: 'uppercase', color: L.ink2, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            {backLabel}
          </Link>
        )}
      </div>
    </div>
  )
}
