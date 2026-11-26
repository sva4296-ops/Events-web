"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { ui } from "@/components/ui/styles";
import { respondAsUser, type RsvpState } from "@/lib/actions/rsvp";
import type { RsvpStatus } from "@/lib/types";

export function UserRsvpForm({
  eventId,
  eventName,
  status,
  spontaneous = false,
  plusOne = false,
}: {
  eventId: string;
  eventName: string;
  status: RsvpStatus;
  /** Vin / Poate / Nu pot plus the +1 toggle, like the app's SpontaneousRsvp. */
  spontaneous?: boolean;
  plusOne?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: RsvpState, formData: FormData) => {
      const next = await respondAsUser(eventId, prev, formData);
      if (next.error === null) setEditing(false);
      return next;
    },
    { error: null },
  );

  if (status !== "pending" && !editing) {
    const confirmed = status === "confirmed";
    const maybe = status === "maybe";
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <div
          className={`w-full rounded-2xl px-5 py-5 ${confirmed ? "bg-confirmed-soft" : maybe ? "bg-pending-soft" : "bg-declined-soft"}`}
        >
          <p
            className={`mt-1 text-lg font-semibold ${confirmed ? "text-confirmed" : maybe ? "text-pending" : "text-declined"}`}
          >
            {confirmed ? "Ești pe listă!" : maybe ? "Ai zis „poate”" : "Mulțumim că ne-ai anunțat"}
          </p>
          <p className="mt-1 text-sm text-muted">
            {confirmed
              ? `Abia așteptăm să te vedem la ${eventName}.`
              : maybe
                ? `Organizatorul vede că încă te gândești la „${eventName}”. Poți schimba răspunsul oricând.`
                : `Ne va fi dor de tine la ${eventName}.`}
          </p>
        </div>
        {confirmed || maybe ? (
          <Link href={`/event/${eventId}`} className={`${ui.buttonPrimary} w-full`}>
            Deschide pagina evenimentului
          </Link>
        ) : null}
        <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-accent-text">
          Schimbă răspunsul
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {spontaneous ? (
        <>
          <input type="hidden" name="spontaneous" value="1" />
          <p className="text-center text-lg font-semibold">Vii?</p>
          <button type="submit" name="status" value="confirmed" disabled={pending} className={ui.buttonPrimary}>
            {pending ? "Se salvează…" : "Vin"}
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="submit" name="status" value="maybe" disabled={pending} className={ui.buttonSecondary}>
              Poate
            </button>
            <button type="submit" name="status" value="declined" disabled={pending} className={ui.buttonSecondary}>
              Nu pot
            </button>
          </div>
          <label className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-surface-border px-4">
            <span className="text-[15px]">Vin cu cineva (+1)</span>
            <input type="checkbox" name="plusOne" defaultChecked={plusOne} className="size-5 accent-(--accent)" />
          </label>
        </>
      ) : (
        <>
          <button type="submit" name="status" value="confirmed" disabled={pending} className={ui.buttonPrimary}>
            {pending ? "Se salvează…" : "Confirmă participarea"}
          </button>
          <button type="submit" name="status" value="declined" disabled={pending} className={ui.buttonSoft}>
            Nu pot participa
          </button>
        </>
      )}
      {editing ? (
        <button type="button" onClick={() => setEditing(false)} className="text-sm text-muted">
          Renunță
        </button>
      ) : null}
      {state.error !== null ? (
        <p role="alert" className="text-center text-sm text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
