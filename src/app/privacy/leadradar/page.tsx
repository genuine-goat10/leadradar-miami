import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@ridgedev.io';

export const metadata: Metadata = {
  title: 'Privacy Policy • LeadRadar Miami | Ridge Dev LLC',
  description:
    'Official privacy policy for LeadRadar Miami, a local service inquiry platform operated by Ridge Dev LLC.',
};

export default function LeadRadarPrivacyPage() {
  return (
    <div className="min-h-screen bg-white py-10 sm:py-14">
      <div className="mx-auto max-w-3xl px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to LeadRadar Miami
        </Link>

        <div className="mt-5 border-b border-slate-200 pb-5">
          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
            Platform Privacy Policy
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Privacy Policy • LeadRadar Miami
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Effective Date: January 2027 • Operator:{' '}
            <strong className="text-slate-700">Ridge Dev LLC</strong> • Contact:{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-slate-800 underline">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>

        <div className="mt-6 space-y-5 text-base leading-relaxed text-slate-700">
          <section>
            <h2 className="text-xl font-bold text-slate-900">1. Role of LeadRadar Miami</h2>
            <p className="mt-2">
              LeadRadar Miami is an online lead-generation and service-inquiry platform operated by{' '}
              <strong className="text-slate-900">Ridge Dev LLC</strong>. Our platform collects
              service requests from property owners and businesses in South Florida and connects
              those inquiries with independent local service providers. We do not perform
              construction, electrical, plumbing, HVAC, or contracting work directly.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">2. Information We Collect</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>
                <strong className="text-slate-900">Service Inquiry Details:</strong> Full name,
                phone number, email address, service city or ZIP code, property type, and project
                description submitted through our request forms.
              </li>
              <li>
                <strong className="text-slate-900">Contractor Account Data:</strong> Business name,
                contact details, service categories, coverage ZIP codes, and state or municipal
                license numbers provided by participating service professionals.
              </li>
              <li>
                <strong className="text-slate-900">Consent &amp; Technical Logs:</strong> Timestamp,
                IP address, browser user-agent, and consent text snapshot recorded strictly to
                verify express written consent under applicable telecommunications laws (TCPA).
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">
              3. How We Use &amp; Share Information
            </h2>
            <p className="mt-2">
              When you submit a service request, you explicitly authorize Ridge Dev LLC to transmit
              your contact information and project details to a limited number of independent
              contractors serving your area so they can provide estimates or schedule consultations.
              We also use information to prevent fraud, verify service requests, and maintain
              platform security.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">
              4. Communications &amp; Opt-Out Rights
            </h2>
            <p className="mt-2">
              You may opt out of automated messages or request deletion of your personal data from
              our active directory at any time by replying{' '}
              <strong className="text-slate-900">STOP</strong> to any SMS message or emailing{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-slate-900 underline">
                {SUPPORT_EMAIL}
              </a>
              . Note that once your inquiry has been matched with an independent contractor, you
              should also notify that contractor directly if you no longer wish to receive quotes
              from them.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">5. Data Retention &amp; Security</h2>
            <p className="mt-2">
              We implement industry-standard encryption and access controls to protect submitted
              inquiries. Consent audit records are retained as required to demonstrate regulatory
              compliance.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">6. Contact Us</h2>
            <p className="mt-2">
              For privacy inquiries or data deletion requests regarding LeadRadar Miami, contact{' '}
              <strong className="text-slate-900">Ridge Dev LLC</strong> at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-slate-900 underline">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-10 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>LeadRadar Miami • Ridge Dev LLC</span>
          <Link href="/terms/leadradar" className="font-medium text-slate-700 underline hover:text-slate-900">
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
