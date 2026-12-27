import { Suspense } from "react";
import { SharedMakeover } from "@/components/MakeoverLibrary";

async function SharedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SharedMakeover key={id} id={id} />;
}

export default function MakeoverPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="p-6">Loading makeover…</p>}><SharedPage params={params} /></Suspense>;
}
