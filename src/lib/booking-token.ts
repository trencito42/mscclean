import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Link de gestionare a rezervării, fără cont: /rezervare/anulare?cod=…&t=…
 * Tokenul e un HMAC pe codul rezervării, deci nu poate fi ghicit din cod.
 * Doar pe server (folosește BOOKING_TOKEN_SECRET).
 */

export function signBookingToken(code: string, secret: string): string {
  return createHmac("sha256", secret).update(`booking:${code}`).digest("base64url").slice(0, 32);
}

export function verifyBookingToken(code: string, token: string, secret: string): boolean {
  const expected = Buffer.from(signBookingToken(code, secret));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function bookingTokenSecret(): string | null {
  const s = process.env.BOOKING_TOKEN_SECRET;
  return s && s.length >= 16 ? s : null;
}
