import { useEffect, useState } from "react";
import {
  Battery,
  BellRing,
  Cpu,
  Power,
  RotateCcw,
  Volume2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { dispenser, useDispenser } from "@/lib/dispenser-bus";

const compartmentColors: Record<number, string> = {
  1: "#f4a261",
  2: "#2a9d8f",
  3: "#7b5cd6",
  4: "#264653",
};

export function HardwareSimulator() {
  const s = useDispenser();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const secsSinceSync = Math.max(0, Math.floor((now - s.lastSync) / 1000));

  return (
    <div className="flex flex-col gap-4">
      {/* Header / status bar */}
      <div className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Cpu size={18} className="text-primary" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">ESP32 Dispenser</p>
            <p className="text-sm font-bold text-foreground">MM-01 · firmware 0.4.2</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1 text-muted-foreground">
            <Battery size={14} className={s.battery > 30 ? "text-success" : "text-destructive"} />
            {s.battery}%
          </span>
          <button
            onClick={dispenser.toggleWifi}
            className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${
              s.wifi ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
            }`}
          >
            {s.wifi ? <Wifi size={12} /> : <WifiOff size={12} />}
            {s.wifi ? "online" : "offline"}
          </button>
        </div>
      </div>

      {/* Hardware visualisation */}
      <div className="rounded-3xl bg-[oklch(0.18_0.02_240)] p-5 text-white shadow-xl">
        {/* LCD */}
        <div className="mx-auto mb-4 w-full max-w-[260px] rounded-md border-2 border-[oklch(0.4_0.05_140)] bg-[oklch(0.55_0.18_140)] px-3 py-2 font-mono text-[oklch(0.15_0.02_140)] shadow-inner">
          <p className="truncate text-sm font-bold leading-tight">{s.lcd.line1}</p>
          <p className="truncate text-xs leading-tight opacity-80">{s.lcd.line2}</p>
        </div>

        {/* Rotating disc with 4 compartments */}
        <div className="relative mx-auto h-56 w-56">
          {/* Static base ring */}
          <div className="absolute inset-0 rounded-full border-4 border-[oklch(0.25_0.02_240)] bg-[oklch(0.22_0.02_240)]" />
          {/* Pointer at top showing dispense slot */}
          <div className="absolute left-1/2 top-[-10px] z-20 -translate-x-1/2">
            <div className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[14px] border-l-transparent border-r-transparent border-t-[oklch(0.75_0.15_80)]" />
          </div>

          {/* Rotating disc */}
          <div
            className="absolute inset-2 rounded-full bg-[oklch(0.3_0.02_240)] transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${-s.motorAngle}deg)` }}
          >
            {[1, 2, 3, 4].map((c) => {
              // place 4 wells at 0,90,180,270 — well #1 starts at top
              const angle = (c - 1) * 90;
              const isActive = s.activeCompartment === c;
              const ledOn = s.led[c as 1 | 2 | 3 | 4];
              return (
                <div
                  key={c}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    transform: `rotate(${angle}deg) translateY(-72px) translateX(-50%)`,
                  }}
                >
                  <div
                    className={`flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 transition-all ${
                      isActive
                        ? "border-yellow-300 shadow-[0_0_20px_rgba(250,204,21,0.7)]"
                        : "border-[oklch(0.4_0.02_240)]"
                    }`}
                    style={{ backgroundColor: compartmentColors[c] + (isActive ? "" : "cc") }}
                  >
                    <span className="text-sm font-bold text-white">{c}</span>
                  </div>
                  {/* LED dot */}
                  <div
                    className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border border-black/30 ${
                      ledOn ? "animate-pulse bg-yellow-300 shadow-[0_0_8px_rgb(250,204,21)]" : "bg-[oklch(0.3_0.02_240)]"
                    }`}
                  />
                </div>
              );
            })}

            {/* Central servo hub */}
            <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[oklch(0.45_0.02_240)] shadow-inner">
              <div
                className="absolute left-1/2 top-1/2 h-1 w-12 -translate-y-1/2 origin-left rounded bg-[oklch(0.75_0.15_80)]"
              />
            </div>
          </div>

          {/* Buzzer indicator (sound waves) */}
          <div className="absolute -right-2 bottom-2">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                s.buzzer
                  ? "border-destructive bg-destructive/30 shadow-[0_0_16px_rgba(239,68,68,0.7)]"
                  : "border-[oklch(0.4_0.02_240)] bg-[oklch(0.25_0.02_240)]"
              }`}
            >
              <Volume2
                size={16}
                className={s.buzzer ? "animate-pulse text-destructive-foreground" : "text-white/40"}
              />
            </div>
            {s.buzzer && (
              <>
                <span className="pointer-events-none absolute -inset-2 animate-ping rounded-full border-2 border-destructive/60" />
                <span className="pointer-events-none absolute -inset-4 animate-ping rounded-full border-2 border-destructive/30" />
              </>
            )}
          </div>
        </div>

        {/* Physical button row */}
        <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl bg-[oklch(0.22_0.02_240)] p-3">
          <div className="text-[10px] uppercase tracking-wider text-white/50">GPIO 32</div>
          <button
            onClick={dispenser.pressButton}
            className="flex items-center gap-2 rounded-full bg-[oklch(0.75_0.15_80)] px-4 py-2 text-xs font-bold text-[oklch(0.2_0.05_80)] shadow-lg active:translate-y-px active:shadow-sm"
          >
            <Power size={12} />
            Press to confirm
          </button>
          <div className="text-[10px] uppercase tracking-wider text-white/50">5V · GND</div>
        </div>
      </div>

      {/* Demo controls */}
      <div className="rounded-2xl bg-card p-4 shadow-sm">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Demo controls
        </p>
        <div className="grid grid-cols-2 gap-2">
          {s.meds
            .filter((m) => !m.taken)
            .slice(0, 4)
            .map((m) => (
              <button
                key={m.id}
                onClick={() => dispenser.dispense(m.id)}
                className="rounded-xl border border-border bg-background px-3 py-2 text-left text-xs hover:bg-secondary"
              >
                <p className="font-semibold text-foreground">Dispense {m.name}</p>
                <p className="text-[10px] text-muted-foreground">compartment {m.compartment}</p>
              </button>
            ))}
        </div>
        <div className="mt-2 flex gap-2">
          <button
            onClick={() => dispenser.triggerMissed()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-destructive px-3 py-2 text-xs font-semibold text-destructive-foreground"
          >
            <BellRing size={12} />
            Trigger missed-dose alarm
          </button>
          <button
            onClick={dispenser.reset}
            className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>
      </div>

      {/* Serial log */}
      <div className="rounded-2xl bg-[oklch(0.12_0.02_240)] p-4 font-mono text-[11px] text-green-300 shadow-sm">
        <div className="mb-2 flex items-center justify-between text-white/50">
          <span>● Serial monitor · 115200 baud</span>
          <span>last sync {secsSinceSync}s ago</span>
        </div>
        <div className="max-h-40 space-y-0.5 overflow-y-auto">
          {s.events.map((e) => (
            <div key={e.id} className="flex gap-2">
              <span className="text-white/40">
                {new Date(e.ts).toLocaleTimeString([], { hour12: false })}
              </span>
              <span
                className={
                  e.kind === "ok"
                    ? "text-green-300"
                    : e.kind === "warn"
                      ? "text-yellow-300"
                      : e.kind === "err"
                        ? "text-red-400"
                        : "text-blue-300"
                }
              >
                {e.msg}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}