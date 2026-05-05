import { motion } from "framer-motion";
import { Sun, CloudSun, Sunset, Moon } from "lucide-react";
import type { TimeSlot } from "@/lib/med-store";

const slots: { key: TimeSlot | "all"; label: string; icon: typeof Sun }[] = [
  { key: "all", label: "All", icon: Sun },
  { key: "morning", label: "AM", icon: Sun },
  { key: "afternoon", label: "Noon", icon: CloudSun },
  { key: "evening", label: "PM", icon: Sunset },
  { key: "night", label: "Night", icon: Moon },
];

interface Props {
  active: TimeSlot | "all";
  onChange: (slot: TimeSlot | "all") => void;
}

export function TimeSlotFilter({ active, onChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
      {slots.map((s) => {
        const Icon = s.icon;
        const isActive = active === s.key;
        return (
          <button
            key={s.key}
            onClick={() => onChange(s.key)}
            className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              isActive ? "text-primary-foreground" : "text-muted-foreground bg-muted"
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="slot-bg"
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <Icon size={14} />
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}