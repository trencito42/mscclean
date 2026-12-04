import { SiteHeader } from "../site/SiteHeader";

/** Pagină temporară până primim textele juridice de la client. */
export function LegalPlaceholder({ title }: { title: string }) {
  return (
    <div className="page">
      <SiteHeader />
      <main className="shell legal">
        <h1 className="step-title">{title}</h1>
        <p className="lead">Textul complet va fi publicat în curând.</p>
      </main>
    </div>
  );
}
