import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ui } from "@/components/ui/styles";
import { getEventContext } from "@/lib/data/eventContext";
import { getVenueBooking } from "@/lib/venues";

import { VenueSetupForm } from "./VenueSetupForm";

/** The sliders button on Rezervări (app/venue-setup/[id].tsx). */
export default async function SetupPage({ params }: PageProps<"/event/[id]/setup">) {
  const { id } = await params;
  const { event } = await getEventContext(id);
  if (event.type !== "venue" || !event.isOwner) redirect(`/event/${id}`);
  const night = await getVenueBooking(id, null);
  if (night === null) notFound();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Link href={`/event/${id}/bookings`} className="flex items-center gap-1 self-start text-sm font-semibold text-accent-text">
        <ChevronLeft size={16} aria-hidden="true" />
        Rezervări
      </Link>
      <div>
        <h2 className={ui.title1}>Locuri și rezervări</h2>
        <p className="text-muted">{night.name}</p>
      </div>
      <VenueSetupForm eventId={id} night={night} startTime={event.startTime} />
    </div>
  );
}
