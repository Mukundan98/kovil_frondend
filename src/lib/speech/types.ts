export type VoiceLanguage = "ta-IN" | "en-LK";

export type VoiceState =
  | "idle"
  | "listening"
  | "processing"
  | "recognised"
  | "unsupported"
  | "permission_denied"
  | "error";

export type VoiceFieldTarget = "donorName" | "amount" | "purpose";

export interface SpeechRecognitionOutcome {
  transcript: string;
  isFinal: boolean;
}

export interface SpeechRecognitionAdapter {
  isSupported(): boolean;
  start(options: {
    language: VoiceLanguage;
    onStateChange: (state: VoiceState, message?: string) => void;
    onResult: (outcome: SpeechRecognitionOutcome) => void;
  }): void;
  stop(): void;
}
