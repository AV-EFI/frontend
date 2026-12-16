import { getHeader, type H3Event } from 'h3';

/** True when the request carries the token of the internal mail test endpoints. */
export function hasMailTestToken(event: H3Event): boolean {
  const expected = process.env.MAIL_TEST_TOKEN;
  const bearer = getHeader(event, 'authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  const provided = bearer || getHeader(event, 'x-mail-test-token');

  return Boolean(expected) && provided === expected;
}

/** The loggable parts of a nodemailer error. */
export function describeMailError(err: unknown) {
  const error = err as {
    message?: string;
    code?: string;
    command?: string;
    responseCode?: number;
    response?: string;
  };

  return {
    message: error?.message,
    code: error?.code,
    command: error?.command,
    responseCode: error?.responseCode,
    response: error?.response,
    string: String(err),
  };
}
