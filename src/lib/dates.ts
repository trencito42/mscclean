const longFmt = new Intl.DateTimeFormat("ro-RO", {
  timeZone: "Europe/Bucharest",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFmt = new Intl.DateTimeFormat("ro-RO", { timeZone: "Europe/Bucharest", hour: "2-digit", minute: "2-digit" });

/** „luni, 7 decembrie, ora 09:00”, în ora României. */
export function formatWhenRo(d: Date): string {
  return `${longFmt.format(d)}, ora ${timeFmt.format(d)}`;
}
