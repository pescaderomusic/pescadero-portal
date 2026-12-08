import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DashboardNav from '@/components/DashboardNav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  return (
    <div style={{ minHeight: '100vh', background: '#F5EFE0', color: '#07111A' }}>
      <DashboardNav
        userName={profile?.full_name || user.email || ''}
        userInitials={getInitials(profile?.full_name || user.email || '')}
      />
      <main style={{ maxWidth: 860, margin: '0 auto', padding: '24px 16px 64px' }}>
        {children}
      </main>
    </div>
  )
}

function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}
