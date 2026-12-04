import { z } from "zod";
import { bookingTokenSecret, verifyBookingToken } from "@/lib/booking-token";
import { cancelBooking } from "@/server/payments";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  code: z.string().regex(/^MSC-[A-Z0-9]{4,8}$/),
  token: z.string().min(16).max(64),
});

/** Anulare din linkul de gestionare primit la confirmare. Rambursează automat după politica rezervării. */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Cerere invalidă." }, { status: 400 });

  const secret = bookingTokenSecret();
  if (!secret) return Response.json({ error: "Anularea online nu e configurată." }, { status: 503 });
  const { code, token } = parsed.data;
  if (!verifyBookingToken(code, token, secret)) {
    return Response.json({ error: "Linkul de anulare nu e valid." }, { status: 403 });
  }

  try {
    const result = await cancelBooking(code);
    if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
    return Response.json(result);
  } catch (e) {
    console.error("Anulare eșuată", code, e);
    return Response.json({ error: "Anularea nu a mers. Încearcă din nou peste un minut." }, { status: 500 });
  }
}
