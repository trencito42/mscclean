# MSC Cleaning

Site de rezervări pentru msc-cleaning.ro: clientul alege orele, vede prețul pe loc, alege ziua și ora libere, apoi plătește. Mobile-first, construit pe design system-ul **b4**.

## Pornire rapidă

```bash
npm install
npm run dev          # http://localhost:3000
```

Fără `DATABASE_URL` aplicația merge în **mod demo**: setările implicite din `src/lib/settings.ts`, calendar gol, rezervări care nu se salvează. E suficient ca să vezi și să testezi fluxul pe telefon.

Pe telefon, în aceeași rețea Wi-Fi: `npm run dev -- -H 0.0.0.0` și deschide `http://IP-UL-PC-ULUI:3000`.

## Cu bază de date

```bash
docker compose up -d                 # Postgres local
cp .env.example .env                 # și completează DATABASE_URL
npm run db:migrate                   # creează tabelele
npm run db:seed                      # setările implicite + o echipă
```

## Structura

| Unde | Ce e |
|---|---|
| `src/lib/settings.ts` | Toate valorile de business (tarif, ore minime, reduceri, anulare, program). Nimic hardcodat în altă parte. |
| `src/lib/pricing.ts` | Motorul de preț și calculul anulării. Rulează și în browser, și pe server. |
| `src/lib/slots.ts` | Orele libere, în ora României indiferent de server. |
| `src/db/schema.ts` | Schema Drizzle: rezervări, abonamente, plăți, echipe, pașii personalului (GPS). |
| `drizzle/0001_no_overlap.sql` | Constraint Postgres: aceeași echipă nu poate avea două curățenii suprapuse. |
| `src/components/booking/` | Fluxul de rezervare în 3 pași. |
| `src/app/api/` | `availability` (ore libere) și `bookings` (creare rezervare). |
| `vendor/b4/` | Build-ul design system-ului b4. |

## Design system (b4)

`vendor/b4` e o copie a `dist/` din `../b4`. Când se schimbă ceva în b4:

```bash
cd ../b4 && pnpm build
cd ../mscclean && npm run sync-b4 && npm install
```

## Model de preț (confirmat de client, 4 dec. 2026)

- 90 lei/oră/om, echipă de 2 oameni (180 lei/oră), minim 3 ore.
- Totul inclus: geamuri, frigider, cuptor, balcon, produse. Fără spălat/călcat rufe, fără consumabile.
- Extra: canapele, fotolii, saltele (injecție-extracție). **Prețurile extra sunt de test.**
- București și Ilfov, fără taxă de transport. Luni–sâmbătă.
- Reduceri: lunar 5%, la 2 săptămâni 10%, săptămânal 15%, +5% la pachet de 4 plătit în avans.
- Anulare gratuită cu 24h înainte, apoi 15% reținut.

## Plata cu Stripe (mod test)

Fără `STRIPE_SECRET_KEY` plata e simulată. Cu cheie și bază de date:

1. Pune în `.env` cheia `sk_test_…` din Stripe Dashboard și un `BOOKING_TOKEN_SECRET` lung.
2. Pornește webhook-ul local și copiază `whsec_…` în `STRIPE_WEBHOOK_SECRET`:

   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

3. Rezervă pe site și plătește cu cardul de test `4242 4242 4242 4242`, orice dată din viitor, orice CVC.

Cum merge:

- `POST /api/bookings` creează rezervarea ca `pending_payment` (slotul e ținut cât e deschisă pagina de plată, minim 31 de minute, cât cere Stripe) și întoarce `checkoutUrl`.
- `POST /api/stripe/webhook` (`checkout.session.completed`) confirmă rezervarea; `checkout.session.expired` o expiră și eliberează slotul. Pagina `/rezervare/confirmare` confirmă și ea, idempotent, ca clientul să nu aștepte webhook-ul.
- Dacă plata ajunge după ce slotul a fost luat sau rezervarea anulată, banii se returnează integral automat.
- „Înapoi” pe pagina Stripe (`/api/checkout/cancel`) închide sesiunea și eliberează slotul.
- La abonamentele plătite per ședință cardul se salvează (`setup_future_usage`) pentru ședințele următoare.
- Anulare: linkul semnat de pe pagina de confirmare (`/rezervare/anulare?cod=…&t=…`). Refund automat după politica salvată pe rezervare: gratuit cu ≥ `freeHoursBefore` ore înainte, altfel se reține `lateFeePercent` din prețul ședinței. La pachetul prepaid se returnează doar ședința anulată.
- Logica fără Stripe/DB e în `src/lib/payments.ts` (testată); apelurile Stripe în `src/server/payments.ts`.

## Ce urmează

1. Stripe: încasarea automată a ședințelor următoare cu cardul salvat; trecerea pe chei live când vin datele firmei.
2. Cont client: rezervările mele, anulare, mutare.
3. Admin: setări, calendar, echipe, perioade blocate.
4. Pagina personalului: Plec / Am ajuns (verificare GPS) / Încep / Termin.
5. Emailuri (confirmare, reminder) și facturare (SmartBill/Oblio, e-Factura).
