import { useEffect, useRef, useState } from "react";
import { AlarmClock, BellRing, Check, Volume2, X } from "lucide-react";
import type { Medication } from "@/lib/med-store";
import { careStore } from "@/lib/care-store";

interface Props {
  medications: Medication[];
  onMarkTaken: (id: string) => void;
}

// Parse "08:00 AM" -> Date today
function parseTimeToday(t: string): Date | null {
  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const ap = m[3]?.toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  const d = new Date();
  d.setHours(h, min, 0, 0);
  return d;
}

function playBeep(loops = 8) {
  try {
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    // Master gain for extra loudness
    const master = ctx.createGain();
    master.gain.value = 2.5;
    master.connect(ctx.destination);
    const now = ctx.currentTime;
    for (let i = 0; i < loops; i++) {
      const t0 = now + i * 0.55;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc2.type = "sawtooth";
      osc.frequency.setValueAtTime(880, t0);
      osc.frequency.setValueAtTime(1320, t0 + 0.18);
      osc2.frequency.setValueAtTime(440, t0);
      osc2.frequency.setValueAtTime(660, t0 + 0.18);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.95, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc2.start(t0);
      osc.stop(t0 + 0.5);
      osc2.stop(t0 + 0.5);
    }
    setTimeout(() => ctx.close(), loops * 600 + 200);
  } catch {
    /* ignore */
  }
}

function notify(med: Medication) {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "granted") {
    new Notification("⏰ Missed dose", {
      body: `${med.name} (${med.dosage}) was scheduled for ${med.time}`,
      tag: `med-${med.id}`,
    });
  }
}

function speakReminder(med: Medication) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(
      `It's time to take your medicine. ${med.name}, ${med.dosage}. ${med.instructions}.`,
    );
    u.rate = 0.95;
    u.pitch = 1;
    u.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const v =
      voices.find((vv) => /female|samantha|google.*english/i.test(vv.name)) ??
      voices.find((vv) => vv.lang.startsWith("en"));
    if (v) u.voice = v;
    // Slight delay so the beep plays first
    setTimeout(() => window.speechSynthesis.speak(u), 800);
  } catch {
    /* ignore */
  }
}

function alertCaregiver(med: Medication) {
  const { caregiver } = careStore.getState();
  careStore.logAlert({
    kind: "missed",
    medName: med.name,
    message: `Missed dose alert sent to ${caregiver.name}: ${med.name} (${med.dosage}) scheduled at ${med.time} was not taken.`,
    channels: ["sms", "email"],
  });
}

export function MissedMedAlarm({ medications, onMarkTaken }: Props) {
  const [alertMed, setAlertMed] = useState<Medication | null>(null);
  const firedRef = useRef<Set<string>>(new Set());
  const snoozedUntilRef = useRef<Map<string, number>>(new Map());

  // Ask for permission once
  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  useEffect(() => {
    // Auto-trigger disabled — alarm only fires via the Test Alarm button
    // or when a scheduled dose becomes overdue in the future (>5 min).
    const check = () => {
      const now = Date.now();
      for (const med of medications) {
        if (med.taken) continue;
        const sched = parseTimeToday(med.time);
        if (!sched) continue;
        const overdueMs = now - sched.getTime();
        // Only fire for doses that JUST became overdue (1–5 min window),
        // not for any dose earlier today that was missed.
        if (overdueMs < 60_000 || overdueMs > 5 * 60_000) continue;
        const snoozed = snoozedUntilRef.current.get(med.id) ?? 0;
        if (now < snoozed) continue;
        if (firedRef.current.has(med.id)) continue;
        firedRef.current.add(med.id);
        setAlertMed(med);
        playBeep(10);
        notify(med);
        speakReminder(med);
        alertCaregiver(med);
        break;
      }
    };
    check();
    const id = setInterval(check, 30_000);
    return () => clearInterval(id);
  }, [medications]);

  // Demo trigger button — find first untaken med
  const triggerDemo = () => {
    const med = medications.find((m) => !m.taken);
    if (!med) return;
    setAlertMed(med);
    playBeep(10);
    notify(med);
    speakReminder(med);
    alertCaregiver(med);
  };

  return (
    <>
      {/* Floating demo button */}
      <button
        onClick={triggerDemo}
        className="fixed bottom-24 right-4 z-40 flex items-center gap-1.5 rounded-full bg-destructive px-3 py-2 text-xs font-semibold text-destructive-foreground shadow-lg active:scale-95"
        aria-label="Test missed-dose alarm"
      >
        <Volume2 size={14} />
        Test Alarm
      </button>

      {/* Alert modal */}
      {alertMed && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center">
          <div
            className="w-full max-w-sm rounded-t-3xl bg-card p-6 sm:rounded-3xl"
            style={{ boxShadow: "var(--shadow-elevated)" }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-full bg-destructive/15">
                <BellRing className="text-destructive" size={24} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-destructive">
                  Missed dose
                </p>
                <h2 className="text-base font-bold text-foreground">{alertMed.name}</h2>
              </div>
              <button
                onClick={() => setAlertMed(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl bg-muted/50 p-3 text-sm text-foreground">
              <p>
                <span className="font-semibold">{alertMed.dosage}</span> ·{" "}
                {alertMed.instructions}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <AlarmClock size={12} />
                Scheduled for {alertMed.time} · Compartment {alertMed.compartment}
              </p>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => {
                  snoozedUntilRef.current.set(alertMed.id, Date.now() + 5 * 60_000);
                  firedRef.current.delete(alertMed.id);
                  setAlertMed(null);
                }}
                className="flex-1 rounded-xl bg-secondary py-3 text-sm font-semibold text-secondary-foreground"
              >
                Snooze 5 min
              </button>
              <button
                onClick={() => {
                  onMarkTaken(alertMed.id);
                  setAlertMed(null);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
              >
                <Check size={16} />
                Mark taken
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}