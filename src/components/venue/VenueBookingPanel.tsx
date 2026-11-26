"use client";

import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition, type ReactNode } from "react";

import { ui } from "@/components/ui/styles";
import { bookVenue, cancelVenueBooking, type VenueActionState } from "@/lib/actions/venue";
import { freeLabel, peopleLabel, tooManyLabel } from "@/lib/venueCopy";
import type { MyVenueBooking, VenueNight } from "@/lib/venues";

const INITIAL: VenueActionState = { error: null };

function ErrorNote({ state }: { state: VenueActionState }) {
  if (state.error === null) return null;
  return (
    <p role="alert" className="text-center text-sm text-declined">
      {state.title !== undefined ? <strong className="block">{state.title}</strong> : null}
      {state.error}
    </p>
  );
}

/**
 * components/venue/VenueBookingPanel.tsx: the ticket with Modifică / Anulează once
 * booked, otherwise the form. Signed out, the form still shows; its button goes
 * through the phone sign-in and back (`loginHref`).
 */
export function VenueBookingPanel({
  token,
  night,
  mine,
  canOptIn,
  loginHref,
  ticket,
}: {
  token: string | null;
  night: VenueNight;
  mine: MyVenueBooking | null;
  /** First booking, the night has a venue account and the visitor doesn't follow it yet. */
  canOptIn: boolean;
  /** Set when signed out. */
  loginHref: string | null;
  /** The server-drawn VenueTicket, when `mine` is set. */
  ticket: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const firstOpen = night.zones.find((zone) => zone.capacity - zone.booked > 0) ?? night.zones[0];
  const [partySize, setPartySize] = useState(mine?.partySize ?? Math.min(2, night.maxPartySize));
  const [zoneId, setZoneId] = useState(mine?.zoneId ?? firstOpen?.id ?? "");
  const [time, setTime] = useState(mine?.bookingTime ?? night.bookingTimes[0] ?? "");
  const [cancelState, setCancelState] = useState<VenueActionState>(INITIAL);
  const [cancelling, startCancel] = useTransition();
  const [state, formAction, pending] = useActionState(async (previous: VenueActionState, formData: FormData) => {
    const next = await bookVenue(token, night.eventId, previous, formData);
    if (next.error === null) setEditing(false);
    return next;
  }, INITIAL);

  // Your own booking doesn't take your own spots, or you couldn't keep them when changing it.
  const free = (zone: VenueNight["zones"][number]) =>
    zone.capacity - zone.booked + (mine !== null && mine.zoneId === zone.id ? (mine.partySize ?? 0) : 0);
  const zone = night.zones.find((z) => z.id === zoneId) ?? null;
  const fits = zone !== null && free(zone) >= partySize;
  const venueName = night.hostName ?? "acest local";

  if (mine !== null && !editing) {
    return (
      <div className="flex flex-col gap-4">
        {ticket}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={ui.buttonSecondary} onClick={() => setEditing(true)}>
            Modifică
          </button>
          <button
            type="button"
            className={ui.buttonSoft}
            disabled={cancelling}
            onClick={() => {
              if (!window.confirm("Anulezi rezervarea?\n\nLocurile tale se eliberează pentru alți clienți.")) return;
              startCancel(async () => setCancelState(await cancelVenueBooking(token, night.eventId, mine.guestId)));
            }}
          >
            Anulează rezervarea
          </button>
        </div>
        <ErrorNote state={cancelState} />
      </div>
    );
  }

  const canSubmit = fits && (night.bookingTimes.length === 0 || time !== "") && !pending;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="partySize" value={partySize} />
      <input type="hidden" name="zoneId" value={zoneId} />
      <input type="hidden" name="time" value={time} />

      <div className={`${ui.cardPadded} flex flex-col gap-3`}>
        <p className="font-bold">Câte persoane?</p>
        <div className="flex items-center justify-between rounded-2xl bg-accent-tint p-1.5">
          <button
            type="button"
            aria-label="Mai puține persoane"
            disabled={partySize <= 1}
            onClick={() => setPartySize((n) => Math.max(1, n - 1))}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-accent-text shadow-card disabled:opacity-40"
          >
            <Minus size={20} aria-hidden="true" />
          </button>
          <p className="font-display text-xl font-bold" aria-live="polite">
            {partySize} pers.
          </p>
          <button
            type="button"
            aria-label="Mai multe persoane"
            disabled={partySize >= night.maxPartySize}
            onClick={() => setPartySize((n) => Math.min(night.maxPartySize, n + 1))}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface text-accent-text shadow-card disabled:opacity-40"
          >
            <Plus size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={`${ui.cardPadded} flex flex-col gap-3`}>
        <p className="font-bold">Unde vreți să stați?</p>
        {night.zones.map((z) => {
          const left = free(z);
          const selected = z.id === zoneId;
          return (
            <button
              key={z.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={left <= 0}
              onClick={() => setZoneId(z.id)}
              className={`flex items-center gap-3 rounded-2xl text-left transition disabled:opacity-45 ${
                selected ? "border-2 border-accent p-[15px]" : "border border-surface-border p-4"
              }`}
            >
              <span className="flex-1">
                <span className="block font-semibold">{z.name}</span>
                {z.detail ? <span className="block text-[13px] text-muted">{z.detail}</span> : null}
              </span>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-bold ${
                  left <= 0 ? "bg-declined-soft text-declined" : "bg-accent-tint text-accent-text"
                }`}
              >
                {left <= 0 ? "plin" : freeLabel(left)}
              </span>
            </button>
          );
        })}
        {zone !== null && !fits && free(zone) > 0 ? (
          <p className="text-sm text-declined">{tooManyLabel(free(zone))}</p>
        ) : null}
      </div>

      {night.bookingTimes.length > 0 ? (
        <div className={`${ui.cardPadded} flex flex-col gap-3`}>
          <p className="font-bold">Ora de sosire</p>
          <div className="flex flex-wrap gap-2">
            {night.bookingTimes.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTime(slot)}
                aria-pressed={slot === time}
                className={`h-10 min-w-16 rounded-full border-[1.5px] px-4 text-sm font-semibold ${
                  slot === time ? "border-accent-fill bg-accent-fill text-on-accent" : "border-surface-border"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-3xl border border-accent bg-surface p-5 shadow-card">
        <p className="text-sm text-muted">
          {[peopleLabel(partySize), zone?.name, time].filter((part) => part !== undefined && part !== "").join(" · ")}
        </p>
        <div className="flex items-center justify-between gap-3">
          <p className="text-base font-bold">Intrare</p>
          <p className="line-clamp-2 text-right font-display text-xl font-bold text-accent-text">
            {night.priceInfo ?? "Intrare liberă"}
          </p>
        </div>
        {canOptIn ? (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="follow" className="mt-0.5 h-5 w-5 shrink-0 accent-accent-fill" />
            <span>Vreau să primesc invitații de la {venueName} (pot renunța oricând)</span>
          </label>
        ) : null}
        {loginHref !== null ? (
          // shortcut: the picks aren't carried through the sign-in; pass them in `next` if people complain.
          <Link href={loginHref} className={ui.buttonPrimary}>
            Rezervă-ți locul
          </Link>
        ) : (
          <button type="submit" className={ui.buttonPrimary} disabled={!canSubmit}>
            {pending ? "Se rezervă..." : mine !== null ? "Salvează modificarea" : "Rezervă-ți locul"}
          </button>
        )}
        {editing ? (
          <button type="button" className="min-h-11 text-sm font-semibold text-accent-text" onClick={() => setEditing(false)}>
            Anulează
          </button>
        ) : null}
        <ErrorNote state={state} />
        <p className="text-center text-xs text-muted">Nu plătești nimic acum. Intrarea se achită la local.</p>
      </div>
    </form>
  );
}
