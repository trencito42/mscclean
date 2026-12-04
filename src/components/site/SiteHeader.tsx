import { BrandMark } from "../icons";

const NAV = [
  { href: "/#servicii", label: "Servicii" },
  { href: "/#preturi", label: "Prețuri" },
  { href: "/#cum-functioneaza", label: "Cum funcționează" },
  { href: "/#intrebari", label: "Întrebări" },
];

export function Brand() {
  return (
    <a className="brand" href="/" aria-label="MSC Cleaning, pagina principală">
      <span className="brand__mark">
        <BrandMark />
      </span>
      <span className="brand__name">
        MSC <span className="brand__name-light">Cleaning</span>
      </span>
    </a>
  );
}

/** Antetul site-ului: pe telefon doar logo + „Rezervă”, pe desktop și meniul. */
export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="site-nav" aria-label="Meniu principal">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="site-nav__link">
              {n.label}
            </a>
          ))}
        </nav>
        {cta && (
          <a className="b4-button b4-button--primary site-header__cta" href="/rezervare">
            Rezervă online
          </a>
        )}
      </div>
    </header>
  );
}
