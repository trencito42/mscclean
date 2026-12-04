import type { Metadata } from "next";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { initialBookingState } from "@/components/booking/state";
import { getSettings } from "@/lib/settings.server";

export const metadata: Metadata = { title: "Rezervă curățenia | MSC Cleaning" };
export const dynamic = "force-dynamic";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [settings, params] = await Promise.all([getSettings(), searchParams]);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const initial = initialBookingState(settings, {
    camere: one(params.camere),
    stare: one(params.stare),
    tip: one(params.tip),
  });
  return <BookingFlow settings={settings} initial={initial} />;
}
