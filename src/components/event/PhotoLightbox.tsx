"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/** Full-screen photo with a caption — the web twin of the app's PhotoViewer. Escape or a click outside closes it. */
export function PhotoLightbox({
  src,
  caption,
  onClose,
  actions,
}: {
  src: string;
  caption: string | null;
  onClose: () => void;
  /** Extra round buttons left of Close (e.g. delete). */
  actions?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={caption ?? "Poză"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase Storage URL */}
      <img
        src={src}
        alt=""
        className="max-h-full max-w-full rounded-xl object-contain"
        onClick={(event) => event.stopPropagation()}
      />
      <div className="absolute right-4 top-4 flex gap-2">
        {actions}
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          aria-label="Închide"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {caption !== null ? (
        <p className="absolute bottom-5 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-center text-sm text-white">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
