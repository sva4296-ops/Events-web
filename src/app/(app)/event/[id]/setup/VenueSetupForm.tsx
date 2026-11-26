"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ui } from "@/components/ui/styles";
import { saveVenueSetup, type VenueActionState } from "@/lib/actions/venue";
import { pluralRo } from "@/lib/format";
import type { VenueNight } from "@/lib/venues";

interface ZoneDraft {
  key: string;
  id: string | null;
  name: string;
  detail: string;
  capacity: string;
}

/** VenueSetupForm: zones, arrival times, entry text, max people per booking. */
export function VenueSetupForm({ eventId, night, startTime }: { eventId: string; night: VenueNight; startTime: string | null }) {
  const router = useRouter();
  const [zones, setZones] = useState<ZoneDraft[]>(() =>
    night.zones.map((z) => ({ key: z.id, id: z.id, name: z.name, detail: z.detail, capacity: String(z.capacity) })),
  );
  const [times, setTimes] = useState(night.bookingTimes);
  const [newTime, setNewTime] = useState(night.bookingTimes.length === 0 ? (startTime ?? "") : "");
  const [priceInfo, setPriceInfo] = useState(night.priceInfo ?? "");
  const [maxParty, setMaxParty] = useState(String(night.maxPartySize));
  const [state, setState] = useState<VenueActionState>({ error: null });
  const [pending, start] = useTransition();

  const bookedIn = (id: string | null) => night.zones.find((z) => z.id === id)?.booked ?? 0;
  const capacityOf = (zone: ZoneDraft) => Number.parseInt(zone.capacity, 10);
  const tooSmall = zones.find((zone) => zone.id !== null && (capacityOf(zone) || 0) < bookedIn(zone.id));
  const total = zones.reduce((sum, zone) => sum + (capacityOf(zone) || 0), 0);
  const valid = zones.length > 0 && zones.every((zone) => zone.name.trim().length > 0 && capacityOf(zone) >= 1) && tooSmall === undefined;
  const update = (key: string, patch: Partial<ZoneDraft>) => setZones((list) => list.map((z) => (z.key === key ? { ...z, ...patch } : z)));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const result = await saveVenueSetup(eventId, {
            zones: zones.map((z) => ({ id: z.id, name: z.name, detail: z.detail, capacity: capacityOf(z) })),
            bookingTimes: times,
            priceInfo,
            maxPartySize: Number.parseInt(maxParty, 10),
          });
          setState(result);
          if (result.error === null) router.push(`/event/${eventId}/bookings`);
        });
      }}
    >
      <section className="flex flex-col gap-3">
        <div>
          <h3 className={ui.subtitle}>Zone</h3>
          <p className="text-sm text-muted">Unde pot sta clienții și câte persoane încap în fiecare zonă.</p>
        </div>
        {zones.map((zone, index) => (
          <fieldset key={zone.key} className={`${ui.cardPadded} flex flex-col gap-3`}>
            <div className="flex items-center justify-between">
              <legend className={ui.eyebrow}>Zona {index + 1}</legend>
              {zones.length > 1 ? (
                <button
                  type="button"
                  aria-label="Șterge zona"
                  onClick={() => setZones((list) => list.filter((z) => z.key !== zone.key))}
                  className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface-2"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <label className="flex flex-col gap-1.5">
              <span className={ui.label}>Nume</span>
              <input className={ui.input} value={zone.name} placeholder="Lângă scenă" maxLength={60} onChange={(e) => update(zone.key, { name: e.target.value })} />
            </label>
            <div className="grid grid-cols-[1fr_110px] gap-3">
              <label className="flex flex-col gap-1.5">
                <span className={ui.label}>Detalii</span>
                <input className={ui.input} value={zone.detail} placeholder="mese de 4-6" maxLength={80} onChange={(e) => update(zone.key, { detail: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={ui.label}>Persoane</span>
                <input
                  className={ui.input}
                  inputMode="numeric"
                  value={zone.capacity}
                  onChange={(e) => update(zone.key, { capacity: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                />
              </label>
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className={ui.buttonSecondary}
          onClick={() => setZones((list) => [...list, { key: crypto.randomUUID(), id: null, name: "", detail: "", capacity: "" }])}
        >
          + Adaugă o zonă
        </button>
        <p className="text-sm text-muted">{pluralRo(total, `Capacitate totală: ${total} persoană`, `Capacitate totală: ${total} persoane`, `Capacitate totală: ${total} de persoane`)}</p>
      </section>

      <section className={`${ui.cardPadded} flex flex-col gap-3`}>
        <div>
          <h3 className={ui.subtitle}>Ore de sosire</h3>
          <p className="text-sm text-muted">Clientul alege una la rezervare. Fără nicio oră aleasă, poate veni oricând.</p>
        </div>
        {times.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {times.map((time) => (
              <span key={time} className="flex h-10 items-center gap-1 rounded-full bg-accent-tint pl-4 pr-1 text-sm font-semibold text-accent-text">
                {time}
                <button type="button" aria-label={`Scoate ${time}`} onClick={() => setTimes((list) => list.filter((t) => t !== time))} className="flex size-8 items-center justify-center rounded-full hover:bg-surface">
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
        <div className="flex gap-2">
          <input type="time" aria-label="Alege ora" className={`${ui.input} max-w-40`} value={newTime} onChange={(e) => setNewTime(e.target.value)} />
          <button
            type="button"
            className={ui.buttonSecondary}
            disabled={newTime === "" || times.includes(newTime)}
            onClick={() => {
              setTimes((list) => [...list, newTime].sort());
              setNewTime("");
            }}
          >
            Adaugă o oră
          </button>
        </div>
      </section>

      <section className={`${ui.cardPadded} flex flex-col gap-4`}>
        <label className="flex flex-col gap-1.5">
          <span className={ui.label}>Intrare</span>
          <input className={ui.input} value={priceInfo} placeholder="Intrare liberă" maxLength={120} onChange={(e) => setPriceInfo(e.target.value)} />
          <span className="text-[13px] text-muted">Ex.: „Bilet 30 lei la intrare, include o băutură”. Plata se face la local.</span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={ui.label}>Maxim persoane pe o rezervare</span>
          <input className={`${ui.input} max-w-28`} inputMode="numeric" value={maxParty} onChange={(e) => setMaxParty(e.target.value.replace(/\D/g, "").slice(0, 2))} />
          <span className="text-[13px] text-muted">Grupurile mai mari sună la local.</span>
        </label>
      </section>

      {tooSmall !== undefined ? (
        <p role="alert" className="text-sm text-declined">
          Zona „{tooSmall.name}” are deja mai multe persoane rezervate decât noua capacitate.
        </p>
      ) : null}
      {state.error !== null ? (
        <p role="alert" className="text-sm text-declined">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className={ui.buttonPrimary} disabled={!valid || pending}>
        {pending ? "Se salvează..." : "Salvează modificările"}
      </button>
    </form>
  );
}
