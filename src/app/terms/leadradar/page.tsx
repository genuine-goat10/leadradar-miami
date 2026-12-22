import { permanentRedirect } from 'next/navigation';

export default function LegacyLeadRadarTermsRedirect() {
  permanentRedirect('/terms');
}
