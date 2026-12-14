import { defineEventHandler, readBody } from 'h3';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { getClientIp } from '~/server/utils/clientIp';
import { consumeRateLimit } from '~/server/utils/rateLimit';
import { createMailTransportOptions, getMailRuntimeDiagnostics, resolveMailRuntimeConfig } from '~/server/utils/mailRuntime';

const CONTACT_LIMIT = 5;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;

const BodySchema = z.object({
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(5).max(5000),
});

export default defineEventHandler(async (event) => {
  // Other websites can post forms here, but cannot send JSON without a CORS preflight.
  if (!event.node.req.headers?.['content-type']?.startsWith('application/json')) {
    event.node.res.statusCode = 415;
    return { success: false, error: 'Unsupported content type' };
  }

  const retryAfterSeconds = consumeRateLimit(`contact:${getClientIp(event)}`, CONTACT_LIMIT, CONTACT_WINDOW_MS);
  if (retryAfterSeconds > 0) {
    event.node.res.statusCode = 429;
    event.node.res.setHeader?.('Retry-After', retryAfterSeconds);
    return { success: false, error: 'Too many requests' };
  }

  const body = await readBody(event).catch(() => null);
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    event.node.res.statusCode = 400;
    return { success: false, error: 'Invalid payload', fieldErrors: parsed.error.flatten().fieldErrors };
  }
  const { email, message } = parsed.data;

  const mailConfig = resolveMailRuntimeConfig();
  const { deliveryMode, from, to, copy } = mailConfig;

  if (deliveryMode === 'log') {
    console.info('contact.mail.log-mode', {
      from,
      to,
      copy: copy || undefined,
      replyTo: email,
      ...getMailRuntimeDiagnostics(mailConfig),
      preview: message.slice(0, 200),
    });
    return { success: true, mode: 'log' };
  }

  const transporter = nodemailer.createTransport(createMailTransportOptions(mailConfig));

  try {
    await transporter.verify();
    await transporter.sendMail({
      from,                  // Gmail: keep equal to MAIL_USER
      to,
      subject: `[AVefi] Contact form from ${email}`,
      text: `From: ${email}\n\n${message}`,
      html: `<p><strong>From:</strong> ${escapeHtml(email)}</p><pre style="white-space:pre-wrap">${escapeHtml(message)}</pre>`,
      replyTo: email,
      bcc: copy || undefined,
    });
    return { success: true };
  } catch (err: unknown) {
    const error = err as {
      message?: string;
      code?: string;
      command?: string;
      responseCode?: number;
      response?: string;
    };
    const diag = {
      message: error?.message,
      code: error?.code,
      command: error?.command,
      responseCode: error?.responseCode,
      response: error?.response,
      string: String(err),
      mailConfig: getMailRuntimeDiagnostics(mailConfig),
    };
    console.error('contact.sendMail failed:', diag);
    event.node.res.statusCode = 502;
    return { success: false, error: 'Mailer error' };
  }
});

function escapeHtml(s: string) {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

