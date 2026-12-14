import { defineEventHandler, readBody } from 'h3';
import { z } from 'zod';
import { getClientIp } from '~/server/utils/clientIp';
import { consumeRateLimit } from '~/server/utils/rateLimit';

// `useNitroApp` is a Nitro auto-import (see .nuxt/types/nitro-imports.d.ts); it is
// not exported by '#imports' under this project's app-level tsconfig, so it's used
// here as the ambient global Nitro provides at runtime instead of being imported.

const LOG_LIMIT = 30;
const LOG_WINDOW_MS = 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;

const PayloadSchema = z.object({
  type: z.string().max(100).optional(),
  message: z.string().min(1).max(2000),
  stack: z.string().max(20000).optional(),
  info: z.string().max(2000).optional(),
  source: z.string().max(2000).optional(),
  url: z.string().max(8000).optional(),
  userAgent: z.string().max(1000).optional(),
  timestamp: z.string().max(40).optional(),
  line: z.number().optional(),
  column: z.number().optional(),
});

export default defineEventHandler(async (event) => {
  const ip = getClientIp(event);
  const retryAfterSeconds = consumeRateLimit(`client-log:${ip}`, LOG_LIMIT, LOG_WINDOW_MS);
  if (retryAfterSeconds > 0) {
    event.node.res.statusCode = 429;
    event.node.res.setHeader?.('Retry-After', retryAfterSeconds);
    return { success: false, error: 'Too many requests' };
  }

  // A chunked body has no declared size, and the browser reporter never sends one.
  const headers = event.node.req.headers ?? {};
  if (headers['transfer-encoding'] || Number(headers['content-length'] ?? 0) > MAX_BODY_BYTES) {
    event.node.res.statusCode = 413;
    return { success: false, error: 'Payload too large' };
  }

  const body = await readBody(event).catch(() => null);
  const parsed = PayloadSchema.safeParse(body);

  if (!parsed.success) {
    event.node.res.statusCode = 400;
    return { success: false, error: 'Invalid payload' };
  }

  const payload = parsed.data;
  const entry = { ...payload, ip };

  try {
    const nitro = useNitroApp();
    if (payload.type === 'search-item-filter-mismatch') {
      nitro.logger.warn(entry, `Client diagnostic: ${payload.message}`);
    } else {
      nitro.logger.error(entry, `Client JS error: ${payload.message}`);
    }
  } catch {
    console.error('Client JS error:', entry);
  }

  return { success: true };
});
