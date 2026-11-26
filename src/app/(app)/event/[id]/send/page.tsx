import { redirect } from "next/navigation";

import { ui } from "@/components/ui/styles";
import { getEventContext } from "@/lib/data/eventContext";
import { buildVenueMessage } from "@/lib/inviteMessage";
import { getVenueBooking, getVenueSendData } from "@/lib/venues";

import { FollowerList, ShareLink } from "./SendParts";

/** app/venue-send/[id].tsx: the public link for a status/story, and WhatsApp to customers who opted in. */
export default async function SendPage({ params }: PageProps<"/event/[id]/send">) {
  const { id } = await params;
  const { event } = await getEventContext(id);
  if (event.type !== "venue" || !event.isOwner) redirect(`/event/${id}`);
  const night = await getVenueBooking(id, null);
  const { publicToken, followers } = await getVenueSendData(id, night?.agencyId ?? null);
  if (night === null || publicToken === null) redirect(`/event/${id}`);

  const message = { ...night, date: night.eventDate, publicToken };
  // Only those with a phone can get a WhatsApp.
  const reachable = followers.filter((f) => f.phone !== null);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div>
        <h2 className={ui.title1}>Trimite clienților</h2>
        <p className="text-muted">Linkul de rezervare, pe status sau direct pe WhatsApp.</p>
      </div>

      <div className={`${ui.cardPadded} flex flex-col gap-3`}>
        <h3 className={ui.subtitle}>Linkul serii</h3>
        <p className="text-muted">
          Pune-l pe statusul de WhatsApp, pe Instagram sau în grupul localului. Oricine îl deschide poate rezerva.
        </p>
        <ShareLink message={buildVenueMessage(message, false)} />
      </div>

      <div className={`${ui.cardPadded} flex flex-col gap-3`}>
        <h3 className={ui.subtitle}>Clienți care vor invitații</h3>
        <p className="text-muted">
          {reachable.length === 0
            ? "Lista crește singură: clienții care rezervă pot bifa că vor invitații, iar alții urmăresc localul din pagina serii."
            : reachable.length === 1
              ? "1 client a acceptat să primească mesaje."
              : `${reachable.length} ${reachable.length % 100 >= 1 && reachable.length % 100 <= 19 ? "clienți" : "de clienți"} au acceptat să primească mesaje.`}
        </p>
        <FollowerList followers={reachable} message={buildVenueMessage(message, true)} />
      </div>

      <p className="text-center text-sm text-muted">
        Mesaje directe doar clienților care au acceptat. Statusul, story-ul și grupul localului se pot folosi oricând.
      </p>
    </div>
  );
}
