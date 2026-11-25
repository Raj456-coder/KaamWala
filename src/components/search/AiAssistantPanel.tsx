"use client";

import { useState, useEffect } from "react";
import {
  Mic,
  MicOff,
  Loader2,
  Send,
  X,
  Sparkles,
  Volume2,
  HelpCircle,
  MapPin,
  Clock,
  IndianRupee,
  Briefcase,
  Globe,
  Radio,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { trackSearchEvent } from "@/lib/analytics";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { ExtractedIntent, ClarificationOption, SessionContext } from "@/lib/ai/types";
import { parseRegionalLanguageQuery, MultilingualParseResult } from "@/lib/ai/multilingualParser";

interface AiAssistantPanelProps {
  query: string;
  onSearch: (query: string, contextOverride?: SessionContext) => void;
  onClear: () => void;
  isSearching?: boolean;
  extractedIntent?: ExtractedIntent | null;
  replyMessage?: string | null;
  clarificationOptions?: ClarificationOption[] | null;
  onSelectClarification?: (option: ClarificationOption) => void;
  onClearEntity?: (entityKey: "service" | "location" | "urgency" | "budget") => void;
  userCity?: string | null;
}

const SAMPLE_PROMPTS = [
  { label: "🔨 बढ़ई चाहिए (Carpenter)", query: "मुझे बढ़ई चाहिए दरवाजा ठीक करने के लिए" },
  { label: "⚡ बिजली वाला (Electrician)", query: "bijli wala chahiye fan switch repair" },
  { label: "🚰 প্লাম্বার দরকার (Plumber)", query: "বাড়ির জন্য প্লাম্বার নল মেরামত" },
  { label: "🧹 வீட்டு வேலை ஆள் (Maid)", query: "வீட்டு வேலைக்கு ஆள் வேண்டும்" },
  { label: "❄️ AC thanda nahi kar raha", query: "AC cooling nahi kar raha gas charging wala" },
  { label: "🧱 राजमिस्त्री निर्माण (Mason)", query: "raj mistri chahiye tile aur deewar plaster" },
];

export default function AiAssistantPanel({
  query,
  onSearch,
  onClear,
  isSearching,
  extractedIntent,
  replyMessage,
  clarificationOptions,
  onSelectClarification,
  onClearEntity,
  userCity,
}: AiAssistantPanelProps) {
  const [input, setInput] = useState(query);
  const [prevQuery, setPrevQuery] = useState(query);
  const [voiceLang, setVoiceLang] = useState<"hi-IN" | "en-IN">("hi-IN");
  const [parsedRegional, setParsedRegional] = useState<MultilingualParseResult | null>(null);

  if (query !== prevQuery) {
    setPrevQuery(query);
    setInput(query);
  }

  useEffect(() => {
    let cancelled = false;
    const runParse = async () => {
      const trimmed = input.trim();
      if (!trimmed) {
        setParsedRegional(null);
        return;
      }
      const res = await parseRegionalLanguageQuery(trimmed);
      if (!cancelled) {
        setParsedRegional(res);
      }
    };
    const t = setTimeout(runParse, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [input]);

  const {
    isListening,
    isSupported,
    interimTranscript,
    error: voiceError,
    startListening,
    stopListening,
    cancelListening,
  } = useVoiceAssistant({
    language: voiceLang,
    onFinalTranscript: (finalText) => {
      setInput(finalText);
      trackSearchEvent({
        event: "search_started",
        query: finalText,
      });
      onSearch(finalText);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    trackSearchEvent({
      event: "search_started",
      query: trimmed,
    });

    const parsed = await parseRegionalLanguageQuery(trimmed);
    if (parsed.serviceDisplayName && parsed.detectedLanguage !== "en") {
      onSearch(trimmed, {
        lastCategory: parsed.serviceDisplayName,
      });
    } else {
      onSearch(trimmed);
    }
  };

  const handlePromptClick = (promptQuery: string) => {
    setInput(promptQuery);
    trackSearchEvent({
      event: "search_started",
      query: promptQuery,
    });
    onSearch(promptQuery);
  };

  const entities = extractedIntent?.extractedEntities;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-5 transition-all">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary flex items-center justify-center border border-primary-200 dark:border-primary-800 flex-shrink-0">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-text text-base">Smart Search & Voice Finder</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700">
                Multilingual & Voice
              </span>
            </div>
            <p className="text-xs text-text-muted">
              Type what you need in natural language or tap the microphone to speak
            </p>
          </div>
        </div>

        {/* Voice Language Toggle */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800 p-1 rounded-lg border border-gray-200 dark:border-slate-700">
          <Globe className="w-3.5 h-3.5 text-text-muted ml-1" />
          <button
            type="button"
            onClick={() => setVoiceLang("hi-IN")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              voiceLang === "hi-IN"
                ? "bg-primary text-white shadow-xs"
                : "text-text-muted hover:text-text"
            }`}
          >
            हिन्दी
          </button>
          <button
            type="button"
            onClick={() => setVoiceLang("en-IN")}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
              voiceLang === "en-IN"
                ? "bg-primary text-white shadow-xs"
                : "text-text-muted hover:text-text"
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Main Search Input Form */}
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              voiceLang === "hi-IN"
                ? "उदा: मुझे मथुरा में बढ़ई चाहिए, 500 के अंदर..."
                : "e.g. I need a carpenter in Mathura under 500/hr..."
            }
            className="w-full pl-4 pr-32 py-3 bg-gray-50 dark:bg-slate-950 rounded-lg border border-gray-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 text-text placeholder:text-text-muted text-sm font-medium shadow-xs transition-all"
          />

          <div className="absolute right-2 flex items-center gap-1.5">
            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput("");
                  onClear();
                }}
                className="p-1.5 text-text-muted hover:text-text rounded-md hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                title="Clear query"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {isSupported && (
              <button
                type="button"
                onClick={isListening ? stopListening : startListening}
                className={`p-2 rounded-lg transition-all flex items-center gap-1 font-medium text-xs border ${
                  isListening
                    ? "bg-danger text-white border-danger shadow-xs animate-pulse"
                    : "bg-white dark:bg-slate-800 text-text-secondary border-gray-200 dark:border-slate-700 hover:text-primary hover:border-primary/50"
                }`}
                title={isListening ? "Stop listening" : "Speak your requirement"}
                aria-label={isListening ? "Stop listening" : "Start voice search"}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Stop</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Voice</span>
                  </>
                )}
              </button>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSearching}
              className="rounded-lg px-3.5 py-2 text-xs"
              leftIcon={
                isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )
              }
            >
              Search
            </Button>
          </div>
        </div>

        {/* Real-time Regional Translation Indicator */}
        {parsedRegional && parsedRegional.serviceTag && parsedRegional.detectedLanguage !== "en" && (
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/60 text-orange-900 dark:text-orange-200 px-3 py-1.5 rounded-lg animate-fadeIn">
            <div className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 flex-shrink-0" />
              <span>
                <strong>{parsedRegional.detectedLanguage.toUpperCase()} translation:</strong> &ldquo;{parsedRegional.originalQuery}&rdquo; &rarr; Service:{" "}
                <span className="font-bold underline text-primary">
                  {parsedRegional.serviceDisplayName}
                </span>{" "}
                {parsedRegional.serviceHindiName && `(${parsedRegional.serviceHindiName})`}
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-900/60 text-orange-800 dark:text-orange-300">
              Category Match
            </span>
          </div>
        )}
      </form>

      {/* Voice Listening Waveform & Interim Transcription */}
      {isListening && (
        <div className="mt-3 p-3 bg-danger/5 border border-danger/20 rounded-2xl flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-danger"></span>
            </span>
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-danger flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-spin" />
                {voiceLang === "hi-IN" ? "सुन रहा हूँ... बोलिए" : "Listening... Speak your requirement"}
              </span>
              {interimTranscript && (
                <span className="text-xs text-text-secondary italic mt-0.5">
                  &ldquo;{interimTranscript}&rdquo;
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={cancelListening}
            className="text-xs text-text-muted hover:text-danger px-2 py-1 rounded hover:bg-danger/10 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Voice Error notice */}
      {voiceError && (
        <div className="mt-2 text-xs text-danger bg-danger/5 border border-danger/20 px-3 py-1.5 rounded-xl">
          {voiceError}
        </div>
      )}

      {/* Smart Search Conversational Guidance & Clarification */}
      {(replyMessage || clarificationOptions?.length) && (
        <div className="mt-3.5 p-3.5 rounded-lg bg-gray-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 shadow-xs space-y-2.5">
          {replyMessage && (
            <div className="flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-text font-medium leading-relaxed">
                {replyMessage}
              </div>
            </div>
          )}

          {/* Ambiguity Clarification Options */}
          {clarificationOptions && clarificationOptions.length > 0 && (
            <div className="pt-2 border-t border-gray-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-text mb-2">
                <HelpCircle className="w-3.5 h-3.5 text-primary" />
                <span>Select a category:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {clarificationOptions.map((opt) => (
                  <button
                    key={opt.category}
                    type="button"
                    onClick={() => onSelectClarification && onSelectClarification(opt)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-primary hover:text-white dark:hover:bg-primary text-text text-xs font-semibold rounded-lg border border-gray-200 dark:border-slate-700 shadow-xs transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Extracted Entities Badges */}
      {entities && (entities.service || entities.location || entities.urgency || entities.budget) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 pt-2.5 border-t border-gray-200 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
            Active Filters:
          </span>

          {entities.service && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 text-xs font-medium border border-orange-200 dark:border-orange-800">
              <Briefcase className="w-3 h-3 text-primary" />
              <span>Category: {extractedIntent?.serviceName || entities.service}</span>
              {onClearEntity && (
                <button
                  type="button"
                  onClick={() => onClearEntity("service")}
                  className="hover:text-primary transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}

          {entities.location && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-medium border border-emerald-200 dark:border-emerald-800">
              <MapPin className="w-3 h-3 text-emerald-600" />
              <span>Location: {entities.location}</span>
              {onClearEntity && (
                <button
                  type="button"
                  onClick={() => onClearEntity("location")}
                  className="hover:text-emerald-950 dark:hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}

          {entities.urgency && entities.urgency !== "flexible" && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-medium border border-amber-200 dark:border-amber-800">
              <Clock className="w-3 h-3 text-amber-600" />
              <span>Urgency: {entities.urgency === "immediate" ? "Immediate" : "Today"}</span>
              {onClearEntity && (
                <button
                  type="button"
                  onClick={() => onClearEntity("urgency")}
                  className="hover:text-amber-950 dark:hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}

          {entities.budget && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium border border-gray-200 dark:border-slate-700">
              <IndianRupee className="w-3 h-3 text-slate-600 dark:text-slate-400" />
              <span>Max Budget: ≤ ₹{entities.budget}/hr</span>
              {onClearEntity && (
                <button
                  type="button"
                  onClick={() => onClearEntity("budget")}
                  className="hover:text-slate-950 dark:hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          )}
        </div>
      )}

      {/* Suggested Quick Queries */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
            Quick Searches:
          </p>
          {userCity && (
            <span className="text-[11px] text-text-muted flex items-center gap-1">
              <MapPin className="w-3 h-3 text-primary" /> Location: <strong>{userCity}</strong>
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt.label}
              type="button"
              onClick={() => handlePromptClick(prompt.query)}
              className="px-3 py-1.5 bg-gray-50 dark:bg-slate-800 text-text-secondary hover:text-primary hover:border-primary/40 text-xs rounded-lg border border-gray-200 dark:border-slate-700 shadow-xs transition-colors"
            >
              {prompt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
