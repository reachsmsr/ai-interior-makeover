"use client";

import { useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { prepareRoomImage } from "@/lib/compressImage";
import { rememberSavedId } from "@/lib/saved-makeovers";
import type { MakeoverResult } from "@/types/makeover";

export function SaveMakeoverDialog({ result, onClose, onSaved }: { result: MakeoverResult; onClose: () => void; onSaved: (id: string) => void }) {
  const [publicGallery, setPublicGallery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, busy]);

  async function save() {
    setBusy(true);
    setError("");
    try {
      const [beforeImage, afterImage] = await Promise.all([
        prepareRoomImage(result.beforeImage), prepareRoomImage(result.afterImage),
      ]);
      const response = await fetch("/api/makeovers", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result: { ...result, beforeImage, afterImage }, isPublic: publicGallery }),
      });
      const data = await response.json();
      if (!response.ok || !data.id) throw new Error(data.error || "Could not save makeover.");
      rememberSavedId(data.id);
      onSaved(data.id);
      setLink(`${window.location.origin}/makeover/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save makeover.");
    } finally { setBusy(false); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch { setError("Select and copy the link below."); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E2925]/55 p-4" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="save-title" className="w-full max-w-md space-y-5 border border-[#2E2925]/20 bg-[#FCF9F6] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id="save-title" className="font-editorial text-3xl">{link ? "Makeover saved" : "Save makeover"}</h2>
          <button type="button" aria-label="Close" disabled={busy} onClick={onClose} className="p-1"><X size={20} /></button>
        </div>
        {link ? <>
          <p className="text-sm text-[#6C635A]">Anyone with this link can view the room photos and makeover details.</p>
          <input aria-label="Shareable makeover link" readOnly value={link} onFocus={e => e.currentTarget.select()} className="w-full border border-[#2E2925]/25 bg-white p-2 text-sm" />
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={copy} className="inline-flex items-center gap-2 bg-[#3E4642] px-4 py-2 text-sm text-white">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy link"}</button>
            <a href={link} className="border border-[#2E2925]/25 px-4 py-2 text-sm">View makeover</a>
          </div>
        </> : <>
          <p className="text-sm leading-relaxed text-[#6C635A]">Save both photos and the room audit to create a link. Anyone with the link can view them.</p>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={publicGallery} disabled={busy} onChange={e => setPublicGallery(e.target.checked)} className="mt-1 accent-[#3E4642]" />
            <span>Also publish in the public Recent Makeovers Gallery</span>
          </label>
          <button type="button" disabled={busy || !result.afterImage} onClick={() => void save()} className="bg-[#3E4642] px-5 py-2.5 text-sm text-white disabled:opacity-50">{busy ? "Saving…" : "Save and create link"}</button>
        </>}
        {error && <p role="alert" className="text-sm text-[#963D2D]">{error}</p>}
      </section>
    </div>
  );
}
