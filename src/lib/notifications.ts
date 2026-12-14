function resolveFromAddress(): string {
  const raw = (process.env.NOTIFICATION_FROM_EMAIL ?? '')
    .replace(/[\r\n"']/g, '')
    .trim();
  const isValid =
    /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(raw) ||
    /^[^<>]+<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>$/.test(raw);
  return isValid ? raw : 'LeadRadar Miami <onboarding@resend.dev>';
}

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return 'ÃƒÂ¢•šÂ¬â‚¬Â';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

async function sendEmailViaResend({
  to,
  subject,
  html,
}: {
  to: string[];
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = resolveFromAddress();

  if (!apiKey || to.length === 0) {
    console.log('[LeadRadar Notification - Preview]', { to, subject });
    return;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[LeadRadar Notification Error]', res.status, errText);
  }
}

export async function notifyNewLeadReceived(payload: {
  leadId: string;
  city: string;
  zipCode: string;
  urgency: string;
  description: string;
  clientName: string;
  clientPhone: string;
  score: number;
  tier: string;
}) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app';
  if (!adminEmail) {
    console.log('[LeadRadar] Nuevo lead recibido (sin ADMIN_NOTIFICATION_EMAIL):', payload.leadId);
    return;
  }

  const subject = `ÃƒÂ¢Ã…Â¡Â¡ Nuevo Lead Nivel ${payload.tier} (${payload.score}/100) ÃƒÂ¢•šÂ¬â‚¬Â ${payload.city}, FL ${payload.zipCode}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #020617; color: #f8fafc; padding: 18px 22px; border-radius: 12px 12px 0 0;">
        <strong style="font-size: 16px;">Lead<span style="color: #38bdf8;">Radar</span> Miami</strong>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Nueva solicitud elÃƒÆ’Â©ctrica recibida</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 22px; border-radius: 0 0 12px 12px;">
        <p style="margin: 0 0 12px;">
          <span style="background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold;">
            Nivel ${payload.tier} ÃƒÂ¢•šÂ¬Â¢ ${payload.score}/100 pts
          </span>
        </p>
        <h2 style="margin: 0 0 12px; font-size: 18px;">${payload.city}, FL ${payload.zipCode}</h2>
        <p style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; font-size: 14px;">
          ${payload.description}
        </p>
        <ul style="list-style: none; padding: 0; margin: 16px 0; font-size: 14px; line-height: 1.7;">
          <li><strong>Cliente:</strong> ${payload.clientName}</li>
          <li><strong>TelÃƒÆ’Â©fono:</strong> ${formatPhoneDisplay(payload.clientPhone)}</li>
          <li><strong>Urgencia:</strong> ${payload.urgency}</li>
        </ul>
        <a href="${appUrl}/admin/leads/${payload.leadId}" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Revisar y publicar lead
        </a>
      </div>
    </div>
  `;

  await sendEmailViaResend({ to: [adminEmail], subject, html });
}

export async function notifyLeadClaimed(payload: {
  leadId: string;
  city: string;
  zipCode: string;
  contractorEmail: string;
  companyName?: string;
}) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app';
  const recipients = [adminEmail, payload.contractorEmail].filter((v): v is string => Boolean(v));

  if (recipients.length === 0) return;

  const contractorLabel = payload.companyName
    ? `${payload.companyName} (${payload.contractorEmail})`
    : payload.contractorEmail;

  const subject = `ÃƒÂ¢Ã…•œâ‚¬Â¦ Lead Reclamado ÃƒÂ¢•šÂ¬â‚¬Â ${payload.city}, FL ${payload.zipCode}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #020617; color: #f8fafc; padding: 18px 22px; border-radius: 12px 12px 0 0;">
        <strong style="font-size: 16px;">Lead<span style="color: #38bdf8;">Radar</span> Miami</strong>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">AsignaciÃƒÆ’Â³n de oportunidad confirmada</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 22px; border-radius: 0 0 12px 12px;">
        <h2 style="margin: 0 0 10px; font-size: 18px;">Lead en ${payload.city}, FL ${payload.zipCode}</h2>
        <p style="font-size: 14px; margin: 0 0 16px;">
          <strong>Contratista asignado:</strong> ${contractorLabel}
        </p>
        <a href="${appUrl}/portal" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Abrir Portal de Contratistas
        </a>
      </div>
    </div>
  `;

  await sendEmailViaResend({ to: recipients, subject, html });
}

export async function notifyNewContractorRegistered(payload: {
  companyName: string;
  contactName: string;
  licenseNumber?: string | null;
  phone: string;
  email: string;
  serviceZips?: string[];
}) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app';
  if (!adminEmail) {
    console.log('[LeadRadar] Nuevo contratista registrado (sin ADMIN_NOTIFICATION_EMAIL):', payload.companyName);
    return;
  }

  const zipsLabel =
    payload.serviceZips && payload.serviceZips.length > 0
      ? payload.serviceZips.join(', ')
      : 'Todo Miami-Dade';

  const subject = `ÃƒÂ°Ã…Â¸ÂÂ¢ Nuevo Contratista por Aprobar ÃƒÂ¢•šÂ¬â‚¬Â ${payload.companyName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #020617; color: #f8fafc; padding: 18px 22px; border-radius: 12px 12px 0 0;">
        <strong style="font-size: 16px;">Lead<span style="color: #38bdf8;">Radar</span> Miami</strong>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Nueva solicitud de empresa contratista</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 22px; border-radius: 0 0 12px 12px;">
        <h2 style="margin: 0 0 12px; font-size: 18px;">${payload.companyName}</h2>
        <ul style="list-style: none; padding: 0; margin: 0 0 18px; font-size: 14px; line-height: 1.7;">
          <li><strong>Contacto:</strong> ${payload.contactName}</li>
          <li><strong>Licencia:</strong> ${payload.licenseNumber || 'No especificada'}</li>
          <li><strong>TelÃƒÆ’Â©fono:</strong> ${formatPhoneDisplay(payload.phone)}</li>
          <li><strong>Correo:</strong> ${payload.email}</li>
          <li><strong>Cobertura ZIP:</strong> ${zipsLabel}</li>
        </ul>
        <a href="${appUrl}/admin/contractors" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Revisar y aprobar contratista
        </a>
      </div>
    </div>
  `;

  await sendEmailViaResend({ to: [adminEmail], subject, html });
}

export async function notifyContractorApproved(payload: {
  companyName: string;
  contactName: string;
  email: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app';
  if (!payload.email) return;

  const subject = `ÃƒÂ¢Ã…•œâ‚¬Â¦ Tu cuenta en LeadRadar Miami ha sido aprobada`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #020617; color: #f8fafc; padding: 18px 22px; border-radius: 12px 12px 0 0;">
        <strong style="font-size: 16px;">Lead<span style="color: #38bdf8;">Radar</span> Miami</strong>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">VerificaciÃƒÆ’Â³n de contratista completada</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 22px; border-radius: 0 0 12px 12px;">
        <h2 style="margin: 0 0 10px; font-size: 18px;">Ãƒ•šÂ¡Bienvenido, ${payload.companyName}!</h2>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Hola ${payload.contactName}, hemos verificado el perfil de tu empresa. Ya puedes ingresar a tu portal para revisar solicitudes elÃƒÆ’Â©ctricas disponibles en Miami-Dade County.
        </p>
        <a href="${appUrl}/login" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Entrar al Portal de Contratistas
        </a>
      </div>
    </div>
  `;

  await sendEmailViaResend({ to: [payload.email], subject, html });
}