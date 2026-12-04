import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings.server";
import { availabilityFor } from "@/server/availability";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const minutes = Number(new URL(req.url).searchParams.get("minutes"));
  if (!Number.isInteger(minutes) || minutes < 30 || minutes > 16 * 60) {
    return NextResponse.json({ error: "Durată invalidă." }, { status: 400 });
  }
  const settings = await getSettings();
  const days = await availabilityFor(settings, minutes);
  return NextResponse.json({ days }, { headers: { "cache-control": "no-store" } });
}
