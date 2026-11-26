import { Clock, MapPin, Ticket, Users } from "lucide-react";
import QRCode from "qrcode";

import { formatSpontaneousWhen } from "@/lib/spontaneous";
import type { MyVenueBooking, VenueNight } from "@/lib/venues";

/** The app's venue band (utils/eventTypes.ts). */
const BAND = "linear-gradient(135deg, #1A1A2E, #5F2B84, #D6336C)";

/** The ticket (components/venue/VenueTicket.tsx): the QR holds only the booking code, which the venue looks up at the door. */
export async function VenueTicket({ night, booking }: { night: VenueNight; booking: MyVenueBooking }) {
  const code = booking.bookingCode;
  const qr =
    code !== null
      ? await QRCode.toString(code, { type: "svg", margin: 0, color: { dark: "#1E1A30", light: "#FFFFFF" } })
      : null;
  const zone = night.zones.find((z) => z.id === booking.zoneId)?.name;
  const rows = [
    { icon: Users, label: "Persoane", value: booking.partySize !== null ? String(booking.partySize) : "—" },
    zone !== undefined ? { icon: MapPin, label: "Zona", value: zone } : null,
    booking.bookingTime !== null ? { icon: Clock, label: "Sosire", value: booking.bookingTime } : null,
    { icon: Ticket, label: "Intrare", value: night.priceInfo ?? "Intrare liberă" },
  ].filter((row) => row !== null);

  return (
    <div className="overflow-hidden rounded-3xl border border-surface-border bg-surface shadow-card">
      <div className="flex flex-col gap-1 p-5 text-white" style={{ background: BAND }}>
        <p className="text-[11.5px] font-semibold uppercase tracking-[1.4px] opacity-90">Biletul meu</p>
        <p className="line-clamp-2 font-display text-xl font-semibold">{night.name}</p>
        <p className="text-sm opacity-90 first-letter:uppercase">{formatSpontaneousWhen(night.eventDate, night.startTime)}</p>
      </div>
      <div className="flex flex-col items-center gap-2 p-5">
        <div className="rounded-2xl bg-white p-3">
          {qr !== null ? (
            // The SVG comes from our own encoder, not from user input.
            <div className="h-[132px] w-[132px] [&>svg]:h-full [&>svg]:w-full" role="img" aria-label={`Cod QR ${code}`} dangerouslySetInnerHTML={{ __html: qr }} />
          ) : (
            <div className="flex h-[132px] w-[132px] items-center justify-center text-3xl text-[#1E1A30]">—</div>
          )}
        </div>
        <p className="select-all text-3xl font-extrabold tracking-[0.12em] tabular-nums">{code ?? "—"}</p>
        <p className="text-sm text-muted">{booking.checkedInAt !== null ? "Ai intrat ✓" : "Arată codul la intrare"}</p>
        <dl className="mt-3 flex w-full flex-col gap-2.5 border-t border-surface-border pt-4 text-sm">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <Icon size={16} className="text-accent-text" aria-hidden="true" />
              <dt className="text-muted">{label}</dt>
              <dd className="ml-auto text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
