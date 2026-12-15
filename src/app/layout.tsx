import type { Metadata } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

function resolveMetadataBase(): URL {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app')
    .trim()
    .replace(/\/+$/, '');
  try {
    return new URL(raw);
  } catch {
    return new URL('https://leadradar-miami-main.vercel.app');
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: 'LeadRadar Miami | Electricistas Verificados en Miami-Dade',
    template: '%s | LeadRadar Miami',
  },
  description:
    'Conecta con contratistas eléctricos verificados en Miami-Dade County. Paneles eléctricos, cargadores EV, emergencias y proyectos comerciales en español e inglés.',
  openGraph: {
    type: 'website',
    locale: 'es_US',
    alternateLocale: ['en_US'],
    siteName: 'LeadRadar Miami',
    title: 'LeadRadar Miami | Electricistas Verificados en Miami-Dade',
    description:
      'Solicita cotización de trabajo eléctrico en Miami-Dade County con contratistas autorizados.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LeadRadar Miami | Electricistas Verificados en Miami-Dade',
    description:
      'Conecta con contratistas eléctricos verificados en Miami-Dade County.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
    const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim();
  return (
    <html lang="es" className={jakarta.variable}>
      <body className={`${jakarta.className} bg-slate-50 text-slate-900 antialiased`}>
        {googleAdsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAdsId}`}
              strategy="afterInteractive"
            />
            <Script id="google-ads-gtag" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${googleAdsId}');
              `}
            </Script>
          </>
        )}
        {children}
      </body>
    </html>
  );
}
