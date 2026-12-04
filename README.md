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

## Ce urmează

1. Plata cu Stripe (Checkout + webhook, card salvat pentru recurență, refund la anulare).
2. Cont client: rezervările mele, anulare, mutare.
3. Admin: setări, calendar, echipe, perioade blocate.
4. Pagina personalului: Plec / Am ajuns (verificare GPS) / Încep / Termin.
5. Emailuri (confirmare, reminder) și facturare (SmartBill/Oblio, e-Factura).
