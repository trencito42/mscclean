"use client";

import { NumberTransition } from "@b4/react";
import { useEffect, useRef, useState } from "react";
import { computeQuote, hoursLabel, recommendHours, roomsLabel } from "@/lib/pricing";
import type { BusinessSettings } from "@/lib/settings";
import { Counter } from "../Counter";

/** Prețul pe loc, direct pe prima pagină. Continuă în rezervare cu aceleași alegeri. */
export function QuickQuote({ settings: s }: { settings: BusinessSettings }) {
  const [rooms, setRooms] = useState(2);
  const [conditionId, setConditionId] = useState(s.estimate.conditions[0].id);
  const hours = recommendHours(s, conditionId, rooms);
  const service = s.serviceTypes.find((t) => t.active)!;
  const quote = computeQuote(
    { serviceTypeId: service.id, hours, extras: [], frequencyId: "once", paymentMode: "per_session" },
    s,
  );
  const href = `/rezervare?camere=${rooms}&stare=${conditionId}`;

  // Bara de jos apare doar când prețul mare nu mai e pe ecran (evită dublura).
  const priceRef = useRef<HTMLDivElement>(null);
  const [priceVisible, setPriceVisible] = useState(true);
  useEffect(() => {
    const el = priceRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setPriceVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="quick-quote">
      <div className="panel">
        <Counter
          label="Camere"
          hint="Fără bucătărie și baie"
          value={rooms}
          min={1}
          max={s.estimate.maxRooms}
          valueText={roomsLabel}
          onChange={setRooms}
        />
      </div>
      <div className="chips" role="radiogroup" aria-label="Cât de murdar e" style={{ marginTop: "var(--b4-space-3)" }}>
        {s.estimate.conditions.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={conditionId === c.id}
            className="chip"
            onClick={() => setConditionId(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="quick-quote__price" aria-live="polite" ref={priceRef}>
        <span className="quick-quote__amount">
          <NumberTransition value={quote.totalDue / 100} format={(n) => `${n.toLocaleString("ro-RO")} lei`} />
        </span>
      </div>
      <p className="muted" style={{ margin: "var(--b4-space-2) 0 0" }}>
        Estimat {hoursLabel(hours)} cu {s.pricing.teamSize} oameni. Ajustezi orele la pasul următor.
      </p>

      <p style={{ margin: "var(--b4-space-5) 0 0" }}>
        <a className="b4-button b4-button--primary b4-button--lg" href={href}>
          Rezervă pentru {hoursLabel(hours)}
        </a>
      </p>

      <div className="pricebar" data-hidden={priceVisible} inert={priceVisible}>
        <div className="shell pricebar__inner">
          <div className="pricebar__price">
            <span className="pricebar__amount">
              <NumberTransition value={quote.totalDue / 100} format={(n) => `${n.toLocaleString("ro-RO")} lei`} />
            </span>
            <span className="pricebar__note">{hoursLabel(hours)}, totul inclus</span>
          </div>
          <div className="pricebar__action">
            <a className="b4-button b4-button--primary b4-button--lg" href={href}>
              Rezervă
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
