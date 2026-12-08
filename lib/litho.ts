// Shared look for client-facing pages: the cream "litho print" style used on the
// homepage and sign-in pages. Pages with inline styles read these values so the
// whole client portal prints from the same plates.
import type { CSSProperties } from 'react'

export const L = {
  cream: '#F5EFE0',     // page
  paper: '#F9F3E4',     // raised paper / doc panels
  card: '#F3EDDE',      // cards
  ink: '#07111A',       // text, rules, hard shadows
  ink2: '#44474B',      // secondary text
  ink3: 'rgba(7,17,26,0.5)', // hints
  rule: 'rgba(7,17,26,0.14)',
  red: '#C8202A',       // the one next action
  teal: '#44BEC7',
  tealInk: '#0B5F66',   // teal for text on cream
  tealBg: '#D6F0F2',
  gold: '#C8A96E',
  ok: '#2F7D4F',
  okInk: '#1E5634',
  okBg: '#DCEBDF',
  errBg: '#F8DCDC',
  errInk: '#8B1A20',
  serif: "Newsreader, Georgia, serif",
  label: "'futura-pt-condensed', 'Barlow Condensed', sans-serif",
  body: "'inter', system-ui, sans-serif",
  logo: '/images/logo-round.png',
}

export const page: CSSProperties = { minHeight: '100vh', background: L.cream, color: L.ink, fontFamily: L.body }
export const card: CSSProperties = { background: L.card, boxShadow: `4px 4px 0 ${L.ink}`, padding: '18px 20px' }
export const label: CSSProperties = { fontFamily: L.label, fontWeight: 500, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase' }
export const btnRed: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 46, padding: '0 20px',
  background: L.red, color: L.cream, border: 'none', borderRadius: 0, boxShadow: `3px 3px 0 ${L.ink}`,
  fontFamily: L.label, fontWeight: 500, fontSize: 14, letterSpacing: '0.14em', textTransform: 'uppercase', cursor: 'pointer', textDecoration: 'none',
}
export const btnLine: CSSProperties = {
  ...btnRed, background: 'transparent', color: L.ink, border: `2px solid ${L.ink}`, boxShadow: 'none',
}
export const input: CSSProperties = {
  width: '100%', background: '#fff', border: 'none', borderBottom: '2px solid rgba(7,17,26,0.2)', borderRadius: 0,
  padding: '11px 12px', fontSize: 16, color: L.ink, fontFamily: L.body, outline: 'none',
}
