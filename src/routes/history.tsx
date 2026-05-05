import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { TrendingUp, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { useMedications } from "@/lib/med-store";

export const Route = createFileRoute("/history")({
  component: HistoryPage,
});

function HistoryPage() {
  const { history } = useMedications();
  const totalTaken = history.reduce((a, h) => a + h.taken, 0);
  const totalAll = history.reduce((a, h) => a + h.total, 0);
  const adherence = totalAll > 0 ? Math.round((totalTaken / totalAll) * 100) : 0;
  const maxVal = Math.max(...history.map((h) => h.total));

  return (
    <div className="px-5 pb-24 pt-6">
      <h1 className="text-lg font-bold text-foreground">Adherence History</h1>
      <p className="text-xs text-muted-foreground">Your weekly medication tracking</p>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[
          { label: "Adherence", value: `${adherence}%`, icon: TrendingUp, color: "text-primary" },
          { label: "Taken", value: totalTaken.toString(), icon: CheckCircle2, color: "text-success" },
          { label: "Missed", value: (totalAll - totalTaken).toString(), icon: XCircle, color: "text-destructive" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex flex-col items-center rounded-2xl bg-card p-4"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <stat.icon size={20} className={stat.color} />
            <span className="mt-1 text-xl font-bold text-foreground">{stat.value}</span>
            <span className="text-[10px] text-muted-foreground">{stat.label}</span>
          </motion.div>
        ))}
      </div>

      {/* Chart */}
      <div className="mt-6 rounded-2xl bg-card p-5" style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">This Week</span>
        </div>
        <div className="mt-4 flex items-end justify-between gap-2" style={{ height: 140 }}>
          {history.map((day, i) => {
            const h = maxVal > 0 ? (day.taken / maxVal) * 100 : 0;
            const missedH = maxVal > 0 ? (day.missed / maxVal) * 100 : 0;
            return (
              <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-col items-center gap-0.5" style={{ height: 110 }}>
                  <div className="flex w-full flex-1 flex-col items-center justify-end gap-0.5">
                    {missedH > 0 && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${missedH}%` }}
                        transition={{ delay: i * 0.08, duration: 0.4 }}
                        className="w-full max-w-[28px] rounded-t-md bg-destructive/30"
                      />
                    )}
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ delay: i * 0.08, duration: 0.5 }}
                      className="w-full max-w-[28px] rounded-t-lg bg-primary"
                    />
                  </div>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground">{day.date}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
            <span className="text-[10px] text-muted-foreground">Taken</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-sm bg-destructive/30" />
            <span className="text-[10px] text-muted-foreground">Missed</span>
          </div>
        </div>
      </div>

      {/* Daily breakdown */}
      <div className="mt-5 flex flex-col gap-2">
        {history.map((day, i) => (
          <motion.div
            key={day.date}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.05 }}
            className="flex items-center justify-between rounded-xl bg-card px-4 py-3"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <span className="text-sm font-medium text-foreground">{day.date}</span>
            <div className="flex items-center gap-3">
              <span className="text-xs text-primary font-semibold">{day.taken} taken</span>
              {day.missed > 0 && (
                <span className="text-xs text-destructive">{day.missed} missed</span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}