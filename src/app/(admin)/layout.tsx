import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { LanguageProvider } from '@/components/LanguageProvider';
import { Sidebar } from '@/components/admin/Sidebar';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminDb = createAdminClient();
  const { data: profile, error } = await adminDb
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .single();

  if (!profile || !['admin', 'staff'].includes(profile.role)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900 mb-2">Acceso restringido</h1>
          <p className="text-sm text-slate-600 mb-4">
            Tu cuenta ({user.email}) tiene rol <strong>{profile?.role ?? 'desconocido'}</strong>.
            {error && <span className="block mt-2 text-xs text-red-600">{error.message}</span>}
          </p>
        </div>
      </div>
    );
  }

  return (
    <LanguageProvider>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar userEmail={profile.email} userRole={profile.role} />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
      </div>
    </LanguageProvider>
  );
}