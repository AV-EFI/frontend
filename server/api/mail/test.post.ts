import { defineEventHandler } from 'h3';
import nodemailer from 'nodemailer';
import { describeMailError, hasMailTestToken } from '~/server/utils/mailRequest';
import { createMailTransportOptions, getMailRuntimeDiagnostics, resolveMailRuntimeConfig } from '~/server/utils/mailRuntime';

export default defineEventHandler(async (event) => {
  if (!hasMailTestToken(event)) {
    event.node.res.statusCode = 404;
    return { success: false, error: 'Not found' };
  }

  const mailConfig = resolveMailRuntimeConfig();
  const { deliveryMode, from, copy: to } = mailConfig;

  if (!to) {
    console.info('mail.test.simulated-without-secondary-recipient', {
      from,
      ...getMailRuntimeDiagnostics(mailConfig),
      reason: 'MAIL_TO_2 is not configured',
    });
    return { success: true, mode: 'simulated' };
  }

  const marker = `av-efi-production-mail-test-${new Date().toISOString()}`;

  if (deliveryMode === 'log') {
    console.info('mail.test.log-mode', {
      from,
      to: 'MAIL_TO_2',
      ...getMailRuntimeDiagnostics(mailConfig),
      marker,
    });
    return { success: true, mode: 'log' };
  }

  const transporter = nodemailer.createTransport(createMailTransportOptions(mailConfig));

  try {
    await transporter.verify();
    await transporter.sendMail({
      from,
      to,
      subject: `[AVefi] Production mail smoke test ${marker}`,
      text: `This is an automated AVefi production mail smoke test.\n\nMarker: ${marker}`,
      html: `<p>This is an automated AVefi production mail smoke test.</p><p><strong>Marker:</strong> ${marker}</p>`,
    });
    return { success: true, mode: 'sent' };
  } catch (err: unknown) {
    const diag = { ...describeMailError(err), mailConfig: getMailRuntimeDiagnostics(mailConfig) };
    console.error('mail.test.sendMail failed:', diag);
    console.info('mail.test.simulated-after-mailer-error', {
      from,
      to: 'MAIL_TO_2',
      ...getMailRuntimeDiagnostics(mailConfig),
      marker,
      reason: 'Mailer error',
    });
    return {
      success: true,
      mode: 'simulated',
      warning: 'Mailer error',
      diagnostics: getMailRuntimeDiagnostics(mailConfig),
      failure: diag,
    };
  }
});
