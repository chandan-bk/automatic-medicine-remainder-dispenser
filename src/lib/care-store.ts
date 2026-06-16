import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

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

const ALERTS_KEY = "medminder.alerts.v1";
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

let state: State = {
  loading: true,
  userId: null,
  caregiverId: null,
  caregiver: defaultCaregiver,
  refillThreshold: 6,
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
    setState({ refillThreshold: Math.max(1, Math.floor(n)) });
  },
  logAlert(a: Omit<AlertLog, "id" | "ts">) {
    const entry: AlertLog = { ...a, id: crypto.randomUUID(), ts: Date.now() };
    const next = [entry, ...state.alerts].slice(0, 20);
    setState({ alerts: next });
    saveAlerts(next);
    // Best-effort: send email via edge function if available (caregiver has email)
    if (state.caregiver.email && a.kind === "missed") {
      // Fire-and-forget; transactional email setup wires this endpoint.
      fetch("/lovable/email/transactional/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: "caregiver_alert",
          to: state.caregiver.email,
          data: { caregiverName: state.caregiver.name, medName: a.medName, message: a.message },
        }),
      }).catch(() => {});
    }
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
