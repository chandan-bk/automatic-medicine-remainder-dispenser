import { useState } from "react";
import { Heart, Mail, Phone, ShieldCheck, AlertTriangle, PackagePlus, Trash2 } from "lucide-react";
import { careStore, useCare } from "@/lib/care-store";
import { useCaregiverAlert } from "@/hooks/use-caregiver-alert";
import type { Medication } from "@/lib/med-store";

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function CaregiverPanel({
  medications,
  onRestock,
}: {
  medications: Medication[];
  onRestock: (id: string, qty: number) => void;
}) {
  const { caregiver, refillThreshold, alerts } = useCare();
  const { logAndNotify } = useCaregiverAlert();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(caregiver);
  const [threshold, setThreshold] = useState(refillThreshold);

  const low = medications.filter((m) => m.stock <= refillThreshold);

  return (
    <div className="mt-6 space-y-4">
      {/* Caregiver card */}
      <div
        className="rounded-2xl bg-card p-4"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Heart size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Caregiver</p>
              <p className="text-[11px] text-muted-foreground">Alerts on missed doses & low stock</p>
            </div>
          </div>
          <button
            onClick={() => setEditing((v) => !v)}
            className="text-[11px] font-semibold text-primary"
          >
            {editing ? "Done" : "Edit"}
          </button>
        </div>

        {editing ? (
          <div className="mt-3 space-y-2">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Name"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone (for SMS)"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="flex items-center gap-2 pt-1">
              <label className="text-[11px] text-muted-foreground">Refill alert at</label>
              <input
                type="number"
                min={1}
                max={60}
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value || "1", 10))}
                className="w-16 rounded-lg border border-border bg-background px-2 py-1 text-sm"
              />
              <span className="text-[11px] text-muted-foreground">tablets</span>
              <button
                onClick={() => {
                  careStore.setCaregiver(form);
                  careStore.setRefillThreshold(threshold);
                  setEditing(false);
                }}
                className="ml-auto rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-1 text-xs text-muted-foreground">
            <p className="text-sm font-medium text-foreground">{caregiver.name}</p>
            <p className="flex items-center gap-1.5"><Phone size={11} /> {caregiver.phone}</p>
            <p className="flex items-center gap-1.5"><Mail size={11} /> {caregiver.email}</p>
            <p className="flex items-center gap-1.5 pt-1 text-[11px]">
              <ShieldCheck size={11} className="text-success" />
              Refill alerts at ≤ {refillThreshold} tablets · demo mode
            </p>
          </div>
        )}
      </div>

      {/* Low-stock list */}
      {low.length > 0 && (
        <div
          className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400" />
            <p className="text-sm font-bold text-foreground">Low stock — refill soon</p>
          </div>
          <div className="space-y-2">
            {low.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl bg-card px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">{m.name}</p>
                  <p className="text-[11px] text-muted-foreground">{m.stock} tablets left</p>
                </div>
                <button
                  onClick={() => {
                    onRestock(m.id, 30);
                    careStore.logAlert({
                      kind: "refill",
                      medName: m.name,
                      message: `Refilled ${m.name} (+30 tablets).`,
                      channels: ["notification"],
                    });
                  }}
                  className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-primary-foreground"
                >
                  <PackagePlus size={12} />
                  Refill +30
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alert log */}
      <div
        className="rounded-2xl bg-card p-4"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-bold text-foreground">Alert log</p>
          {alerts.length > 0 && (
            <button
              onClick={() => careStore.clearAlerts()}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive"
            >
              <Trash2 size={11} />
              Clear
            </button>
          )}
        </div>
        {alerts.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-muted-foreground">
            No alerts yet. Trigger the Test Alarm to simulate a missed-dose notification.
          </p>
        ) : (
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li key={a.id} className="rounded-xl bg-muted/40 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-wide ${a.kind === "missed" ? "text-destructive" : "text-amber-600 dark:text-amber-400"}`}>
                    {a.kind === "missed" ? "Missed dose" : "Refill"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{timeAgo(a.ts)}</span>
                </div>
                <p className="mt-0.5 text-xs text-foreground">{a.message}</p>
                {((a.channels || []) as string[]).length > 0 && (
                  <div className="mt-1 flex gap-1">
                    {(a.channels || []).map((c) => (
                      <span key={c} className="rounded bg-success/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-success">
                        {c === "notification" ? "Notification sent" : `${c} sent`}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}