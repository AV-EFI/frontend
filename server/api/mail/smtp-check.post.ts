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
  const diagnostics = getMailRuntimeDiagnostics(mailConfig);

  if (mailConfig.deliveryMode === 'log') {
    console.info('mail.smtp-check.log-mode', diagnostics);
    return { success: true, mode: 'log', diagnostics };
  }

  const transporter = nodemailer.createTransport(createMailTransportOptions(mailConfig));

  try {
    await transporter.verify();
    console.info('mail.smtp-check.ok', diagnostics);
    return { success: true, mode: 'verified', diagnostics };
  } catch (err: unknown) {
    const failure = describeMailError(err);
    console.error('mail.smtp-check.failed', {
      ...failure,
      mailConfig: diagnostics,
    });
    event.node.res.statusCode = 502;
    return { success: false, mode: 'failed', error: 'SMTP verify failed', diagnostics, failure };
  }
});
