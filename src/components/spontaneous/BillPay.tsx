"use client";

import { useState, useTransition } from "react";

import { ui } from "@/components/ui/styles";
import { setBillSent } from "@/lib/actions/spontaneous";

/** The guest's own "I've paid" mark. Money never goes through the app; the organizer confirms it. */
export function BillPay({
  eventId,
  guestId,
  sent,
  amount,
}: {
  eventId: string;
  guestId: string;
  sent: boolean;
  amount: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mark = (next: boolean) => {
    setError(null);
    startTransition(async () => setError((await setBillSent(eventId, guestId, next)).error));
  };

  return (
    <>
      {sent ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-confirmed">✓ Ai trimis partea ta. Organizatorul confirmă.</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => mark(false)}
            className="shrink-0 text-[13px] text-muted underline"
          >
            Anulează
          </button>
        </div>
      ) : (
        <button type="button" disabled={pending} onClick={() => mark(true)} className={ui.buttonPrimary}>
          {pending ? "Se salvează…" : `Am trimis partea mea (${amount})`}
        </button>
      )}
      {error !== null ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </>
  );
}
