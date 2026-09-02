import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isDemoMode } from "@/lib/demo";

export type Caregiver = {
  name: string;
  email: string;
  phone: string;
};

export type AlertLog = {
  id: string;
  ts: number;
  kind: "missed" | "refill";
  medName: string;
  message: string;
  channels: string[];
};

type State = {
  loading: boolean;
  userId: string | null;
  caregiverId: string | null;
  caregiver: Caregiver;
  refillThreshold: number;
  alerts: AlertLog[];
};

const ALERTS_KEY = "tablettime.alerts.v1";
const DEMO_CAREGIVER_KEY = "tablettime.demo.caregiver";
const DEMO_THRESHOLD_KEY = "tablettime.demo.threshold";
const defaultCaregiver: Caregiver = { name: "", email: "", phone: "" };

function loadAlerts(): AlertLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ALERTS_KEY);
    return raw ? (JSON.parse(raw) as AlertLog[]) : [];
  } catch {
    return [];
  }
}
function saveAlerts(alerts: AlertLog[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    /* ignore */
  }
}

function loadDemoCaregiver(): Caregiver {
  if (typeof window === "undefined") return defaultCaregiver;
  try {
    const raw = localStorage.getItem(DEMO_CAREGIVER_KEY);
    return raw ? (JSON.parse(raw) as Caregiver) : defaultCaregiver;
  } catch {
    return defaultCaregiver;
  }
}
function saveDemoCaregiver(c: Caregiver) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_CAREGIVER_KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}
function loadDemoThreshold(): number {
  if (typeof window === "undefined") return 6;
  try {
    const raw = localStorage.getItem(DEMO_THRESHOLD_KEY);
    return raw ? Math.max(1, parseInt(raw, 10)) : 6;
  } catch {
    return 6;
  }
}
function saveDemoThreshold(n: number) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_THRESHOLD_KEY, String(n));
  } catch {
    /* ignore */
  }
}

let state: State = {
  loading: true,
  userId: null,
  caregiverId: null,
  caregiver: isDemoMode() ? loadDemoCaregiver() : defaultCaregiver,
  refillThreshold: isDemoMode() ? loadDemoThreshold() : 6,
  alerts: loadAlerts(),
};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const setState = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

async function loadFromCloud(userId: string) {
  setState({ loading: true });
  const { data } = await supabase
    .from("caregivers")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (data) {
    setState({
      loading: false,
      userId,
      caregiverId: data.id,
      caregiver: { name: data.name ?? "", email: data.email ?? "", phone: data.phone ?? "" },
      refillThreshold: 6,
    });
  } else {
    setState({ loading: false, userId, caregiverId: null, caregiver: defaultCaregiver });
  }
}

let authWired = false;
function wireAuth() {
  if (authWired || typeof window === "undefined") return;
  authWired = true;
  if (isDemoMode()) {
    setState({
      loading: false,
      userId: "demo-user",
      caregiverId: null,
      caregiver: loadDemoCaregiver(),
      refillThreshold: loadDemoThreshold(),
    });
    return;
  }
  supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user?.id ?? null;
    if (uid) loadFromCloud(uid);
    else setState({ loading: false, userId: null });
  });
  supabase.auth.onAuthStateChange((_e, session) => {
    const uid = session?.user?.id ?? null;
    if (uid && uid !== state.userId) loadFromCloud(uid);
    if (!uid) setState({ loading: false, userId: null, caregiverId: null, caregiver: defaultCaregiver });
  });
}

export const careStore = {
  getState: () => state,
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async setCaregiver(c: Partial<Caregiver>) {
    const merged = { ...state.caregiver, ...c };
    setState({ caregiver: merged });
    if (isDemoMode()) {
      saveDemoCaregiver(merged);
      return;
    }
    const uid = state.userId;
    if (!uid) return;
    if (state.caregiverId) {
      await supabase
        .from("caregivers")
        .update({ name: merged.name, email: merged.email, phone: merged.phone })
        .eq("id", state.caregiverId);
    } else {
      const { data } = await supabase
        .from("caregivers")
        .insert({ user_id: uid, name: merged.name, email: merged.email, phone: merged.phone })
        .select()
        .single();
      if (data) setState({ caregiverId: data.id });
    }
  },
  setRefillThreshold(n: number) {
    const threshold = Math.max(1, Math.floor(n));
    setState({ refillThreshold: threshold });
    if (isDemoMode()) saveDemoThreshold(threshold);
  },
  logAlert(a: Omit<AlertLog, "id" | "ts">) {
    const entry: AlertLog = { ...a, id: crypto.randomUUID(), ts: Date.now() };
    const next = [entry, ...state.alerts].slice(0, 20);
    setState({ alerts: next });
    saveAlerts(next);
    return entry;
  },
  clearAlerts() {
    setState({ alerts: [] });
    saveAlerts([]);
  },
};

export function useCare(): State {
  useEffect(() => {
    wireAuth();
  }, []);
  return useSyncExternalStore(careStore.subscribe, careStore.getState, careStore.getState);
}
