'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Scale } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';

export default function TermsOfServicePage() {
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
            <ShieldCheck className="w-4 h-4" />
            <span>{isEs ? 'Acuerdo Legal Vinculante' : 'Binding Legal Agreement'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {isEs ? 'Términos de Servicio — LeadRadar Miami' : 'Terms of Service — LeadRadar Miami'}
          </h1>
          <p className="text-xs text-slate-500">
            {isEs
              ? 'Última actualización: Enero de 2027 • Jurisdicción: Condado de Miami-Dade, Florida'
              : 'Last Updated: January 2027 • Governing Jurisdiction: Miami-Dade County, Florida'}
          </p>
          {isEs && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 leading-relaxed">
              <strong>Nota sobre el idioma:</strong> Esta traducción al español se ofrece únicamente para su comodidad. En caso de discrepancia, interpretación o controversia legal bajo las leyes del Estado de Florida, prevalecerá exclusivamente la versión en inglés.
            </div>
          )}
        </header>

        {isEs ? (
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Aceptación de los Términos e Identidad Corporativa</h2>
              <p>
                Estos Términos de Servicio (&quot;Términos&quot;) constituyen un acuerdo legalmente vinculante entre usted (&quot;Usuario&quot;, &quot;Cliente&quot; o &quot;Contratista&quot;) y <strong>Ridge Dev LLC</strong>, una compañía de responsabilidad limitada de Florida que opera comercialmente bajo el nombre ficticio registrado <strong>LeadRadar Miami</strong> (la &quot;Compañía&quot; o &quot;nosotros&quot;). Al acceder al sitio web, enviar una solicitud de servicio, crear una cuenta o adquirir una suscripción, usted declara haber leído, comprendido y aceptado estos Términos y nuestra{' '}
                <Link href="/privacy" className="text-sky-700 font-semibold underline">
                  Política de Privacidad
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Naturaleza de la Plataforma; Intermediario Tecnológico Estricto</h2>
              <p>
                LeadRadar Miami opera exclusivamente como una plataforma tecnológica en línea de tipo Software como Servicio (SaaS) para la generación de contactos y directorio que transmite solicitudes de servicios eléctricos de propietarios o solicitantes (&quot;Clientes&quot;) a contratistas eléctricos independientes (&quot;Contratistas&quot;). <strong>LeadRadar Miami no es un contratista eléctrico con licencia, contratista general, ingeniero, gerente de construcción, corredor, agencia que garantice trabajos ni empleador.</strong> No cotizamos, supervisamos, inspeccionamos, dirigimos, garantizamos ni ejecutamos ningún trabajo de instalación, reparación o construcción eléctrica.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. Ausencia de Agencia, Sociedad o Relación Laboral</h2>
              <p>
                Nada de lo dispuesto en estos Términos ni en el uso de la Plataforma crea una relación de sociedad, empresa conjunta (<em>joint venture</em>), agencia, deber fiduciario, franquicia ni relación laboral entre Ridge Dev LLC y cualquier Contratista o Cliente. Los Contratistas son negocios independientes que determinan sus propios precios, horarios, herramientas, personal y métodos de ejecución.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Licencias, Seguros y Cumplimiento Normativo del Contratista</h2>
              <p>Todo Contratista que se registre o reclame prospectos (<em>leads</em>) a través de LeadRadar Miami declara y garantiza expresamente que en todo momento mientras utilice la Plataforma:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Posee una licencia activa y válida de contratista eléctrico emitida por el Departamento de Regulación Comercial y Profesional de Florida (DBPR) (por ejemplo, licencia EC o ER) y/o el Certificado de Competencia del condado de Miami-Dade requerido para el alcance del trabajo solicitado;</li>
                <li>Mantiene vigentes pólizas de seguro de responsabilidad civil general comercial y cobertura de compensación laboral (<em>workers&apos; compensation</em> o exención legal válida) conforme a la ley de Florida;</li>
                <li>Tramitará todos los permisos eléctricos municipales y del condado requeridos y ejecutará cada trabajo en estricto cumplimiento con el Código Eléctrico Nacional (NEC), el Código de Construcción de Florida y las ordenanzas locales; y</li>
                <li>Suspenderá de inmediato el reclamo de prospectos y notificará por escrito a la Compañía si su licencia o seguro vence, es suspendido o revocado.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">5. Responsabilidad del Cliente y Verificación Independiente</h2>
              <p>
                Los Clientes reconocen que LeadRadar Miami no garantiza la disponibilidad, los precios, la vigencia de licencias al momento de firmar un contrato ni la calidad de ejecución de ningún Contratista. Antes de firmar cualquier contrato de obra, autorizar trabajos o entregar un anticipo, el Cliente es el único responsable de verificar de forma independiente la licencia activa del Contratista en el portal del DBPR o del condado de Miami-Dade, confirmar su certificado de seguro y firmar un contrato escrito directo con el Contratista.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">6. Suscripciones, Créditos de Prospectos, Facturación y Política de No Reembolso</h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Facturación Recurrente:</strong> Las suscripciones de Contratistas se facturan por adelantado de manera mensual recurrente a través de nuestro procesador de pagos (Stripe) y se renuevan automáticamente salvo cancelación previa a la fecha de renovación desde el portal de facturación.</li>
                <li><strong>Calidad de Prospectos y No Exclusividad:</strong> Los datos del prospecto se transmiten tal como fueron enviados por el Cliente. No garantizamos que el Cliente responda, agende una visita, apruebe un presupuesto ni adjudique un contrato. Salvo indicación expresa por escrito en un plan específico, los prospectos no tienen garantía de exclusividad.</li>
                <li><strong>Sin Reembolsos:</strong> Todas las tarifas de suscripción y asignaciones de prospectos reclamados no son reembolsables una vez iniciado el ciclo de facturación, salvo cuando la ley de Florida lo exija expresamente o a discreción exclusiva de la Compañía ante envíos duplicados verificados del sistema.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">7. Conducta Prohibida y Prohibición de Extracción Automatizada</h2>
              <p>
                Los Usuarios se comprometen a no: (a) enviar solicitudes fraudulentas, spam o ficticias; (b) suplantar a ningún contratista con licencia ni falsificar números de licencia; (c) extraer (<em>scrape</em>), recopilar, revender o redistribuir datos de prospectos o del directorio; ni (d) eludir los mecanismos de facturación de la Plataforma.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">8. Exención de Garantías (Estatutos de Florida § 672.316)</h2>
              <p className="uppercase text-xs font-medium text-slate-800 leading-relaxed">
                LA PLATAFORMA, LOS DATOS DE PROSPECTOS Y TODOS LOS SERVICIOS RELACIONADOS SE PROPORCIONAN &quot;TAL CUAL&quot; Y &quot;SEGÚN DISPONIBILIDAD&quot;, SIN GARANTÍAS DE NINGÚN TIPO, EXPRESAS O IMPLÍCITAS. EN LA MÁXIMA MEDIDA PERMITIDA POR LAS LEYES DE FLORIDA (INCLUYENDO FLA. STAT. § 672.316), RIDGE DEV LLC RENUNCIA A TODAS LAS GARANTÍAS IMPLÍCITAS DE COMERCIABILIDAD, IDONEIDAD PARA UN FIN DETERMINADO, TITULARIDAD, NO INFRACCIÓN Y EXACTITUD O CONFIABILIDAD DE LA INFORMACIÓN ENVIADA POR LOS USUARIOS.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">9. Limitación de Responsabilidad</h2>
              <p className="uppercase text-xs font-medium text-slate-800 leading-relaxed">
                EN LA MÁXIMA MEDIDA PERMITIDA POR LAS LEYES DE FLORIDA, EN NINGÚN CASO RIDGE DEV LLC, LEADRADAR MIAMI NI SUS MIEMBROS, GERENTES, DIRECTIVOS, EMPLEADOS O AFILIADOS SERÁN RESPONSABLES POR DAÑOS INDIRECTOS, INCIDENTALES, ESPECIALES, CONSECUENTES, EJEMPLARES O PUNITIVOS, INCLUYENDO LESIONES PERSONALES, MUERTE INJUSTA, DAÑOS A LA PROPIEDAD, INCENDIOS ELÉCTRICOS, INFRACCIONES DE CÓDIGO, MULTAS DE PERMISOS, LUCRO CESANTE O DISPUTAS CONTRACTUALES DERIVADAS DE CUALQUIER PRESUPUESTO, SERVICIO O PROYECTO ENTRE UN CLIENTE Y UN CONTRATISTA. EN TODO CASO, LA RESPONSABILIDAD TOTAL ACUMULADA DE LA COMPAÑÍA NO EXCEDERÁ LA CANTIDAD MAYOR ENTRE: (A) EL TOTAL DE TARIFAS DE SUSCRIPCIÓN EFECTIVAMENTE PAGADAS POR USTED A LEADRADAR MIAMI DURANTE LOS TRES (3) MESES INMEDIATAMENTE ANTERIORES AL HECHO QUE DÉ LUGAR AL RECLAMO, O (B) CIEN DÓLARES ESTADOUNIDENSES ($100.00).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">10. Indemnización y Exoneración (Hold Harmless)</h2>
              <p>
                Usted acepta defender, indemnizar y mantener indemne a Ridge Dev LLC, LeadRadar Miami y a sus respectivos miembros, gerentes, directivos, agentes y afiliados frente a cualquier reclamo de terceros, demanda, litigio, procedimiento administrativo, multa, daño, pérdida, responsabilidad y honorarios razonables de abogados que surjan o se relacionen con: (a) su incumplimiento de estos Términos; (b) su violación de cualquier estatuto federal, de Florida o del condado de Miami-Dade, norma del DBPR, requisito de licencia o código de construcción; (c) cualquier trabajo eléctrico, estimado, reparación, instalación, daño material o lesión corporal derivada de servicios solicitados, cotizados o ejecutados mediante contactos iniciados en la Plataforma; (d) cualquier disputa de pago o incumplimiento contractual entre un Cliente y un Contratista; o (e) cualquier información falsa o engañosa enviada por usted.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">11. Arbitraje Individual Vinculante y Renuncia a Demandas Colectivas</h2>
              <p>
                Cualquier disputa o reclamo derivado de estos Términos o de la Plataforma que no se resuelva de manera informal en un plazo de treinta (30) días se resolverá exclusivamente mediante <strong>arbitraje individual definitivo y vinculante</strong> administrado en el condado de Miami-Dade, Florida, conforme al Código de Arbitraje de Florida (Fla. Stat. Capítulo 682) y la Ley Federal de Arbitraje (9 U.S.C. § 1 y ss.), en lugar de ante un tribunal, salvo que cualquiera de las partes presente un reclamo individual elegible ante el tribunal de reclamos menores (<em>small claims court</em>) del condado de Miami-Dade, Florida.
              </p>
              <p className="font-semibold text-slate-900">
                USTED Y RIDGE DEV LLC ACUERDAN QUE CADA PARTE PODRÁ PRESENTAR RECLAMOS CONTRA LA OTRA ÚNICAMENTE A TÍTULO INDIVIDUAL, Y NO COMO DEMANDANTE O MIEMBRO DE UN GRUPO EN NINGÚN PROCEDIMIENTO COLECTIVO, CONSOLIDADO O REPRESENTATIVO.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">12. Ley Aplicable, Jurisdicción y Divisibilidad</h2>
              <p>
                Estos Términos se rigen por las leyes del Estado de Florida sin tener en cuenta sus principios sobre conflicto de leyes. Para cualquier asunto no sujeto a arbitraje, la jurisdicción y competencia exclusivas corresponderán a los tribunales estatales o federales ubicados en el condado de Miami-Dade, Florida. Si alguna disposición se considera inaplicable, las demás permanecerán plenamente vigentes.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">13. Información de Contacto</h2>
              <p>
                Ridge Dev LLC d/b/a LeadRadar Miami — Condado de Miami-Dade, Florida. Notificaciones legales: <span className="font-semibold text-slate-900">legal@ridgedev.com</span> / <span className="font-semibold text-slate-900">support@leadradarmiami.com</span>.
              </p>
            </section>
          </article>
        ) : (
          <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Acceptance of Terms &amp; Corporate Identity</h2>
              <p>
                These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;User,&quot; &quot;Client,&quot; or &quot;Contractor&quot;) and <strong>Ridge Dev LLC</strong>, a Florida limited liability company doing business as <strong>LeadRadar Miami</strong> (&quot;Company,&quot; &quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). By accessing our website, submitting a service inquiry, creating an account, or purchasing a subscription, you acknowledge that you have read, understood, and agree to be bound by these Terms and our{' '}
                <Link href="/privacy" className="text-sky-700 font-semibold underline">
                  Privacy Policy
                </Link>
                . If you do not agree, do not access or use the Platform.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Nature of Platform; Strict Technology Intermediary</h2>
              <p>
                LeadRadar Miami operates solely as an online Software-as-a-Service (SaaS) lead-generation and directory platform that transmits electrical service inquiries from property owners or project requesters (&quot;Clients&quot;) to independent, third-party electrical contractors (&quot;Contractors&quot;). <strong>LeadRadar Miami is not a licensed electrical contractor, general contractor, engineer, construction manager, broker, referral agency guaranteeing work, or employer.</strong> We do not bid on, supervise, inspect, manage, warrant, or perform any electrical installation, repair, or construction work.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. No Agency, Partnership, or Employment Relationship</h2>
              <p>
                Nothing in these Terms or in your use of the Platform creates any partnership, joint venture, agency, fiduciary duty, franchise, or employer-employee relationship between Ridge Dev LLC and any Contractor or Client. Contractors are independent business entities that determine their own pricing, schedules, tools, personnel, and methods of execution.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Contractor Licensing, Insurance &amp; Regulatory Compliance</h2>
              <p>Every Contractor registering on or claiming leads through LeadRadar Miami expressly represents, warrants, and covenants that at all times while using the Platform:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>It holds an active, valid electrical contractor license issued by the State of Florida Department of Business and Professional Regulation (DBPR) (e.g., EC or ER license) and/or applicable Miami-Dade County Certificate of Competency required for the scope of work solicited;</li>
                <li>It maintains active commercial general liability insurance and workers&apos; compensation coverage (or valid statutory exemption) as required under Florida law;</li>
                <li>It will pull all required municipal and county electrical permits and perform all work strictly in compliance with the National Electrical Code (NEC), the Florida Building Code, and local ordinances; and</li>
                <li>It will immediately suspend lead claims and notify the Company in writing if its license or insurance lapses, is suspended, or is revoked.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">5. Client Responsibilities &amp; Independent Verification</h2>
              <p>
                Clients acknowledge that LeadRadar Miami does not guarantee the availability, pricing, licensing status at the moment of contract execution, or workmanship of any Contractor. Before signing any construction contract, authorizing work, or remitting any deposit, Clients are solely responsible for independently verifying the Contractor&apos;s active license on the DBPR or Miami-Dade County portal, confirming proof of insurance, and executing a direct written contract with the Contractor.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">6. Subscriptions, Lead Credits, Billing &amp; No-Refund Policy</h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Recurring Billing:</strong> Contractor subscriptions are billed in advance on a recurring monthly basis through our third-party payment processor (Stripe) and automatically renew unless canceled prior to the renewal date through the billing portal.</li>
                <li><strong>Lead Quality &amp; Non-Exclusivity:</strong> Lead information is transmitted as submitted by Clients. We do not guarantee that a Client will answer, schedule an appointment, approve an estimate, or award a contract. Unless explicitly stated in writing for a specific tier, leads are not guaranteed to be exclusive.</li>
                <li><strong>No Refunds:</strong> All subscription fees and claimed lead allocations are non-refundable once the billing cycle begins, except where expressly required by applicable Florida law or at the Company&apos;s sole discretion for verified duplicate system transmissions.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">7. Prohibited Conduct &amp; Anti-Scraping</h2>
              <p>
                Users agree not to: (a) submit fraudulent, spam, or fictitious service requests; (b) impersonate any licensed contractor or misrepresent license numbers; (c) scrape, harvest, resell, or redistribute lead data or directory information; or (d) circumvent Platform billing mechanisms.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">8. Disclaimer of Warranties (Fla. Stat. § 672.316)</h2>
              <p className="uppercase text-xs font-medium text-slate-800 leading-relaxed">
                THE PLATFORM, LEAD DATA, AND ALL RELATED SERVICES ARE PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. TO THE FULLEST EXTENT PERMITTED UNDER FLORIDA LAW (INCLUDING FLA. STAT. § 672.316), RIDGE DEV LLC DISCLAIMS ALL IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, AND ACCURACY OR RELIABILITY OF USER-SUBMITTED INFORMATION.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">9. Limitation of Liability</h2>
              <p className="uppercase text-xs font-medium text-slate-800 leading-relaxed">
                TO THE MAXIMUM EXTENT PERMITTED BY FLORIDA LAW, IN NO EVENT SHALL RIDGE DEV LLC, LEADRADAR MIAMI, OR THEIR MEMBERS, MANAGERS, OFFICERS, EMPLOYEES, OR AFFILIATES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO PERSONAL INJURY, WRONGFUL DEATH, PROPERTY DAMAGE, ELECTRICAL FIRE, CODE VIOLATIONS, PERMIT FINES, LOST PROFITS, OR CONTRACT DISPUTES ARISING OUT OF OR RELATING TO ANY ESTIMATE, SERVICE, OR PROJECT BETWEEN A CLIENT AND A CONTRACTOR. IN ALL EVENTS, THE COMPANY&apos;S TOTAL CUMULATIVE LIABILITY FOR ANY CLAIM ARISING OUT OF THESE TERMS OR THE PLATFORM SHALL NOT EXCEED THE GREATER OF: (A) THE TOTAL SUBSCRIPTION FEES ACTUALLY PAID BY YOU TO LEADRADAR MIAMI DURING THE THREE (3) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO LIABILITY, OR (B) ONE HUNDRED U.S. DOLLARS ($100.00).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">10. Indemnification &amp; Hold Harmless</h2>
              <p>
                You agree to defend, indemnify, and hold harmless Ridge Dev LLC, LeadRadar Miami, and their respective members, managers, officers, agents, and affiliates from and against any and all third-party claims, demands, lawsuits, administrative proceedings, fines, damages, losses, liabilities, and reasonable attorneys&apos; fees arising out of or relating to: (a) your breach of these Terms; (b) your violation of any federal, Florida, or Miami-Dade County statute, DBPR rule, licensing requirement, or building code; (c) any electrical work, estimate, repair, installation, property damage, or bodily injury resulting from services solicited, quoted, or performed through connections initiated on the Platform; (d) any payment dispute or breach of contract between a Client and a Contractor; or (e) any false or misleading information submitted by you.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">11. Binding Individual Arbitration &amp; Class Action Waiver</h2>
              <p>
                <strong>PLEASE READ THIS SECTION CAREFULLY — IT AFFECTS YOUR LEGAL RIGHTS.</strong> Any dispute, claim, or controversy arising out of or relating to these Terms or the Platform that cannot be resolved informally within thirty (30) days shall be resolved exclusively by <strong>final and binding individual arbitration</strong> administered in Miami-Dade County, Florida, in accordance with the Florida Arbitration Code (Fla. Stat. Chapter 682) and the Federal Arbitration Act (9 U.S.C. § 1 et seq.), rather than in court, except that either party may bring an individual qualifying claim in small claims court in Miami-Dade County, Florida.
              </p>
              <p className="font-semibold text-slate-900">
                YOU AND RIDGE DEV LLC AGREE THAT EACH MAY BRING CLAIMS AGAINST THE OTHER ONLY IN YOUR OR ITS INDIVIDUAL CAPACITY, AND NOT AS A PLAINTIFF OR CLASS MEMBER IN ANY PURPORTED CLASS, COLLECTIVE, CONSOLIDATED, OR REPRESENTATIVE PROCEEDING.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">12. Governing Law, Venue &amp; Severability</h2>
              <p>
                These Terms are governed by the laws of the State of Florida without regard to conflict-of-law principles. For any matter not subject to arbitration, exclusive venue and jurisdiction shall lie in the state or federal courts located in Miami-Dade County, Florida. If any provision of these Terms is held unenforceable, the remaining provisions shall remain in full force and effect.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">13. Contact Information</h2>
              <p>
                Ridge Dev LLC d/b/a LeadRadar Miami — Miami-Dade County, Florida. Legal notices: <span className="font-semibold text-slate-900">legal@ridgedev.com</span> / <span className="font-semibold text-slate-900">support@leadradarmiami.com</span>.
              </p>
            </section>
          </article>
        )}
      </div>
    </div>
  );
}
