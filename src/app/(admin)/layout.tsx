import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { LanguageProvider } from '@/components/LanguageProvider';
import { Sidebar } from '@/components/admin/Sidebar';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const adminDb = createAdminClient();
  const { data: profile, error } = await adminDb
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('[LeadRadar] Error consultando perfil en AdminLayout:', error.message);
  }

  const metaRole = user.app_metadata?.role as string | undefined;
  const effectiveRole = error ? '' : (profile?.role ?? metaRole ?? '');
  const displayEmail = profile?.email || user.email || '';

  if (effectiveRole !== 'admin' && effectiveRole !== 'staff') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 text-center shadow-sm space-y-4">
          <h1 className="text-lg font-bold text-slate-900">Acceso restringido</h1>
          <p className="text-sm text-slate-600">
            Tu cuenta ({user.email}) tiene rol <strong>{effectiveRole || 'desconocido'}</strong>.
            {error && (
              <span className="block mt-2 text-xs text-red-600">
                No se pudo verificar tu perfil en este momento.
              </span>
            )}
          </p>
          <div className="flex items-center justify-center gap-3 pt-1">
            <Link
              href="/portal"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
            >
              Ir al Portal de Contratistas
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition"
            >
              Inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <LanguageProvider>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar userEmail={displayEmail} userRole={effectiveRole} />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
      </div>
    </LanguageProvider>
  );
}
