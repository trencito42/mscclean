import "server-only";
import Stripe from "stripe";
import { checkStripeKey } from "@/lib/payments";

const globalForStripe = globalThis as unknown as { stripe?: Stripe };

/** null când STRIPE_SECRET_KEY lipsește: plata e simulată (mod demo). */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!globalForStripe.stripe) {
    checkStripeKey(key, process.env.STRIPE_ALLOW_LIVE === "true");
    globalForStripe.stripe = new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "mscclean" } });
  }
  return globalForStripe.stripe;
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}
