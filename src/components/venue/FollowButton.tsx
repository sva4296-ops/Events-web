"use client";

import { usePathname } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";

import { ui } from "@/components/ui/styles";
import { setFollowingVenue } from "@/lib/actions/venue";

/** „Te dezabonezi?”: asked before every unsubscribe. A native <dialog>, so Esc and focus come for free. */
export function UnfollowDialog({ venueName, onConfirm, onClose }: { venueName: string; onConfirm: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="unfollow-title"
      className="m-auto w-[min(400px,calc(100vw-32px))] rounded-3xl border border-surface-border bg-surface p-0 text-ink shadow-card backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-col gap-2">
          <h2 id="unfollow-title" className={ui.title2}>
            Te dezabonezi?
          </h2>
          <p className="text-[15px] text-muted">
            Nu mai primești invitații de la {venueName}. Te poți abona din nou oricând, de pe pagina localului sau scanând
            codul de pe masă.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            className={ui.buttonDanger}
            onClick={() => {
              onConfirm();
              ref.current?.close();
            }}
          >
            Dezabonează-te
          </button>
          <button type="button" className="min-h-11 text-sm font-semibold text-accent-text" onClick={() => ref.current?.close()}>
            Anulează
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** „Abonează-te” (outline) / „Abonat” (filled), the app's VenuePlaceCard toggle. */
export function FollowButton({ agencyId, venueName, following }: { agencyId: string; venueName: string; following: boolean }) {
  const path = usePathname();
  const [shown, setShown] = useOptimistic(following);
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const set = (follow: boolean) =>
    start(async () => {
      setShown(follow);
      await setFollowingVenue(agencyId, follow, path);
    });
  return (
    <>
      <button
        type="button"
        aria-pressed={shown}
        disabled={pending}
        onClick={() => (shown ? setConfirming(true) : set(true))}
        className={`min-h-9 shrink-0 rounded-full border-[1.5px] border-accent-fill px-4 text-sm font-semibold transition ${
          shown ? "bg-accent-fill text-on-accent" : "text-accent-text"
        }`}
      >
        {shown ? "Abonat" : "Abonează-te"}
      </button>
      {confirming ? <UnfollowDialog venueName={venueName} onConfirm={() => set(false)} onClose={() => setConfirming(false)} /> : null}
    </>
  );
}
