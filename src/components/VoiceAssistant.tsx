import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, X, Volume2, Send } from "lucide-react";
import type { Medication } from "@/lib/med-store";

type ChatMsg = { role: "user" | "assistant"; content: string };

// Minimal Web Speech API types (not in lib.dom for all browsers)
type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognition(): SR | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SR;
    webkitSpeechRecognition?: new () => SR;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

function buildMedsContext(meds: Medication[]) {
  if (!meds.length) return "(no medications)";
  return meds
    .map(
      (m) =>
        `• ${m.name} ${m.dosage} at ${m.time} (${m.timeSlot}) — ${
          m.taken ? "TAKEN" : "not yet taken"
        }. ${m.instructions}`,
    )
    .join("\n");
}

function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1;
  u.pitch = 1;
  u.volume = 1;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => /female|samantha|google.*english/i.test(v.name)) ??
    voices.find((v) => v.lang.startsWith("en"));
  if (preferred) u.voice = preferred;
  u.onend = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

export function VoiceAssistant({ medications }: { medications: Medication[] }) {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [history, setHistory] = useState<ChatMsg[]>([]);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);
  const retryRef = useRef(0);
  const startRef = useRef<(() => void) | null>(null);
  const [typed, setTyped] = useState("");
  const supported = typeof window !== "undefined" && !!getRecognition();

  // Preload voices
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const sendToAI = useCallback(
    async (userText: string) => {
      const next: ChatMsg[] = [...history, { role: "user", content: userText }];
      setHistory(next);
      setThinking(true);
      setError(null);
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

        const res = await fetch("/api/voice-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: next,
            medsContext: buildMedsContext(medications),
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const data = (await res.json()) as { reply?: string; error?: string };

        if (!res.ok) {
          throw new Error(data.error || `API error: ${res.status}`);
        }

        if (!data.reply) {
          throw new Error("No response from assistant");
        }

        setHistory((h) => [...h, { role: "assistant", content: data.reply! }]);
        setSpeaking(true);
        speak(data.reply, () => setSpeaking(false));
      } catch (e) {
        let msg = "Something went wrong";
        if (e instanceof TypeError) {
          // Network error or CORS issue
          msg = "Network error. Check your connection and server.";
        } else if (e instanceof Error) {
          if (e.name === "AbortError") {
            msg = "Request timed out. Try again.";
          } else {
            msg = e.message;
          }
        }
        setError(msg);
        speak(`Sorry, I couldn't reach the assistant. ${msg}`);
      } finally {
        setThinking(false);
      }
    },
    [history, medications],
  );

  const startListening = useCallback(() => {
    if (!supported) {
      setError("Voice input not supported in this browser. Try Chrome, Edge, or Safari.");
      return;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    setError(null);
    setTranscript("");
    const rec = getRecognition();
    if (!rec) {
      setError("Failed to initialize voice recognition");
      return;
    }
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript;
      if (!text) {
        setError("No speech detected. Try again.");
        setListening(false);
        return;
      }
      setTranscript(text);
      void sendToAI(text);
    };
    rec.onerror = (e) => {
      const errorMsg = e.error || "Unknown error";
      console.error("[VoiceAssistant] Speech recognition error:", errorMsg);

      let friendlyMsg = `Mic error: ${errorMsg}`;
      if (errorMsg === "no-speech") {
        friendlyMsg = "No speech detected. Please try again.";
      } else if (errorMsg === "audio-capture") {
        friendlyMsg = "Microphone not available. Check permissions.";
      } else if (errorMsg === "not-allowed" || errorMsg === "service-not-allowed") {
        friendlyMsg = "Microphone blocked. Allow mic access, or type your question below.";
      } else if (errorMsg === "network") {
        // Chrome's speech service is often unreachable inside embedded previews.
        if (retryRef.current < 1) {
          retryRef.current += 1;
          setListening(false);
          setTimeout(() => startRef.current?.(), 400);
          return;
        }
        friendlyMsg =
          "Voice recognition is unavailable here (browsers block it inside embedded previews). Open the app in a new tab, or type your question below.";
      }

      setError(friendlyMsg);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch (e) {
      console.error("[VoiceAssistant] Failed to start recognition:", e);
      setError("Failed to start microphone");
      setListening(false);
    }
  }, [supported, sendToAI]);

  startRef.current = startListening;


  const stopAll = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  // FAB
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Open voice assistant"
        className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl ring-4 ring-primary/20 transition active:scale-95"
        style={{ boxShadow: "var(--shadow-elevated)" }}
      >
        <Mic size={24} />
      </button>
    );
  }

  const statusLabel = listening
    ? "Listening…"
    : thinking
      ? "Thinking…"
      : speaking
        ? "Speaking…"
        : "Tap the mic and ask";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-primary/10 to-accent/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Volume2 size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">TabletTime Assistant</p>
              <p className="text-[11px] text-muted-foreground">{statusLabel}</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopAll();
              setOpen(false);
            }}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Conversation */}
        <div className="max-h-72 space-y-2 overflow-y-auto px-4 py-3">
          {history.length === 0 && !transcript ? (
            <div className="py-4 text-center text-xs text-muted-foreground">
              Try: "What's my next dose?" · "Did I take Metformin?" · "How does the dispenser work?"
            </div>
          ) : (
            history.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {m.content}
              </div>
            ))
          )}
          {thinking && (
            <div className="bg-secondary text-secondary-foreground inline-flex max-w-[85%] gap-1 rounded-2xl px-3 py-2 text-sm">
              <span className="animate-bounce">●</span>
              <span className="animate-bounce [animation-delay:120ms]">●</span>
              <span className="animate-bounce [animation-delay:240ms]">●</span>
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}
        </div>

        {/* Mic button + typing fallback */}
        <div className="flex flex-col items-center gap-2 border-t border-border bg-background/50 px-4 py-4">
          <button
            onClick={() => {
              if (listening) {
                stopAll();
              } else {
                retryRef.current = 0;
                startListening();
              }
            }}
            disabled={thinking}
            className={`relative flex h-16 w-16 items-center justify-center rounded-full text-primary-foreground transition active:scale-95 disabled:opacity-50 ${
              listening ? "bg-destructive" : "bg-primary"
            }`}
          >
            {listening && (
              <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />
            )}
            {listening ? <MicOff size={28} /> : <Mic size={28} />}
          </button>
          <p className="text-[11px] text-muted-foreground">
            {supported ? "Tap to talk" : "Voice input unsupported — type your question below"}
          </p>

          <form
            className="mt-1 flex w-full items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = typed.trim();
              if (!text || thinking) return;
              setTyped("");
              setTranscript(text);
              setError(null);
              void sendToAI(text);
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Or type your question…"
              aria-label="Type your question"
              className="flex-1 rounded-full border border-border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={thinking || !typed.trim()}
              className="rounded-full bg-primary px-3 py-2 text-primary-foreground disabled:opacity-40"
              aria-label="Send question"
            >
              <Send size={16} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
