import { Accordion, Badge } from "@/components/b4-client";
import { QuickQuote } from "@/components/home/QuickQuote";
import {
  ArrowRightIcon,
  CalendarIcon,
  CardIcon,
  CheckIcon,
  ClockIcon,
  MapPinIcon,
  RefreshIcon,
  ShieldIcon,
  SofaIcon,
  SparkleIcon,
  UsersIcon,
} from "@/components/icons";
import { SiteFooter, workDaysLabel } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { computeQuote, hoursLabel } from "@/lib/pricing";
import { formatRon, teamHourlyRate } from "@/lib/settings";
import { getSettings } from "@/lib/settings.server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const s = await getSettings();
  const service = s.serviceTypes.find((t) => t.active)!;
  const services = s.serviceTypes.filter((t) => t.active);
  const frequencies = s.frequencies.filter((f) => f.active);
  const extras = s.extras.filter((e) => e.active);
  const maxDiscount = Math.max(0, ...frequencies.map((f) => f.discountPercent));
  const minPrice = s.pricing.minHours * teamHourlyRate(s);
  const priceAtMin = (frequencyId: (typeof frequencies)[number]["id"]) =>
    computeQuote(
      { serviceTypeId: service.id, hours: s.pricing.minHours, extras: [], frequencyId, paymentMode: "per_session" },
      s,
    ).sessionPrice;
  const days = workDaysLabel(s.schedule.workDays);

  const faq = [
    {
      q: "Ce trebuie să am pregătit acasă?",
      a: "Nimic. Venim cu toate produsele, soluțiile și lavetele. Tu ne spui doar cum intrăm: ești acasă, ne lași cheia sau ai o cutie cu cifru.",
    },
    {
      q: "Câte ore îmi trebuie?",
      a: `Îți recomandăm noi, după numărul de camere și cât e de murdar. Minimul e de ${hoursLabel(s.pricing.minHours)}, iar orele le poți ajusta înainte să plătești.`,
    },
    {
      q: "Ce nu intră în preț?",
      a: `${s.notIncluded.join(". ")}. Canapelele, fotoliile și saltelele se curăță cu injecție-extracție și se plătesc separat.`,
    },
    {
      q: "Cum plătesc?",
      a: "Online, cu cardul, când faci rezervarea. Primești confirmarea pe email imediat după plată.",
    },
    {
      q: "Pot anula sau muta curățenia?",
      a: `Da. Anulezi gratuit cu cel puțin ${s.cancellation.freeHoursBefore} de ore înainte și primești toți banii înapoi. Mai târziu reținem ${s.cancellation.lateFeePercent}% din preț și îți returnăm restul.`,
    },
    {
      q: "În ce zone veniți?",
      a: `${s.areas.join(", ")}. Transportul e inclus în preț.`,
    },
  ];

  return (
    <div className="page page--home">
      <SiteHeader />

      <main>
        {/* ---------- Hero ---------- */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero__grid">
            <div className="hero__copy">
              <p className="eyebrow">
                <MapPinIcon width={16} height={16} />
                București și Ilfov · <span className="capitalize">{days}</span>
              </p>
              <h1 id="hero-title" className="display">
                Curățenie acasă, fără bătăi de cap.
              </h1>
              <p className="lead">
                Venim doi oameni, cu toate produsele. Spune-ne cum arată locuința, vezi prețul pe loc și rezervi în două
                minute.
              </p>
              <ul className="checklist">
                <li>
                  <CheckIcon width={18} height={18} />
                  Preț fix pe oră, afișat înainte să plătești
                </li>
                <li>
                  <CheckIcon width={18} height={18} />
                  Geamuri, frigider, cuptor și balcon incluse
                </li>
                <li>
                  <CheckIcon width={18} height={18} />
                  Anulare gratuită cu {s.cancellation.freeHoursBefore}h înainte
                </li>
              </ul>
            </div>
            <div className="hero__quote">
              <QuickQuote settings={s} />
            </div>
          </div>
        </section>

        {/* ---------- Fapte ---------- */}
        <section className="facts" aria-label="Pe scurt">
          <div className="container facts__grid">
            <Fact icon={<UsersIcon />} title={`Echipă de ${s.pricing.teamSize}`} text="Terminăm mai repede, cu grijă." />
            <Fact
              icon={<ClockIcon />}
              title={`${formatRon(teamHourlyRate(s))} / oră`}
              text={`Pentru toată echipa. Minim ${hoursLabel(s.pricing.minHours)}.`}
            />
            <Fact
              icon={<CalendarIcon />}
              title={`${s.schedule.dayStart}–${s.schedule.dayEnd}`}
              text={<span className="capitalize">{days}</span>}
            />
            <Fact icon={<CardIcon />} title="Plată online" text="Cu cardul, confirmare pe email." />
          </div>
        </section>

        {/* ---------- Servicii ---------- */}
        <section id="servicii" className="block" aria-labelledby="services-title">
          <div className="container">
            <header className="block__head">
              <p className="kicker">Servicii</p>
              <h2 id="services-title" className="heading">
                Totul e inclus în tariful pe oră
              </h2>
              <p className="block__lead">
                Nu plătești separat pentru geamuri, frigider sau produse. Alegi doar câte ore stăm.
              </p>
            </header>

            <div className="services">
              {services.map((t) => (
                <article key={t.id} className="card service">
                  <span className="icon-tile">{t.id === "airbnb" ? <RefreshIcon /> : <SparkleIcon />}</span>
                  <h3 className="card__title">{t.label}</h3>
                  <p className="card__text">{t.description}</p>
                  <a className="text-link" href={`/rezervare?tip=${t.id}`}>
                    Rezervă <ArrowRightIcon width={16} height={16} />
                  </a>
                </article>
              ))}
              <article className="card service service--list">
                <h3 className="card__title">Ce facem la fiecare vizită</h3>
                <ul className="checklist checklist--compact">
                  {s.included.map((item) => (
                    <li key={item}>
                      <CheckIcon width={18} height={18} />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="card__note">Nu intră: {s.notIncluded.join(", ").toLowerCase()}.</p>
              </article>
            </div>
          </div>
        </section>

        {/* ---------- Prețuri ---------- */}
        <section id="preturi" className="block block--tinted" aria-labelledby="pricing-title">
          <div className="container">
            <header className="block__head">
              <p className="kicker">Prețuri</p>
              <h2 id="pricing-title" className="heading">
                {maxDiscount > 0 ? `Până la ${maxDiscount}% mai puțin dacă revenim` : "Prețuri simple, fără surprize"}
              </h2>
              <p className="block__lead">
                {formatRon(s.pricing.hourlyRatePerPerson)} pe oră de om, {formatRon(teamHourlyRate(s))} pentru echipa
                de {s.pricing.teamSize}. O curățenie de {hoursLabel(s.pricing.minHours)} pornește de la{" "}
                {formatRon(minPrice)}.
              </p>
            </header>

            <div className="plans">
              {frequencies.map((f) => (
                <article key={f.id} className="card plan" data-featured={f.discountPercent === maxDiscount && maxDiscount > 0}>
                  <div className="plan__top">
                    <h3 className="card__title">{f.label}</h3>
                    {f.discountPercent > 0 && <Badge tone="success">−{f.discountPercent}%</Badge>}
                  </div>
                  <p className="plan__price">
                    {formatRon(priceAtMin(f.id))}
                    <span className="plan__unit"> / vizită</span>
                  </p>
                  <p className="card__text">
                    {f.intervalDays === 0
                      ? `${hoursLabel(s.pricing.minHours)}, plătești o singură dată.`
                      : `${hoursLabel(s.pricing.minHours)}, din ${f.intervalDays} în ${f.intervalDays} zile.`}
                  </p>
                </article>
              ))}
            </div>
            {s.prepay.enabled && (
              <p className="plans__note">
                Plătești {s.prepay.sessions} curățenii deodată? Mai primești {s.prepay.extraDiscountPercent}% reducere
                pe lângă cea de abonament.
              </p>
            )}

            {extras.length > 0 && (
              <div className="card extras">
                <div className="extras__head">
                  <span className="icon-tile">
                    <SofaIcon />
                  </span>
                  <div>
                    <h3 className="card__title">Tapițerie, opțional</h3>
                    <p className="card__text">Curățare cu injecție-extracție. O adaugi la rezervare.</p>
                  </div>
                </div>
                <dl className="price-list">
                  {extras.map((e) => (
                    <div key={e.id}>
                      <dt>{e.label}</dt>
                      <dd>
                        {formatRon(e.price)} <span className="muted">/ {e.unit}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </section>

        {/* ---------- Cum funcționează ---------- */}
        <section id="cum-functioneaza" className="block" aria-labelledby="how-title">
          <div className="container">
            <header className="block__head">
              <p className="kicker">Cum funcționează</p>
              <h2 id="how-title" className="heading">
                Rezervi în trei pași
              </h2>
            </header>
            <ol className="how">
              <li className="card">
                <h3 className="card__title">Alegi orele</h3>
                <p className="card__text">Îți recomandăm câte ore, după câte camere ai și cât e de murdar.</p>
              </li>
              <li className="card">
                <h3 className="card__title">Alegi ziua și ora</h3>
                <p className="card__text">Vezi doar orele în care chiar suntem liberi, pe următoarele {s.schedule.bookingWindowDays} de zile.</p>
              </li>
              <li className="card">
                <h3 className="card__title">Plătești online</h3>
                <p className="card__text">Primești confirmarea pe email. Ne lași cheia sau ne aștepți acasă.</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---------- Întrebări ---------- */}
        <section id="intrebari" className="block block--tinted" aria-labelledby="faq-title">
          <div className="container faq-layout">
            <header className="block__head">
              <p className="kicker">Întrebări</p>
              <h2 id="faq-title" className="heading">
                Ce ne întreabă clienții
              </h2>
              <p className="block__lead">
                <ShieldIcon width={18} height={18} className="inline-icon" /> Anulare gratuită cu{" "}
                {s.cancellation.freeHoursBefore} de ore înainte.
              </p>
            </header>
            <Accordion
              className="faq"
              items={faq.map((item, i) => ({ value: `q${i}`, title: item.q, content: item.a }))}
            />
          </div>
        </section>

        {/* ---------- CTA final ---------- */}
        <section className="block" aria-labelledby="cta-title">
          <div className="container">
            <div className="cta">
              <div>
                <h2 id="cta-title" className="heading">
                  Gata de o casă curată?
                </h2>
                <p className="cta__text">De la {formatRon(minPrice)}, totul inclus. Vezi orele libere chiar acum.</p>
              </div>
              <a className="b4-button b4-button--primary b4-button--lg cta__button" href="/rezervare">
                Alege data <ArrowRightIcon width={18} height={18} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={s} />
    </div>
  );
}

function Fact({ icon, title, text }: { icon: React.ReactNode; title: string; text: React.ReactNode }) {
  return (
    <div className="fact">
      <span className="icon-tile">{icon}</span>
      <div>
        <p className="fact__title">{title}</p>
        <p className="fact__text">{text}</p>
      </div>
    </div>
  );
}
