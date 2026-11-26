"use client";

import { Check } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { ui } from "@/components/ui/styles";
import { setCheckedIn } from "@/lib/actions/venue";
import { peopleLabel } from "@/lib/venueCopy";
import type { OrganizerBooking } from "@/lib/venues";

/** „Toate rezervările”: search by name or code, and the door's Intrare / A intrat toggle. */
export function BookingList({
  eventId,
  bookings,
  zoneNames,
}: {
  eventId: string;
  bookings: OrganizerBooking[];
  zoneNames: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [inside, setInside] = useOptimistic(
    new Set(bookings.filter((b) => b.checkedInAt !== null).map((b) => b.guestId)),
    (current, change: { id: string; on: boolean }) => {
      const next = new Set(current);
      if (change.on) next.add(change.id);
      else next.delete(change.id);
      return next;
    },
  );
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const shown = q.length === 0 ? bookings : bookings.filter((b) => b.name.toLowerCase().includes(q) || (b.bookingCode ?? "").toLowerCase().includes(q));

  return (
    <div className={`${ui.cardPadded} flex flex-col gap-4`}>
      <h3 className={ui.subtitle}>Toate rezervările</h3>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Caută după nume sau cod"
        aria-label="Caută după nume sau cod"
        className={ui.input}
      />
      {shown.length === 0 ? (
        <p className="text-muted">{bookings.length === 0 ? "Încă nicio rezervare. Trimite linkul clienților." : "Nimic găsit."}</p>
      ) : (
        <ul className="flex flex-col">
          {shown.map((b) => {
            const inNow = inside.has(b.guestId);
            return (
              <li key={b.guestId} className="flex items-center gap-3 border-t border-surface-border py-3 first:border-t-0">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{b.name}</span>
                  <span className="block text-sm text-muted">
                    {[peopleLabel(b.partySize), b.zoneId !== null ? zoneNames[b.zoneId] : undefined, b.bookingTime, b.bookingCode]
                      .filter((part) => part !== undefined && part !== null && part.length > 0)
                      .join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  aria-pressed={inNow}
                  onClick={() =>
                    start(async () => {
                      setInside({ id: b.guestId, on: !inNow });
                      setError((await setCheckedIn(eventId, b.guestId, !inNow)).error);
                    })
                  }
                  className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition ${
                    inNow ? "bg-confirmed-soft text-confirmed" : "bg-accent-fill text-on-accent"
                  }`}
                >
                  {inNow ? <Check size={16} aria-hidden="true" /> : null}
                  {inNow ? "A intrat" : "Intrare"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error !== null ? (
        <p role="alert" className="text-center text-sm text-declined">
          {error}
        </p>
      ) : null}
    </div>
  );
}
