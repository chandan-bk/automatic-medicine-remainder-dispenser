import { useSyncExternalStore } from "react";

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
  channels: ("sms" | "email")[];
};

type State = {
  caregiver: Caregiver;
  refillThreshold: number;
  alerts: AlertLog[];
};

const KEY = "medminder.care.v1";

const initial: State = {
  caregiver: { name: "Priya (Daughter)", email: "priya@example.com", phone: "+91 98765 43210" },
  refillThreshold: 6,
  alerts: [],
};

function load(): State {
  if (typeof window === "undefined") return initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    return { ...initial, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    return initial;
  }
}

let state: State = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const persist = () => {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }
};
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  persist();
  emit();
};

export const careStore = {
  getState: () => state,
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  setCaregiver(c: Partial<Caregiver>) {
    set({ caregiver: { ...state.caregiver, ...c } });
  },
  setRefillThreshold(n: number) {
    set({ refillThreshold: Math.max(1, Math.floor(n)) });
  },
  logAlert(a: Omit<AlertLog, "id" | "ts">) {
    const entry: AlertLog = { ...a, id: crypto.randomUUID(), ts: Date.now() };
    set({ alerts: [entry, ...state.alerts].slice(0, 20) });
    return entry;
  },
  clearAlerts() {
    set({ alerts: [] });
  },
};

export function useCare(): State {
  return useSyncExternalStore(careStore.subscribe, careStore.getState, careStore.getState);
}