'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, Scale } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';

export default function PrivacyPolicyPage() {
  const { lang, setLang } = useLanguage();
  const isEs = lang === 'es';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEs ? 'Volver al inicio' : 'Back to Home'}
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-slate-300 bg-white p-0.5 text-xs font-bold shadow-2xs">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  !isEs ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2.5 py-1 rounded-lg transition ${
                  isEs ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ES
              </button>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-sky-200 px-3.5 py-1 text-xs font-semibold text-sky-800">
              <Scale className="w-3.5 h-3.5 text-sky-600" />
              <span>Ridge Dev LLC d/b/a LeadRadar Miami • Florida</span>
            </div>
          </div>
        </div>

        <header className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            <Lock className="w-4 h-4" />
            <span>{isEs ? 'Privacidad y Protección de Datos' : 'Privacy & Data Protection'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {isEs ? 'Política de Privacidad — LeadRadar Miami' : 'Privacy Policy — LeadRadar Miami'}
          </h1>
          <p className="text-xs text-slate-500">
            {isEs
              ? 'Última actualización: Enero de 2027 • Jurisdicción: Condado de Miami-Dade, Florida'
              : 'Last Updated: January 2027 • Governing Jurisdiction: Miami-Dade County, Florida'}
          </p>
          {isEs && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 leading-relaxed">
              <strong>Nota sobre el idioma:</strong> Esta traducción al español se ofrece únicamente para su comodidad. En caso de discrepancia o interpretación legal bajo las leyes de Florida, prevalecerá la versión en inglés.
            </div>
          )}
        </header>

        {isEs ? (
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Responsable del Tratamiento</h2>
              <p>
                Esta Política de Privacidad describe cómo <strong>Ridge Dev LLC</strong>, operando comercialmente como <strong>LeadRadar Miami</strong> (&quot;nosotros&quot; o la &quot;Compañía&quot;), recopila, utiliza y protege la información personal proporcionada por propietarios (&quot;Clientes&quot;) y contratistas eléctricos (&quot;Contratistas&quot;) en nuestro sitio web y plataforma SaaS.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Información que Recopilamos</h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Solicitudes de Clientes:</strong> Nombre, teléfono, correo electrónico, ciudad/código postal en Miami-Dade, descripción del trabajo eléctrico, urgencia y marca de tiempo de aceptación de los Términos de Servicio.</li>
                <li><strong>Cuentas de Contratistas:</strong> Nombre de la empresa, persona de contacto, correo electrónico, teléfono, número de licencia DBPR / Miami-Dade County, estado de verificación y registros de suscripción.</li>
                <li><strong>Datos de Facturación:</strong> Los pagos con tarjeta son procesados directamente por <strong>Stripe</strong>. No almacenamos números completos de tarjetas de crédito ni códigos CVV en nuestros servidores.</li>
                <li><strong>Datos Técnicos y Analítica:</strong> Dirección IP, tipo de navegador, eventos de conversión (Google Ads / Google Analytics) y cookies esenciales de sesión y preferencia de idioma.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. Cómo Usamos la Información</h2>
              <p>
                Utilizamos la información recopilada exclusivamente para: (a) conectar solicitudes de servicios eléctricos con contratistas independientes verificados en el área de Miami-Dade; (b) enviar notificaciones operativas por correo electrónico; (c) gestionar suscripciones y límites mensuales de prospectos; (d) prevenir fraude o spam; y (e) cumplir con obligaciones legales en Florida.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Compartición de Datos</h2>
              <p>
                <strong>No vendemos su información personal a corredores de datos externos.</strong> Cuando un Cliente envía una solicitud de servicio eléctrico, sus datos de contacto y detalles del proyecto se comparten únicamente con Contratistas independientes activos en la plataforma para que puedan cotizar el servicio solicitado. También compartimos datos mínimos necesarios con proveedores de infraestructura bajo acuerdos de confidencialidad (Supabase, Vercel, Stripe y Resend).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">5. Seguridad, Retención y Derechos del Usuario</h2>
              <p>
                Implementamos cifrado HTTPS/TLS y controles de acceso basados en roles (Row Level Security). Usted puede solicitar el acceso, corrección o eliminación de sus datos personales escribiendo a <span className="font-semibold text-slate-900">privacy@leadradarmiami.com</span> o <span className="font-semibold text-slate-900">legal@ridgedev.com</span>.
              </p>
            </section>
          </article>
        ) : (
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Data Controller &amp; Scope</h2>
              <p>
                This Privacy Policy explains how <strong>Ridge Dev LLC</strong>, doing business as <strong>LeadRadar Miami</strong> (&quot;Company,&quot; &quot;we,&quot; or &quot;us&quot;), collects, uses, and protects personal information submitted by property owners (&quot;Clients&quot;) and electrical contractors (&quot;Contractors&quot;) through our website and SaaS platform.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Information We Collect</h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Client Service Inquiries:</strong> Name, phone number, email address, Miami-Dade city/ZIP code, electrical project description, urgency level, and timestamp of Terms of Service acceptance.</li>
                <li><strong>Contractor Accounts:</strong> Company name, contact person, email, phone, DBPR / Miami-Dade County license number, verification status, and subscription records.</li>
                <li><strong>Payment Information:</strong> Card payments are processed securely by <strong>Stripe</strong>. We do not store full credit card numbers or security codes on our servers.</li>
                <li><strong>Technical &amp; Analytics Data:</strong> IP address, browser metadata, conversion events (Google Ads / Google Analytics), and essential session/language preference cookies.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. How We Use Information</h2>
              <p>
                We use collected information solely to: (a) transmit electrical service requests to verified independent Contractors serving Miami-Dade County; (b) deliver transactional email notifications; (c) administer Contractor subscriptions and monthly lead limits; (d) prevent spam, abuse, or unauthorized scraping; and (e) comply with applicable Florida laws.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Data Sharing &amp; No Sale of Personal Data</h2>
              <p>
                <strong>We do not sell your personal information to third-party data brokers.</strong> When a Client submits a service inquiry, contact and project details are shared strictly with active independent Contractors on the Platform so they may contact the Client regarding an estimate. We also rely on trusted infrastructure sub-processors (Supabase, Vercel, Stripe, and Resend) solely to operate the service.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">5. Security, Retention &amp; Your Privacy Choices</h2>
              <p>
                We protect stored records using HTTPS/TLS encryption and strict database Row Level Security (RLS). You may request access to, correction of, or deletion of your personal records at any time by contacting <span className="font-semibold text-slate-900">privacy@leadradarmiami.com</span> or <span className="font-semibold text-slate-900">legal@ridgedev.com</span>.
              </p>
            </section>
          </article>
        )}
      </div>
    </div>
  );
}
