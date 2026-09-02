import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Zap } from "lucide-react";
import { HardwareSimulator } from "@/components/HardwareSimulator";
import { PhoneSimView } from "@/components/PhoneSimView";

export const Route = createFileRoute("/simulator")({
  component: SimulatorPage,
  head: () => ({
    meta: [
      { title: "Live Prototype Simulator — TabletTime" },
      {
        name: "description",
        content: "Interactive simulation of the ESP32 medicine dispenser synced with the mobile app.",
      },
    ],
  }),
});

function SimulatorPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[oklch(0.97_0.01_165)] to-[oklch(0.95_0.02_240)] pb-12">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} /> Back to app
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15">
              <Zap size={14} className="text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Hardware ↔ Software
              </p>
              <p className="text-sm font-bold text-foreground">Live Prototype Simulator</p>
            </div>
          </div>
          <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
            ● LIVE
          </span>
        </div>
      </header>

      {/* Intro */}
      <section className="mx-auto max-w-6xl px-4 pt-6">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          Smart Dispenser × Mobile App
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          A fully interactive simulation of the ESP32-based pill dispenser working hand-in-hand
          with the TabletTime phone app. Press <span className="font-semibold">Dispense</span> on
          either side — watch the disc rotate, LED light up, buzzer sound, LCD update, and the
          phone receive the event over Wi-Fi in real time.
        </p>
      </section>

      {/* Side-by-side */}
      <section className="mx-auto mt-6 grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.2fr_1fr]">
        <HardwareSimulator />
        <div className="flex flex-col items-center gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            ↔ Live sync · TabletTime phone app
          </p>
          <PhoneSimView />
          <p className="max-w-xs text-center text-[11px] text-muted-foreground">
            Both views share one state. The dispenser POSTs to{" "}
            <code className="rounded bg-muted px-1">/api/public/dispenser/event</code> and the
            phone subscribes to realtime updates.
          </p>
        </div>
      </section>

      {/* Architecture diagram */}
      <section className="mx-auto mt-10 max-w-6xl px-4">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-bold text-foreground">How the integration works</h2>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-[oklch(0.18_0.02_240)] p-4 text-[11px] leading-relaxed text-green-300">
{`  ┌──────────────┐    Wi-Fi    ┌──────────────────┐    Realtime    ┌────────────┐
  │  ESP32 MCU   │ ──HTTPS───► │  Lovable Cloud   │ ◄────WS───────│ Phone app  │
  │  + servo     │             │   /api/public    │                │ (this UI)  │
  │  + LEDs      │ ◄──poll/30s │   /dispenser/*   │ ──push──────► │            │
  │  + buzzer    │             │   Postgres + RLS │                │            │
  │  + LCD       │             └──────────────────┘                └────────────┘
  └──────────────┘`}
          </pre>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Card title="1 · Schedule" body="App writes doses to the database. Server function returns next-due dose to the ESP32 every 30s." />
            <Card title="2 · Dispense" body="ESP32 rotates servo to the right compartment, lights LED, beeps, and updates the LCD." />
            <Card title="3 · Confirm" body="User presses the hardware button OR taps 'Taken' in the app. State syncs both ways instantly." />
          </div>
        </div>
      </section>
    </div>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-primary">{title}</p>
      <p className="mt-1 text-sm text-foreground">{body}</p>
    </div>
  );
}