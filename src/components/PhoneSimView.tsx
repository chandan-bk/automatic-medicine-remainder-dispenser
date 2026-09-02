import { Bell, Check, Pill, Wifi, WifiOff } from "lucide-react";
import { dispenser, useDispenser } from "@/lib/dispenser-bus";

export function PhoneSimView() {
  const s = useDispenser();
  const taken = s.meds.filter((m) => m.taken).length;
  const pct = Math.round((taken / s.meds.length) * 100);
  const pending = s.pendingMedId ? s.meds.find((m) => m.id === s.pendingMedId) : null;

  return (
    <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[2.5rem] border-[6px] border-[oklch(0.2_0.02_240)] bg-background shadow-2xl">
      {/* Notch */}
      <div className="relative h-7 bg-[oklch(0.18_0.02_240)]">
        <div className="absolute left-1/2 top-1.5 h-4 w-20 -translate-x-1/2 rounded-full bg-black" />
      </div>

      <div className="p-4">
        {/* Top status */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-muted-foreground">TabletTime · live</p>
            <p className="text-base font-bold text-foreground">Today's Doses</p>
          </div>
          <div className="flex items-center gap-2">
            {s.wifi ? (
              <Wifi size={14} className="text-success" />
            ) : (
              <WifiOff size={14} className="text-destructive" />
            )}
            <button className="relative flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
              <Bell size={14} className="text-secondary-foreground" />
              {pending && (
                <span className="absolute right-1 top-1 h-2 w-2 animate-pulse rounded-full bg-destructive" />
              )}
            </button>
          </div>
        </div>

        {/* Progress card */}
        <div
          className="mt-3 rounded-2xl p-4 text-primary-foreground"
          style={{ background: "var(--gradient-hero)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-90">Daily progress</p>
              <p className="text-2xl font-bold">
                {taken}/{s.meds.length}
              </p>
              <p className="text-[10px] opacity-80">{pct}% adherence</p>
            </div>
            <div className="relative h-14 w-14">
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeDasharray={`${pct * 0.94} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <Pill size={16} className="absolute inset-0 m-auto" />
            </div>
          </div>
        </div>

        {/* Pending alert */}
        {pending && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3">
            <div className="flex h-9 w-9 animate-pulse items-center justify-center rounded-full bg-destructive/20">
              <Bell size={16} className="text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-semibold uppercase text-destructive">
                Dispenser ready
              </p>
              <p className="text-sm font-bold text-foreground">{pending.name}</p>
              <p className="text-[10px] text-muted-foreground">
                Compartment {pending.compartment} · {pending.instructions}
              </p>
            </div>
            <button
              onClick={() => dispenser.markTakenFromPhone(pending.id)}
              className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
            >
              <Check size={12} /> Taken
            </button>
          </div>
        )}

        {/* Med list */}
        <div className="mt-3 space-y-2">
          {s.meds.map((m) => (
            <div
              key={m.id}
              className={`flex items-center gap-2 rounded-2xl border border-border bg-card p-3 ${
                m.taken ? "opacity-60" : ""
              }`}
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${m.color}`}
              >
                <span className="text-xs font-bold text-white">#{m.compartment}</span>
              </div>
              <div className="flex-1">
                <p className={`text-sm font-semibold text-foreground ${m.taken ? "line-through" : ""}`}>
                  {m.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {m.dosage} · {m.time}
                </p>
              </div>
              {m.taken ? (
                <span className="flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                  <Check size={10} /> taken
                </span>
              ) : (
                <button
                  onClick={() => dispenser.dispense(m.id)}
                  className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground"
                >
                  Dispense
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Home indicator */}
      <div className="mx-auto mb-2 h-1 w-24 rounded-full bg-muted-foreground/40" />
    </div>
  );
}