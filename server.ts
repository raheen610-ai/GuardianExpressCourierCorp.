import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DEFAULT_DISPATCH_EMAIL = 'guardianexpresscourier.service@gmail.com';
const DEFAULT_DISPATCH_PHONE = '+15874395001';

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/;

interface BookingNotifyInput {
  division: 'legal' | 'medical';
  service: string;
  secondaryOption: string;
  addons: string[];
  estimatedRate: string;
  date: string;
  timeWindow: string;
  paymentMethod: string;
  referenceCode: string;
  customerName: string;
  organization: string;
  customerEmail: string;
  customerPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  notes: string;
}

type ChannelMode = 'sent' | 'not_configured' | 'failed';

interface ChannelResult {
  sent: boolean;
  mode: ChannelMode;
}

// ---------------------------------------------------------------------------
// Input Sanitization & Helpers
// ---------------------------------------------------------------------------
function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLength);
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isConfiguredEnv(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !/^MY_[A-Z0-9_]+$/i.test(trimmed);
}

function normalizeE164Phone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+') && digits.length >= 11) {
    return digits;
  }
  const numericOnly = raw.replace(/\D/g, '');
  if (numericOnly.length === 10) {
    return `+1${numericOnly}`;
  }
  if (numericOnly.length === 11 && numericOnly.startsWith('1')) {
    return `+${numericOnly}`;
  }
  return DEFAULT_DISPATCH_PHONE;
}

function getDispatchEmail(): string {
  const configured = process.env.DISPATCH_NOTIFY_EMAIL;
  if (isConfiguredEnv(configured) && EMAIL_REGEX.test(configured.trim())) {
    return configured.trim();
  }
  return DEFAULT_DISPATCH_EMAIL;
}

function getDispatchPhone(): string {
  const configured = process.env.DISPATCH_NOTIFY_PHONE;
  if (isConfiguredEnv(configured)) {
    return normalizeE164Phone(configured);
  }
  return DEFAULT_DISPATCH_PHONE;
}

function validateBookingPayload(
  body: unknown
): { ok: true; data: BookingNotifyInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Invalid booking payload.' };
  }

  const record = body as Record<string, unknown>;
  const divisionRaw = cleanText(record.division, 20).toLowerCase();
  if (divisionRaw !== 'legal' && divisionRaw !== 'medical') {
    return { ok: false, error: 'Division must be legal or medical.' };
  }

  const service = cleanText(record.service, 160);
  const date = cleanText(record.date, 80);
  const timeWindow = cleanText(record.timeWindow, 120);
  const customerName = cleanText(record.customerName, 120);
  const customerEmail = cleanText(record.customerEmail, 160);
  const customerPhone = cleanText(record.customerPhone, 40);
  const pickupAddress = cleanText(record.pickupAddress, 240);
  const deliveryAddress = cleanText(record.deliveryAddress, 240);

  if (
    !service ||
    !date ||
    !timeWindow ||
    !customerName ||
    !customerEmail ||
    !customerPhone ||
    !pickupAddress ||
    !deliveryAddress
  ) {
    return { ok: false, error: 'Required booking fields are missing.' };
  }

  if (!EMAIL_REGEX.test(customerEmail)) {
    return { ok: false, error: 'Please provide a valid contact email address.' };
  }

  const addonsRaw = Array.isArray(record.addons) ? record.addons : [];
  const addons = addonsRaw
    .slice(0, 8)
    .map((item) => cleanText(item, 120))
    .filter(Boolean);

  return {
    ok: true,
    data: {
      division: divisionRaw,
      service,
      secondaryOption: cleanText(record.secondaryOption, 160),
      addons,
      estimatedRate: cleanText(record.estimatedRate, 60),
      date,
      timeWindow,
      paymentMethod: cleanText(record.paymentMethod, 120),
      referenceCode: cleanText(record.referenceCode, 120),
      customerName,
      organization: cleanText(record.organization, 160),
      customerEmail,
      customerPhone,
      pickupAddress,
      deliveryAddress,
      notes: cleanText(record.notes, 1500),
    },
  };
}

// ---------------------------------------------------------------------------
// In-Memory Per-IP Rate Limiter (10 booking notifications per 10 minutes)
// ---------------------------------------------------------------------------
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  if (rateLimitStore.size > 500) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }

  const ip = getClientIp(req);
  const current = rateLimitStore.get(ip);

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({
      ok: false,
      error: 'Too many booking notifications sent recently. Please wait a few minutes or call 587-439-5001.',
    });
    return;
  }

  current.count += 1;
  next();
}

// ---------------------------------------------------------------------------
// Email Notification (Nodemailer SMTP)
// ---------------------------------------------------------------------------
function buildEmailBodies(booking: BookingNotifyInput, bookingRef: string): {
  subject: string;
  text: string;
  html: string;
} {
  const isLegal = booking.division === 'legal';
  const divisionTitle = isLegal
    ? 'GUARDIAN EXPRESS LEGAL DISPATCH'
    : 'PHARMACARE MEDICAL DISPATCH';
  const accentColor = isLegal ? '#C5A059' : '#003B71';
  const orgLabel = isLegal ? 'Law Firm / Organization' : 'Facility / Pharmacy';
  const secondaryLabel = isLegal ? 'Window / Surcharge Tier' : 'Temperature Regimen';
  const refLabel = isLegal ? 'Court File / Matter #' : 'Requisition / Rx #';

  const subject = sanitizeHeaderValue(
    `[${bookingRef}] ${divisionTitle}: ${booking.organization || booking.customerName} - ${booking.date}`
  );

  const lines: string[] = [
    `${divisionTitle} — NEW CALENDAR BOOKING`,
    `Booking Reference: ${bookingRef}`,
    `======================================`,
    ``,
    `SERVICE & SCHEDULE`,
    `Division: ${isLegal ? 'Legal & General' : 'Pharmacare Medical'}`,
    `Service: ${booking.service}`,
  ];
  if (booking.secondaryOption) lines.push(`${secondaryLabel}: ${booking.secondaryOption}`);
  if (booking.addons.length > 0) lines.push(`Add-Ons: ${booking.addons.join(', ')}`);
  if (booking.estimatedRate) lines.push(`Estimated Rate: ${booking.estimatedRate}`);
  lines.push(`Date: ${booking.date}`);
  lines.push(`Time Window: ${booking.timeWindow}`);
  if (booking.paymentMethod) lines.push(`Payment: ${booking.paymentMethod}`);
  if (booking.referenceCode) lines.push(`${refLabel}: ${booking.referenceCode}`);

  lines.push(
    ``,
    `CLIENT CONTACT`,
    `Contact Name: ${booking.customerName}`,
    `${orgLabel}: ${booking.organization || 'Not specified'}`,
    `Email: ${booking.customerEmail}`,
    `Phone: ${booking.customerPhone}`,
    ``,
    `ROUTING`,
    `Pickup Location: ${booking.pickupAddress}`,
    `Delivery Destination: ${booking.deliveryAddress}`,
    ``,
    `NOTES / INSTRUCTIONS`,
    booking.notes || 'No additional notes provided.'
  );

  const rows: Array<[string, string]> = [
    ['Booking Ref', bookingRef],
    ['Division', isLegal ? 'Legal & General Services' : 'Pharmacare Medical Logistics'],
    ['Service', booking.service],
  ];
  if (booking.secondaryOption) rows.push([secondaryLabel, booking.secondaryOption]);
  if (booking.addons.length > 0) rows.push(['Add-Ons', booking.addons.join(', ')]);
  if (booking.estimatedRate) rows.push(['Estimated Rate', booking.estimatedRate]);
  rows.push(['Date', booking.date]);
  rows.push(['Time Window', booking.timeWindow]);
  if (booking.paymentMethod) rows.push(['Payment', booking.paymentMethod]);
  if (booking.referenceCode) rows.push([refLabel, booking.referenceCode]);
  rows.push(['Contact Name', booking.customerName]);
  rows.push([orgLabel, booking.organization || 'Not specified']);
  rows.push(['Client Email', booking.customerEmail]);
  rows.push(['Client Phone', booking.customerPhone]);
  rows.push(['Pickup Location', booking.pickupAddress]);
  rows.push(['Delivery Destination', booking.deliveryAddress]);
  rows.push(['Notes', booking.notes || 'No additional notes provided.']);

  const tableRowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#374151;width:34%;vertical-align:top;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;white-space:pre-wrap;">
            ${escapeHtml(value)}
          </td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:${accentColor};color:${isLegal ? '#121212' : '#ffffff'};padding:18px 22px;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;">
          Guardian Express Courier Corp.
        </div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;">
          ${escapeHtml(divisionTitle)}
        </div>
        <div style="font-size:13px;margin-top:4px;">
          Ref: ${escapeHtml(bookingRef)} &bull; ${escapeHtml(booking.date)} &bull; ${escapeHtml(booking.timeWindow)}
        </div>
      </div>
      <div style="padding:18px 22px;background:#ffffff;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${tableRowsHtml}
        </table>
      </div>
    </div>
  `;

  return { subject, text: lines.join('\n'), html };
}

async function sendDispatchEmail(
  booking: BookingNotifyInput,
  bookingRef: string
): Promise<ChannelResult> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!isConfiguredEnv(host) || !isConfiguredEnv(user) || !isConfiguredEnv(pass)) {
    return { sent: false, mode: 'not_configured' };
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure =
    secureEnv === 'true' ? true : secureEnv === 'false' ? false : port === 465;
  const fromAddress = isConfiguredEnv(process.env.SMTP_FROM)
    ? sanitizeHeaderValue(process.env.SMTP_FROM)
    : sanitizeHeaderValue(user);

  const toAddress = getDispatchEmail();
  const { subject, text, html } = buildEmailBodies(booking, bookingRef);

  try {
    const transporter = nodemailer.createTransport({
      host: host.trim(),
      port,
      secure,
      auth: {
        user: user.trim(),
        pass: pass.trim(),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    await transporter.sendMail({
      from: fromAddress,
      to: toAddress,
      replyTo: sanitizeHeaderValue(booking.customerEmail),
      subject,
      text,
      html,
    });

    return { sent: true, mode: 'sent' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMTP error';
    console.error(`[booking-notify] Email delivery failed for ${bookingRef}: ${message}`);
    return { sent: false, mode: 'failed' };
  }
}

// ---------------------------------------------------------------------------
// SMS Notification (Twilio REST API via native fetch)
// ---------------------------------------------------------------------------
function buildSmsBody(booking: BookingNotifyInput, bookingRef: string): string {
  const tag = booking.division === 'legal' ? 'LEGAL' : 'PHARMACARE';
  const parts = [
    `[Guardian Express ${tag} #${bookingRef}]`,
    `${booking.service}`,
    `When: ${booking.date} | ${booking.timeWindow}`,
    `Client: ${booking.customerName}${booking.organization ? ` (${booking.organization})` : ''}`,
    `Tel: ${booking.customerPhone} | Email: ${booking.customerEmail}`,
    `From: ${booking.pickupAddress}`,
    `To: ${booking.deliveryAddress}`,
  ];
  if (booking.estimatedRate) {
    parts.push(`Est: ${booking.estimatedRate}`);
  } else if (booking.secondaryOption) {
    parts.push(`Spec: ${booking.secondaryOption}`);
  }
  return parts.join('\n').slice(0, 1200);
}

async function sendDispatchSms(
  booking: BookingNotifyInput,
  bookingRef: string
): Promise<ChannelResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

  const hasSender = isConfiguredEnv(fromNumber) || isConfiguredEnv(messagingServiceSid);
  if (!isConfiguredEnv(accountSid) || !isConfiguredEnv(authToken) || !hasSender) {
    return { sent: false, mode: 'not_configured' };
  }

  const toNumber = getDispatchPhone();
  const smsText = buildSmsBody(booking, bookingRef);

  const formParams = new URLSearchParams();
  formParams.set('To', toNumber);
  if (isConfiguredEnv(messagingServiceSid)) {
    formParams.set('MessagingServiceSid', messagingServiceSid.trim());
  } else if (isConfiguredEnv(fromNumber)) {
    formParams.set('From', fromNumber.trim());
  }
  formParams.set('Body', smsText);

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    accountSid.trim()
  )}/Messages.json`;
  const authHeader = Buffer.from(`${accountSid.trim()}:${authToken.trim()}`).toString('base64');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formParams.toString(),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      console.error(
        `[booking-notify] SMS delivery failed for ${bookingRef}: HTTP ${response.status}`
      );
      return { sent: false, mode: 'failed' };
    }

    return { sent: true, mode: 'sent' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMS error';
    console.error(`[booking-notify] SMS delivery failed for ${bookingRef}: ${message}`);
    return { sent: false, mode: 'failed' };
  }
}

// ---------------------------------------------------------------------------
// Express App & Server Bootstrap
// ---------------------------------------------------------------------------
async function startServer(): Promise<void> {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/bookings/notify', checkRateLimit, async (req, res) => {
    try {
      const validated = validateBookingPayload(req.body);
      if (!validated.ok) {
        res.status(400).json({ ok: false, error: validated.error });
        return;
      }

      const booking = validated.data;
      const prefix = booking.division === 'legal' ? 'GE-L' : 'GE-M';
      const bookingRef = `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      const [emailResult, smsResult] = await Promise.all([
        sendDispatchEmail(booking, bookingRef),
        sendDispatchSms(booking, bookingRef),
      ]);

      res.json({
        ok: true,
        bookingRef,
        email: emailResult,
        sms: smsResult,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error(`[booking-notify] Unhandled route error: ${message}`);
      if (!res.headersSent) {
        res.status(500).json({
          ok: false,
          error: 'Unable to send notification automatically. Please use the email or SMS buttons below.',
        });
      }
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8 in middlewareMode still injects /@vite/client, which attempts to
    // open a WebSocket to port 24678 and throws an unhandled promise rejection
    // even when hmr/ws are disabled. Serve a lightweight ESM shim implementing
    // the Vite client style and hot-context API with no WebSocket connections.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.type('application/javascript').send(
        [
          'const sheetsMap = new Map();',
          'const linkSheetsMap = new Map();',
          'if ("document" in globalThis) {',
          '  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {',
          '    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);',
          '  });',
          '  document.querySelectorAll(\'link[rel="stylesheet"][data-vite-dev-id]\').forEach((el) => {',
          '    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);',
          '  });',
          '}',
          'let lastInsertedStyle;',
          'export function updateStyle(id, content) {',
          '  if (linkSheetsMap.has(id)) return;',
          '  let style = sheetsMap.get(id);',
          '  if (!style) {',
          '    style = document.createElement("style");',
          '    style.setAttribute("type", "text/css");',
          '    style.setAttribute("data-vite-dev-id", id);',
          '    style.textContent = content;',
          '    if (!lastInsertedStyle) {',
          '      document.head.appendChild(style);',
          '      setTimeout(() => { lastInsertedStyle = undefined; }, 0);',
          '    } else {',
          '      lastInsertedStyle.insertAdjacentElement("afterend", style);',
          '    }',
          '    lastInsertedStyle = style;',
          '  } else if (style.textContent !== content) {',
          '    style.textContent = content;',
          '  }',
          '  sheetsMap.set(id, style);',
          '}',
          'export function removeStyle(id) {',
          '  if (linkSheetsMap.has(id)) {',
          '    document.querySelectorAll(\'link[rel="stylesheet"][data-vite-dev-id="\' + CSS.escape(id) + \'"]\').forEach((el) => el.remove());',
          '    linkSheetsMap.delete(id);',
          '  }',
          '  const style = sheetsMap.get(id);',
          '  if (style) {',
          '    style.remove();',
          '    sheetsMap.delete(id);',
          '  }',
          '}',
          'export function createHotContext() {',
          '  const noop = () => {};',
          '  return {',
          '    data: {},',
          '    accept: noop,',
          '    acceptExports: noop,',
          '    dispose: noop,',
          '    prune: noop,',
          '    decline: noop,',
          '    invalidate: noop,',
          '    on: noop,',
          '    off: noop,',
          '    send: noop,',
          '  };',
          '}',
          'export function injectQuery(url, queryToInject) {',
          '  if (url[0] !== "." && url[0] !== "/") return url;',
          '  const pathname = url.replace(/[?#].*$/, "");',
          '  const { search, hash } = new URL(url, "http://vite.dev");',
          '  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");',
          '}',
          'export class ErrorOverlay extends (typeof HTMLElement !== "undefined" ? HTMLElement : class {}) {',
          '  close() {}',
          '}',
        ].join('\n'),
      );
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Guardian Express server listening on http://0.0.0.0:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(`[server] Unhandled promise rejection: ${message}`);
});

startServer().catch((err) => {
  console.error('Failed to start Guardian Express server:', err);
  process.exit(1);
});
