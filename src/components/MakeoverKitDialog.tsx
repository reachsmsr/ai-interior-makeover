"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Download, Send, X } from "lucide-react";
import { prepareRoomImage } from "@/lib/compressImage";
import type { MakeoverResult } from "@/types/makeover";
import { rememberSavedId } from "@/lib/saved-makeovers";

interface MakeoverKitDialogProps {
  result: MakeoverResult;
  savedId?: string;
  onSaved: (id: string) => void;
  auditSource: string;
  imageSource: string;
  onClose: () => void;
}

export function MakeoverKitDialog({ result, auditSource, imageSource, onClose, savedId, onSaved }: MakeoverKitDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [pending, setPending] = useState<"download" | "send" | null>(null);
  const [status, setStatus] = useState("");
  const [recipient, setRecipient] = useState("");
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [includeLink, setIncludeLink] = useState(Boolean(savedId));

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    let active = true;
    void fetch("/api/export-n8n").then((response) => response.json())
      .then((data) => { if (active) setEmailConfigured(Boolean(data.configured)); })
      .catch(() => {});
    return () => { active = false; element?.close(); };
  }, []);

  const exportKit = async (destination: "download" | "send") => {
    setPending(destination);
    setStatus("");
    try {
      const [beforeImage, afterImage] = await Promise.all([
        prepareRoomImage(result.beforeImage),
        result.afterImage ? prepareRoomImage(result.afterImage) : null,
      ]);
      const kit = {
        ...result,
        beforeImage,
        afterImage,
        auditSource,
        imageSource: afterImage ? imageSource : null,
        actionPlan: result.actionPlan.map((item) => ({
          ...item,
          pinterestUrl: `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(item.pinterestQuery)}`,
          shoppingUrl: item.category === "buy"
            ? `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(item.title)}`
            : null,
        })),
      };

      if (destination === "send") {
        let sharedMakeoverId = savedId;
        if (includeLink && !sharedMakeoverId) {
          if (!afterImage) throw new Error("Generate an after image before including a link.");
          const saved = await fetch("/api/makeovers", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ result: { ...result, beforeImage, afterImage }, isPublic: false }),
          });
          const data = await saved.json();
          if (!saved.ok || !data.id) throw new Error(data.error || "Could not save the shareable link.");
          sharedMakeoverId = data.id;
          rememberSavedId(data.id);
          onSaved(data.id);
        }
        const response = await fetch("/api/export-n8n", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...kit, recipient: recipient.trim(), sharedMakeoverId: includeLink ? sharedMakeoverId : undefined }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setStatus("Makeover email workflow accepted the kit.");
        return;
      }

      const blob = new Blob([JSON.stringify(kit, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "artisloft-makeover-kit.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Makeover kit downloaded.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not export the makeover kit.");
    } finally {
      setPending(null);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md border border-[#2E2925]/20 bg-[#FCF9F6] p-6 text-[#2E2925] shadow-xl backdrop:bg-[#2E2925]/70"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#2E2925]/10 pb-3">
        <h3 id={titleId} className="font-editorial text-2xl">Makeover <i>Kit</i></h3>
        <button type="button" aria-label="Close makeover kit" onClick={onClose}><X className="h-5 w-5" /></button>
      </div>
      <p className="my-4 text-sm leading-relaxed text-[#6C635A]">
        Save a JSON copy of the room images, audit and shopping links for <strong>{result.roomName}</strong>.
        The file can be used as input in another app or automation.
      </p>
      <button type="button" disabled={Boolean(pending)} onClick={() => void exportKit("download")}
        className="inline-flex items-center gap-2 border border-[#3E4642] px-4 py-2.5 text-xs text-[#3E4642] disabled:opacity-50">
        <Download className="h-4 w-4" /> {pending === "download" ? "Preparing…" : "Download JSON backup"}
      </button>
      <form className="mt-5 space-y-3 border-t border-[#2E2925]/15 pt-4"
        onSubmit={(event) => { event.preventDefault(); if (emailConfigured && recipient.trim()) void exportKit("send"); }}>
        <h4 className="font-editorial text-xl">Email makeover summary</h4>
        <p className="text-sm text-[#6C635A]">
          The configured n8n email workflow sends the room summary, audit scores and shopping links to the address below.
        </p>
        <label className="block text-xs text-[#6C635A]">
          Recipient email
          <input type="email" required value={recipient} onChange={(event) => setRecipient(event.target.value)}
            placeholder="you@example.com" className="mt-1 block w-full border border-[#2E2925]/20 bg-transparent p-2 text-sm" />
        </label>
        <label className="flex items-start gap-2 text-sm text-[#6C635A]">
          <input type="checkbox" checked={includeLink} disabled={Boolean(pending) || !result.afterImage}
            onChange={event => setIncludeLink(event.target.checked)} className="mt-1 accent-[#3E4642]" />
          <span>Include a shareable makeover link
            <span className="block text-xs">Saves the makeover if needed. Anyone with the link can view the photos.</span>
          </span>
        </label>
        {!emailConfigured && <p className="text-xs text-[#6C635A]">Configure N8N_WEBHOOK_URL with the makeover email workflow to enable email.</p>}
        <button type="submit" disabled={Boolean(pending) || !emailConfigured || !recipient.trim()}
          className="inline-flex items-center gap-2 bg-[#3E4642] px-4 py-2.5 text-xs text-[#F5F0EA] disabled:opacity-50">
          <Send className="h-4 w-4" /> {pending === "send" ? "Sending…" : "Email makeover summary"}
        </button>
      </form>
      {status && <p role="status" className="mt-4 text-sm text-[#593C2C]">{status}</p>}
    </dialog>
  );
}
