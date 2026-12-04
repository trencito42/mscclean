import type Stripe from "stripe";
import { applyRefundUpdate, fulfillCheckout, releaseCheckout } from "@/server/payments";
import { getStripe } from "@/server/stripe";

export const dynamic = "force-dynamic";

/**
 * Webhook Stripe. Local: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
 * Răspundem 500 când procesarea eșuează, ca Stripe să reîncerce; toate
 * operațiile sunt idempotente.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return Response.json({ error: "Stripe nu e configurat." }, { status: 503 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Lipsește semnătura." }, { status: 400 });

  // Semnătura se verifică pe corpul exact, necitit ca JSON.
  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return Response.json({ error: "Semnătură invalidă." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await fulfillCheckout(event.data.object);
        break;
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const session = event.data.object;
        await releaseCheckout(session.id, session.metadata?.bookingId);
        break;
      }
      case "refund.updated":
      case "refund.failed":
        await applyRefundUpdate(event.data.object);
        break;
      default:
        break;
    }
  } catch (e) {
    console.error(`Webhook ${event.type} (${event.id}) eșuat`, e);
    return Response.json({ error: "Procesare eșuată." }, { status: 500 });
  }
  return Response.json({ received: true });
}
