"use client";

import { useEffect, useState } from "react";
import { onSoundsChange, playSound, setSoundsEnabled, soundsEnabled, type UiSound } from "@/lib/ui-sound";

/**
 * Un singur ascultător pentru tot site-ul: fiecare buton sau link-buton
 * face un clic discret. Un element poate cere alt sunet cu data-sound:
 *   data-sound="confirm" (acțiunea principală), "select", "none".
 * Butoanele cu aria-pressed (opțiuni, zile, ore) sună automat „select”.
 */
export function UiSounds() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const el = target?.closest<HTMLElement>(
        "button, a.b4-button, a.text-link, [role='radio'], [role='tab'], [role='switch'], .b4-segmented-control__item",
      );
      if (!el || el.matches(":disabled, [aria-disabled='true']")) return;
      const explicit = el.closest<HTMLElement>("[data-sound]")?.dataset.sound;
      if (explicit === "none") return;
      let sound: UiSound = "tap";
      if (explicit === "confirm" || explicit === "select" || explicit === "success" || explicit === "error") {
        sound = explicit;
      } else if (el.hasAttribute("aria-pressed") || el.getAttribute("role") === "radio") {
        sound = "select";
      } else if (el.matches(".b4-button--primary")) {
        sound = "confirm";
      }
      playSound(sound);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}

/** Sună o singură dată când apare (ex. rezervarea confirmată). */
export function PlayOnMount({ sound }: { sound: UiSound }) {
  useEffect(() => {
    playSound(sound);
  }, [sound]);
  return null;
}

/** Comutator mic în subsol: „Sunete pornite / oprite”. */
export function SoundToggle() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    setOn(soundsEnabled());
    return onSoundsChange(setOn);
  }, []);
  if (on === null) return null;
  return (
    <button
      type="button"
      className="sound-toggle"
      data-sound="none"
      aria-pressed={on}
      onClick={() => {
        setSoundsEnabled(!on);
        if (!on) playSound("select");
      }}
    >
      {on ? "Sunete pornite" : "Sunete oprite"}
    </button>
  );
}
