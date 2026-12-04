"use client";

import { NumberTransition, SegmentedControl } from "@b4/react";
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
    <div className="quote-card">
      <div className="quote-card__head">
        <h2 className="quote-card__title">Calculează prețul</h2>
        <p className="quote-card__sub">Fără cont, fără obligații.</p>
      </div>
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
      <p className="quote-card__label">Cât de murdar e?</p>
      <SegmentedControl
        aria-label="Cât de murdar e"
        className="quote-card__segmented"
        items={s.estimate.conditions.map((c) => ({ value: c.id, label: c.shortLabel ?? c.label }))}
        value={conditionId}
        onValueChange={setConditionId}
      />

      <div className="quote-card__result" aria-live="polite" ref={priceRef}>
        <span className="quote-card__amount">
          <NumberTransition value={quote.totalDue / 100} format={(n) => `${n.toLocaleString("ro-RO")} lei`} />
        </span>
        <span className="quote-card__per">
          {hoursLabel(hours)} · {s.pricing.teamSize} oameni · totul inclus
        </span>
      </div>

      <a className="b4-button b4-button--primary b4-button--lg quote-card__cta" href={href}>
        Rezervă pentru {hoursLabel(hours)}
      </a>
      <p className="quote-card__note">Ajustezi orele și adaugi extra la pasul următor.</p>

      <div className="pricebar pricebar--mobile" data-hidden={priceVisible} inert={priceVisible}>
        <div className="container pricebar__inner">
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
