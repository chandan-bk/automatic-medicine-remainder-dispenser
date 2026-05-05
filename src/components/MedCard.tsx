import { motion } from "framer-motion";
import { Check, Clock, Pill } from "lucide-react";
import type { Medication } from "@/lib/med-store";

interface MedCardProps {
  med: Medication;
  onToggle: (id: string) => void;
  index: number;
}

export function MedCard({ med, onToggle, index }: MedCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35 }}
      className={`flex items-center gap-3 rounded-2xl bg-card p-4 transition-all ${
        med.taken ? "opacity-60" : ""
      }`}
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${med.color}`}
      >
        <Pill size={20} className="text-card" />
      </div>

      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold text-foreground ${med.taken ? "line-through" : ""}`}>
          {med.name}
        </p>
        <p className="text-xs text-muted-foreground">{med.dosage} · {med.instructions}</p>
        <div className="mt-1 flex items-center gap-1 text-muted-foreground">
          <Clock size={12} />
          <span className="text-[11px]">{med.time}</span>
        </div>
      </div>

      <button
        onClick={() => onToggle(med.id)}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
          med.taken
            ? "border-success bg-success"
            : "border-border bg-transparent hover:border-primary"
        }`}
      >
        {med.taken && <Check size={16} className="text-success-foreground" />}
      </button>
    </motion.div>
  );
}