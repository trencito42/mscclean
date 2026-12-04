import { abandonCheckout } from "@/server/payments";
import { siteUrl } from "@/server/stripe";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** cancel_url din Stripe Checkout: clientul a renunțat la plată, eliberăm slotul. */
export async function GET(req: Request) {
  const bookingId = new URL(req.url).searchParams.get("booking");
  if (bookingId && UUID.test(bookingId)) {
    await abandonCheckout(bookingId).catch((e) => console.error("Nu am putut elibera rezervarea", e));
  }
  return Response.redirect(`${siteUrl()}/rezervare?plata=anulata`, 303);
}
