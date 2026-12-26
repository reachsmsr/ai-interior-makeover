"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoicePromptInputProps {
  value: string;
  onChange: (next: string) => void;
}

const QUICK_CHIPS = [
  "Cozy warm lighting & linen curtains",
  "Renter-safe WFH study corner",
  "Joyful kid-friendly living room",
];

export function VoicePromptInput({ value, onChange }: VoicePromptInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSupported(false);
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoice = () => {
    if (!supported) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      onChange(transcript.trim());
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-medium tracking-[0.2em] text-[#6C635A] uppercase">
          Voice or Written Brief
        </label>
        {isListening ? (
          <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.14em] text-[#8B3A2B] uppercase">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#8B3A2B]" />
            Listening
          </span>
        ) : (
          <span className="text-[10px] tracking-[0.08em] text-[#6C635A]">
            {supported ? "Tap mic to speak" : "Mic unavailable"}
          </span>
        )}
      </div>

      <div className="relative flex items-start gap-2 border border-[#2E2925]/20 bg-[#FCF9F6] p-3 focus-within:border-[#3E4642] transition-colors">
        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Describe your dream room: "Warm oak accents, cozy lamps, kid-safe rug..."'
          className="w-full resize-none bg-transparent text-sm text-[#2E2925] placeholder:text-[#9C9288] focus:outline-none"
        />
        <button
          type="button"
          onClick={toggleVoice}
          disabled={!supported}
          title={isListening ? "Stop listening" : "Speak your makeover goal"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-all ${
            isListening
              ? "border-[#8B3A2B] bg-[#8B3A2B] text-[#F5F0EA]"
              : "border-[#3E4642]/30 bg-transparent text-[#3E4642] hover:bg-[#3E4642] hover:text-[#F5F0EA] disabled:opacity-40"
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onChange(chip)}
            className="border border-[#2E2925]/15 bg-transparent px-2.5 py-1 text-[10px] tracking-[0.04em] text-[#5C534A] hover:border-[#593C2C] hover:text-[#593C2C] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
