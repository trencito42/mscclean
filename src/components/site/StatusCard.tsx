import { AlertIcon, CheckIcon, ClockIcon } from "../icons";
import { SiteHeader } from "./SiteHeader";
import { PlayOnMount } from "./UiSounds";

type Tone = "success" | "pending" | "warning";

const ICONS: Record<Tone, React.ReactNode> = {
  success: <CheckIcon width={32} height={32} />,
  pending: <ClockIcon width={30} height={30} />,
  warning: <AlertIcon width={30} height={30} />,
};

/**
 * Pagină de stare (confirmare, plată în curs, anulare): antetul site-ului și un
 * card centrat. Pe telefon cardul se întinde pe toată lățimea.
 */
export function StatusCard({
  tone,
  title,
  lead,
  children,
}: {
  tone?: Tone;
  title: string;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="page">
      <SiteHeader cta={false} />
      <main className="container done">
        <div className="done__card">
          {tone === "success" && <PlayOnMount sound="success" />}
          {tone && (
            <div className="done__icon" data-tone={tone}>
              {ICONS[tone]}
            </div>
          )}
          <h1 className="title">{title}</h1>
          {lead && <p className="lead done__lead">{lead}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}

/** Rând de acțiuni sub card: butoane pe toată lățimea pe telefon, alăturate pe desktop. */
export function StatusActions({ children }: { children: React.ReactNode }) {
  return <div className="section done__actions">{children}</div>;
}
