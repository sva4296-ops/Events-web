"use client";

import { Trash2 } from "lucide-react";
import { useCallback, useState, useTransition } from "react";

import { PhotoLightbox } from "@/components/event/PhotoLightbox";

import { deletePhoto } from "@/lib/actions/content";
import type { Photo } from "@/lib/types";

/** Grid of thumbnails with a full-size lightbox — the web twin of the app's PhotoTile. */
export function PhotoGrid({
  eventId,
  photos,
  userId,
  isOwner,
  columns = "grid-cols-3 sm:grid-cols-4 lg:grid-cols-5",
  mosaic = "",
}: {
  eventId: string;
  photos: Photo[];
  userId: string;
  isOwner: boolean;
  columns?: string;
  /** Classes for the grid that make some tiles larger, so a wide screen shows a wall, not a table. */
  mosaic?: string;
}) {
  const [open, setOpen] = useState<Photo | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();

  const close = useCallback(() => setOpen(null), []);

  const visible = photos.filter((photo) => !hidden.has(photo.id));

  const remove = (photo: Photo) => {
    if (!window.confirm("Ștergi această poză?")) return;
    setHidden((current) => new Set(current).add(photo.id));
    setOpen(null);
    startTransition(() => deletePhoto(eventId, photo.id));
  };

  return (
    <>
      <div className={`grid grid-flow-dense gap-2 sm:gap-3 ${columns} ${mosaic}`}>
        {visible.map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setOpen(photo)}
            className="group relative aspect-square min-h-full w-full overflow-hidden rounded-2xl bg-surface-muted"
            aria-label={`Deschide poza de la ${photo.uploadedByLabel ?? "Invitat"}`}
          >
            {photo.thumbUrl !== null ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed Supabase Storage URL
              <img
                src={photo.thumbUrl}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : null}
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-6 text-left text-xs font-medium text-white">
              {photo.uploadedByLabel ?? "Invitat"}
            </span>
          </button>
        ))}
      </div>

      {open !== null ? (
        <PhotoLightbox
          src={open.fullUrl ?? open.thumbUrl ?? ""}
          caption={open.uploadedByLabel ?? "Invitat"}
          onClose={close}
          actions={
            isOwner || open.uploadedBy === userId ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  remove(open);
                }}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-danger"
                aria-label="Șterge poza"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            ) : null
          }
        />
      ) : null}
    </>
  );
}
