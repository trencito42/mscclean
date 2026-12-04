import { z } from "zod";
import { quoteInputSchema } from "./pricing";

/** Ce trimite formularul de rezervare. Validat identic în browser și pe server. */

const trimmed = (min: number, max: number, message: string) =>
  z.string().trim().min(min, message).max(max, "Text prea lung.");

export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s().-]/g, ""))
  .refine((v) => /^(\+?40|0)7\d{8}$/.test(v), "Număr de mobil invalid (ex. 0722 123 456).")
  .transform((v) => (v.startsWith("0") ? `+40${v.slice(1)}` : v.startsWith("40") ? `+${v}` : v));

export const bookingRequestSchema = quoteInputSchema.extend({
  startsAt: z.iso.datetime({ message: "Alege o oră." }),
  rooms: z.number().int().min(1).max(20),
  conditionId: z.string().min(1),
  name: trimmed(2, 80, "Scrie-ne numele tău."),
  phone: phoneSchema,
  email: z.email("Adresă de email invalidă.").max(120),
  area: trimmed(1, 40, "Alege zona."),
  street: trimmed(3, 160, "Scrie strada și numărul."),
  details: z.string().trim().max(160).optional().default(""),
  accessNotes: z.string().trim().max(500).optional().default(""),
  acceptTerms: z.literal(true, { message: "Trebuie să accepți termenii." }),
});

export type BookingRequest = z.input<typeof bookingRequestSchema>;

export interface BookingConfirmation {
  code: string;
  startsAt: string;
  totalDue: number;
  /** true când nu e configurată plata: rezervarea e de test. */
  demo: boolean;
  /** Pagina de plată Stripe, când e configurată. */
  checkoutUrl?: string;
}

export interface BookingErrorResponse {
  error: string;
  /** Câmpul cu problema, pentru a-l evidenția în formular. */
  field?: string;
  /** Slotul s-a ocupat între timp: clientul trebuie să aleagă altă oră. */
  slotTaken?: boolean;
}
