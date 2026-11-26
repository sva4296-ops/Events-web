"use client";

import { usePathname } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import { setFollowingVenue } from "@/lib/actions/venue";

/** „Urmărește” (outline) / „Urmărești” (filled), the app's VenuePlaceCard toggle. */
export function FollowButton({ agencyId, following }: { agencyId: string; following: boolean }) {
  const path = usePathname();
  const [shown, setShown] = useOptimistic(following);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={shown}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setShown(!shown);
          await setFollowingVenue(agencyId, !shown, path);
        })
      }
      className={`min-h-9 shrink-0 rounded-full border-[1.5px] border-accent-fill px-4 text-sm font-semibold transition ${
        shown ? "bg-accent-fill text-on-accent" : "text-accent-text"
      }`}
    >
      {shown ? "Urmărești" : "Urmărește"}
    </button>
  );
}
