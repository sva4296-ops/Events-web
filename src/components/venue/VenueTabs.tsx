import { Clock, Ticket } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LiveRefresh } from "@/components/spontaneous/LiveRefresh";
import { EmptyState } from "@/components/ui/EmptyState";
import { ui } from "@/components/ui/styles";
import { getVenueBooking } from "@/lib/venues";

/** The app's whatsapp button variant. */
export const WHATSAPP = "bg-[#1F7A55]! text-white! shadow-none!";

import { AlreadyBooked, VenueLineup, VenuePanel, VenuePlaceCard, VenueUpcoming, venueWhen } from "./VenueParts";
import { VenueTicket } from "./VenueTicket";

/** The night's pages are only open to confirmed customers and organizers, so no token is needed. */
async function load(eventId: string) {
  const booking = await getVenueBooking(eventId, null);
  if (booking === null) notFound();
  return booking;
}

/** Seara tab (components/venue/VenueTonight.tsx); the cover and countdown come from the layout. */
export async function VenueTonight({ eventId }: { eventId: string }) {
  const booking = await load(eventId);
  const organizer = booking.isOrganizer;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
      <LiveRefresh />
      <section className="flex min-w-0 flex-col gap-6">
        {organizer ? null : booking.mine !== null ? (
          <Link href={`/event/${eventId}/fund`} className={`${ui.buttonPrimary} self-start`}>
            Vezi biletul
          </Link>
        ) : (
          <Link href={`/event/${eventId}/details`} className={`${ui.buttonPrimary} self-start`}>
            Rezervă-ți locul
          </Link>
        )}
        <AlreadyBooked booking={booking} />
        <VenueLineup night={booking} />
      </section>
      <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-20">
        {organizer ? (
          // Phone: docked above the tab bar, like „Postează un moment”; wider screens: at the top of the side column.
          <>
            <Link
              href={`/event/${eventId}/programme`}
              className={`${ui.buttonPrimary} fixed inset-x-4 bottom-[92px] z-30 md:static md:inset-auto`}
            >
              <Clock size={18} aria-hidden="true" />
              Editează programul serii
            </Link>
            <div className="h-14 md:hidden" aria-hidden="true" />
          </>
        ) : (
          <VenuePlaceCard night={booking} booking={booking} />
        )}
        <VenueUpcoming booking={booking} />
      </aside>
    </div>
  );
}

/** Rezervă tab (VenueBookTab): the ticket with Modifică / Anulează, or the form. */
export async function VenueBookTab({ eventId }: { eventId: string }) {
  const booking = await load(eventId);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <LiveRefresh />
      <div>
        <h2 className={ui.eyebrow}>Rezervarea ta</h2>
        <p className="text-muted first-letter:uppercase">
          {booking.name} · {venueWhen(booking)}
        </p>
      </div>
      <VenuePanel token={null} night={booking} booking={booking} loginHref={null} />
    </div>
  );
}

/** Bilet tab (VenueTicketTab). */
export async function VenueTicketTab({ eventId }: { eventId: string }) {
  const booking = await load(eventId);
  if (booking.mine === null) {
    return (
      <EmptyState
        icon={Ticket}
        message="Încă nu ai o rezervare. Rezervi în câteva secunde și biletul apare aici."
        action={
          booking.isOrganizer ? undefined : (
            <Link href={`/event/${eventId}/details`} className={ui.buttonPrimary}>
              Rezervă-ți locul
            </Link>
          )
        }
      />
    );
  }
  return (
    <div className="w-full max-w-md">
      <VenueTicket night={booking} booking={booking.mine} />
    </div>
  );
}
