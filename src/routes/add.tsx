import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Pill, Clock, FileText, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMedications } from "@/lib/med-store";
import type { TimeSlot } from "@/lib/med-store";

export const Route = createFileRoute("/add")({
  component: AddMedication,
});

function AddMedication() {
  const navigate = useNavigate();
  const { addMedication } = useMedications();

  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("morning");
  const [time, setTime] = useState("08:00");
  const [instructions, setInstructions] = useState("");
  const [compartment, setCompartment] = useState(1);

  const timeSlots: { key: TimeSlot; label: string }[] = [
    { key: "morning", label: "🌅 Morning" },
    { key: "afternoon", label: "☀️ Afternoon" },
    { key: "evening", label: "🌇 Evening" },
    { key: "night", label: "🌙 Night" },
  ];

  const handleSubmit = () => {
    if (!name || !dosage) return;
    const formattedTime = new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    addMedication({ name, dosage, timeSlot, time: formattedTime, instructions, compartment });
    navigate({ to: "/" });
  };

  return (
    <div className="px-5 pb-24 pt-6">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate({ to: "/" })} className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
          <ArrowLeft size={18} className="text-secondary-foreground" />
        </button>
        <h1 className="text-lg font-bold text-foreground">Add Medication</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col gap-4">
        {/* Name */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Pill size={14} /> Medicine Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Metformin"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        {/* Dosage */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Hash size={14} /> Dosage
          </label>
          <input
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="e.g. 500mg"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        {/* Time Slot */}
        <div>
          <label className="mb-1.5 text-xs font-medium text-muted-foreground">Time of Day</label>
          <div className="grid grid-cols-2 gap-2">
            {timeSlots.map((s) => (
              <button
                key={s.key}
                onClick={() => setTimeSlot(s.key)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                  timeSlot === s.key
                    ? "border-primary bg-secondary text-primary"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Time */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Clock size={14} /> Exact Time
          </label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        {/* Instructions */}
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <FileText size={14} /> Instructions
          </label>
          <input
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g. Take with food"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>

        {/* Compartment */}
        <div>
          <label className="mb-1.5 text-xs font-medium text-muted-foreground">Dispenser Compartment</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                onClick={() => setCompartment(n)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-semibold transition-all ${
                  compartment === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleSubmit} className="mt-2 h-12 rounded-xl text-sm font-semibold">
          Add Medication
        </Button>
      </motion.div>
    </div>
  );
}