function resolveFromAddress(): string {
  const raw = (process.env.NOTIFICATION_FROM_EMAIL ?? '')
    .replace(/[\r\n"']/g, '')
    .trim();
  const isValid =
    /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(raw) ||
    /^[^<>]+<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>$/.test(raw);
  return isValid ? raw : 'LeadRadar Miami <onboarding@resend.dev>';
}

function getAppUrl(): string {
  const fallback = 'https://leadradar-miami-main.vercel.app';
  const raw = (process.env.NEXT_PUBLIC_APP_URL || fallback).trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(raw) ? raw : fallback;
}

function sanitizeSubject(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
}

function escapeHtml(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPhoneDisplay(raw?: string | null): string {
  if (!raw) return '—';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

function wrapEmailLayout(subtitle: string, bodyHtml: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <div style="background: #020617; color: #f8fafc; padding: 18px 22px; border-radius: 12px 12px 0 0;">
        <strong style="font-size: 16px;">Lead<span style="color: #38bdf8;">Radar</span> Miami</strong>
        <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">${escapeHtml(subtitle)}</p>
      </div>
      <div style="border: 1px solid #e2e8f0; border-top: none; padding: 22px; border-radius: 0 0 12px 12px; background: #ffffff;">
        ${bodyHtml}
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 22px 0 12px;" />
        <p style="margin: 0; font-size: 11px; color: #64748b;">
          LeadRadar Miami • Operado por Ridge Dev LLC • Miami-Dade County, FL
        </p>
      </div>
    </div>
  `;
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
  const cleanTo = to.map((e) => e.trim()).filter(Boolean);
  const cleanSubject = sanitizeSubject(subject);

  if (!apiKey || cleanTo.length === 0) {
    console.log('[LeadRadar Notification - Preview]', { to: cleanTo, subject: cleanSubject });
    return;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: cleanTo, subject: cleanSubject, html }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('[LeadRadar Notification Error]', res.status, errText);
    }
  } catch (err) {
    console.error('[LeadRadar Notification Network Error]', err);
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
  const appUrl = getAppUrl();
  if (!adminEmail) {
    console.log('[LeadRadar] Nuevo lead recibido (sin ADMIN_NOTIFICATION_EMAIL):', payload.leadId);
    return;
  }

  const subject = `Nuevo Lead Nivel ${payload.tier} (${payload.score}/100) • ${payload.city}, FL ${payload.zipCode}`;
  const html = wrapEmailLayout(
    'Nueva solicitud eléctrica recibida',
    `
      <p style="margin: 0 0 12px;">
        <span style="background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: bold;">
          Nivel ${escapeHtml(payload.tier)} • ${payload.score}/100 pts
        </span>
      </p>
      <h2 style="margin: 0 0 12px; font-size: 18px;">${escapeHtml(payload.city)}, FL ${escapeHtml(payload.zipCode)}</h2>
      <p style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; font-size: 14px; white-space: pre-wrap;">
        ${escapeHtml(payload.description)}
      </p>
      <ul style="list-style: none; padding: 0; margin: 16px 0; font-size: 14px; line-height: 1.7;">
        <li><strong>Cliente:</strong> ${escapeHtml(payload.clientName)}</li>
        <li><strong>Teléfono:</strong> ${escapeHtml(formatPhoneDisplay(payload.clientPhone))}</li>
        <li><strong>Urgencia:</strong> ${escapeHtml(payload.urgency)}</li>
      </ul>
      <a href="${escapeHtml(appUrl)}/admin/leads/${encodeURIComponent(payload.leadId)}" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
        Revisar y publicar lead
      </a>
    `
  );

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
  const appUrl = getAppUrl();

  const contractorLabel = payload.companyName
    ? `${payload.companyName} (${payload.contractorEmail})`
    : payload.contractorEmail;

  const subject = `Lead Reclamado • ${payload.city}, FL ${payload.zipCode}`;
  const tasks: Promise<void>[] = [];

  if (payload.contractorEmail) {
    const contractorHtml = wrapEmailLayout(
      'Asignación de oportunidad confirmada',
      `
        <h2 style="margin: 0 0 10px; font-size: 18px;">Lead en ${escapeHtml(payload.city)}, FL ${escapeHtml(payload.zipCode)}</h2>
        <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
          Confirmamos que esta oportunidad eléctrica fue asignada a <strong>${escapeHtml(payload.companyName || payload.contractorEmail)}</strong>. Ya puedes ver los datos de contacto del cliente en tu portal.
        </p>
        <a href="${escapeHtml(appUrl)}/portal" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Abrir Portal de Contratistas
        </a>
      `
    );
    tasks.push(sendEmailViaResend({ to: [payload.contractorEmail], subject, html: contractorHtml }));
  }

  if (adminEmail && adminEmail.toLowerCase() !== payload.contractorEmail?.toLowerCase()) {
    const adminHtml = wrapEmailLayout(
      'Notificación interna de asignación',
      `
        <h2 style="margin: 0 0 10px; font-size: 18px;">Lead reclamado en ${escapeHtml(payload.city)}, FL ${escapeHtml(payload.zipCode)}</h2>
        <p style="font-size: 14px; margin: 0 0 16px;">
          <strong>Contratista asignado:</strong> ${escapeHtml(contractorLabel)}
        </p>
        <a href="${escapeHtml(appUrl)}/admin/leads/${encodeURIComponent(payload.leadId)}" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
          Ver detalle en Admin
        </a>
      `
    );
    tasks.push(sendEmailViaResend({ to: [adminEmail], subject: `[Admin] ${subject}`, html: adminHtml }));
  }

  await Promise.all(tasks);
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
  const appUrl = getAppUrl();
  if (!adminEmail) {
    console.log('[LeadRadar] Nuevo contratista registrado (sin ADMIN_NOTIFICATION_EMAIL):', payload.companyName);
    return;
  }

  const zipsLabel =
    payload.serviceZips && payload.serviceZips.length > 0
      ? payload.serviceZips.join(', ')
      : 'Todo Miami-Dade';

  const subject = `Nuevo Contratista por Aprobar • ${payload.companyName}`;
  const html = wrapEmailLayout(
    'Nueva solicitud de empresa contratista',
    `
      <h2 style="margin: 0 0 12px; font-size: 18px;">${escapeHtml(payload.companyName)}</h2>
      <ul style="list-style: none; padding: 0; margin: 0 0 18px; font-size: 14px; line-height: 1.7;">
        <li><strong>Contacto:</strong> ${escapeHtml(payload.contactName)}</li>
        <li><strong>Licencia:</strong> ${escapeHtml(payload.licenseNumber || 'No especificada')}</li>
        <li><strong>Teléfono:</strong> ${escapeHtml(formatPhoneDisplay(payload.phone))}</li>
        <li><strong>Correo:</strong> ${escapeHtml(payload.email)}</li>
        <li><strong>Cobertura ZIP:</strong> ${escapeHtml(zipsLabel)}</li>
      </ul>
      <a href="${escapeHtml(appUrl)}/admin/contractors" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
        Revisar y aprobar contratista
      </a>
    `
  );

  await sendEmailViaResend({ to: [adminEmail], subject, html });
}

export async function notifyContractorApproved(payload: {
  companyName: string;
  contactName: string;
  email: string;
}) {
  const appUrl = getAppUrl();
  if (!payload.email) return;

  const subject = 'Tu cuenta en LeadRadar Miami ha sido aprobada';
  const html = wrapEmailLayout(
    'Verificación de contratista completada',
    `
      <h2 style="margin: 0 0 10px; font-size: 18px;">¡Bienvenido, ${escapeHtml(payload.companyName)}!</h2>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">
        Hola ${escapeHtml(payload.contactName)}, hemos verificado el perfil de tu empresa. Ya puedes ingresar a tu portal para revisar solicitudes eléctricas disponibles en Miami-Dade County.
      </p>
      <a href="${escapeHtml(appUrl)}/login" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">
        Entrar al Portal de Contratistas
      </a>
    `
  );

  await sendEmailViaResend({ to: [payload.email], subject, html });
}
