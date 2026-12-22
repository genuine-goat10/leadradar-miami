import { permanentRedirect } from 'next/navigation';

export default function LegacyLeadRadarPrivacyRedirect() {
  permanentRedirect('/privacy');
}
