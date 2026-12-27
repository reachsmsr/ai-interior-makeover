"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { prepareRoomImage } from "@/lib/compressImage";
import { rememberSavedId } from "@/lib/saved-makeovers";
import type { MakeoverResult } from "@/types/makeover";
import { savedIds } from "@/lib/saved-makeovers";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { RoomAuditCard } from "./RoomAuditCard";
import { ActionPlanCard } from "./ActionPlanCard";
import { MakeoverKitDialog } from "./MakeoverKitDialog";

function LibraryHeader() {
  return <header className="bg-[#3E4642] px-6 py-4 text-[#F5F0EA]">
    <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
      <Link href="/" className="font-editorial text-xl tracking-[0.28em] uppercase">Artisloft</Link>
      <div className="flex gap-5 text-xs tracking-wider uppercase"><Link href="/gallery">Gallery</Link><Link href="/#studio">Makeover Studio</Link></div>
    </nav>
  </header>;
}

export function MakeoverGallery() {
  const [items, setItems] = useState<MakeoverResult[]>([]);
  const [status, setStatus] = useState("Loading gallery…");
  const [tab, setTab] = useState<"recent" | "saved">("recent");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (tab === "saved") {
        const results = await Promise.all(savedIds().map(async id => {
          const response = await fetch(`/api/makeovers/${encodeURIComponent(id)}`, { signal: controller.signal });
          if (response.status === 404) return null;
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Could not load saved makeovers.");
          return data as MakeoverResult;
        }));
        if (!controller.signal.aborted) setItems(results.filter((item): item is MakeoverResult => item !== null));
      } else {
        const response = await fetch("/api/makeovers", { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load gallery.");
        if (!controller.signal.aborted) setItems(data.items);
      }
      if (!controller.signal.aborted) setStatus("");
    }
    void load().catch(error => { if (!controller.signal.aborted) setStatus(error.message || "Could not load gallery."); });
    return () => controller.abort();
  }, [tab]);
  return <><LibraryHeader /><main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-14">
    <div><p className="text-xs tracking-[0.2em] uppercase text-[#6C635A]">Artisloft studio</p>
      <h1 className="font-editorial mt-2 text-4xl sm:text-5xl">Recent Makeovers</h1>
      <p className="mt-2 text-sm text-[#6C635A]">Room transformations shared by the community.</p></div>
    <div className="flex gap-2" aria-label="Gallery views">
      {(["recent", "saved"] as const).map(view => <button key={view} type="button" aria-pressed={tab === view}
        onClick={() => { if (tab !== view) { setStatus("Loading makeovers…"); setItems([]); setTab(view); } }}
        className={`border px-4 py-2 text-sm ${tab === view ? "bg-[#3E4642] text-white" : "border-[#2E2925]/20"}`}>
        {view === "recent" ? "Recent gallery" : "Saved on this browser"}
      </button>)}
    </div>
    {status && <p role="status">{status}</p>}
    {!status && !items.length && <p>{tab === "saved" ? "No makeovers saved in this browser yet." : "No makeovers have been published yet."} <Link className="underline" href="/#studio">Visit the studio</Link></p>}
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(item =>
      <Link key={item.id} href={`/makeover/${item.id}`} className="border border-[#2E2925]/15 bg-[#FCF9F6] transition-shadow hover:shadow-md">
        <img src={item.afterImage} alt={`${item.roomName} after makeover`} className="aspect-[4/3] w-full object-cover" />
        <div className="space-y-1 p-4"><h2 className="font-editorial text-2xl">{item.roomName}</h2>
          <p className="text-xs text-[#6C635A]">{item.styleLabel} · {new Date(item.createdAt).toLocaleDateString()}</p>
          <span className="text-xs underline">View makeover</span></div>
      </Link>
    )}</div>
  </main></>;
}

export function SharedMakeover({ id }: { id: string }) {
  const router = useRouter();
  const [showKit, setShowKit] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [renameStatus, setRenameStatus] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [result, setResult] = useState<MakeoverResult | null>(null);
  const [status, setStatus] = useState("Loading makeover…");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/makeovers/${encodeURIComponent(id)}`, { signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load makeover.");
      setResult(data);
      setStatus("");
    }).catch(error => { if (!controller.signal.aborted) setStatus(error.message || "Could not load makeover."); });
    return () => controller.abort();
  }, [id]);
  async function saveNamedCopy() {
    if (!result || !nameDraft.trim()) return;
    setSavingName(true);
    setRenameStatus("");
    try {
      const [beforeImage, afterImage] = await Promise.all([
        prepareRoomImage(result.beforeImage), prepareRoomImage(result.afterImage),
      ]);
      const response = await fetch("/api/makeovers", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ result: { ...result, roomName: nameDraft.trim(), beforeImage, afterImage }, isPublic: false }),
      });
      const data = await response.json();
      if (!response.ok || !data.id) throw new Error(data.error || "Could not save the renamed copy.");
      rememberSavedId(data.id);
      router.push(`/makeover/${data.id}`);
    } catch (error) {
      setRenameStatus(error instanceof Error ? error.message : "Could not save the renamed copy.");
    } finally { setSavingName(false); }
  }
  return <><LibraryHeader /><main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-14">
    {status && <p role="status">{status}</p>}
    {result && <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs tracking-[0.2em] uppercase text-[#6C635A]">Shared makeover</p>
          <h1 className="font-editorial mt-2 text-4xl sm:text-5xl">{result.roomName}</h1>
          <p className="mt-2 text-sm text-[#6C635A]">{result.styleLabel} · {result.budgetTier} budget</p>
        </div>
        <button type="button" onClick={() => setShowKit(true)}
          className="inline-flex items-center gap-2 bg-[#593C2C] px-4 py-2.5 text-[10px] font-medium tracking-[0.18em] text-[#F5F0EA] uppercase hover:bg-[#3E4642]">
          <Send className="h-3.5 w-3.5" /> Send Kit
        </button>
      </div>
      {editingName ? <form className="max-w-md space-y-3" onSubmit={event => { event.preventDefault(); void saveNamedCopy(); }}>
        <label className="block space-y-2 text-sm"><span>Room name</span>
          <input required maxLength={120} value={nameDraft} onChange={event => setNameDraft(event.target.value)}
            className="block w-full border border-[#2E2925]/20 bg-[#FCF9F6] px-3 py-2" />
        </label>
        <p className="text-xs text-[#6C635A]">Save an unlisted copy with the new name. The original link stays unchanged.</p>
        <div className="flex gap-3">
          <button disabled={savingName || !nameDraft.trim()} className="bg-[#3E4642] px-4 py-2 text-sm text-white disabled:opacity-50">
            {savingName ? "Saving…" : "Save as new copy"}
          </button>
          <button type="button" disabled={savingName} onClick={() => setEditingName(false)} className="border px-4 py-2 text-sm">Cancel</button>
        </div>
        {renameStatus && <p role="alert" className="text-sm text-[#963D2D]">{renameStatus}</p>}
      </form> : <button type="button" onClick={() => { setNameDraft(result.roomName); setRenameStatus(""); setEditingName(true); }}
        className="text-sm text-[#593C2C] underline">Edit room name</button>}
      <BeforeAfterSlider beforeImage={result.beforeImage} afterImage={result.afterImage} styleLabel={result.styleLabel} renterMode={result.renterMode} />
      <RoomAuditCard result={result} />
      <ActionPlanCard items={result.actionPlan} roomKey={result.id} />
      {showKit && <MakeoverKitDialog result={result} savedId={result.id}
        auditSource="saved" imageSource="saved" onSaved={() => {}} onClose={() => setShowKit(false)} />}
    </>}
  </main></>;
}
