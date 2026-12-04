# MSC Cleaning: ghid pentru agenți

Site de rezervări pentru o firmă de curățenie din București (msc-cleaning.ro).
Clientul alege orele, vede prețul, alege ziua/ora liberă și plătește. Mobile-first.

## Reguli
- **Nimic hardcodat în business logic.** Tarif, ore minime, reduceri, anulare, program,
  zone: totul în `src/lib/settings.ts` (validat cu zod, editabil din admin prin tabelul `settings`).
- **Banii sunt integer, în bani** (RON × 100). Afișare cu `formatRon`.
- **Prețul se recalculează pe server** (`computeQuote` în `src/lib/pricing.ts`); suma din browser e doar orientativă.
- **Ora României** pentru program (`src/lib/slots.ts`), indiferent de fusul serverului.
- **UI doar cu b4** (`@b4/react`, tokenuri `var(--b4-*)`), fără culori hardcodate.
  b4 nu are `"use client"`: componentele care îl folosesc sunt client components.
- Mobile-first: butoanele principale în bara fixă de jos, ținte de minim 44px.
- Textele în română, propoziții simple, verbe la acțiuni („Plătește 540 lei”).

## Comenzi
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`
- `npm run db:generate` după schimbări în `src/db/schema.ts`
- `npm run sync-b4` după un `pnpm build` în `../b4`

## Model de preț (client, 4 dec. 2026)
90 lei/oră/om, echipă de 2, minim 3 ore. Totul inclus (geamuri, frigider, cuptor, balcon, produse).
Extra: canapele/fotolii/saltele (injecție-extracție). București + Ilfov, luni–sâmbătă, o echipă.
Anulare gratuită ≥24h, apoi 15% reținut.

## Ce urmează
Stripe (Checkout + webhook, card salvat, refund), cont client, admin, pagina personalului
(Plec / Am ajuns cu verificare GPS / Încep / Termin), emailuri, facturare SmartBill/Oblio.
