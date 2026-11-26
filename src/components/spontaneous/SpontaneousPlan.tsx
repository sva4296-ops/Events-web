import { MapPin } from "lucide-react";

import { ui } from "@/components/ui/styles";
import type { Details } from "@/lib/data/content";
import { templateMeta, type SpontaneousContent } from "@/lib/spontaneous";
import type { MyEvent } from "@/lib/types";

import { LiveRefresh } from "./LiveRefresh";
import { Eyebrow, spCard } from "./parts";
import { BringList, SongQueue, WineSheet } from "./PlanTools";

/** Plan for a spontaneous event — the app's SpontaneousPlan: the template's tool
 * (song queue, who brings what, wine sheet), then where it is. */
export function SpontaneousPlan({
  event,
  userId,
  content,
  details,
}: {
  event: MyEvent;
  userId: string;
  content: SpontaneousContent;
  details: Details;
}) {
  const meta = templateMeta(event.template);
  const items = content.planItems.filter((item) => item.kind === meta.planKind);
  const venueSaved = details.venue.name.trim().length > 0 || details.venue.address.trim().length > 0;
  const placeName = venueSaved ? details.venue.name : (event.location ?? "");
  const placeAddress = venueSaved ? details.venue.address : "";
  const query = [placeName, placeAddress].filter((part) => part.trim().length > 0).join(", ");

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <LiveRefresh />
      <div className="flex flex-col gap-1">
        <Eyebrow>{meta.planTitle}</Eyebrow>
        <p className="text-[13px] leading-[18px] text-muted">{meta.planSub}</p>
      </div>

      {meta.planKind === "song" ? (
        <SongQueue eventId={event.id} items={items} votes={content.itemVotes} userId={userId} />
      ) : meta.planKind === "bring" ? (
        <BringList eventId={event.id} items={items} userId={userId} owner={event.isOwner} />
      ) : meta.planKind === "wine" ? (
        <WineSheet eventId={event.id} items={items} ratings={content.ratings} userId={userId} owner={event.isOwner} />
      ) : null}

      <div className="mt-2">
        <Eyebrow>Unde și cum ajungi</Eyebrow>
      </div>
      <section className={spCard} aria-label="Unde și cum ajungi">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-text">
            <MapPin size={18} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-[15px] font-bold">{placeName.trim().length > 0 ? placeName : "Locul va fi anunțat"}</p>
            {placeAddress.trim().length > 0 ? <p className="text-[13px] text-muted">{placeAddress}</p> : null}
            {details.venue.notes.map((note) => (
              <p key={note} className="text-[13px] text-muted">
                {note}
              </p>
            ))}
          </div>
        </div>
        {query.length > 0 ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={ui.buttonSecondary}
          >
            Deschide în hărți
          </a>
        ) : null}
      </section>
    </div>
  );
}
