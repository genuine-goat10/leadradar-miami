import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@ridgedev.io';

export const metadata: Metadata = {
  title: 'Terms of Service • LeadRadar Miami | Ridge Dev LLC',
  description:
    'Terms of service and legal disclaimers for LeadRadar Miami, operated by Ridge Dev LLC.',
};

export default function LeadRadarTermsPage() {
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
            Platform Terms &amp; Disclaimer
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Terms of Service • LeadRadar Miami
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
            <h2 className="text-xl font-bold text-slate-900">
              1. Information Collection &amp; Referral Platform Only
            </h2>
            <p className="mt-2">
              LeadRadar Miami is solely a technology and information-collection platform operated by{' '}
              <strong className="text-slate-900">Ridge Dev LLC</strong>. We do not act as a general
              contractor, subcontractor, engineer, or construction manager, and we are not a party to
              any contract or agreement entered into between property owners and service providers.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">
              2. No Warranties on Third-Party Contractors
            </h2>
            <p className="mt-2">
              All service providers receiving leads through LeadRadar Miami are independent
              third-party businesses. Ridge Dev LLC does not guarantee the pricing, availability,
              workmanship, licensing status, insurance coverage, or performance of any contractor.
              Property owners are solely responsible for independently verifying contractor licenses
              (such as Florida DBPR or county records) and insurance before hiring.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">
              3. Terms for Participating Contractors
            </h2>
            <p className="mt-2">
              Contractors accessing leads through LeadRadar Miami represent and warrant that they
              hold all required federal, state, and local licenses and insurance for the services
              offered, and agree to comply with all TCPA, Do-Not-Call (DNC), and Florida consumer
              protection laws when contacting prospects. Leads are provided &ldquo;as-is&rdquo; based
              on user-submitted data without any guarantee of conversion or closed contracts.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">4. Limitation of Liability</h2>
            <p className="mt-2">
              To the fullest extent permitted by Florida law, Ridge Dev LLC shall not be liable for
              any direct, indirect, incidental, or consequential damages arising out of property
              damage, personal injury, billing disputes, or services performed by any third-party
              contractor connected through LeadRadar Miami.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">5. Governing Law</h2>
            <p className="mt-2">
              These Terms are governed by the laws of the State of Florida, with exclusive venue in
              Miami-Dade County, Florida.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900">6. Contact</h2>
            <p className="mt-2">
              Questions about these Terms may be directed to{' '}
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
          <Link href="/privacy/leadradar" className="font-medium text-slate-700 underline hover:text-slate-900">
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
