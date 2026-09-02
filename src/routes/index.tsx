import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Cpu, Pill } from "lucide-react";
import { useMedications } from "@/lib/med-store";
import { MedCard } from "@/components/MedCard";
import { TimeSlotFilter } from "@/components/TimeSlotFilter";
import { AdherenceRing } from "@/components/AdherenceRing";
import { MissedMedAlarm } from "@/components/MissedMedAlarm";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import { CaregiverPanel } from "@/components/CaregiverPanel";
import type { TimeSlot } from "@/lib/med-store";
import heroPill from "@/assets/hero-pill.png";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "TabletTime — Smart Medicine Reminder & Dispenser" },
      {
        name: "description",
        content:
          "TabletTime pairs a smart pill dispenser with a simple app: dose reminders, loud missed-dose alarms, stock tracking and caregiver alerts.",
      },
      { property: "og:title", content: "TabletTime — Smart Medicine Reminder & Dispenser" },
      {
        property: "og:description",
        content:
          "TabletTime pairs a smart pill dispenser with a simple app: dose reminders, loud missed-dose alarms, stock tracking and caregiver alerts.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://dispense.lovable.app/" },
      { property: "og:image", content: "https://dispense.lovable.app/og-image.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://dispense.lovable.app/og-image.png" },
    ],
    links: [{ rel: "canonical", href: "https://dispense.lovable.app/" }],
  }),
});

function Index() {
  const { medications, toggleTaken, restock, removeMedication } = useMedications();
  const [filter, setFilter] = useState<TimeSlot | "all">("all");

  const filtered =
    filter === "all" ? medications : medications.filter((m) => m.timeSlot === filter);
  const taken = medications.filter((m) => m.taken).length;

  return (
    <div className="px-5 pb-24 pt-6">
      <MissedMedAlarm medications={medications} onMarkTaken={toggleTaken} />
      <VoiceAssistant medications={medications} />
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Good morning 👋</p>
          <h1 className="text-lg font-bold text-foreground">Today's Schedule</h1>
        </div>
        <button className="relative flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
          <Bell size={20} className="text-secondary-foreground" />
          <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-card" />
        </button>
      </div>

      {/* Adherence Card */}
      <div
        className="mt-5 flex items-center gap-4 rounded-3xl p-5 text-primary-foreground"
        style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-elevated)" }}
      >
        <AdherenceRing taken={taken} total={medications.length} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-primary-foreground/90">Daily Progress</p>
          <p className="mt-0.5 text-2xl font-bold">
            {taken}/{medications.length}
          </p>
          <p className="text-xs text-primary-foreground/70">medications taken</p>
          <div className="mt-2 flex items-center gap-1.5">
            <Pill size={14} />
            <span className="text-xs">Next: {filtered.find((m) => !m.taken)?.name ?? "All done!"}</span>
          </div>
        </div>
        <img src={heroPill} alt="Medicine reminder mascot" width={72} height={72} className="shrink-0 opacity-80" />
      </div>

      {/* Filters */}
      <div className="mt-6">
        <TimeSlotFilter active={filter} onChange={setFilter} />
      </div>

      {/* Medication List */}
      <div className="mt-4 flex flex-col gap-3">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No medications for this time slot
          </p>
        ) : (
          filtered.map((med, i) => (
            <MedCard key={med.id} med={med} onToggle={toggleTaken} onRemove={removeMedication} index={i} />
          ))
        )}
      </div>

      <CaregiverPanel medications={medications} onRestock={restock} />

      {/* Hardware simulator launcher */}
      <Link
        to="/simulator"
        className="mt-5 flex items-center justify-between rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 to-accent/10 p-4"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Cpu size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">Open hardware simulator</p>
            <p className="text-[11px] text-muted-foreground">
              Live demo · ESP32 + app in sync
            </p>
          </div>
        </div>
        <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
          ● LIVE
        </span>
      </Link>
    </div>
  );
}
