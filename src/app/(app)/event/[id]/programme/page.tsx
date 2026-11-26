import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PlanEditButton } from "@/components/event/plan/PlanEditor";
import { ScheduleSection } from "@/components/event/PlanSections";
import { EmptyState } from "@/components/ui/EmptyState";
import { ui } from "@/components/ui/styles";
import { getDetails } from "@/lib/data/content";
import { getEventContext } from "@/lib/data/eventContext";

/** „Editează programul serii” from Seara: the night's schedule_items, with the Plan tab's editor. */
export default async function ProgrammePage({ params }: PageProps<"/event/[id]/programme">) {
  const { id } = await params;
  const [{ event }, details] = await Promise.all([getEventContext(id), getDetails(id)]);
  if (event.type !== "venue" || !event.isOwner) redirect(`/event/${id}`);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Link href={`/event/${id}`} className="flex items-center gap-1 self-start text-sm font-semibold text-accent-text">
        <ChevronLeft size={16} aria-hidden="true" />
        Seara
      </Link>
      <div className="flex items-center justify-between gap-3">
        <h2 className={ui.title1}>Programul serii</h2>
        <PlanEditButton eventId={id} variant="pill" target={{ kind: "schedule" }} label="Adaugă" />
      </div>
      {details.schedule.length === 0 ? (
        <EmptyState message="Nimic adăugat încă" />
      ) : (
        <div className={`${ui.card} px-5`}>
          <ScheduleSection details={details} editId={id} />
        </div>
      )}
    </div>
  );
}
