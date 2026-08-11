const DEMO_KEY = "medminder.demo";

export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(DEMO_KEY) === "1";
}

export function setDemoMode(value: boolean) {
  if (typeof window === "undefined") return;
  if (value) localStorage.setItem(DEMO_KEY, "1");
  else localStorage.removeItem(DEMO_KEY);
}

export const DEMO_USER = {
  id: "demo-user",
  email: "demo@medminder.app",
  user_metadata: { full_name: "Demo User" },
};
