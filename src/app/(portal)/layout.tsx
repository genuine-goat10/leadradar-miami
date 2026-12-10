import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { LanguageProvider } from '@/components/LanguageProvider';
import { PortalHeader } from '@/components/portal/PortalHeader';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <PortalHeader userEmail={user.email ?? ''} />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">{children}</main>
      </div>
    </LanguageProvider>
  );
}
