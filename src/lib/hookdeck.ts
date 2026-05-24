import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyHookdeckSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64');
  const expectedBuf = Buffer.from(expected, 'base64');
  const providedBuf = Buffer.from(signatureHeader, 'base64');
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}
