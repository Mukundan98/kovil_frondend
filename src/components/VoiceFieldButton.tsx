"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, AlertCircle } from "lucide-react";
import { createSpeechRecognitionAdapter } from "@/lib/speech/browser-adapter";
import { parseSpokenAmount } from "@/lib/speech/amount-parser";
import type { VoiceLanguage, VoiceState } from "@/lib/speech/types";

interface VoiceFieldButtonProps {
  fieldLabel: string;
  mode: "text" | "amount";
  language: VoiceLanguage;
  disabled?: boolean;
  onTextRecognised: (text: string) => void;
  onAmountParsed?: (amount: string) => void;
}

export function VoiceFieldButton({
  fieldLabel,
  mode,
  language,
  disabled,
  onTextRecognised,
  onAmountParsed,
}: VoiceFieldButtonProps) {
  const adapterRef = useRef(createSpeechRecognitionAdapter());
  const [supported, setSupported] = useState<boolean>(true);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [heardPreview, setHeardPreview] = useState<string | null>(null);

  useEffect(() => {
    setSupported(adapterRef.current.isSupported());
    const adapter = adapterRef.current;
    return () => {
      adapter.stop();
    };
  }, []);

  const handleToggle = () => {
    if (voiceState === "listening" || voiceState === "processing") {
      adapterRef.current.stop();
      setVoiceState("idle");
      setStatusMessage(null);
      return;
    }

    setHeardPreview(null);
    setStatusMessage(null);

    adapterRef.current.start({
      language,
      onStateChange: (nextState, message) => {
        setVoiceState(nextState);
        if (message) setStatusMessage(message);
      },
      onResult: ({ transcript, isFinal }) => {
        setHeardPreview(transcript);
        if (!isFinal) return;

        if (mode === "text") {
          onTextRecognised(transcript);
          setStatusMessage("Recognised text inserted. Please review before saving.");
          return;
        }

        const parsed = parseSpokenAmount(transcript);
        if (parsed.confidence === "high" && parsed.parsedAmount) {
          onAmountParsed?.(parsed.parsedAmount);
          setStatusMessage(
            `Heard "${transcript}" -> LKR ${parsed.parsedAmount}. Please verify the amount.`
          );
        } else {
          setStatusMessage(
            `Heard "${transcript}". ${parsed.reason || "Please enter the numeric amount manually."}`
          );
        }
      },
    });
  };

  if (!supported) {
    return (
      <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
        <MicOff className="h-3.5 w-3.5 shrink-0" />
        <span>Speech recognition is not supported in this browser. Please type manually.</span>
      </div>
    );
  }

  const isListening = voiceState === "listening" || voiceState === "processing";

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          aria-label={`Voice input for ${fieldLabel}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            isListening
              ? "border-red-400 bg-red-50 text-red-700 hover:bg-red-100"
              : "border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100"
          } disabled:opacity-50`}
        >
          {isListening ? (
            <>
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              <span>Stop listening</span>
            </>
          ) : (
            <>
              <Mic className="h-3.5 w-3.5" />
              <span>Speak ({language === "ta-IN" ? "தமிழ்" : "English"})</span>
            </>
          )}
        </button>

        {voiceState === "listening" && (
          <span className="text-xs font-medium text-amber-800">Listening for {fieldLabel}...</span>
        )}
        {voiceState === "processing" && heardPreview && (
          <span className="text-xs text-stone-600">Hearing: &ldquo;{heardPreview}&rdquo;</span>
        )}
      </div>

      {statusMessage && (
        <p
          role="status"
          className={`flex items-start gap-1.5 text-xs ${
            voiceState === "permission_denied" || voiceState === "error"
              ? "text-red-700"
              : "text-stone-600"
          }`}
        >
          {(voiceState === "permission_denied" || voiceState === "error") && (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{statusMessage}</span>
        </p>
      )}
    </div>
  );
}
