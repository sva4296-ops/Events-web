"use client";

import { MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";

import { Avatar } from "@/components/spontaneous/parts";
import { ui } from "@/components/ui/styles";
import { whatsAppUrl } from "@/lib/inviteMessage";
import { formatStoredPhone } from "@/lib/phone";
import type { VenueFollower } from "@/lib/venues";

/** The ready message and „Distribuie linkul”: the share sheet on a phone, a copy on a computer. */
export function ShareLink({ message }: { message: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <p className="whitespace-pre-wrap break-words rounded-2xl bg-surface-2 p-4 text-[15px] leading-[22px]">{message}</p>
      <button
        type="button"
        className={ui.buttonPrimary}
        onClick={async () => {
          if (typeof navigator.share === "function") {
            // Closing the share sheet rejects; nothing to do.
            await navigator.share({ text: message }).catch(() => {});
            return;
          }
          await navigator.clipboard.writeText(message);
          setCopied(true);
        }}
      >
        <Share2 size={18} aria-hidden="true" />
        {copied ? "Copiat" : "Distribuie linkul"}
      </button>
    </>
  );
}

/** One WhatsApp per customer who opted in, with the direct message (it says how to stop). */
export function FollowerList({ followers, message }: { followers: VenueFollower[]; message: string }) {
  const [sent, setSent] = useState<Set<string>>(() => new Set());
  if (followers.length === 0) return null;
  return (
    <ul className="flex flex-col">
      {followers.map((f, index) => {
        const phone = f.phone as string;
        const label = f.name ?? formatStoredPhone(phone);
        const done = sent.has(f.userId);
        return (
          <li key={f.userId} className="flex items-center gap-3 border-t border-surface-border py-3 first:border-t-0">
            <Avatar name={label} index={index} size={40} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{label}</span>
              <span className="block text-sm text-muted">{f.source === "booking" ? "a bifat la rezervare" : "urmărește localul"}</span>
            </span>
            <a
              href={whatsAppUrl(phone.replace(/\D/g, ""), message)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Trimite pe WhatsApp lui ${f.name ?? ""}`}
              onClick={() => setSent((current) => new Set(current).add(f.userId))}
              className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${
                done ? "bg-surface-2 text-muted" : "bg-[#1F7A55] text-white"
              }`}
            >
              <MessageCircle size={16} aria-hidden="true" />
              {done ? "Trimis" : "WhatsApp"}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
