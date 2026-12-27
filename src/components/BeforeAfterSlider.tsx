"use client";

import { useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  styleLabel: string;
  renterMode: boolean;
  isRendering?: boolean;
}

export function BeforeAfterSlider({
  beforeImage,
  afterImage,
  styleLabel,
  renterMode,
  isRendering = false,
}: BeforeAfterSliderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);

  const updatePosition = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(0, Math.min(100, raw));
    setPosition(Math.round(clamped));
  };

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        tabIndex={0}
        role="slider"
        aria-label="Before and after comparison"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={position}
        onKeyDown={(event) => {
          const changes: Record<string, number> = {
            ArrowLeft: position - 5, ArrowRight: position + 5,
            ArrowDown: position - 5, ArrowUp: position + 5, Home: 0, End: 100,
          };
          if (!Object.hasOwn(changes, event.key) || isRendering) return;
          event.preventDefault();
          setPosition(Math.max(0, Math.min(100, changes[event.key])));
        }}
        onPointerDown={(e) => {
          if (isRendering) return;
          setIsDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updatePosition(e.clientX);
        }}
        onPointerMove={(e) => {
          if (isDragging) updatePosition(e.clientX);
        }}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
        className="relative aspect-[16/10] w-full overflow-hidden border border-[#2E2925]/15 bg-[#EAE2D9] shadow-lg select-none cursor-ew-resize touch-none"
      >
        {/* AFTER */}
        <img
          src={afterImage}
          alt="After makeover"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* BEFORE */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeImage}
            alt="Original Room"
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Hairline Divider & Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-20 w-[1.5px] bg-[#F5F0EA] shadow-[0_0_16px_rgba(46,41,37,0.45)]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#F5F0EA]/80 bg-[#3E4642]/92 text-[#F5F0EA] shadow-xl backdrop-blur-sm">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        {/* Top Labels */}
        <div className="pointer-events-none absolute top-4 left-4 z-10">
          <span className="border border-[#F5F0EA]/40 bg-[#2E2925]/70 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-[#F5F0EA] uppercase backdrop-blur-sm">
            Before
          </span>
        </div>

        <div className="pointer-events-none absolute top-4 right-4 z-10 flex max-w-[65%] flex-wrap justify-end gap-1 text-right sm:gap-2">
          {renterMode && (
            <span className="border border-[#F5F0EA]/40 bg-[#3E4642]/85 px-3 py-1 text-[10px] font-medium tracking-[0.18em] text-[#F5F0EA] uppercase backdrop-blur-sm">
              Renter-Safe
            </span>
          )}
          <span className="border border-[#F5F0EA]/45 bg-[#593C2C]/85 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-[#F5F0EA] uppercase backdrop-blur-sm">
            After · {styleLabel}
          </span>
        </div>

        {/* Rendering veil while the AI paints the After image */}
        {isRendering && (
          <div role="status" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#F4EFEA]/85 backdrop-blur-sm">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#593C2C] border-t-transparent" />
            <p className="font-editorial text-xl italic text-[#2E2925]">
              Painting your After image...
            </p>
            <p className="text-[10px] tracking-[0.16em] text-[#6C635A] uppercase">
              Applying your latest design brief
            </p>
          </div>
        )}

        {/* Bottom Caption */}
        {!isRendering && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 border border-[#F5F0EA]/30 bg-[#2E2925]/65 px-3.5 py-1 text-[10px] tracking-[0.16em] text-[#F5F0EA] uppercase backdrop-blur-sm">
            Drag to compare · {position}%
          </div>
        )}
      </div>
    </div>
  );
}
