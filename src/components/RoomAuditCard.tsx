"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { MakeoverResult } from "@/types/makeover";

interface RoomAuditCardProps {
  result: MakeoverResult;
}

export function RoomAuditCard({ result }: RoomAuditCardProps) {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const copyColor = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1200);
  };

  return (
    <div className="border border-[#2E2925]/12 bg-[#FCF9F6] p-6 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2E2925]/10 pb-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.22em] text-[#6C635A] uppercase">
            Diagnostic Brief
          </p>
          <h3 className="font-editorial mt-1 text-2xl sm:text-3xl text-[#2E2925]">
            AI Room <span className="italic">Audit</span>
          </h3>
        </div>

        <div className="flex items-center gap-3 border border-[#3E4642]/20 bg-[#F4EFEA] px-4 py-2">
          <span className="text-[10px] font-medium tracking-[0.18em] text-[#6C635A] uppercase">
            Harmony Score
          </span>
          <span className="font-editorial text-xl text-[#6C635A]">
            {result.overallScoreBefore}
          </span>
          <span className="text-xs text-[#6C635A]">→</span>
          <span className="font-editorial text-2xl font-semibold text-[#3E4642]">
            {result.overallScoreAfter}/100
          </span>
        </div>
      </div>

      <p className="font-editorial text-lg leading-relaxed text-[#463F39]">
        {result.summary}
      </p>

      {/* Sub-Scores */}
      <div className="grid gap-4 sm:grid-cols-3">
        {result.auditScores.map((item) => (
          <div
            key={item.label}
            className="border border-[#2E2925]/10 bg-[#F4EFEA]/70 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium tracking-[0.16em] text-[#2E2925] uppercase">
                {item.label}
              </span>
              <span className="font-editorial text-base font-semibold text-[#593C2C]">
                {item.score}%
              </span>
            </div>
            <div className="h-[2px] w-full bg-[#2E2925]/10">
              <div
                className="h-full bg-[#593C2C] transition-all duration-700"
                style={{ width: `${item.score}%` }}
              />
            </div>
            <p className="text-xs leading-relaxed text-[#6C635A]">{item.note}</p>
          </div>
        ))}
      </div>

      {/* Diagnosis + Color Swatches */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <p className="text-[10px] font-medium tracking-[0.2em] text-[#593C2C] uppercase">
            Key Design Observations
          </p>
          <ul className="space-y-2 text-sm text-[#463F39]">
            {result.diagnosis.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#593C2C]" />
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <p className="text-[10px] font-medium tracking-[0.2em] text-[#3E4642] uppercase">
            Palette Shift · Click Swatch to Copy
          </p>
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <span className="w-16 text-[10px] tracking-[0.14em] text-[#6C635A] uppercase">
                Current
              </span>
              <div className="flex flex-1 gap-2">
                {result.currentPalette.map((hex) => (
                  <button
                    key={`cur-${hex}`}
                    type="button"
                    onClick={() => copyColor(hex)}
                    title={`Copy ${hex}`}
                    className="h-9 flex-1 border border-[#2E2925]/15 transition-transform hover:-translate-y-0.5"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-16 text-[10px] font-medium tracking-[0.14em] text-[#593C2C] uppercase">
                Target
              </span>
              <div className="flex flex-1 gap-2">
                {result.recommendedPalette.map((hex) => (
                  <button
                    key={`rec-${hex}`}
                    type="button"
                    onClick={() => copyColor(hex)}
                    title={`Copy ${hex}`}
                    className="group flex h-9 flex-1 items-center justify-center border border-[#2E2925]/20 transition-transform hover:-translate-y-0.5"
                    style={{ backgroundColor: hex }}
                  >
                    {copiedHex === hex ? (
                      <Check className="h-3.5 w-3.5 text-white drop-shadow" />
                    ) : (
                      <Copy className="h-3 w-3 text-white/80 opacity-0 group-hover:opacity-100 transition-opacity drop-shadow" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
