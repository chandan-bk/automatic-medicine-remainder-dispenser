import { Check, Clock, Pill, PackageOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Medication } from "@/lib/med-store";
import { useCare } from "@/lib/care-store";
import { useCaregiverAlert } from "@/hooks/use-caregiver-alert";

interface MedCardProps {
  med: Medication;
  onToggle: (id: string) => void;
  onRemove?: (id: string) => void;
  index: number;
}

export function MedCard({ med, onToggle, onRemove, index }: MedCardProps) {
  const { refillThreshold } = useCare();
  const { logAndNotify } = useCaregiverAlert();
  const [confirming, setConfirming] = useState(false);
  const low = med.stock <= refillThreshold;
  const out = med.stock === 0;
  return (
    <div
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
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock size={12} />
            {med.time}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              out
                ? "bg-destructive/15 text-destructive"
                : low
                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "bg-secondary text-secondary-foreground"
            }`}
            title="Tablets remaining"
          >
            <PackageOpen size={10} />
            {med.stock} left
          </span>
          {onRemove && !confirming && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setConfirming(true);
              }}
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-muted-foreground underline-offset-2 hover:text-destructive hover:underline"
              title="Remove medication"
            >
              <Trash2 size={10} />
              Remove
            </button>
          )}
          {onRemove && confirming && (
            <span className="inline-flex items-center gap-1.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(med.id);
                }}
                className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold text-destructive-foreground"
              >
                Confirm remove
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirming(false);
                }}
                className="text-[10px] font-semibold text-muted-foreground underline-offset-2 hover:underline"
              >
                Cancel
              </button>
            </span>
          )}
          {low && !out && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                logAndNotify({
                  kind: "refill",
                  medName: med.name,
                  message: `Low stock for ${med.name} — only ${med.stock} tablets left.`,
                  channels: ["email"],
                });
              }}
              className="text-[10px] font-semibold text-primary underline-offset-2 hover:underline"
            >
              Notify caregiver
            </button>
          )}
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
    </div>
  );
}