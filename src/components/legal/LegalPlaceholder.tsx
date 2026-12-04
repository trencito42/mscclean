import { BackIcon } from "../icons";

/** Pagină temporară până primim textele juridice de la client. */
export function LegalPlaceholder({ title }: { title: string }) {
  return (
    <div className="shell">
      <header className="topbar">
        <a className="back-link" href="/">
          <BackIcon />
          Înapoi
        </a>
      </header>
      <h1 className="title" style={{ marginTop: "var(--b4-space-6)" }}>
        {title}
      </h1>
      <p className="lead">Textul complet va fi publicat în curând.</p>
    </div>
  );
}
