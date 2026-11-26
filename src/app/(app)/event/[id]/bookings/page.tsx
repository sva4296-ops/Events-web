import { MessageCircle, SlidersVertical } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LiveRefresh } from "@/components/spontaneous/LiveRefresh";
import { Bar } from "@/components/spontaneous/parts";
import { ui } from "@/components/ui/styles";
import { WHATSAPP } from "@/components/venue/VenueTabs";
import { getEventContext } from "@/lib/data/eventContext";
import { getOrganizerBookings, getVenueBooking } from "@/lib/venues";

import { BookingList } from "./BookingList";

/** The organizer's Rezervări tab (components/venue/VenueBookings.tsx): the door list. */
export default async function BookingsPage({ params }: PageProps<"/event/[id]/bookings">) {
  const { id } = await params;
  const { event } = await getEventContext(id);
  if (event.type !== "venue" || !event.isOwner) redirect(`/event/${id}`);
  const [night, bookings] = await Promise.all([getVenueBooking(id, null), getOrganizerBookings(id)]);
  const zones = night?.zones ?? [];

  const capacity = zones.reduce((sum, zone) => sum + zone.capacity, 0);
  const people = bookings.reduce((sum, b) => sum + b.partySize, 0);
  const inside = bookings.filter((b) => b.checkedInAt !== null).reduce((sum, b) => sum + b.partySize, 0);
  const stats = [
    { value: String(bookings.length), label: "rezervări" },
    { value: capacity > 0 ? `${people}/${capacity}` : String(people), label: "persoane" },
    { value: String(inside), label: "au intrat" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* New bookings and check-ins from other phones at the door. */}
      <LiveRefresh />
      <div className="flex items-center justify-between gap-3">
        <h2 className={ui.title1}>Rezervări</h2>
        <Link
          href={`/event/${id}/setup`}
          aria-label="Editează zonele și orele"
          title="Editează zonele și orele"
          className="flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface shadow-card hover:bg-surface-2"
        >
          <SlidersVertical size={20} aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center rounded-2xl bg-accent-tint px-2 py-4 text-accent-text">
            <span className="font-display text-[26px] font-bold leading-8">{stat.value}</span>
            <span className="text-sm font-semibold">{stat.label}</span>
          </div>
        ))}
      </div>

      {zones.length > 0 ? (
        <div className={`${ui.cardPadded} flex flex-col gap-4`}>
          <h3 className={ui.subtitle}>Ocupare pe zone</h3>
          {zones.map((zone) => (
            <div key={zone.id} className="flex flex-col gap-2">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{zone.name}</span>
                <span className="text-muted tabular-nums">
                  {zone.booked} / {zone.capacity}
                </span>
              </div>
              <Bar ratio={zone.booked / zone.capacity} label={`Ocupare ${zone.name}`} />
            </div>
          ))}
        </div>
      ) : null}

      <Link href={`/event/${id}/send`} className={`${ui.buttonPrimary} ${WHATSAPP}`}>
        <MessageCircle size={18} aria-hidden="true" />
        Trimite clienților
      </Link>

      <BookingList eventId={id} bookings={bookings} zoneNames={Object.fromEntries(zones.map((z) => [z.id, z.name]))} />
    </div>
  );
}
