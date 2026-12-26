"use client";

import { useEffect, useState } from "react";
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
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  BUDGET_OPTIONS,
  SAMPLE_ROOMS,
  STYLE_PRESETS,
} from "@/data/sampleRooms";
import { BudgetTier, MakeoverResult, RoomStyleId } from "@/types/makeover";
import { ActionPlanCard } from "./ActionPlanCard";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { Reveal } from "./Reveal";
import { RoomAuditCard } from "./RoomAuditCard";
import { VoicePromptInput } from "./VoicePromptInput";
import { compressImageFile } from "@/lib/compressImage";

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

export function StudioWorkspace() {
  const [heroIndex, setHeroIndex] = useState(0);
  const [studioStep, setStudioStep] = useState<StudioStep>(1);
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
  const [generatedAfterImage, setGeneratedAfterImage] = useState<string | null>(
    null
  );
  const [imageMeta, setImageMeta] = useState<{
    source: "gemini" | "no_key" | "fallback" | null;
    model?: string;
    warning?: string;
  }>({ source: null });
  const [showN8nModal, setShowN8nModal] = useState<boolean>(false);
  const [analysisMeta, setAnalysisMeta] = useState<{
    source: "gemini" | "no_key" | "fallback" | "sample";
    model?: string;
    warning?: string;
    usedRoomPhoto?: boolean;
    usedMoodboard?: boolean;
  }>({ source: "sample" });

  const initialSample = SAMPLE_ROOMS[0];
  const [activeResult, setActiveResult] = useState<MakeoverResult>({
    id: initialSample.id,
    createdAt: "2026-12-26T00:00:00.000Z",
    ...initialSample.result,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const handleFileUpload = async (
    file: File | undefined,
    target: "room" | "vibe"
  ) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      if (target === "room") setUploadedRoomImage(compressed);
      else setPinterestVibeImage(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          if (target === "room") setUploadedRoomImage(reader.result);
          else setPinterestVibeImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const selectSampleRoom = (sampleId: string) => {
    const found = SAMPLE_ROOMS.find((s) => s.id === sampleId);
    if (!found) return;
    setSelectedSampleId(sampleId);
    setUploadedRoomImage(null);
    setStyleId(found.defaultStyle);
    setBudgetTier(found.defaultBudget);
    setActiveResult({
      id: found.id,
      createdAt: "2026-12-26T00:00:00.000Z",
      ...found.result,
    });
  };

  const renderAfterImage = async (
    result: MakeoverResult,
    tweak?: string
  ): Promise<void> => {
    setIsRenderingImage(true);
    try {
      const res = await fetch("/api/redesign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomImage: result.beforeImage,
          imageGenerationPrompt: result.imageGenerationPrompt,
          tweak,
          styleLabel: result.styleLabel,
          renterMode: result.renterMode,
        }),
      });
      const data = await res.json();
      if (data?.source === "gemini" && data?.imageDataUrl) {
        setImageMeta({ source: "gemini", model: data.model });
        setGeneratedAfterImage(data.imageDataUrl);
        setActiveResult((prev) =>
          prev.id === result.id
            ? { ...prev, afterImage: data.imageDataUrl }
            : prev
        );
      } else {
        setImageMeta({
          source: data?.source === "no_key" ? "no_key" : "fallback",
          warning:
            data?.warning ||
            "Could not generate the After image. Showing the curated sample rendering.",
        });
      }
    } catch {
      setImageMeta({
        source: "fallback",
        warning: "Could not reach /api/redesign. Showing the curated sample rendering.",
      });
    } finally {
      setIsRenderingImage(false);
    }
  };

  const runPreviewMakeover = async (customNote?: string) => {
    setStudioStep(3);
    setRevealTab("audit");
    setIsGenerating(true);
    setGeneratedAfterImage(null);
    setImageMeta({ source: null });

    const chosenStyle =
      STYLE_PRESETS.find((s) => s.id === styleId)?.label ?? "Modern Tradition";
    const sample =
      SAMPLE_ROOMS.find((s) => s.id === selectedSampleId) ?? SAMPLE_ROOMS[0];
    const effectiveStyle = pinterestVibeImage ? "Pinterest Moodboard" : chosenStyle;
    const effectiveRoomName = uploadedRoomImage ? "Uploaded Room" : sample.name;
    const note = customNote || voicePrompt;

    let analysisResult: MakeoverResult;

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomImage: uploadedRoomImage,
          pinterestVibeImage,
          roomName: effectiveRoomName,
          styleLabel: effectiveStyle,
          budgetTier,
          renterMode,
          voicePrompt: note,
        }),
      });

      const data = await res.json();

      if (data?.source === "gemini" && data?.analysis) {
        setAnalysisMeta({
          source: "gemini",
          model: data.model,
          usedRoomPhoto: Boolean(data.usedRoomPhoto),
          usedMoodboard: Boolean(data.usedMoodboard),
        });
        analysisResult = {
          id: `${sample.id}-${Date.now()}`,
          roomName: effectiveRoomName,
          beforeImage: uploadedRoomImage ?? sample.beforeImage,
          afterImage: sample.afterImage,
          styleLabel: pinterestVibeImage ? "Pinterest Vibe" : chosenStyle,
          renterMode,
          budgetTier,
          createdAt: new Date().toISOString(),
          summary: data.analysis.summary,
          overallScoreBefore: data.analysis.overallScoreBefore,
          overallScoreAfter: data.analysis.overallScoreAfter,
          auditScores: data.analysis.auditScores,
          diagnosis: data.analysis.diagnosis,
          currentPalette: data.analysis.currentPalette,
          recommendedPalette: data.analysis.recommendedPalette,
          actionPlan: data.analysis.actionPlan,
          imageGenerationPrompt: data.analysis.imageGenerationPrompt,
        };
      } else {
        setAnalysisMeta({
          source: data?.source === "no_key" ? "no_key" : "fallback",
          warning:
            data?.warning ||
            "Showing curated sample audit. Check your GEMINI_API_KEY in .env.local.",
        });
        analysisResult = {
          ...sample.result,
          id: `${sample.id}-${Date.now()}`,
          roomName: effectiveRoomName,
          createdAt: new Date().toISOString(),
          beforeImage: uploadedRoomImage ?? sample.beforeImage,
          afterImage: sample.afterImage,
          styleLabel: pinterestVibeImage ? "Pinterest Vibe" : chosenStyle,
          renterMode,
          budgetTier,
          summary: note
            ? `Tailored for "${note}" in ${
                renterMode ? "Renter-Safe" : "Full Heritage"
              } mode (${chosenStyle}). ${sample.result.summary}`
            : sample.result.summary,
        };
      }
    } catch {
      setAnalysisMeta({
        source: "fallback",
        warning: "Could not reach /api/analyze. Showing curated preview audit.",
      });
      analysisResult = {
        ...sample.result,
        id: `${sample.id}-${Date.now()}`,
        roomName: effectiveRoomName,
        createdAt: new Date().toISOString(),
        beforeImage: uploadedRoomImage ?? sample.beforeImage,
        afterImage: sample.afterImage,
        styleLabel: pinterestVibeImage ? "Pinterest Vibe" : chosenStyle,
        renterMode,
        budgetTier,
      };
    }

    setIsGenerating(false);
    setActiveResult(analysisResult);
    void renderAfterImage(analysisResult, note || undefined);
  };

  const scrollToStudio = () => {
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
  };

  const currentSample =
    SAMPLE_ROOMS.find((s) => s.id === selectedSampleId) ?? SAMPLE_ROOMS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EFEA] text-[#2E2925]">
      {/* 1. HERITAGE SLATE-GREEN HEADER */}
      <header className="sticky top-0 z-40 border-b border-[#F5F0EA]/10 bg-[#3E4642]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a
            href="#"
            className="font-editorial text-lg tracking-[0.28em] text-[#F5F0EA] uppercase sm:text-xl"
          >
            Atelier AI
          </a>

          <nav className="hidden items-center gap-7 text-[11px] font-normal tracking-[0.16em] text-[#F5F0EA]/85 uppercase md:flex">
            <a href="#journal" className="hover:text-[#F5F0EA] transition-colors">
              Journal
            </a>
            <a href="#heritage" className="hover:text-[#F5F0EA] transition-colors">
              Philosophy
            </a>
            <a href="#studio" className="hover:text-[#F5F0EA] transition-colors">
              Makeover Studio
            </a>
            <button
              type="button"
              onClick={() => setShowN8nModal(true)}
              className="border border-[#F5F0EA]/35 px-3.5 py-1.5 text-[10px] tracking-[0.2em] text-[#F5F0EA] hover:bg-[#F5F0EA] hover:text-[#3E4642] transition-colors"
            >
              Send Kit (n8n)
            </button>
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
              showrooms. AtelierAI starts with how your family actually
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
                Guided Atelier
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

          {/* STEP 1: Upload Your Space */}
          {studioStep === 1 && (
            <div className="border border-[#2E2925]/12 bg-[#FCF9F6] p-7 sm:p-10 space-y-8">
              <div className="text-center space-y-1.5">
                <h3 className="font-editorial text-2xl sm:text-3xl text-[#2E2925]">
                  Begin with a photo of your{" "}
                  <span className="italic">room</span>
                </h3>
                <p className="text-xs text-[#6C635A]">
                  Upload any room photo, or choose a sample space below to
                  preview immediately.
                </p>
              </div>

              <label className="group mx-auto flex max-w-2xl cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-[#2E2925]/25 bg-[#F4EFEA]/60 px-6 py-10 text-center hover:border-[#593C2C] transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(e.target.files?.[0], "room")
                  }
                />
                {uploadedRoomImage ? (
                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={uploadedRoomImage}
                      alt="Uploaded room"
                      className="h-44 w-72 object-cover border border-[#2E2925]/15 shadow-sm"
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
                      JPG, PNG or phone photo · Kept private in your session
                    </p>
                  </>
                )}
              </label>

              {/* Visual Sample Cards */}
              <div className="space-y-3">
                <p className="text-center text-[10px] font-medium tracking-[0.22em] text-[#6C635A] uppercase">
                  Or Try a Sample Space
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

              <div className="flex justify-center pt-2">
                <button
                  type="button"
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
                      {uploadedRoomImage
                        ? "Your Uploaded Room"
                        : currentSample.name}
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
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files?.[0], "vibe")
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
                        onClick={() => setPinterestVibeImage(null)}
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
                  onClick={() => runPreviewMakeover()}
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
                    onClick={() => setStudioStep(2)}
                    className="inline-flex items-center gap-1.5 border border-[#2E2925]/20 px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#2E2925] uppercase hover:border-[#593C2C] transition-colors"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Edit Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowN8nModal(true)}
                    className="inline-flex items-center gap-1.5 border border-[#593C2C] bg-[#593C2C] px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#F5F0EA] uppercase hover:bg-[#3E4642] hover:border-[#3E4642] transition-colors"
                  >
                    <Send className="h-3 w-3" />
                    Send Kit
                  </button>
                </div>
              </div>

              {/* Analysis Source Banner */}
              {analysisMeta.source === "gemini" && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[#3E4642]/25 bg-[#3E4642]/8 px-4 py-2.5 text-xs text-[#2E2925]">
                  <span className="font-medium text-[#3E4642]">
                    Live Gemini Vision ({analysisMeta.model})
                    {analysisMeta.usedRoomPhoto ? " · Analyzed your room photo" : " · Analyzed room brief"}
                    {analysisMeta.usedMoodboard ? " + Pinterest moodboard" : ""}
                  </span>
                  <span className="text-[10px] tracking-[0.16em] text-[#593C2C] uppercase">
                    Harmony {activeResult.overallScoreBefore} → {activeResult.overallScoreAfter}/100
                  </span>
                </div>
              )}

              {(analysisMeta.source === "no_key" || analysisMeta.source === "fallback") && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[#B89364]/45 bg-[#B89364]/12 px-4 py-2.5 text-xs text-[#593C2C]">
                  <span>
                    <strong>Preview Audit:</strong> {analysisMeta.warning}
                  </span>
                  <span className="text-[10px] font-mono text-[#6C635A]">
                    .env.local → GEMINI_API_KEY
                  </span>
                </div>
              )}

              {/* Active Tab Content */}
              {isGenerating && (
                <div className="flex flex-col items-center justify-center gap-3 border border-[#2E2925]/15 bg-[#FCF9F6] py-20">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#593C2C] border-t-transparent" />
                  <p className="font-editorial text-2xl italic text-[#2E2925]">
                    Analyzing lighting, layout &amp; budget with Gemini...
                  </p>
                  <p className="text-[11px] tracking-[0.12em] text-[#6C635A] uppercase">
                    Usually completes in 3–6 seconds
                  </p>
                </div>
              )}

              {!isGenerating && revealTab === "compare" && (
                <div className="space-y-4">
                  <BeforeAfterSlider
                    beforeImage={activeResult.beforeImage}
                    afterImage={activeResult.afterImage}
                    styleLabel={activeResult.styleLabel}
                    renterMode={activeResult.renterMode}
                    isRendering={isRenderingImage}
                  />

                  {imageMeta.source === "gemini" && !isRenderingImage && (
                    <p className="border border-[#3E4642]/25 bg-[#3E4642]/8 px-4 py-2 text-[11px] text-[#3E4642]">
                      After image generated live by {imageMeta.model}. Drag the
                      slider to compare.
                    </p>
                  )}

                  {(imageMeta.source === "no_key" || imageMeta.source === "fallback") &&
                    !isRenderingImage && (
                      <p className="border border-[#B89364]/45 bg-[#B89364]/12 px-4 py-2 text-[11px] text-[#593C2C]">
                        <strong>Preview Rendering:</strong> {imageMeta.warning}
                      </p>
                    )}

                  {/* Clean Refine Bar */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!tweakText.trim() || isRenderingImage) return;
                      const tweak = tweakText.trim();
                      setTweakText("");
                      void renderAfterImage(activeResult, tweak);
                    }}
                    className="flex flex-col gap-2 border border-[#2E2925]/12 bg-[#FCF9F6] p-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex flex-1 items-center gap-2 px-1">
                      <Sparkles className="h-4 w-4 shrink-0 text-[#593C2C]" />
                      <input
                        type="text"
                        value={tweakText}
                        onChange={(e) => setTweakText(e.target.value)}
                        placeholder='Tweak this room: "Add brass lamps" or "Make it more kid-friendly"'
                        className="w-full bg-transparent text-sm text-[#2E2925] placeholder:text-[#9C9288] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isRenderingImage}
                      className="shrink-0 border border-[#3E4642] px-5 py-2 text-[10px] font-medium tracking-[0.2em] text-[#3E4642] uppercase hover:bg-[#3E4642] hover:text-[#F5F0EA] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isRenderingImage ? "Rendering..." : "Tweak This"}
                    </button>
                  </form>
                </div>
              )}

              {!isGenerating && revealTab === "audit" && <RoomAuditCard result={activeResult} />}

              {!isGenerating && revealTab === "plan" && (
                <ActionPlanCard
                  items={activeResult.actionPlan}
                  roomKey={activeResult.roomName}
                />
              )}
            </div>
          )}
        </div>
      </section>

      {/* 7. SLATE-GREEN PULL QUOTE BAND */}
      <section className="bg-[#3E4642] px-6 py-20 text-center text-[#F5F0EA] sm:py-24">
        <Reveal className="mx-auto max-w-3xl space-y-5">
          <blockquote className="font-editorial text-2xl italic leading-relaxed sm:text-4xl">
            &ldquo;AtelierAI turns everyday rooms into warm, layered,
            memory-filled family homes—without breaking your budget or your
            lease.&rdquo;
          </blockquote>
          <p className="text-[10px] tracking-[0.26em] text-[#F5F0EA]/70 uppercase">
            Built for Hackathon Demo Day · Powered by Gemini &amp; n8n
          </p>
        </Reveal>
      </section>

      {/* 8. WARM CREAM FOOTER */}
      <footer className="bg-[#F4EFEA] py-14 text-[#2E2925]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <p className="font-editorial text-2xl tracking-[0.28em] uppercase text-[#593C2C]">
            Atelier AI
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
              <p>Google Gemini Vision</p>
              <p>n8n Makeover Kit</p>
              <p>Vercel Deployment</p>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] font-medium tracking-[0.2em] text-[#2E2925] uppercase">
                Send Your Makeover Kit
              </p>
              <button
                type="button"
                onClick={() => setShowN8nModal(true)}
                className="inline-flex items-center gap-2 border border-[#3E4642] px-4 py-2 text-[10px] font-medium tracking-[0.18em] text-[#3E4642] uppercase hover:bg-[#3E4642] hover:text-[#F5F0EA] transition-colors"
              >
                <Send className="h-3 w-3" />
                Trigger n8n Workflow
              </button>
            </div>
          </div>
          <p className="text-[10px] tracking-[0.16em] text-[#8A7F73] uppercase">
            © 2026 AtelierAI Studio · Crafted with warmth for Demo Day
          </p>
        </div>
      </footer>

      {/* n8n Preview Modal (Checkpoint 4) */}
      {showN8nModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E2925]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md border border-[#2E2925]/20 bg-[#FCF9F6] p-7 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#2E2925]/10 pb-3">
              <h3 className="font-editorial text-2xl text-[#2E2925]">
                Send Makeover <span className="italic">Kit</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowN8nModal(false)}
                className="text-[#6C635A] hover:text-[#2E2925]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#6C635A]">
              In <strong className="text-[#593C2C]">Checkpoint 4</strong>, this
              button will trigger your live n8n Webhook to email or message your
              full Room Audit, Before/After summary, and Keep/Move/Buy links.
            </p>
            <div className="border border-[#2E2925]/15 bg-[#F4EFEA] p-3 font-mono text-[11px] text-[#3E4642] overflow-x-auto">
              {`{ "room": "${activeResult.roomName}", "renterSafe": ${activeResult.renterMode}, "items": ${activeResult.actionPlan.length} }`}
            </div>
            <button
              type="button"
              onClick={() => setShowN8nModal(false)}
              className="w-full border border-[#3E4642] bg-[#3E4642] py-2.5 text-[10px] font-medium tracking-[0.22em] text-[#F5F0EA] uppercase hover:bg-[#593C2C] hover:border-[#593C2C] transition-colors"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
