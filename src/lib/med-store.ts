import { useState, useCallback } from "react";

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
}

export interface MedHistory {
  date: string;
  taken: number;
  missed: number;
  total: number;
}

const COLORS = [
  "bg-pill-morning",
  "bg-pill-afternoon",
  "bg-pill-evening",
  "bg-pill-night",
  "bg-primary",
  "bg-accent",
];

function randomColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

const initialMeds: Medication[] = [
  {
    id: "1",
    name: "Metformin",
    dosage: "500mg",
    timeSlot: "morning",
    time: "08:00 AM",
    instructions: "Take with breakfast",
    taken: false,
    compartment: 1,
    color: "bg-pill-morning",
  },
  {
    id: "2",
    name: "Amlodipine",
    dosage: "5mg",
    timeSlot: "morning",
    time: "08:00 AM",
    instructions: "Take on empty stomach",
    taken: true,
    compartment: 2,
    color: "bg-pill-afternoon",
  },
  {
    id: "3",
    name: "Atorvastatin",
    dosage: "10mg",
    timeSlot: "evening",
    time: "08:00 PM",
    instructions: "Take after dinner",
    taken: false,
    compartment: 3,
    color: "bg-pill-evening",
  },
  {
    id: "4",
    name: "Omeprazole",
    dosage: "20mg",
    timeSlot: "afternoon",
    time: "01:00 PM",
    instructions: "30 min before lunch",
    taken: false,
    compartment: 4,
    color: "bg-pill-night",
  },
];

const initialHistory: MedHistory[] = [
  { date: "Mon", taken: 4, missed: 0, total: 4 },
  { date: "Tue", taken: 3, missed: 1, total: 4 },
  { date: "Wed", taken: 4, missed: 0, total: 4 },
  { date: "Thu", taken: 2, missed: 2, total: 4 },
  { date: "Fri", taken: 4, missed: 0, total: 4 },
  { date: "Sat", taken: 3, missed: 1, total: 4 },
  { date: "Sun", taken: 4, missed: 0, total: 4 },
];

export function useMedications() {
  const [medications, setMedications] = useState<Medication[]>(initialMeds);
  const [history] = useState<MedHistory[]>(initialHistory);

  const toggleTaken = useCallback((id: string) => {
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? { ...m, taken: !m.taken } : m))
    );
  }, []);

  const addMedication = useCallback(
    (med: Omit<Medication, "id" | "taken" | "color">) => {
      setMedications((prev) => [
        ...prev,
        { ...med, id: Date.now().toString(), taken: false, color: randomColor() },
      ]);
    },
    []
  );

  const removeMedication = useCallback((id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  }, []);

  return { medications, history, toggleTaken, addMedication, removeMedication };
}