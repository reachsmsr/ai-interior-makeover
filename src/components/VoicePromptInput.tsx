"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Mic, MicOff } from "lucide-react";
import { recordingToSamples, transcribeLocally } from "@/lib/recordedAudio";
import { VOICE_TEXT_LIMIT, VOICE_RECORDING_SECONDS } from "@/lib/voice-limits";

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
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoicePromptInputProps {
  value: string;
  onChange: (next: string) => void;
  label?: string;
  placeholder?: string;
  showSuggestions?: boolean;
  disabled?: boolean;
}

const QUICK_CHIPS = [
  "Cozy warm lighting & linen curtains",
  "Renter-safe WFH study corner",
  "Joyful kid-friendly living room",
];

function speechRecognition() {
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition;
}

function stopRecognition(recognition: SpeechRecognitionLike | null) {
  try { recognition?.stop(); } catch { /* The browser may already have ended the session. */ }
}

const subscribe = () => () => {};

export function VoicePromptInput({
  value,
  onChange,
  label = "Voice or Written Brief",
  placeholder = 'Describe your dream room: "Warm oak accents, cozy lamps, kid-safe rug..."',
  showSuggestions = true,
  disabled = false,
}: VoicePromptInputProps) {
  const inputId = useId();
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [useRecording, setUseRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const nativeSupported = useSyncExternalStore(subscribe, () => window.isSecureContext && Boolean(speechRecognition()), () => false);
  const recordingSupported = useSyncExternalStore(subscribe,
    () => window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia) && typeof window.MediaRecorder === "function",
    () => false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mounted = useRef(false);
  const speechActive = useRef(false);
  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      speechActive.current = false;
      if (restartTimer.current) clearTimeout(restartTimer.current);
      if (speechTimer.current) clearTimeout(speechTimer.current);
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        stopRecognition(recognitionRef.current);
      }
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const recordVoice = async () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      const timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, VOICE_RECORDING_SECONDS * 1000);
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        clearTimeout(timer);
        stream.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setIsListening(false);
        setTranscribing(true);
        setVoiceMessage("");
        try {
          const samples = await recordingToSamples(new Blob(chunks, { type: recorder.mimeType }));
          const transcript = await transcribeLocally(samples, (message) => {
            if (mounted.current) setVoiceMessage(message);
          });
          if (mounted.current) {
            onChange([value.trim(), transcript].filter(Boolean).join(" ").slice(0, VOICE_TEXT_LIMIT));
            setVoiceMessage("");
          }
        } catch (error) {
          if (mounted.current) setVoiceMessage(error instanceof Error ? error.message : "Could not transcribe the recording.");
        } finally {
          if (mounted.current) setTranscribing(false);
        }
      };
      recorder.start();
      setIsListening(true);
      setVoiceMessage("");
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      setVoiceMessage("Microphone access was denied or unavailable. Check browser permissions.");
    }
  };

  const toggleVoice = () => {
    if (useRecording || !nativeSupported) {
      void recordVoice();
      return;
    }
    if (speechActive.current) {
      speechActive.current = false;
      if (restartTimer.current) clearTimeout(restartTimer.current);
      if (speechTimer.current) clearTimeout(speechTimer.current);
      stopRecognition(recognitionRef.current);
      setIsListening(false);
      return;
    }

    const SpeechRec = speechRecognition();
    if (!SpeechRec) return;
    setVoiceMessage("");
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    let committed = value.trim();
    let sessionText = "";
    let emptyEnds = 0;
    const combined = () => [committed, sessionText.trim()].filter(Boolean).join(" ").slice(0, VOICE_TEXT_LIMIT);
    const stopSpeech = () => {
      speechActive.current = false;
      if (restartTimer.current) clearTimeout(restartTimer.current);
      if (speechTimer.current) clearTimeout(speechTimer.current);
      setIsListening(false);
    };
    recognition.onresult = (event) => {
      sessionText = Array.from({ length: event.results.length }, (_, i) => event.results[i][0].transcript.trim())
        .filter(Boolean).join(" ");
      if (sessionText) emptyEnds = 0;
      const next = combined();
      onChange(next);
      if (next.length >= VOICE_TEXT_LIMIT) {
        stopSpeech();
        stopRecognition(recognition);
        setVoiceMessage("The brief reached its text limit.");
      }
    };
    recognition.onerror = (event) => {
      if (!speechActive.current || event.error === "no-speech") return;
      stopSpeech();
      setUseRecording(true);
      setVoiceMessage(recordingSupported
        ? "Speech recognition stopped. Tap the mic to record and transcribe locally."
        : "Speech recognition failed. Check microphone permissions.");
    };
    recognition.onend = () => {
      if (!mounted.current) return;
      if (!speechActive.current) { setIsListening(false); return; }
      if (!sessionText.trim()) emptyEnds++;
      committed = combined();
      sessionText = "";
      if (emptyEnds >= 3 || committed.length >= VOICE_TEXT_LIMIT) {
        stopSpeech();
        setVoiceMessage("Listening paused. Tap the mic to continue.");
        return;
      }
      // Some browsers end a session during a pause even in continuous mode.
      restartTimer.current = setTimeout(() => {
        if (!speechActive.current || !mounted.current) return;
        try { recognition.start(); }
        catch {
          stopSpeech();
          setVoiceMessage("Listening paused. Tap the mic to continue.");
        }
      }, 250);
    };
    recognitionRef.current = recognition;
    try {
      speechActive.current = true;
      recognition.start();
      setIsListening(true);
      speechTimer.current = setTimeout(() => {
        stopSpeech();
        stopRecognition(recognition);
        setVoiceMessage("Listening stopped after two minutes. Tap the mic to continue.");
      }, VOICE_RECORDING_SECONDS * 1000);
    } catch {
      stopSpeech();
      setUseRecording(true);
      setVoiceMessage("Speech recognition could not start. Check microphone permissions.");
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-[10px] font-medium tracking-[0.2em] text-[#6C635A] uppercase">
          {label}
        </label>
        {isListening ? (
          <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.14em] text-[#8B3A2B] uppercase">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#8B3A2B]" />
            Listening
          </span>
        ) : (
          <span className="text-[10px] tracking-[0.08em] text-[#6C635A]">
            {transcribing ? "Transcribing…" : nativeSupported && !useRecording ? "Tap mic to speak" : recordingSupported ? "Tap mic to record" : "Microphone unavailable"}
          </span>
        )}
      </div>

      <div className="relative flex items-start gap-2 border border-[#2E2925]/20 bg-[#FCF9F6] p-3 focus-within:border-[#3E4642] transition-colors">
        <textarea
          id={inputId}
          rows={3}
          maxLength={VOICE_TEXT_LIMIT}
          disabled={disabled || isListening || transcribing}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent text-sm text-[#2E2925] placeholder:text-[#9C9288] focus:outline-none"
        />
        <button
          type="button"
          onClick={toggleVoice}
          disabled={disabled || transcribing || ((useRecording || !nativeSupported) && !recordingSupported)}
          aria-label={isListening ? "Stop listening" : "Speak your makeover goal"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center border transition-all ${
            isListening
              ? "border-[#8B3A2B] bg-[#8B3A2B] text-[#F5F0EA]"
              : "border-[#3E4642]/30 bg-transparent text-[#3E4642] hover:bg-[#3E4642] hover:text-[#F5F0EA] disabled:opacity-40"
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
      </div>

      {(useRecording || !nativeSupported) && recordingSupported && (
        <p className="text-xs text-[#6C635A]">Tap to record up to two minutes, then tap again to transcribe on this device. The speech model downloads on first use.</p>
      )}
      {voiceMessage && <p role="status" className="text-xs text-[#8B3A2B]">{voiceMessage}</p>}
      {showSuggestions && <div className="flex flex-wrap gap-1.5">
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={disabled || isListening || transcribing}
            onClick={() => onChange(chip)}
            className="border border-[#2E2925]/15 bg-transparent px-2.5 py-1 text-[10px] tracking-[0.04em] text-[#5C534A] hover:border-[#593C2C] hover:text-[#593C2C] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>}
    </div>
  );
}
