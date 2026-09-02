import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isDemoMode } from "@/lib/demo";

export type TimeSlot = "morning" | "afternoon" | "evening" | "night";

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  timeSlot: TimeSlot;
  time: string;
  instructions: string;
  taken: boolean;
  compartment: number;
  color: string;
  stock: number;
}

export interface MedHistory {
  date: string;
  taken: number;
  missed: number;
  total: number;
}

const COLORS = ["bg-pill-morning", "bg-pill-afternoon", "bg-pill-evening", "bg-pill-night", "bg-primary", "bg-accent"];
const randomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

function deriveSlot(time: string): TimeSlot {
  // "08:00 AM"
  const m = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return "morning";
  let h = parseInt(m[1], 10);
  const ap = m[3]?.toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  if (h < 12) return "morning";
  if (h < 16) return "afternoon";
  if (h < 20) return "evening";
  return "night";
}

type Row = {
  id: string;
  name: string;
  dosage: string;
  scheduled_time: string;
  instructions: string;
  compartment: number;
  color: string;
  stock: number;
};

type State = {
  loading: boolean;
  userId: string | null;
  medications: Medication[];
  history: MedHistory[];
  takenToday: Set<string>;
};

let state: State = { loading: true, userId: null, medications: [], history: [], takenToday: new Set() };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const setState = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

const DEMO_MEDS_KEY = "tablettime.demo.medications";
const DEMO_TAKEN_KEY = "tablettime.demo.takenToday";

const DEFAULT_DEMO_MEDS: Medication[] = [
  {
    id: "demo-1",
    name: "Amlodipine",
    dosage: "5 mg",
    timeSlot: "morning",
    time: "08:00 AM",
    instructions: "Take after breakfast",
    taken: false,
    compartment: 1,
    color: "bg-pill-morning",
    stock: 8,
  },
  {
    id: "demo-2",
    name: "Metformin",
    dosage: "500 mg",
    timeSlot: "afternoon",
    time: "01:00 PM",
    instructions: "Take with food",
    taken: false,
    compartment: 2,
    color: "bg-pill-afternoon",
    stock: 12,
  },
  {
    id: "demo-3",
    name: "Atorvastatin",
    dosage: "20 mg",
    timeSlot: "evening",
    time: "08:00 PM",
    instructions: "Take before bed",
    taken: false,
    compartment: 3,
    color: "bg-pill-evening",
    stock: 4,
  },
];

function loadDemoMeds(): Medication[] {
  if (typeof window === "undefined") return DEFAULT_DEMO_MEDS;
  try {
    const raw = localStorage.getItem(DEMO_MEDS_KEY);
    return raw ? (JSON.parse(raw) as Medication[]) : DEFAULT_DEMO_MEDS;
  } catch {
    return DEFAULT_DEMO_MEDS;
  }
}

function saveDemoMeds(meds: Medication[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_MEDS_KEY, JSON.stringify(meds));
  } catch {
    /* ignore */
  }
}

function loadDemoTaken(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(DEMO_TAKEN_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function saveDemoTaken(taken: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_TAKEN_KEY, JSON.stringify([...taken]));
  } catch {
    /* ignore */
  }
}

function buildDemoHistory(): MedHistory[] {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const history: MedHistory[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    history.push({ date: days[d.getDay()], taken: i === 0 ? 0 : 2, missed: i === 0 ? 0 : 1, total: 3 });
  }
  return history;
}

function loadDemoAll() {
  const taken = loadDemoTaken();
  const meds = loadDemoMeds().map((m) => ({ ...m, taken: taken.has(m.id) }));
  setState({
    loading: false,
    userId: "demo-user",
    medications: meds,
    history: buildDemoHistory(),
    takenToday: taken,
  });
}

function updateDemoMed(id: string, patch: Partial<Medication>) {
  const meds = state.medications.map((m) => (m.id === id ? { ...m, ...patch } : m));
  saveDemoMeds(meds);
  setState({ medications: meds });
}


function toMedication(r: Row, takenToday: Set<string>): Medication {
  return {
    id: r.id,
    name: r.name,
    dosage: r.dosage,
    time: r.scheduled_time,
    timeSlot: deriveSlot(r.scheduled_time),
    instructions: r.instructions ?? "",
    compartment: r.compartment,
    color: r.color || randomColor(),
    stock: r.stock,
    taken: takenToday.has(r.id),
  };
}

function startOfTodayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

async function loadAll(userId: string) {
  setState({ loading: true });
  const [{ data: meds }, { data: logs }] = await Promise.all([
    supabase.from("medications").select("*").eq("user_id", userId).eq("active", true).order("created_at"),
    supabase.from("dose_logs").select("medication_id,status,created_at").eq("user_id", userId).gte("created_at", startOfTodayISO()),
  ]);
  const taken = new Set<string>();
  (logs ?? []).forEach((l) => {
    if (l.status === "taken" && l.medication_id) taken.add(l.medication_id);
  });
  const rows = (meds ?? []) as Row[];

  // Build 7-day history
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);
  const { data: weekLogs } = await supabase
    .from("dose_logs")
    .select("status,created_at")
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const history: MedHistory[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const dayLogs = (weekLogs ?? []).filter((l) => {
      const t = new Date(l.created_at).getTime();
      return t >= d.getTime() && t < next.getTime();
    });
    const tk = dayLogs.filter((l) => l.status === "taken").length;
    const ms = dayLogs.filter((l) => l.status === "missed").length;
    history.push({ date: days[d.getDay()], taken: tk, missed: ms, total: rows.length });
  }

  setState({
    loading: false,
    userId,
    medications: rows.map((r) => toMedication(r, taken)),
    history,
    takenToday: taken,
  });
}

let authWired = false;
function wireAuth() {
  if (authWired || typeof window === "undefined") return;
  authWired = true;
  if (isDemoMode()) {
    loadDemoAll();
    return;
  }
  supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user?.id ?? null;
    if (uid) loadAll(uid);
    else setState({ loading: false, userId: null, medications: [], history: [], takenToday: new Set() });
  });
  supabase.auth.onAuthStateChange((_e, session) => {
    const uid = session?.user?.id ?? null;
    if (uid && uid !== state.userId) loadAll(uid);
    if (!uid) setState({ loading: false, userId: null, medications: [], history: [], takenToday: new Set() });
  });
}

export function useMedications() {
  useEffect(() => {
    wireAuth();
  }, []);
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );

  const toggleTaken = async (id: string) => {
    const uid = state.userId;
    if (!uid) return;
    const med = state.medications.find((m) => m.id === id);
    if (!med) return;
    const willTake = !med.taken;
    // optimistic
    const next = new Set(state.takenToday);
    if (willTake) next.add(id);
    else next.delete(id);
    setState({
      takenToday: next,
      medications: state.medications.map((m) =>
        m.id === id ? { ...m, taken: willTake, stock: Math.max(0, m.stock + (willTake ? -1 : 1)) } : m,
      ),
    });
    if (isDemoMode()) {
      saveDemoTaken(next);
      saveDemoMeds(state.medications);
      return;
    }
    if (willTake) {
      await supabase.from("dose_logs").insert({
        user_id: uid,
        medication_id: id,
        status: "taken",
        source: "app",
        taken_at: new Date().toISOString(),
      });
      await supabase.from("medications").update({ stock: Math.max(0, med.stock - 1) }).eq("id", id);
    } else {
      // remove today's taken log
      await supabase
        .from("dose_logs")
        .delete()
        .eq("user_id", uid)
        .eq("medication_id", id)
        .eq("status", "taken")
        .gte("created_at", startOfTodayISO());
      await supabase.from("medications").update({ stock: med.stock + 1 }).eq("id", id);
    }
  };

  const addMedication = async (med: Omit<Medication, "id" | "taken" | "color">) => {
    const uid = state.userId;
    if (!uid) return;
    const color = randomColor();
    if (isDemoMode()) {
      const newMed: Medication = {
        ...med,
        id: crypto.randomUUID(),
        taken: false,
        color,
      };
      const meds = [...state.medications, newMed];
      saveDemoMeds(meds);
      setState({ medications: meds });
      return;
    }
    const { data, error } = await supabase
      .from("medications")
      .insert({
        user_id: uid,
        name: med.name,
        dosage: med.dosage,
        scheduled_time: med.time,
        instructions: med.instructions,
        compartment: med.compartment,
        stock: med.stock,
        color,
      })
      .select()
      .single();
    if (error || !data) return;
    const newMed = toMedication(data as Row, state.takenToday);
    setState({ medications: [...state.medications, newMed] });
  };

  const removeMedication = async (id: string) => {
    const meds = state.medications.filter((m) => m.id !== id);
    if (isDemoMode()) {
      saveDemoMeds(meds);
      setState({ medications: meds });
      return;
    }
    setState({ medications: meds });
    await supabase.from("medications").update({ active: false }).eq("id", id);
  };

  const restock = async (id: string, qty: number) => {
    const med = state.medications.find((m) => m.id === id);
    if (!med) return;
    const newStock = med.stock + Math.max(0, qty);
    setState({
      medications: state.medications.map((m) => (m.id === id ? { ...m, stock: newStock } : m)),
    });
    if (isDemoMode()) {
      saveDemoMeds(state.medications);
      return;
    }
    await supabase.from("medications").update({ stock: newStock }).eq("id", id);
  };

  return {
    medications: state.medications,
    history: state.history,
    loading: state.loading,
    toggleTaken,
    addMedication,
    removeMedication,
    restock,
  };
}
