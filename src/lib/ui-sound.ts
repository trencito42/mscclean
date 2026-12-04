/**
 * Sunete scurte pentru interfață, generate cu Web Audio (fără fișiere audio).
 * Volum mic, pornesc doar după o atingere a utilizatorului și se pot opri
 * din subsolul site-ului (preferința stă în localStorage).
 */

export type UiSound = "tap" | "select" | "confirm" | "success" | "error";

const STORAGE_KEY = "msc:sounds";
const listeners = new Set<(on: boolean) => void>();
let ctx: AudioContext | null = null;

export function soundsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundsEnabled(on: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Fără localStorage (mod privat): preferința ține doar cât e pagina deschisă.
  }
  listeners.forEach((l) => l(on));
}

export function onSoundsChange(listener: (on: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

type Note = { freq: number; to?: number; at: number; dur: number; gain: number; type: OscillatorType };

const SOUNDS: Record<UiSound, Note[]> = {
  // Clic moale, scurt.
  tap: [{ freq: 620, to: 480, at: 0, dur: 0.05, gain: 0.05, type: "triangle" }],
  // Alegere (opțiune, zi, oră): un „tic” care urcă puțin.
  select: [{ freq: 760, to: 1020, at: 0, dur: 0.07, gain: 0.045, type: "sine" }],
  // Acțiune principală (Continuă, Plătește): două note scurte.
  confirm: [
    { freq: 660, at: 0, dur: 0.09, gain: 0.05, type: "sine" },
    { freq: 990, at: 0.07, dur: 0.12, gain: 0.05, type: "sine" },
  ],
  // Rezervare confirmată: arpegiu major, cald.
  success: [
    { freq: 784, at: 0, dur: 0.18, gain: 0.05, type: "sine" },
    { freq: 988, at: 0.1, dur: 0.18, gain: 0.05, type: "sine" },
    { freq: 1175, at: 0.2, dur: 0.32, gain: 0.05, type: "sine" },
  ],
  // Eroare: ton jos, care coboară.
  error: [{ freq: 260, to: 190, at: 0, dur: 0.2, gain: 0.06, type: "triangle" }],
};

export function playSound(name: UiSound) {
  if (!soundsEnabled()) return;
  const ac = audio();
  if (!ac) return;
  try {
    const now = ac.currentTime + 0.005;
    for (const n of SOUNDS[name]) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const start = now + n.at;
      const end = start + n.dur;
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, start);
      if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, end);
      // Atac rapid și stingere exponențială, ca să nu pocnească.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(n.gain, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain).connect(ac.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  } catch {
    // Sunetul e un bonus: dacă browserul îl refuză, interfața merge la fel.
  }
}
