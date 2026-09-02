import { useSyncExternalStore } from "react";

export type DispenserMed = {
  id: string;
  name: string;
  dosage: string;
  time: string;
  instructions: string;
  compartment: 1 | 2 | 3 | 4;
  taken: boolean;
  color: string;
};

export type HardwareEvent = {
  id: number;
  ts: number;
  kind: "info" | "ok" | "warn" | "err";
  msg: string;
};

export type DispenserState = {
  meds: DispenserMed[];
  wifi: boolean;
  battery: number; // 0..100
  motorAngle: number; // 0..360 (servo / stepper disc angle)
  activeCompartment: 0 | 1 | 2 | 3 | 4; // 0 = none
  buzzer: boolean;
  led: { 1: boolean; 2: boolean; 3: boolean; 4: boolean };
  lcd: { line1: string; line2: string };
  lastSync: number;
  events: HardwareEvent[];
  pendingMedId: string | null; // dose currently waiting on user
};

const COLORS = ["bg-pill-morning", "bg-pill-afternoon", "bg-pill-evening", "bg-pill-night"];

const initialMeds: DispenserMed[] = [
  { id: "1", name: "Metformin", dosage: "500mg", time: "08:00 AM", instructions: "Take with breakfast", compartment: 1, taken: false, color: COLORS[0] },
  { id: "2", name: "Amlodipine", dosage: "5mg", time: "08:00 AM", instructions: "Empty stomach", compartment: 2, taken: true, color: COLORS[1] },
  { id: "3", name: "Omeprazole", dosage: "20mg", time: "01:00 PM", instructions: "30 min before lunch", compartment: 3, taken: false, color: COLORS[2] },
  { id: "4", name: "Atorvastatin", dosage: "10mg", time: "08:00 PM", instructions: "After dinner", compartment: 4, taken: false, color: COLORS[3] },
];

let evtId = 1;
let state: DispenserState = {
  meds: initialMeds,
  wifi: true,
  battery: 87,
  motorAngle: 0,
  activeCompartment: 0,
  buzzer: false,
  led: { 1: false, 2: false, 3: false, 4: false },
  lcd: { line1: "TabletTime Ready", line2: "Wi-Fi: connected" },
  lastSync: Date.now(),
  events: [
    { id: evtId++, ts: Date.now(), kind: "ok", msg: "Boot OK · ESP32 online" },
    { id: evtId++, ts: Date.now(), kind: "ok", msg: "Wi-Fi connected · 192.168.1.42" },
    { id: evtId++, ts: Date.now(), kind: "info", msg: "Paired with phone app" },
  ],
  pendingMedId: null,
};

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const emit = () => listeners.forEach((l) => l());
const setState = (patch: Partial<DispenserState>) => {
  state = { ...state, ...patch };
  emit();
};

function log(kind: HardwareEvent["kind"], msg: string) {
  const e: HardwareEvent = { id: evtId++, ts: Date.now(), kind, msg };
  state = { ...state, events: [e, ...state.events].slice(0, 30) };
  emit();
}

// Single beep using Web Audio
function beep(duration = 150, freq = 880, volume = 0.4) {
  try {
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
    setTimeout(() => ctx.close(), duration + 100);
  } catch {
    /* ignore */
  }
}

function loudAlarm(loops = 6) {
  for (let i = 0; i < loops; i++) {
    setTimeout(() => beep(220, i % 2 === 0 ? 1100 : 700, 0.55), i * 320);
  }
}

// Public actions ------------------------------------------------------------

export const dispenser = {
  getState: () => state,
  subscribe,

  toggleWifi() {
    const wifi = !state.wifi;
    setState({ wifi });
    log(wifi ? "ok" : "warn", wifi ? "Wi-Fi reconnected" : "Wi-Fi disconnected");
    setState({ lcd: { line1: "TabletTime", line2: wifi ? "Wi-Fi: connected" : "Wi-Fi: OFFLINE" } });
  },

  // Simulate the hardware rotating the disc to compartment, lighting LED,
  // beeping, updating LCD, and notifying the phone.
  async dispense(medId: string) {
    const med = state.meds.find((m) => m.id === medId);
    if (!med || med.taken) return;
    if (state.pendingMedId) {
      log("warn", "Dispenser busy — finish previous dose first");
      return;
    }
    log("info", `→ Rotating to compartment ${med.compartment}`);
    setState({
      lcd: { line1: `Dispensing #${med.compartment}`, line2: med.name },
      pendingMedId: med.id,
    });

    // Animate servo rotation
    const target = (med.compartment - 1) * 90;
    const start = state.motorAngle;
    const steps = 30;
    const duration = 900;
    for (let i = 1; i <= steps; i++) {
      await new Promise((r) => setTimeout(r, duration / steps));
      const angle = start + ((target - start) * i) / steps;
      setState({ motorAngle: angle, activeCompartment: med.compartment });
    }

    // Light LED + buzzer
    setState({
      led: { ...state.led, [med.compartment]: true },
      buzzer: true,
    });
    beep(180, 1320, 0.5);
    setTimeout(() => beep(180, 1760, 0.5), 220);
    log("ok", `Compartment ${med.compartment} dispensed · awaiting confirm`);
    setTimeout(() => setState({ buzzer: false }), 800);
    setState({ lcd: { line1: `Take ${med.name}`, line2: `Press button when done` } });
  },

  // Simulates the physical button press on the hardware
  pressButton() {
    const pendingId = state.pendingMedId;
    if (!pendingId) {
      log("info", "Button pressed (no active dose)");
      beep(80, 660, 0.3);
      return;
    }
    const med = state.meds.find((m) => m.id === pendingId);
    if (!med) return;
    beep(120, 1500, 0.4);
    setState({
      meds: state.meds.map((m) => (m.id === pendingId ? { ...m, taken: true } : m)),
      led: { ...state.led, [med.compartment]: false },
      activeCompartment: 0,
      pendingMedId: null,
      lastSync: Date.now(),
      lcd: { line1: "Dose confirmed ✓", line2: `${med.name} · taken` },
    });
    log("ok", `✓ ${med.name} confirmed taken · synced to cloud`);
    setTimeout(() => {
      if (!state.pendingMedId)
        setState({ lcd: { line1: "TabletTime Ready", line2: "Wi-Fi: connected" } });
    }, 2500);
  },

  // Phone-side confirm (same effect, different log)
  markTakenFromPhone(medId: string) {
    const med = state.meds.find((m) => m.id === medId);
    if (!med) return;
    setState({
      meds: state.meds.map((m) => (m.id === medId ? { ...m, taken: true } : m)),
      led: { ...state.led, [med.compartment]: false },
      activeCompartment: state.pendingMedId === medId ? 0 : state.activeCompartment,
      pendingMedId: state.pendingMedId === medId ? null : state.pendingMedId,
      lastSync: Date.now(),
      lcd: { line1: "Confirmed via app", line2: `${med.name} · taken` },
    });
    log("ok", `✓ ${med.name} marked taken from phone`);
  },

  // Missed-dose escalation
  triggerMissed(medId?: string) {
    const med = medId
      ? state.meds.find((m) => m.id === medId)
      : state.meds.find((m) => !m.taken);
    if (!med) return;
    log("err", `⚠ MISSED DOSE · ${med.name} (compartment ${med.compartment})`);
    setState({
      buzzer: true,
      led: { ...state.led, [med.compartment]: true },
      lcd: { line1: "⚠ MISSED DOSE", line2: `${med.name} · ALARM` },
      activeCompartment: med.compartment,
      pendingMedId: med.id,
    });
    loudAlarm(8);
    setTimeout(() => setState({ buzzer: false }), 2600);
  },

  reset() {
    setState({
      meds: initialMeds,
      motorAngle: 0,
      activeCompartment: 0,
      buzzer: false,
      led: { 1: false, 2: false, 3: false, 4: false },
      lcd: { line1: "TabletTime Ready", line2: "Wi-Fi: connected" },
      pendingMedId: null,
    });
    log("info", "System reset");
  },
};

export function useDispenser(): DispenserState {
  return useSyncExternalStore(subscribe, dispenser.getState, dispenser.getState);
}