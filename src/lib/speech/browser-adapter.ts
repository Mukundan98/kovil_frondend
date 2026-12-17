import type { SpeechRecognitionAdapter, VoiceLanguage, VoiceState } from "./types";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognitionInstance;

function getBrowserSpeechConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class WebSpeechRecognitionAdapter implements SpeechRecognitionAdapter {
  private instance: BrowserSpeechRecognitionInstance | null = null;
  private lastState: VoiceState = "idle";

  isSupported(): boolean {
    return getBrowserSpeechConstructor() !== null;
  }

  start(options: {
    language: VoiceLanguage;
    onStateChange: (state: VoiceState, message?: string) => void;
    onResult: (outcome: { transcript: string; isFinal: boolean }) => void;
  }): void {
    const Constructor = getBrowserSpeechConstructor();
    if (!Constructor) {
      this.lastState = "unsupported";
      options.onStateChange(
        "unsupported",
        "Speech recognition is not supported in this browser. Please type the value."
      );
      return;
    }

    this.stop();

    const recognition = new Constructor();
    recognition.lang = options.language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.lastState = "listening";
      options.onStateChange("listening");
    };

    recognition.onresult = (event) => {
      let combined = "";
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        combined += res[0]?.transcript ?? "";
        if (res.isFinal) isFinal = true;
      }
      if (!isFinal) {
        this.lastState = "processing";
        options.onStateChange("processing");
      } else {
        this.lastState = "recognised";
        options.onStateChange("recognised");
      }
      options.onResult({ transcript: combined.trim(), isFinal });
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        this.lastState = "permission_denied";
        options.onStateChange(
          "permission_denied",
          "Microphone permission was denied. You can still enter the information manually."
        );
      } else if (event.error === "no-speech") {
        this.lastState = "error";
        options.onStateChange("error", "No speech was heard. Please try again or type manually.");
      } else if (event.error === "aborted") {
        this.lastState = "idle";
        options.onStateChange("idle");
      } else {
        this.lastState = "error";
        options.onStateChange(
          "error",
          "Speech recognition could not complete. Please type the value manually."
        );
      }
    };

    recognition.onend = () => {
      this.instance = null;
      if (this.lastState === "listening" || this.lastState === "processing") {
        this.lastState = "idle";
        options.onStateChange("idle");
      }
    };

    this.instance = recognition;
    try {
      recognition.start();
    } catch {
      this.instance = null;
      this.lastState = "error";
      options.onStateChange(
        "error",
        "Could not start microphone recognition. Please type the value manually."
      );
    }
  }

  stop(): void {
    if (this.instance) {
      try {
        this.instance.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      this.instance = null;
    }
  }
}

export function createSpeechRecognitionAdapter(): SpeechRecognitionAdapter {
  // Future server-side STT adapter can be plugged in here via env/config.
  return new WebSpeechRecognitionAdapter();
}
