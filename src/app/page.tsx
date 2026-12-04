import { QuickQuote } from "@/components/home/QuickQuote";
import { BrandMark } from "@/components/icons";
import { hoursLabel } from "@/lib/pricing";
import { formatRon, teamHourlyRate } from "@/lib/settings";
import { getSettings } from "@/lib/settings.server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const s = await getSettings();
  const discounts = s.frequencies.filter((f) => f.active && f.discountPercent > 0);
  const maxDiscount = Math.max(0, ...discounts.map((f) => f.discountPercent));

  return (
    <div className="with-pricebar">
      <header className="shell topbar">
        <a className="brand" href="/">
          <span className="brand__mark">
            <BrandMark />
          </span>
          MSC Cleaning
        </a>
      </header>

      <main className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <h1 id="hero-title" className="display">
            Curățenie acasă, în București și Ilfov.
          </h1>
          <p className="lead">
            Venim doi oameni, cu toate produsele. Spune-ne cum arată locuința și vezi prețul acum.
          </p>
          <QuickQuote settings={s} />
        </section>

        <section className="band" aria-labelledby="included-title">
          <h2 id="included-title" className="band__title">
            Totul e în tariful pe oră
          </h2>
          <p className="muted" style={{ marginTop: 0 }}>
            {formatRon(s.pricing.hourlyRatePerPerson)} pe oră de om, {formatRon(teamHourlyRate(s))} pentru echipa de{" "}
            {s.pricing.teamSize}. Minim {hoursLabel(s.pricing.minHours)}.
          </p>
          <ul className="rates" style={{ listStyle: "none", padding: 0 }}>
            {s.included.map((item) => (
              <li key={item} style={{ padding: "var(--b4-space-3) 0", borderTop: "1px solid var(--b4-border-subtle)" }}>
                {item}
              </li>
            ))}
          </ul>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Nu intră: {s.notIncluded.join(", ").toLowerCase()}.
          </p>
        </section>

        <section className="band band--quiet" aria-labelledby="how-title">
          <h2 id="how-title" className="band__title">
            Cum rezervi
          </h2>
          <ol className="how">
            <li>
              <span>
                <strong>Alegi orele</strong>
                <span className="muted">Îți recomandăm câte ore, după cât e de murdar.</span>
              </span>
            </li>
            <li>
              <span>
                <strong>Alegi ziua și ora</strong>
                <span className="muted">Vezi doar orele în care chiar suntem liberi.</span>
              </span>
            </li>
            <li>
              <span>
                <strong>Plătești online</strong>
                <span className="muted">Primești confirmarea pe email. Ne lași cheia sau ne aștepți acasă.</span>
              </span>
            </li>
          </ol>
        </section>

        {discounts.length > 0 && (
          <section className="band band--accent" aria-labelledby="rates-title">
            <h2 id="rates-title" className="band__title">
              Până la {maxDiscount}% mai puțin dacă revenim
            </h2>
            <dl className="rates">
              {discounts.map((f) => (
                <div key={f.id}>
                  <dt>{f.label}</dt>
                  <dd>−{f.discountPercent}%</dd>
                </div>
              ))}
            </dl>
            {s.prepay.enabled && (
              <p className="small muted" style={{ marginBottom: 0 }}>
                Plătești {s.prepay.sessions} curățenii deodată? Mai primești {s.prepay.extraDiscountPercent}% reducere.
              </p>
            )}
          </section>
        )}

        <section className="band" aria-labelledby="cancel-title">
          <h2 id="cancel-title" className="band__title">
            Te-ai răzgândit?
          </h2>
          <p style={{ margin: 0 }}>
            Anulezi gratuit până cu {s.cancellation.freeHoursBefore} de ore înainte și primești toți banii înapoi. Mai
            târziu reținem {s.cancellation.lateFeePercent}% din preț.
          </p>
        </section>

        <footer className="footer">
          <p style={{ margin: 0 }}>MSC Cleaning, București. Luni–sâmbătă.</p>
        </footer>
      </main>
    </div>
  );
}
