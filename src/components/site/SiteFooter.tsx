import type { BusinessSettings } from "@/lib/settings";
import { Brand } from "./SiteHeader";
import { SoundToggle } from "./UiSounds";

const DAY_NAMES = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"];

/** „luni–sâmbătă” când zilele sunt consecutive, altfel lista. */
export function workDaysLabel(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  const consecutive = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (sorted.length > 2 && consecutive) return `${DAY_NAMES[sorted[0]]}–${DAY_NAMES[sorted[sorted.length - 1]]}`;
  return sorted.map((d) => DAY_NAMES[d]).join(", ");
}

export function SiteFooter({ settings: s }: { settings: BusinessSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div className="site-footer__about">
            <Brand />
            <p className="muted">
              Curățenie la domiciliu și pentru apartamente Airbnb, cu echipă de {s.pricing.teamSize} oameni și
              produsele noastre.
            </p>
          </div>
          <div>
            <h2 className="site-footer__head">Program</h2>
            <p className="site-footer__text">
              <span className="capitalize">{workDaysLabel(s.schedule.workDays)}</span>
              <br />
              {s.schedule.dayStart}–{s.schedule.dayEnd}
            </p>
          </div>
          <div>
            <h2 className="site-footer__head">Zone</h2>
            <p className="site-footer__text">{s.areas.join(", ")}</p>
          </div>
          <div>
            <h2 className="site-footer__head">Informații</h2>
            <ul className="site-footer__links">
              <li>
                <a href="/rezervare">Rezervă online</a>
              </li>
              <li>
                <a href="/termeni">Termeni și condiții</a>
              </li>
              <li>
                <a href="/confidentialitate">Confidențialitate</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© {year} MSC Cleaning</span>
          <span>Plăți online securizate prin card</span>
          <SoundToggle />
        </div>
      </div>
    </footer>
  );
}
