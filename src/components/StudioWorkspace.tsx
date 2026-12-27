"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Send,
  ShieldCheck,
  Wand2,
  X,
} from "lucide-react";
import {
  BUDGET_OPTIONS,
  SAMPLE_ROOMS,
  PREBUILT_ROOMS,
  STYLE_PRESETS,
} from "@/data/sampleRooms";
import { BudgetTier, MakeoverResult, RoomStyleId } from "@/types/makeover";
import { ActionPlanCard } from "./ActionPlanCard";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { Reveal } from "./Reveal";
import { RoomAuditCard } from "./RoomAuditCard";
import { VoicePromptInput } from "./VoicePromptInput";
import { compressImageFile, prepareRoomImage } from "@/lib/compressImage";
import { MakeoverKitDialog } from "./MakeoverKitDialog";
import { SaveMakeoverDialog } from "./SaveMakeoverDialog";

const HERO_SLIDES = [
  {
    src: "/images/hero-family-tv-living.jpg",
    eyebrow: "Modern Living",
    title: "Evenings Made to Unwind",
    subtitle:
      "Warm linen, natural oak, and cozy togetherness—designed for real family life, never museum rooms.",
  },
  {
    src: "/images/hero-indian-bed.jpg",
    eyebrow: "Lived-In Comfort",
    title: "Spaces Where Childhood Unfolds",
    subtitle:
      "Teakwood warmth, breathable linen, and sunlit joy—crafted for lively mornings and calm nights.",
  },
  {
    src: "/images/hero-indian-kitchen.jpg",
    eyebrow: "Heart of the Home",
    title: "Mornings Made to Gather",
    subtitle:
      "Warm brass lighting, natural wood islands, and effortless everyday flow—tailored by AI to your budget.",
  },
];

const EDITORIAL_STORIES = [
  {
    image: "/images/hero-family-tv-living.jpg",
    title: "The Warm Family Living Room",
    excerpt:
      "Layering cream linen seating, warm oak accents, and a woven rug built for movie nights and joyful play.",
    tag: "LIVING",
    date: "DECEMBER 2026",
  },
  {
    image: "/images/hero-indian-bed.jpg",
    title: "The Joyful Family Bedroom",
    excerpt:
      "Breathable cotton-linen bedding, teakwood craft, and soft textures built for weekend laughter and restful sleep.",
    tag: "BEDROOM",
    date: "DECEMBER 2026",
  },
  {
    image: "/images/hero-indian-kitchen.jpg",
    title: "Gathering Around the Island",
    excerpt:
      "Blending warm cane stools, creamy cabinetry, and aged brass pendants for lively family mornings.",
    tag: "KITCHEN",
    date: "DECEMBER 2026",
  },
];

type StudioStep = 1 | 2 | 3;
type RevealTab = "compare" | "audit" | "plan";
type ResultSource = "openai" | "gemini" | "openrouter" | "sample" | "no_key" | "fallback";
type ResultMeta = { source: ResultSource; model?: string; warning?: string; usedMoodboard?: boolean };

function sampleResult(sample = SAMPLE_ROOMS[0]): MakeoverResult {
  const empty = {
    roomName: sample.name, beforeImage: sample.beforeImage, afterImage: sample.afterImage,
    styleLabel: STYLE_PRESETS.find(style => style.id === sample.defaultStyle)?.label ?? "Modern Tradition",
    renterMode: true, budgetTier: sample.defaultBudget, summary: "",
    overallScoreBefore: 0, overallScoreAfter: 0, auditScores: [], diagnosis: [],
    currentPalette: [], recommendedPalette: [], actionPlan: [],
  };
  return { ...(sample.result ?? empty), id: sample.id, createdAt: "2026-12-26T00:00:00.000Z" };
}

export function StudioWorkspace() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [savedMakeover, setSavedMakeover] = useState<{ result: MakeoverResult; id: string } | null>(null);
  const [studioStep, setStudioStep] = useState<StudioStep>(1);
  const [hasReveal, setHasReveal] = useState(false);
  const [revealTab, setRevealTab] = useState<RevealTab>("compare");

  const [selectedSampleId, setSelectedSampleId] = useState<string>(
    SAMPLE_ROOMS[0].id
  );
  const [uploadedRoomImage, setUploadedRoomImage] = useState<string | null>(
    null
  );
  const [pinterestVibeImage, setPinterestVibeImage] = useState<string | null>(
    null
  );
  const [styleId, setStyleId] = useState<RoomStyleId>("warm-minimal");
  const [budgetTier, setBudgetTier] = useState<BudgetTier>("mid");
  const [renterMode, setRenterMode] = useState<boolean>(true);
  const [voicePrompt, setVoicePrompt] = useState<string>("");
  const [tweakText, setTweakText] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRenderingImage, setIsRenderingImage] = useState<boolean>(false);
  const [imageMeta, setImageMeta] = useState<ResultMeta>({ source: "sample" });
  const [analysisMeta, setAnalysisMeta] = useState<ResultMeta>({ source: "sample" });
  const [showN8nModal, setShowN8nModal] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [customRoomName, setCustomRoomName] = useState("");
  const [pendingUpload, setPendingUpload] = useState(false);
  const uploadId = useRef(0);
  const [activeResult, setActiveResult] = useState<MakeoverResult>(() => sampleResult());
  const [activeRoomImage, setActiveRoomImage] = useState("");
  const [activeMoodboard, setActiveMoodboard] = useState<string | null>(null);
  const [activeBrief, setActiveBrief] = useState("");
  const busy = isGenerating || isRenderingImage || pendingUpload;
  const currentSample = SAMPLE_ROOMS.find((sample) => sample.id === selectedSampleId) ?? SAMPLE_ROOMS[0];
  const hasAudit = ["openai", "gemini", "openrouter", "sample"].includes(analysisMeta.source);
  const canRefine = Boolean(activeRoomImage) && imageMeta.source !== "no_key";

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const handleFileUpload = async (file: File | undefined, target: "room" | "vibe") => {
    if (!file) return;
    const id = ++uploadId.current;
    setUploadError("");
    setPendingUpload(true);
    try {
      const compressed = await compressImageFile(file);
      if (id !== uploadId.current) return;
      if (target === "room") { setUploadedRoomImage(compressed); setCustomRoomName(""); setHasReveal(false); }
      else setPinterestVibeImage(compressed);
    } catch {
      if (id === uploadId.current) setUploadError("Choose a readable JPG, PNG, or WebP image.");
    } finally {
      if (id === uploadId.current) setPendingUpload(false);
    }
  };

  const showSamplePreview = (sample = PREBUILT_ROOMS[0], warning?: string) => {
    setHasReveal(true);
    setActiveResult(sampleResult(sample));
    setActiveRoomImage("");
    setActiveMoodboard(null);
    setActiveBrief("");
    setAnalysisMeta({ source: "sample", warning });
    setImageMeta({ source: "sample" });
    setTweakText("");
    setRevealTab("compare");
    setStudioStep(3);
  };

  const selectSampleRoom = (sampleId: string) => {
    const sample = SAMPLE_ROOMS.find((room) => room.id === sampleId);
    if (!sample) return;
    uploadId.current++;
    setPendingUpload(false);
    setUploadError("");
    setSelectedSampleId(sampleId);
    setHasReveal(false);
    setUploadedRoomImage(null);
    setCustomRoomName("");
    setStyleId(sample.defaultStyle);
    setBudgetTier(sample.defaultBudget);
    setRenterMode(sample.id !== "photo-kitchen");
  };

  const renderAfterImage = async (
    result: MakeoverResult,
    roomImage: string,
    pinterestVibeImage: string | null,
    voicePrompt: string,
    tweak?: string,
  ) => {
    setIsRenderingImage(true);
    try {
      const res = await fetch("/api/redesign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomImage, pinterestVibeImage, voicePrompt, tweak, roomName: result.roomName,
          imageGenerationPrompt: result.imageGenerationPrompt,
          styleLabel: result.styleLabel,
          budgetTier: result.budgetTier,
          renterMode: result.renterMode,
        }),
      });
      const data = await res.json();
      if (res.ok && ["openai", "gemini", "openrouter"].includes(data.source) && data.imageDataUrl) {
        setImageMeta({ source: data.source, model: data.model });
        setActiveResult((prev) => ({ ...prev, afterImage: data.imageDataUrl }));
        if (tweak) setTweakText("");
      } else {
        setImageMeta({
          source: data.source === "no_key" ? "no_key" : "fallback",
          warning: data.warning || "The image edit could not be completed. Please try again.",
        });
      }
    } catch {
      setImageMeta({ source: "fallback", warning: "The image edit service could not be reached. Please try again." });
    } finally {
      setIsRenderingImage(false);
    }
  };

  const runMakeover = async () => {
    if (busy) return;
    setHasReveal(true);
    setStudioStep(3);
    setRevealTab("compare");
    setIsGenerating(true);
    setTweakText("");
    const chosenStyle = STYLE_PRESETS.find((style) => style.id === styleId)?.label ?? "Modern Tradition";
    const styleLabel = pinterestVibeImage ? `${chosenStyle} · Pinterest Moodboard` : chosenStyle;
    const beforeImage = uploadedRoomImage ?? currentSample.beforeImage;
    const roomName = customRoomName.trim() || (uploadedRoomImage ? "My Room" : currentSample.name);
    const result: MakeoverResult = {
      id: `makeover-${Date.now()}`, roomName, beforeImage, styleLabel, renterMode, budgetTier,
      afterImage: "", summary: "", overallScoreBefore: 0, overallScoreAfter: 0,
      auditScores: [], diagnosis: [], currentPalette: [], recommendedPalette: [], actionPlan: [],
      createdAt: new Date().toISOString(),
    };
    setActiveResult(result);
    setActiveRoomImage("");
    setActiveMoodboard(pinterestVibeImage);
    setActiveBrief(voicePrompt);
    setAnalysisMeta({ source: "fallback" });
    setImageMeta({ source: "fallback" });

    let roomImage = "";
    let meta: ResultMeta;
    let auditedResult = result;
    try {
      roomImage = await prepareRoomImage(beforeImage);
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomImage, pinterestVibeImage, roomName, styleLabel, budgetTier, renterMode, voicePrompt }),
      });

      const data = await res.json();
      if (res.ok && ["openai", "gemini", "openrouter"].includes(data.source) && data.analysis) {
        auditedResult = { ...result, ...data.analysis };
        meta = { source: data.source, model: data.model, usedMoodboard: data.usedMoodboard };
      } else {
        meta = {
          source: data.source === "no_key" ? "no_key" : "fallback",
          warning: data.warning || "The live room audit could not be completed.",
        };
      }
    } catch {
      meta = { source: "fallback", warning: "The room photo could not be prepared or the audit service could not be reached." };
    } finally {
      setIsGenerating(false);
    }

    if (meta.source === "no_key") {
      setAnalysisMeta(meta);
      setImageMeta({ source: "no_key" });
      return;
    }

    setAnalysisMeta(meta);
    setActiveResult(auditedResult);
    if (roomImage) {
      setActiveRoomImage(roomImage);
      await renderAfterImage(auditedResult, roomImage, pinterestVibeImage, voicePrompt);
    }
  };

  const scrollToStudio = () => {
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EFEA] text-[#2E2925]">
      {/* 1. HERITAGE SLATE-GREEN HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#F5F0EA]/10 bg-[#3E4642]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a
            href="#"
            className="font-editorial text-lg tracking-[0.28em] text-[#F5F0EA] uppercase sm:text-xl"
          >
            Artisloft
          </a>

          <nav className="hidden items-center gap-7 text-[11px] font-normal tracking-[0.16em] text-[#F5F0EA]/85 uppercase md:flex">
            <a href="#journal" className="hover:text-[#F5F0EA] transition-colors">
              Journal
            </a>
            <a href="#heritage" className="hover:text-[#F5F0EA] transition-colors">
              Philosophy
            </a>
            <Link href="/gallery" className="hover:text-[#F5F0EA] transition-colors">
              Gallery
            </Link>
            <a href="#studio" className="hover:text-[#F5F0EA] transition-colors">
              Makeover Studio
            </a>
          </nav>

          <button
            type="button"
            onClick={scrollToStudio}
            className="border border-[#F5F0EA]/40 px-3 py-1.5 text-[10px] tracking-[0.18em] text-[#F5F0EA] uppercase hover:bg-[#F5F0EA] hover:text-[#3E4642] transition-colors md:hidden"
          >
            Studio
          </button>
        </div>
      </header>

      {/* 2. FRAMED ANIMATED FAMILY HERO */}
      <section className="bg-[#3E4642] text-[#F5F0EA]">
        <div className="mx-auto max-w-7xl px-4 pt-3 sm:px-8">
          <div className="relative aspect-[16/9] max-h-[640px] w-full overflow-hidden bg-[#2E3431]">
            {HERO_SLIDES.map((slide, idx) => (
              <div
                key={slide.src}
                className={`absolute inset-0 transition-opacity duration-[1400ms] ease-in-out ${
                  idx === heroIndex ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
              >
                <img
                  src={slide.src}
                  alt={slide.title}
                  className={`h-full w-full object-cover object-center ${
                    idx === heroIndex ? "animate-ken-burns" : ""
                  }`}
                />
                {/* Rich bottom-left scrim so serif headline stays razor-sharp */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E1A17]/85 via-[#1E1A17]/25 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#1E1A17]/65 via-[#1E1A17]/15 to-transparent" />
              </div>
            ))}

            <div className="absolute bottom-6 left-6 right-6 z-20 flex flex-wrap items-end justify-between gap-5 sm:bottom-10 sm:left-10 sm:right-10">
              <div className="max-w-xl space-y-2 animate-gentle-float">
                <p className="text-[10px] font-medium tracking-[0.26em] text-[#F5F0EA]/90 uppercase drop-shadow">
                  {HERO_SLIDES[heroIndex].eyebrow}
                </p>
                <h1 className="font-editorial text-3xl font-normal leading-[1.08] text-[#FFFFFF] drop-shadow-md sm:text-5xl">
                  {HERO_SLIDES[heroIndex].title}
                </h1>
                <p className="hidden text-sm font-light leading-relaxed text-[#F5F0EA]/92 drop-shadow sm:block">
                  {HERO_SLIDES[heroIndex].subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setHeroIndex(
                      (heroIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                    )
                  }
                  aria-label="Previous scene"
                  className="flex h-10 w-10 items-center justify-center border border-[#F5F0EA]/55 bg-[#1E1A17]/45 text-[#F5F0EA] backdrop-blur-sm hover:bg-[#F5F0EA] hover:text-[#2E2925] transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHeroIndex((heroIndex + 1) % HERO_SLIDES.length)
                  }
                  aria-label="Next scene"
                  className="flex h-10 w-10 items-center justify-center border border-[#F5F0EA]/55 bg-[#1E1A17]/45 text-[#F5F0EA] backdrop-blur-sm hover:bg-[#F5F0EA] hover:text-[#2E2925] transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={scrollToStudio}
                  className="border border-[#F5F0EA]/80 bg-[#1E1A17]/50 px-5 py-2.5 text-[10px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase backdrop-blur-sm hover:bg-[#F5F0EA] hover:text-[#2E2925] transition-colors"
                >
                  Design Your Room
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Tagline Strip */}
        <div className="px-4 py-7 text-center sm:py-9">
          <p className="font-editorial text-lg tracking-[0.16em] text-[#F5F0EA]/95 uppercase sm:text-2xl">
            A Design Studio Rooted in{" "}
            <span className="italic font-normal tracking-[0.08em]">
              Living Warmth
            </span>
          </p>
        </div>
      </section>

      {/* 3. FULL-BLEED SECONDARY FEATURE BANNER */}
      <section className="relative h-[400px] w-full overflow-hidden bg-[#2E2925] sm:h-[500px]">
        <img
          src="/images/hero-indian-kitchen.jpg"
          alt="Family gathering in warm modern kitchen"
          className="h-full w-full object-cover object-center animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E1A17]/80 via-[#1E1A17]/30 to-transparent" />
        <div className="absolute inset-0 mx-auto flex max-w-7xl items-end px-6 pb-12 sm:px-10 sm:pb-16">
          <Reveal className="max-w-md space-y-4 text-[#F5F0EA]">
            <p className="text-[10px] tracking-[0.24em] text-[#F5F0EA]/85 uppercase">
              Interactive AI Makeover
            </p>
            <h2 className="font-editorial text-4xl leading-[1.08] font-normal sm:text-5xl">
              Three Simple Steps to a{" "}
              <span className="italic">Warmer Home</span>
            </h2>
            <button
              type="button"
              onClick={scrollToStudio}
              className="mt-2 inline-block border border-[#F5F0EA]/85 px-6 py-2.5 text-[10px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase hover:bg-[#F5F0EA] hover:text-[#2E2925] transition-colors"
            >
              Launch Studio
            </button>
          </Reveal>
        </div>
      </section>

      {/* 4. EDITORIAL JOURNAL GRID */}
      <section id="journal" className="bg-[#F4EFEA] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <Reveal>
            <p className="font-editorial text-3xl text-[#2E2925] sm:text-4xl">
              Read
              <span className="block text-[#593C2C] italic">
                Design &amp; Family Living
              </span>
            </p>
          </Reveal>

          <div className="grid gap-8 md:grid-cols-3">
            {EDITORIAL_STORIES.map((story, idx) => (
              <Reveal key={story.title} delayMs={idx * 120}>
                <article
                  onClick={scrollToStudio}
                  className="group cursor-pointer space-y-3.5"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE2D9]">
                    <img
                      src={story.image}
                      alt={story.title}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-editorial text-2xl text-[#2E2925] group-hover:text-[#593C2C] transition-colors">
                      {story.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6C635A]">
                      {story.excerpt}
                    </p>
                    <p className="pt-1 text-[10px] tracking-[0.18em] text-[#8A7F73] uppercase">
                      {story.tag} &nbsp;·&nbsp; {story.date}
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. RICH ESPRESSO HERITAGE STORY BAND */}
      <section id="heritage" className="bg-[#593C2C] py-20 text-[#F5F0EA] sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 md:grid-cols-12">
          <Reveal className="relative md:col-span-6">
            <div className="mx-auto w-[82%] overflow-hidden shadow-2xl">
              <img
                src="/images/family-dining-evening.jpg"
                alt="Timeless oak dining room"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-2 w-[42%] overflow-hidden border-4 border-[#593C2C] shadow-2xl sm:left-2">
              <img
                src="/images/studio-swatches.jpg"
                alt="Warm linen, oak, travertine, and brass material swatches"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
          </Reveal>

          <Reveal delayMs={150} className="space-y-5 md:col-span-6">
            <p className="font-editorial text-3xl leading-snug sm:text-5xl">
              New Heritage
              <span className="mt-1 block italic text-[#EEDEC9]">
                Crafted for modern family homes.
              </span>
            </p>
            <p className="text-sm font-light leading-relaxed text-[#F5F0EA]/85">
              Most AI interior tools erase your life and show cold, unaffordable
              showrooms. Artisloft starts with how your family actually
              lives—keeping the furniture you cherish, respecting rented flats,
              and guiding every change in realistic ₹ budgets with voice input.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={scrollToStudio}
                className="border border-[#F5F0EA]/65 px-7 py-2.5 text-[10px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase hover:bg-[#F5F0EA] hover:text-[#593C2C] transition-colors"
              >
                Start Your Makeover
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. GUIDED 3-STEP MAKEOVER STUDIO (Clean, Calm & Intuitive) */}
      <section
        id="studio"
        className="scroll-mt-16 bg-[#F4EFEA] py-16 sm:py-24 border-b border-[#2E2925]/10"
      >
        <div className="mx-auto max-w-5xl px-5 sm:px-8 space-y-10">
          {/* Header + Stepper */}
          <div className="space-y-6 text-center">
            <div>
              <p className="text-[10px] font-medium tracking-[0.24em] text-[#593C2C] uppercase">
                Guided Studio
              </p>
              <h2 className="font-editorial mt-1 text-4xl text-[#2E2925] sm:text-5xl">
                The Makeover <span className="italic">Studio</span>
              </h2>
            </div>

            {/* Clean 3-Step Navigation Bar */}
            <div className="mx-auto flex max-w-xl items-center justify-between border-y border-[#2E2925]/12 py-3.5">
              {(
                [
                  { step: 1 as StudioStep, label: "01 · Your Space" },
                  { step: 2 as StudioStep, label: "02 · Style & Voice" },
                  { step: 3 as StudioStep, label: "03 · The Reveal" },
                ] as const
              ).map(({ step, label }, i) => {
                const isActive = studioStep === step;
                const isDone = studioStep > step;
                return (
                  <div key={step} className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={busy || (step === 3 && (!hasReveal || (studioStep !== 3 && activeResult.beforeImage !== (uploadedRoomImage ?? currentSample.beforeImage))))}
                      onClick={() => setStudioStep(step)}
                      className={`text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                        isActive
                          ? "text-[#593C2C] underline underline-offset-8 decoration-[#593C2C]"
                          : isDone
                          ? "text-[#3E4642]"
                          : "text-[#8A7F73] hover:text-[#2E2925]"
                      }`}
                    >
                      {isDone ? `✓ ${label.slice(5)}` : label}
                    </button>
                    {i < 2 && <span className="text-[#2E2925]/20">—</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {uploadError && <p role="alert" className="text-sm text-[#8B3A2B]">{uploadError}</p>}
          {pendingUpload && <p role="status" className="text-sm text-[#6C635A]">Preparing image…</p>}

          {/* STEP 1: Upload Your Space */}
          {studioStep === 1 && (
            <div className="border border-[#2E2925]/12 bg-[#FCF9F6] p-7 sm:p-10 space-y-8">
              <div className="text-center space-y-1.5">
                <h3 className="font-editorial text-2xl sm:text-3xl text-[#2E2925]">
                  Begin with a photo of your{" "}
                  <span className="italic">room</span>
                </h3>
                <p className="text-xs text-[#6C635A]">
                  Choose an empty room photo to customize, or upload your own.
                </p>
              </div>

              {/* Visual Sample Cards */}
              <div className="space-y-3">
                <p className="text-center text-[10px] font-medium tracking-[0.22em] text-[#6C635A] uppercase">
                  Choose an Unfurnished Room Photo
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  {SAMPLE_ROOMS.map((sample) => {
                    const active =
                      !uploadedRoomImage && selectedSampleId === sample.id;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => selectSampleRoom(sample.id)}
                        aria-pressed={active}
                        className={`group overflow-hidden border text-left transition-all ${
                          active
                            ? "border-[#593C2C] ring-1 ring-[#593C2C]"
                            : "border-[#2E2925]/12 hover:border-[#3E4642]"
                        }`}
                      >
                        <div className="aspect-[16/10] overflow-hidden bg-[#EAE2D9]">
                          <img
                            src={sample.beforeImage}
                            alt={sample.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex items-center justify-between bg-[#FCF9F6] px-3.5 py-2.5">
                          <div>
                            <p className="font-editorial text-base text-[#2E2925]">
                              {sample.name}
                            </p>
                            <p className="text-[10px] tracking-[0.12em] text-[#6C635A] uppercase">
                              {sample.tag}
                            </p>
                          </div>
                          {active && (
                            <Check className="h-4 w-4 shrink-0 text-[#593C2C]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-center text-[10px] font-medium tracking-[0.22em] text-[#6C635A] uppercase">
                Or upload your own photo
              </p>

              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  void handleFileUpload(event.dataTransfer.files[0], "room");
                }}
                className="group mx-auto flex max-w-2xl cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-[#2E2925]/25 bg-[#F4EFEA]/60 px-6 py-10 text-center hover:border-[#593C2C] transition-colors">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    { void handleFileUpload(e.target.files?.[0], "room"); e.target.value = ""; }
                  }
                />
                {uploadedRoomImage ? (
                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={uploadedRoomImage}
                      alt="Uploaded room"
                      className="h-44 w-full max-w-72 object-cover border border-[#2E2925]/15 shadow-sm"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3E4642]">
                      <Check className="h-4 w-4" /> Photo ready · Click to swap
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center border border-[#593C2C]/30 text-[#593C2C] group-hover:bg-[#593C2C] group-hover:text-[#F5F0EA] transition-colors">
                      <Camera className="h-5 w-5" />
                    </div>
                    <p className="font-editorial text-xl text-[#2E2925]">
                      Drop a room photograph here or{" "}
                      <span className="italic underline text-[#593C2C]">
                        browse device
                      </span>
                    </p>
                    <p className="text-[11px] tracking-[0.1em] text-[#6C635A] uppercase">
                      JPG, PNG or WebP · Sent to the selected AI provider for live makeovers
                    </p>
                  </>
                )}
              </label>

              <label className="mx-auto block max-w-2xl space-y-2 text-sm text-[#3E4642]">
                <span>Room name</span>
                <input type="text" maxLength={120} value={customRoomName}
                  onChange={event => setCustomRoomName(event.target.value)}
                  placeholder={uploadedRoomImage ? "e.g. Family Living Room" : currentSample.name}
                  className="block w-full border border-[#2E2925]/20 bg-[#FCF9F6] px-3 py-2.5 text-[#2E2925]" />
                <span className="block text-xs text-[#6C635A]">Used in your saved makeover and email.</span>
              </label>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                {!uploadedRoomImage && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => showSamplePreview()}
                    className="border border-[#3E4642]/30 px-5 py-3.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#3E4642] hover:border-[#3E4642]"
                  >
                    View Finished Example
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setStudioStep(2)}
                  className="inline-flex items-center gap-2.5 border border-[#3E4642] bg-[#3E4642] px-8 py-3.5 text-[11px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase hover:bg-[#593C2C] hover:border-[#593C2C] transition-colors"
                >
                  Continue to Style
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Style, Voice & Budget */}
          {studioStep === 2 && (
            <div className="border border-[#2E2925]/12 bg-[#FCF9F6] p-7 sm:p-10 space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E2925]/10 pb-5">
                <div>
                  <h3 className="font-editorial text-2xl sm:text-3xl text-[#2E2925]">
                    Tell us how you want to{" "}
                    <span className="italic">live here</span>
                  </h3>
                  <p className="mt-1 text-xs text-[#6C635A]">
                    Selected space:{" "}
                    <strong className="text-[#2E2925]">
                      {customRoomName.trim() || (uploadedRoomImage ? "My Room" : currentSample.name)}
                    </strong>
                  </p>
                </div>
                <img
                  src={uploadedRoomImage ?? currentSample.beforeImage}
                  alt="Selected room preview"
                  className="h-14 w-24 object-cover border border-[#2E2925]/15"
                />
              </div>

              <div className="grid gap-8 md:grid-cols-2">
                {/* Left: Voice Brief + Renter Toggle */}
                <div className="space-y-6">
                  <VoicePromptInput
                    value={voicePrompt}
                    onChange={setVoicePrompt}
                  />

                  <div className="flex items-center justify-between gap-3 border border-[#2E2925]/12 bg-[#F4EFEA]/70 p-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.12em] text-[#2E2925] uppercase">
                        <ShieldCheck className="h-4 w-4 text-[#3E4642]" />
                        Renter-Safe Mode
                      </div>
                      <p className="mt-0.5 text-xs text-[#6C635A]">
                        No painting or wall drilling—keeps your rental deposit
                        safe.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Renter-Safe Mode"
                      aria-checked={renterMode}
                      onClick={() => setRenterMode((v) => !v)}
                      className={`relative h-6 w-11 shrink-0 transition-colors ${
                        renterMode ? "bg-[#3E4642]" : "bg-[#C7BFB5]"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 translate-y-0.5 bg-[#F5F0EA] transition-transform ${
                          renterMode ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Budget */}
                  <div className="space-y-2.5">
                    <span className="text-[10px] font-medium tracking-[0.2em] text-[#6C635A] uppercase">
                      Target Budget
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {BUDGET_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBudgetTier(opt.id)}
                          className={`border p-3 text-left transition-colors ${
                            budgetTier === opt.id
                              ? "border-[#593C2C] bg-[#593C2C] text-[#F5F0EA]"
                              : "border-[#2E2925]/15 bg-transparent text-[#2E2925] hover:border-[#593C2C]"
                          }`}
                        >
                          <div className="text-[11px] font-medium tracking-[0.08em] uppercase">
                            {opt.label}
                          </div>
                          <div className="mt-0.5 text-[10px] opacity-80">
                            {opt.range}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Aesthetics + Pinterest Vibe */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium tracking-[0.2em] text-[#6C635A] uppercase">
                      Choose Aesthetic
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] text-[#593C2C] uppercase hover:underline">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {pinterestVibeImage
                        ? "Change Pinterest Pin"
                        : "Steal Pinterest Vibe"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) =>
                          { void handleFileUpload(e.target.files?.[0], "vibe"); e.target.value = ""; }
                        }
                      />
                    </label>
                  </div>

                  {pinterestVibeImage && (
                    <div className="flex items-center justify-between border border-[#593C2C]/30 bg-[#593C2C]/8 p-2.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={pinterestVibeImage}
                          alt="Pinterest inspiration"
                          className="h-11 w-11 object-cover"
                        />
                        <span className="text-xs font-medium text-[#593C2C]">
                          Pinterest Moodboard Active
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove Pinterest moodboard"
                        onClick={() => {
                          uploadId.current++;
                          setPendingUpload(false);
                          setUploadError("");
                          setPinterestVibeImage(null);
                        }}
                        className="text-[#593C2C]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    {STYLE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setStyleId(preset.id)}
                        className={`border p-3.5 text-left transition-colors ${
                          styleId === preset.id
                            ? preset.accent
                            : "border-[#2E2925]/12 bg-transparent hover:border-[#2E2925]/35"
                        }`}
                      >
                        <div className="font-editorial text-lg text-[#2E2925]">
                          {preset.label}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#6C635A]">
                          {preset.tagline}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#2E2925]/10 pt-6">
                <button
                  type="button"
                  onClick={() => setStudioStep(1)}
                  className="inline-flex items-center gap-2 border border-[#2E2925]/25 px-5 py-3 text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase hover:border-[#2E2925] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runMakeover()}
                  className="inline-flex items-center gap-2 border border-[#3E4642] bg-[#3E4642] px-8 py-3.5 text-[11px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase hover:bg-[#593C2C] hover:border-[#593C2C] transition-colors"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Generate Makeover
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Calm Tabbed Reveal (Zero Clutter) */}
          {studioStep === 3 && (
            <div className="space-y-6">
              <label className="block max-w-md space-y-2 text-sm text-[#3E4642]">
                <span>Room name</span>
                <input type="text" maxLength={120} disabled={busy} value={activeResult.roomName}
                  onChange={event => {
                    const roomName = event.target.value;
                    setCustomRoomName(roomName);
                    setActiveResult(previous => ({ ...previous, roomName }));
                  }}
                  onBlur={() => setActiveResult(previous => {
                    const roomName = previous.roomName.trim() || "My Room";
                    return roomName === previous.roomName ? previous : { ...previous, roomName };
                  })}
                  className="block w-full border border-[#2E2925]/20 bg-[#FCF9F6] px-3 py-2.5 text-[#2E2925]" />
              </label>
              {/* Top Action Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E2925]/12 pb-4">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "compare" as RevealTab, label: "Before & After" },
                      { id: "audit" as RevealTab, label: "Room Audit" },
                      {
                        id: "plan" as RevealTab,
                        label: `Action Plan (${activeResult.actionPlan.length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRevealTab(tab.id)}
                      className={`border px-4 py-2 text-[10px] font-medium tracking-[0.2em] uppercase transition-colors ${
                        revealTab === tab.id
                          ? "border-[#3E4642] bg-[#3E4642] text-[#F5F0EA]"
                          : "border-[#2E2925]/15 bg-[#FCF9F6] text-[#6C635A] hover:border-[#3E4642] hover:text-[#2E2925]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                  onClick={() => setStudioStep(2)}
                    className="inline-flex items-center gap-1.5 border border-[#2E2925]/20 px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#2E2925] uppercase hover:border-[#593C2C] transition-colors"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Edit Brief
                  </button>
                  <button
                    type="button"
                    disabled={busy || !activeResult.afterImage}
                    onClick={() => setShowSaveDialog(true)}
                    className="border border-[#3E4642] bg-[#3E4642] px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#F5F0EA] uppercase disabled:opacity-50"
                  >
                    Save / Share
                  </button>
                  <button
                    type="button"
                    disabled={busy || (!hasAudit && !activeResult.afterImage)}
                    onClick={() => setShowN8nModal(true)}
                    className="inline-flex items-center gap-1.5 border border-[#593C2C] bg-[#593C2C] px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#F5F0EA] uppercase hover:bg-[#3E4642] hover:border-[#3E4642] transition-colors"
                  >
                    <Send className="h-3 w-3" />
                    Send Kit
                  </button>
                </div>
              </div>

              {isGenerating ? (
                <div role="status" className="flex flex-col items-center gap-3 border border-[#2E2925]/15 bg-[#FCF9F6] px-4 py-16 text-center">
                  <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#593C2C] border-t-transparent" />
                  <p className="font-editorial text-2xl italic">Analyzing lighting, layout and budget…</p>
                </div>
              ) : (
                <>
                  <p role="status" className="border border-[#3E4642]/25 bg-[#3E4642]/8 px-4 py-2.5 text-xs text-[#3E4642]">
                    {["openai", "gemini", "openrouter"].includes(analysisMeta.source)
                      ? `Live room audit by ${analysisMeta.model}${analysisMeta.usedMoodboard ? " · Pinterest moodboard included" : ""}`
                      : analysisMeta.warning || "Curated sample · Prebuilt makeover, audit and action plan"}
                  </p>

                  {revealTab === "compare" && (
                    <div className="space-y-4">
                      {activeResult.afterImage ? (
                        <BeforeAfterSlider
                          key={activeResult.id}
                          beforeImage={activeResult.beforeImage}
                          afterImage={activeResult.afterImage}
                          styleLabel={activeResult.styleLabel}
                          renterMode={activeResult.renterMode}
                          isRendering={isRenderingImage}
                        />
                      ) : (
                        <div className="relative aspect-[16/10] overflow-hidden border border-[#2E2925]/15 bg-[#EAE2D9]">
                          <img src={activeResult.beforeImage} alt="Original room" className="h-full w-full object-cover" />
                          <div role="status" className="absolute inset-x-0 bottom-0 bg-[#2E2925]/80 p-4 text-center text-sm text-[#F5F0EA]">
                            {isRenderingImage ? "Rendering your makeover…" : "Original room · No after image yet"}
                          </div>
                        </div>
                      )}

                      {!isRenderingImage && (imageMeta.warning || imageMeta.model) && (
                        <p role="status" className="border border-[#B89364]/45 bg-[#B89364]/12 px-4 py-2 text-xs text-[#593C2C]">
                          {imageMeta.warning || `After image generated by ${imageMeta.model}.`}
                          {imageMeta.warning && activeResult.afterImage && " Showing the last successful render."}
                        </p>
                      )}

                      {!activeResult.afterImage && !isRenderingImage && !canRefine && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            showSamplePreview();
                          }}
                          className="border border-[#3E4642] px-5 py-2 text-xs text-[#3E4642]"
                        >
                          Try a Sample Makeover
                        </button>
                      )}

                      {canRefine && !activeResult.afterImage && !isRenderingImage && (
                        <button
                          type="button"
                          onClick={() => void renderAfterImage(activeResult, activeRoomImage, activeMoodboard, activeBrief)}
                          className="border border-[#3E4642] px-5 py-2 text-xs text-[#3E4642]"
                        >
                          Retry Image
                        </button>
                      )}

                      {canRefine && (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (!tweakText.trim() || busy) return;
                            const input = activeResult.afterImage || activeRoomImage;
                            void renderAfterImage(activeResult, input, activeMoodboard, activeBrief, tweakText.trim());
                          }}
                          className="space-y-3 border border-[#2E2925]/12 bg-[#FCF9F6] p-4"
                        >
                          <VoicePromptInput
                            label="Refine this room"
                            placeholder="Add a warm floor lamp in the corner"
                            value={tweakText}
                            onChange={setTweakText}
                            disabled={busy}
                            showSuggestions={false}
                          />
                          <button
                            type="submit"
                            disabled={busy || !tweakText.trim()}
                            className="border border-[#3E4642] px-5 py-2 text-[10px] font-medium tracking-[0.2em] text-[#3E4642] uppercase hover:bg-[#3E4642] hover:text-[#F5F0EA] disabled:opacity-50"
                          >
                            {isRenderingImage ? "Rendering…" : "Tweak This"}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {revealTab === "audit" && (hasAudit
                    ? <RoomAuditCard result={activeResult} />
                    : <p className="text-sm">A completed live room audit will appear here.</p>)}

                  {revealTab === "plan" && (hasAudit
                    ? <ActionPlanCard
                        key={activeResult.id}
                        items={activeResult.actionPlan}
                        roomKey={analysisMeta.source === "sample" ? activeResult.roomName : activeResult.id}
                      />
                    : <p className="text-sm">The action plan is available after a room audit.</p>)}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 7. SLATE-GREEN PULL QUOTE BAND */}
      <section className="bg-[#3E4642] px-6 py-20 text-center text-[#F5F0EA] sm:py-24">
        <Reveal className="mx-auto max-w-3xl space-y-5">
          <blockquote className="font-editorial text-2xl italic leading-relaxed sm:text-4xl">
            &ldquo;Artisloft turns everyday rooms into warm, layered,
            memory-filled family homes—without breaking your budget or your
            lease.&rdquo;
          </blockquote>
          <p className="text-[10px] tracking-[0.26em] text-[#F5F0EA]/70 uppercase">
            Hackathon Demo Day · AI-powered studio
          </p>
        </Reveal>
      </section>

      {/* 8. WARM CREAM FOOTER */}
      <footer className="bg-[#F4EFEA] py-14 text-[#2E2925]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <p className="font-editorial text-2xl tracking-[0.28em] uppercase text-[#593C2C]">
            Artisloft
          </p>
          <div className="grid gap-8 border-t border-[#2E2925]/12 pt-8 text-xs text-[#6C635A] sm:grid-cols-4">
            <div className="space-y-2">
              <p className="text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase">
                Explore
              </p>
              <a href="#journal" className="block hover:text-[#593C2C]">
                Design Journal
              </a>
              <a href="#heritage" className="block hover:text-[#593C2C]">
                Our Philosophy
              </a>
              <a href="#studio" className="block hover:text-[#593C2C]">
                Makeover Studio
              </a>
              <Link href="/gallery" className="block hover:text-[#593C2C]">
                Recent Makeovers
              </Link>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase">
                Features
              </p>
              <p>AI Room Audit</p>
              <p>Voice Command Brief</p>
              <p>Renter-Safe Mode</p>
              <p>Pinterest Vibe Transfer</p>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase">
                Integrations
              </p>
              <p>Gemini, OpenAI or OpenRouter</p>
              <p>n8n Makeover Kit</p>
              <p>Supabase · Save and share</p>
              <p>Vercel-ready</p>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase">
                Send Your Makeover Kit
              </p>
              <button
                type="button"
                disabled={busy || (!hasAudit && !activeResult.afterImage)}
                    onClick={() => setShowN8nModal(true)}
                className="inline-flex items-center gap-2 border border-[#3E4642] px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#3E4642] uppercase hover:bg-[#3E4642] hover:text-[#F5F0EA] transition-colors"
              >
                <Send className="h-3 w-3" />
                Open Makeover Kit
              </button>
            </div>
          </div>
          <p className="text-[10px] tracking-[0.16em] text-[#8A7F73] uppercase">
            © 2026 Artisloft Studio · Crafted with warmth for Demo Day
          </p>
        </div>
      </footer>

      {showSaveDialog && (
        <SaveMakeoverDialog result={activeResult} onClose={() => setShowSaveDialog(false)}
          onSaved={id => setSavedMakeover({ result: activeResult, id })} />
      )}
      {showN8nModal && (
        <MakeoverKitDialog
          result={activeResult}
          savedId={savedMakeover?.result === activeResult ? savedMakeover.id : undefined}
          onSaved={id => setSavedMakeover({ result: activeResult, id })}
          auditSource={analysisMeta.source}
          imageSource={imageMeta.source}
          onClose={() => setShowN8nModal(false)}
        />
      )}
    </div>
  );
}
