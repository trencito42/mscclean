"use client";

import { Button, InlineAlert } from "@b4/react";
import { PlayOnMount } from "../site/UiSounds";
import { useState } from "react";
import { formatRon } from "@/lib/settings";

export interface CancelResponse {
  ok?: boolean;
  error?: string;
  free?: boolean;
  feeBani?: number;
  refundBani?: number;
  refundStatus?: "none" | "pending" | "succeeded" | "failed";
}

/** Butonul de anulare și rezultatul (rambursarea automată). */
export function CancelPanel({ code, token, refundBani }: { code: string; token: string; refundBani: number }) {
  const [result, setResult] = useState<CancelResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setError(null);
    let data: CancelResponse;
    try {
      const res = await fetch("/api/bookings/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, token }),
      });
      data = (await res.json()) as CancelResponse;
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Anularea nu a mers. Încearcă din nou.");
        throw new Error("cancel failed");
      }
    } catch (e) {
      if (!(e instanceof Error && e.message === "cancel failed")) setError("Fără conexiune. Verifică și încearcă din nou.");
      throw e;
    }
    setResult(data);
  }

  if (result) {
    const refund = result.refundBani ?? 0;
    return (
      <div className="section">
        <InlineAlert tone={result.refundStatus === "failed" ? "warning" : "success"} title="Rezervarea a fost anulată">
          <PlayOnMount sound={result.refundStatus === "failed" ? "error" : "success"} />
          {refund === 0
            ? "Nu era nimic de rambursat."
            : result.refundStatus === "failed"
              ? `Rambursarea de ${formatRon(refund)} nu a pornit automat. Te contactăm noi în cel mult o zi lucrătoare.`
              : `Îți returnăm ${formatRon(refund)} pe cardul cu care ai plătit. Banii apar în cont în 5–10 zile lucrătoare.`}
        </InlineAlert>
      </div>
    );
  }

  return (
    <div className="section">
      {error && (
        <div className="stack-gap">
          <InlineAlert tone="danger" title="Nu am putut anula">
            <PlayOnMount key={error} sound="error" />
            {error}
          </InlineAlert>
        </div>
      )}
      <Button
        variant="destructive"
        size="lg"
        onAction={cancel}
        statusLabels={{ idle: "Anulează rezervarea", pending: "Se anulează…", error: "Încearcă din nou" }}
        className="full-width"
      >
        {refundBani > 0 ? `Anulează și primește ${formatRon(refundBani)}` : "Anulează rezervarea"}
      </Button>
    </div>
  );
}
