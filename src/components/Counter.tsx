"use client";

import { IconButton, NumberTransition } from "@b4/react";
import { MinusIcon, PlusIcon } from "./icons";

interface CounterProps {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** pentru cititoare de ecran: „2 camere” */
  valueText: (value: number) => string;
}

/** Rând cu − / valoare / +, butoane de 44px+ pentru deget. */
export function Counter({ label, hint, value, min, max, step = 1, onChange, valueText }: CounterProps) {
  const id = `counter-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="counter" role="group" aria-labelledby={id}>
      <div>
        <span id={id} className="counter__label">
          {label}
        </span>
        {hint && <span className="counter__hint">{hint}</span>}
      </div>
      <div className="counter__controls">
        <IconButton
          variant="secondary"
          size="lg"
          icon={<MinusIcon />}
          aria-label={`Mai puține: ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - step))}
        />
        <output className="counter__value" aria-live="polite" aria-label={valueText(value)}>
          <NumberTransition value={value} format={(n) => n.toLocaleString("ro-RO")} />
        </output>
        <IconButton
          variant="secondary"
          size="lg"
          icon={<PlusIcon />}
          aria-label={`Mai multe: ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + step))}
        />
      </div>
    </div>
  );
}
