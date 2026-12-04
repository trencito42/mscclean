"use client";

import { Button, Checkbox, InlineAlert, NumberTransition, Skeleton, TextField, Textarea } from "@b4/react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  bookingRequestSchema,
  type BookingConfirmation,
  type BookingErrorResponse,
  type BookingRequest,
} from "@/lib/booking-request";
import { computeQuote, durationLabel, hoursLabel, recommendHours, roomsLabel, type Quote } from "@/lib/pricing";
import { formatRon, teamHourlyRate, type BusinessSettings } from "@/lib/settings";
import type { DayAvailability } from "@/lib/slots";
import { Counter } from "../Counter";
import { BackIcon, BrandMark, CheckIcon } from "../icons";
import { bookingReducer, dayParts, formatWhen, toQuoteInput, type BookingAction, type BookingState } from "./state";

const STEPS = ["Locuința", "Data și ora", "Adresa și plata"] as const;

interface Props {
  settings: BusinessSettings;
  initial: BookingState;
}

export function BookingFlow({ settings, initial }: Props) {
  const [state, dispatch] = useReducer(bookingReducer, initial);
  const [step, setStep] = useState(0);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  const quote = useMemo<Quote | null>(() => {
    try {
      return computeQuote(toQuoteInput(state), settings);
    } catch {
      return null;
    }
  }, [state, settings]);

  // Butonul „înapoi” al telefonului întoarce un pas, nu iese din pagină.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = typeof e.state?.step === "number" ? e.state.step : 0;
      setStep(s);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const goTo = useCallback((next: number) => {
    window.history.pushState({ step: next }, "");
    setStep(next);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step, confirmation]);

  const availability = useAvailability(step >= 1 && quote ? quote.durationMinutes : null);

  if (confirmation) return <Confirmation confirmation={confirmation} state={state} settings={settings} />;

  return (
    <div className="with-pricebar">
      <header className="shell topbar">
        {step === 0 ? (
          <a className="brand" href="/">
            <span className="brand__mark">
              <BrandMark />
            </span>
            MSC Cleaning
          </a>
        ) : (
          <button type="button" className="back-link" onClick={() => window.history.back()}>
            <BackIcon />
            Înapoi
          </button>
        )}
      </header>

      <div className="shell">
        <div className="steps" aria-hidden="true">
          {STEPS.map((label, i) => (
            <span key={label} className="steps__bar" data-done={i <= step} />
          ))}
        </div>
        <p className="steps__label">
          Pasul {step + 1} din {STEPS.length}: {STEPS[step]}
        </p>

        {step === 0 && <StepHome state={state} dispatch={dispatch} settings={settings} quote={quote} />}
        {step === 1 && quote && (
          <StepDate state={state} dispatch={dispatch} settings={settings} quote={quote} availability={availability} />
        )}
        {step === 2 && quote && (
          <StepDetails
            state={state}
            dispatch={dispatch}
            settings={settings}
            quote={quote}
            onConfirmed={setConfirmation}
            onSlotTaken={() => {
              dispatch({ type: "set", patch: { slotStart: null } });
              availability.reload();
              goTo(1);
            }}
          />
        )}
      </div>

      {step < 2 && (
        <PriceBar quote={quote} settings={settings}>
          {step === 0 ? (
            <Button variant="primary" size="lg" disabled={!quote} onClick={() => goTo(1)}>
              Alege data
            </Button>
          ) : (
            <Button variant="primary" size="lg" disabled={!state.slotStart} onClick={() => goTo(2)}>
              Continuă
            </Button>
          )}
        </PriceBar>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Pasul 1: locuința, orele, extra, frecvența
 * ------------------------------------------------------------------------- */

interface StepProps {
  state: BookingState;
  dispatch: React.Dispatch<BookingAction>;
  settings: BusinessSettings;
  quote: Quote | null;
}

function StepHome({ state, dispatch, settings: s }: StepProps) {
  const services = s.serviceTypes.filter((t) => t.active);
  const extras = s.extras.filter((e) => e.active);
  const frequencies = s.frequencies.filter((f) => f.active);
  const recurring = (frequencies.find((f) => f.id === state.frequencyId)?.intervalDays ?? 0) > 0;
  const recommended = recommendHours(s, state.conditionId, state.rooms);
  const condition = s.estimate.conditions.find((c) => c.id === state.conditionId);

  return (
    <>
      <h1 className="title" style={{ marginTop: "var(--b4-space-6)" }}>
        Spune-ne despre locuință
      </h1>

      <section className="section" aria-labelledby="h-service">
        <h2 id="h-service" className="section__head">
          Ce curățăm?
        </h2>
        <div className="options" role="radiogroup" aria-labelledby="h-service">
          {services.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={state.serviceTypeId === t.id}
              className="option"
              onClick={() => dispatch({ type: "set", patch: { serviceTypeId: t.id } })}
            >
              <span className="option__title">{t.label}</span>
              <span className="option__desc">{t.description}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="h-home">
        <h2 id="h-home" className="section__head">
          Cum arată acum?
        </h2>
        <div className="panel" style={{ marginBottom: "var(--b4-space-3)" }}>
          <Counter
            label="Camere"
            hint="Fără bucătărie și baie"
            value={state.rooms}
            min={1}
            max={s.estimate.maxRooms}
            valueText={roomsLabel}
            onChange={(rooms) => dispatch({ type: "home", patch: { rooms }, settings: s })}
          />
        </div>
        <div className="options" role="radiogroup" aria-label="Cât de murdar e">
          {s.estimate.conditions.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={state.conditionId === c.id}
              className="option"
              onClick={() => dispatch({ type: "home", patch: { conditionId: c.id }, settings: s })}
            >
              <span className="option__title">{c.label}</span>
              <span className="option__desc">{c.description}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="h-hours">
        <h2 id="h-hours" className="section__head">
          Câte ore stăm?
        </h2>
        <p className="section__hint">
          Recomandăm {hoursLabel(recommended)} pentru {roomsLabel(state.rooms)}
          {condition ? `, ${condition.label.toLowerCase()}` : ""}.
          {state.hours !== recommended && (
            <>
              {" "}
              <button
                type="button"
                className="back-link small"
                style={{ display: "inline", minHeight: 0, padding: 0, color: "var(--b4-accent-text)" }}
                onClick={() => dispatch({ type: "hours", hours: recommended })}
              >
                Folosește recomandarea
              </button>
            </>
          )}
        </p>
        <div className="panel">
          <Counter
            label="Ore"
            hint={`${s.pricing.teamSize} oameni, ${formatRon(teamHourlyRate(s))}/oră. Minim ${hoursLabel(s.pricing.minHours)}.`}
            value={state.hours}
            min={s.pricing.minHours}
            max={s.pricing.maxHours}
            step={s.pricing.hourStep}
            valueText={hoursLabel}
            onChange={(hours) => dispatch({ type: "hours", hours })}
          />
        </div>
        <p className="small muted" style={{ marginTop: "var(--b4-space-3)" }}>
          Incluse în preț: geamuri, frigider, cuptor, balcon și toate produsele de curățenie.
        </p>
      </section>

      {extras.length > 0 && (
        <section className="section" aria-labelledby="h-extras">
          <h2 id="h-extras" className="section__head">
            Tapițerie, opțional
          </h2>
          <p className="section__hint">Curățare cu injecție-extracție, se plătește separat.</p>
          <div className="panel">
            {extras.map((e) => (
              <Counter
                key={e.id}
                label={e.label}
                hint={`${formatRon(e.price)} / ${e.unit}`}
                value={state.extras[e.id] ?? 0}
                min={0}
                max={e.maxQty}
                valueText={(n) => `${n} × ${e.label.toLowerCase()}`}
                onChange={(qty) => dispatch({ type: "extraQty", id: e.id, qty })}
              />
            ))}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="h-freq">
        <h2 id="h-freq" className="section__head">
          Cât de des?
        </h2>
        <div className="options options--2" role="radiogroup" aria-labelledby="h-freq">
          {frequencies.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={state.frequencyId === f.id}
              className="option"
              onClick={() =>
                dispatch({
                  type: "set",
                  patch: { frequencyId: f.id, ...(f.intervalDays === 0 ? { paymentMode: "per_session" } : {}) },
                })
              }
            >
              <span className="option__title">{f.label}</span>
              {f.discountPercent > 0 ? (
                <span className="option__tag">{f.discountPercent}% reducere</span>
              ) : (
                <span className="option__desc">Preț întreg</span>
              )}
            </button>
          ))}
        </div>
      </section>

      {recurring && s.prepay.enabled && <PaymentModeChoice state={state} dispatch={dispatch} settings={s} />}
    </>
  );
}

function PaymentModeChoice({ state, dispatch, settings: s }: Omit<StepProps, "quote">) {
  const priceFor = (paymentMode: BookingState["paymentMode"]) => {
    try {
      return computeQuote({ ...toQuoteInput(state), paymentMode }, s);
    } catch {
      return null;
    }
  };
  const perSession = priceFor("per_session");
  const prepaid = priceFor("prepaid");

  return (
    <section className="section" aria-labelledby="h-pay">
      <h2 id="h-pay" className="section__head">
        Cum plătești?
      </h2>
      <div className="options" role="radiogroup" aria-labelledby="h-pay">
        <button
          type="button"
          role="radio"
          aria-checked={state.paymentMode === "per_session"}
          className="option option--row"
          onClick={() => dispatch({ type: "set", patch: { paymentMode: "per_session" } })}
        >
          <span>
            <span className="option__title">La fiecare curățenie</span>
            <span className="option__desc" style={{ display: "block" }}>
              Cardul e debitat după fiecare vizită.
            </span>
          </span>
          {perSession && <span className="option__price">{formatRon(perSession.sessionPrice)}</span>}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={state.paymentMode === "prepaid"}
          className="option option--row"
          onClick={() => dispatch({ type: "set", patch: { paymentMode: "prepaid" } })}
        >
          <span>
            <span className="option__title">
              Pachet de {s.prepay.sessions}, plătit acum
            </span>
            <span className="option__tag" style={{ display: "block" }}>
              Încă {s.prepay.extraDiscountPercent}% reducere
            </span>
          </span>
          {prepaid && (
            <span className="option__price">
              {formatRon(prepaid.sessionPrice)}
              <span className="small muted" style={{ display: "block", fontWeight: 400, textAlign: "right" }}>
                / curățenie
              </span>
            </span>
          )}
        </button>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------
 * Pasul 2: ziua și ora
 * ------------------------------------------------------------------------- */

interface AvailabilityState {
  days: DayAvailability[] | null;
  error: string | null;
  reload: () => void;
}

function useAvailability(durationMinutes: number | null): AvailabilityState {
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (durationMinutes === null) return;
    const ctrl = new AbortController();
    setDays(null);
    setError(null);
    fetch(`/api/availability?minutes=${durationMinutes}`, { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const data = (await r.json()) as { days: DayAvailability[] };
        setDays(data.days);
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setError("Nu am putut încărca orele libere. Încearcă din nou.");
      });
    return () => ctrl.abort();
  }, [durationMinutes, nonce]);

  return { days, error, reload: useCallback(() => setNonce((n) => n + 1), []) };
}

function StepDate({
  state,
  dispatch,
  settings: s,
  quote,
  availability,
}: StepProps & { quote: Quote; availability: AvailabilityState }) {
  const { days, error, reload } = availability;
  const stripRef = useRef<HTMLDivElement>(null);
  const frequency = s.frequencies.find((f) => f.id === state.frequencyId);

  // Selectăm automat prima zi cu ore libere și curățăm alegerile care nu mai sunt valabile.
  useEffect(() => {
    if (!days) return;
    const hasFree = (d: DayAvailability) => d.slots.some((x) => x.available);
    const current = days.find((d) => d.day === state.day);
    if (!current || !hasFree(current)) {
      const first = days.find(hasFree);
      if (first) dispatch({ type: "set", patch: { day: first.day } });
    } else if (state.slotStart && !current.slots.some((x) => x.start === state.slotStart && x.available)) {
      dispatch({ type: "set", patch: { slotStart: null } });
    }
  }, [days, state.day, state.slotStart, dispatch]);

  const selected = days?.find((d) => d.day === state.day);

  return (
    <>
      <h1 className="title" style={{ marginTop: "var(--b4-space-6)" }}>
        Când venim?
      </h1>
      <p className="lead">Programăm {durationLabel(quote.durationMinutes)}.</p>

      <section className="section" aria-labelledby="h-day">
        <h2 id="h-day" className="section__head">
          Ziua
        </h2>
        {error ? (
          <InlineAlert tone="danger" title="Eroare">
            {error}{" "}
            <Button variant="secondary" size="sm" onClick={reload}>
              Reîncearcă
            </Button>
          </InlineAlert>
        ) : !days ? (
          <div className="day-strip" aria-busy="true" aria-label="Se încarcă zilele">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} variant="rect" width={64} height={84} />
            ))}
          </div>
        ) : (
          <div className="day-strip" ref={stripRef} role="group" aria-label="Alege ziua">
            {days.map((d) => {
              const p = dayParts(d.day);
              const free = d.slots.some((x) => x.available);
              return (
                <button
                  key={d.day}
                  type="button"
                  className="day"
                  aria-pressed={state.day === d.day}
                  aria-label={`${p.long}${free ? "" : ", ocupat"}`}
                  disabled={!free}
                  onClick={() => dispatch({ type: "set", patch: { day: d.day } })}
                >
                  <span className="day__dow">{p.dow}</span>
                  <span className="day__num">{p.num}</span>
                  <span className="day__month">{p.month}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {days && !error && (
        <section className="section" aria-labelledby="h-time">
          <h2 id="h-time" className="section__head">
            Ora de început
          </h2>
          {selected && selected.slots.some((x) => x.available) ? (
            <div className="slots" role="group" aria-labelledby="h-time">
              {selected.slots.map((x) => (
                <button
                  key={x.start}
                  type="button"
                  className="slot"
                  aria-pressed={state.slotStart === x.start}
                  disabled={!x.available}
                  onClick={() => dispatch({ type: "set", patch: { slotStart: x.start } })}
                >
                  {x.time}
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-day">
              {days.some((d) => d.slots.some((x) => x.available))
                ? "Alege o zi de mai sus."
                : `Nu mai avem ore libere în următoarele ${s.schedule.bookingWindowDays} zile. Sună-ne și găsim o soluție.`}
            </div>
          )}
          {frequency && frequency.intervalDays > 0 && state.slotStart && (
            <p className="small muted" style={{ marginTop: "var(--b4-space-4)" }}>
              Următoarele curățenii le programăm din {frequency.intervalDays} în {frequency.intervalDays} zile, în
              aceeași zi și la aceeași oră. Le poți muta oricând.
            </p>
          )}
        </section>
      )}
    </>
  );
}

/* ---------------------------------------------------------------------------
 * Pasul 3: adresa, contactul, plata
 * ------------------------------------------------------------------------- */

function StepDetails({
  state,
  dispatch,
  settings: s,
  quote,
  onConfirmed,
  onSlotTaken,
}: StepProps & {
  quote: Quote;
  onConfirmed: (c: BookingConfirmation) => void;
  onSlotTaken: () => void;
}) {
  const [attempted, setAttempted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const request: BookingRequest = {
    ...toQuoteInput(state),
    startsAt: state.slotStart ?? "",
    rooms: state.rooms,
    conditionId: state.conditionId,
    name: state.name,
    phone: state.phone,
    email: state.email,
    area: state.area,
    street: state.street,
    details: state.details,
    accessNotes: state.accessNotes,
    acceptTerms: state.acceptTerms as true,
  };

  const errors = useMemo(() => {
    const parsed = bookingRequestSchema.safeParse(request);
    const map: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        map[key] ??= issue.message;
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(request)]);

  const err = (field: string) => (attempted ? errors[field] : undefined);
  const set = (patch: Partial<BookingState>) => dispatch({ type: "set", patch });
  const service = s.serviceTypes.find((t) => t.id === state.serviceTypeId);

  async function submit() {
    setAttempted(true);
    setServerError(null);
    if (Object.keys(errors).length > 0) {
      const first = document.querySelector<HTMLElement>("[aria-invalid='true'], .field-error");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
      });
      const data = (await res.json()) as BookingConfirmation | BookingErrorResponse;
      if (!res.ok || "error" in data) {
        const e = data as BookingErrorResponse;
        if (e.slotTaken) {
          onSlotTaken();
          return;
        }
        setServerError(e.error ?? "Rezervarea nu a mers. Încearcă din nou.");
        return;
      }
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      onConfirmed(data);
    } catch {
      setServerError("Fără conexiune la internet. Verifică și încearcă din nou.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1 className="title" style={{ marginTop: "var(--b4-space-6)" }}>
        Unde venim?
      </h1>

      <section className="section" aria-label="Rezumat">
        <div className="summary">
          <p className="summary__when">{state.slotStart && formatWhen(state.slotStart)}</p>
          <p className="small muted" style={{ margin: "var(--b4-space-1) 0 var(--b4-space-3)" }}>
            {service?.label}, {roomsLabel(state.rooms)}, durează {durationLabel(quote.durationMinutes)}
          </p>
          {quote.lines.map((l) => (
            <div className="summary__row" key={l.label}>
              <span>{l.label}</span>
              <span>{formatRon(l.amount)}</span>
            </div>
          ))}
          {quote.discountPercent > 0 && (
            <div className="summary__row summary__row--discount">
              <span>Reducere {quote.discountPercent}%</span>
              <span>−{formatRon(quote.listPrice - quote.sessionPrice)}</span>
            </div>
          )}
          {quote.sessionsCharged > 1 && (
            <div className="summary__row">
              <span>
                {quote.sessionsCharged} curățenii × {formatRon(quote.sessionPrice)}
              </span>
              <span />
            </div>
          )}
          <div className="summary__row summary__row--total">
            <span>De plată acum</span>
            <span>{formatRon(quote.totalDue)}</span>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="h-area">
        <h2 id="h-area" className="section__head">
          Zona
        </h2>
        <div className="chips" role="radiogroup" aria-labelledby="h-area">
          {s.areas.map((a) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={state.area === a}
              className="chip"
              onClick={() => set({ area: a })}
            >
              {a}
            </button>
          ))}
        </div>
        {err("area") && <p className="field-error">{err("area")}</p>}
      </section>

      <section className="section fields" aria-label="Adresa">
        <TextField
          label="Strada și numărul"
          autoComplete="address-line1"
          value={state.street}
          onValueChange={(street) => set({ street })}
          error={err("street")}
        />
        <TextField
          label="Bloc, scară, etaj, apartament"
          hint="Opțional"
          autoComplete="address-line2"
          value={state.details}
          onValueChange={(details) => set({ details })}
          error={err("details")}
        />
        <Textarea
          label="Cum intrăm?"
          hint="Ești acasă, lași cheia sau ai cutie cu cifru. Codul ni-l poți da și la telefon."
          value={state.accessNotes}
          onChange={(e) => set({ accessNotes: e.target.value })}
          rows={2}
        />
      </section>

      <section className="section fields" aria-labelledby="h-contact">
        <h2 id="h-contact" className="section__head" style={{ marginBottom: 0 }}>
          Datele tale
        </h2>
        <TextField
          label="Nume"
          autoComplete="name"
          value={state.name}
          onValueChange={(name) => set({ name })}
          error={err("name")}
        />
        <TextField
          label="Telefon"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={state.phone}
          onValueChange={(phone) => set({ phone })}
          error={err("phone")}
        />
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          hint="Aici primești confirmarea și factura."
          value={state.email}
          onValueChange={(email) => set({ email })}
          error={err("email")}
        />
      </section>

      <section className="section">
        <InlineAlert tone="info" title="Anulare gratuită">
          Poți anula gratuit cu cel puțin {s.cancellation.freeHoursBefore} de ore înainte. Mai târziu reținem{" "}
          {s.cancellation.lateFeePercent}% din prețul curățeniei, iar restul îți returnăm.
        </InlineAlert>
        <div style={{ marginTop: "var(--b4-space-4)" }}>
          <Checkbox
            checked={state.acceptTerms}
            onCheckedChange={(acceptTerms) => set({ acceptTerms })}
            label={
              <>
                Accept <a href="/termeni">termenii</a> și <a href="/confidentialitate">politica de confidențialitate</a>
              </>
            }
          />
          {err("acceptTerms") && <p className="field-error">{err("acceptTerms")}</p>}
        </div>
        {attempted && err("startsAt") && (
          <p className="field-error" style={{ marginTop: "var(--b4-space-3)" }}>
            {err("startsAt")}
          </p>
        )}
      </section>

      {serverError && (
        <div className="section">
          <InlineAlert tone="danger" title="Rezervarea nu a mers">
            {serverError}
          </InlineAlert>
        </div>
      )}

      <PriceBar quote={quote} settings={s}>
        <Button variant="primary" size="lg" loading={submitting} onClick={submit}>
          Plătește {formatRon(quote.totalDue)}
        </Button>
      </PriceBar>
    </>
  );
}

/* ---------------------------------------------------------------------------
 * Bara de preț și confirmarea
 * ------------------------------------------------------------------------- */

function PriceBar({
  quote,
  settings: s,
  children,
}: {
  quote: Quote | null;
  settings: BusinessSettings;
  children: React.ReactNode;
}) {
  const note = !quote
    ? "Alege opțiunile"
    : quote.sessionsCharged > 1
      ? `${quote.sessionsCharged} curățenii, ${formatRon(quote.sessionPrice)} fiecare`
      : quote.discountPercent > 0
        ? `${hoursLabel(quote.hours)}, cu ${quote.discountPercent}% reducere`
        : `${hoursLabel(quote.hours)}, ${s.pricing.teamSize} oameni`;

  return (
    <div className="pricebar">
      <div className="shell pricebar__inner">
        <div className="pricebar__price" aria-live="polite">
          <span className="pricebar__amount">
            {quote ? (
              <NumberTransition value={quote.totalDue / 100} format={(n) => `${n.toLocaleString("ro-RO")} lei`} />
            ) : (
              "–"
            )}
          </span>
          <span className="pricebar__note">{note}</span>
        </div>
        <div className="pricebar__action">{children}</div>
      </div>
    </div>
  );
}

function Confirmation({
  confirmation,
  state,
  settings: s,
}: {
  confirmation: BookingConfirmation;
  state: BookingState;
  settings: BusinessSettings;
}) {
  return (
    <div className="shell done">
      <div className="done__icon">
        <CheckIcon width={32} height={32} />
      </div>
      <h1 className="title">Rezervarea e confirmată</h1>
      <p className="lead">
        Venim {formatWhen(confirmation.startsAt)}.
        {!confirmation.demo && ` Ți-am trimis detaliile pe ${state.email}.`}
      </p>
      <span className="code" aria-label={`Codul rezervării: ${confirmation.code}`}>
        {confirmation.code}
      </span>
      {confirmation.demo && (
        <div className="section">
          <InlineAlert tone="warning" title="Mod de test">
            Plata nu e încă activată, așa că nu s-a încasat nimic. Rezervarea e doar de probă.
          </InlineAlert>
        </div>
      )}
      <div className="section summary">
        <div className="summary__row">
          <span>{confirmation.demo ? "Total" : "Plătit"}</span>
          <span>{formatRon(confirmation.totalDue)}</span>
        </div>
        <div className="summary__row">
          <span>Anulare gratuită până cu</span>
          <span>{s.cancellation.freeHoursBefore} h înainte</span>
        </div>
      </div>
      <div className="section">
        <Button variant="secondary" size="lg" onClick={() => window.location.assign("/")}>
          Înapoi la pagina principală
        </Button>
      </div>
    </div>
  );
}
