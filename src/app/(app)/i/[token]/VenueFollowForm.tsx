"use client";

import { useState, useTransition } from "react";

import { UnfollowDialog } from "@/components/venue/FollowButton";
import { ui } from "@/components/ui/styles";
import { followVenueFromTable, setFollowingVenue } from "@/lib/actions/venue";

export function VenueFollowForm({
  token,
  agencyId,
  venueName,
  consentText,
  following,
}: {
  token: string;
  agencyId: string;
  venueName: string;
  consentText: string;
  following: boolean;
}) {
  // GDPR: never pre-ticked, nothing ticks it for the customer.
  const [agreed, setAgreed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (action: () => Promise<{ error: string | null }>) =>
    start(async () => {
      setError(null);
      const result = await action();
      setError(result.error);
      if (result.error === null) setAgreed(false);
    });

  const errorNote =
    error !== null ? (
      <p role="alert" className="text-center text-sm text-declined">
        {error}
      </p>
    ) : null;

  if (following) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl bg-confirmed-soft px-4 py-3 text-[15px] font-semibold text-confirmed">
          Ești abonat la {venueName}. Primești invitațiile serilor pe WhatsApp.
        </p>
        <button type="button" className={ui.buttonDanger} disabled={pending} onClick={() => setConfirming(true)}>
          Dezabonează-te
        </button>
        {errorNote}
        {confirming ? (
          <UnfollowDialog
            venueName={venueName}
            onConfirm={() => run(() => setFollowingVenue(agencyId, false, `/i/${token}`))}
            onClose={() => setConfirming(false)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-start gap-3 text-[15px]">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-accent-fill"
        />
        <span>{consentText}</span>
      </label>
      <button type="button" className={ui.buttonPrimary} disabled={!agreed || pending} onClick={() => run(() => followVenueFromTable(token))}>
        {pending ? "Se salvează..." : "Vreau invitații"}
      </button>
      {errorNote}
      <p className="text-center text-xs text-muted">
        Bifa e doar a ta: nimeni nu o pune în locul tău. Te dezabonezi oricând, cu un buton, din pagina localului.
      </p>
    </div>
  );
}
