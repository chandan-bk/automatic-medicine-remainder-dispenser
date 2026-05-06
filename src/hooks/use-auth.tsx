import { useState, useCallback, useSyncExternalStore } from "react";

const DEMO_USER = {
  id: "demo-user-001",
  email: "demo@medminder.app",
  user_metadata: { full_name: "Demo User" },
} as any;

// Shared state across all useAuth consumers
let currentUser: any = DEMO_USER;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function getSnapshot() {
  return currentUser;
}

function getServerSnapshot() {
  return DEMO_USER;
}

export function useAuth() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const loading = false;

  const signOut = useCallback(() => {
    currentUser = null;
    listeners.forEach((l) => l());
  }, []);

  const signIn = useCallback(() => {
    currentUser = DEMO_USER;
    listeners.forEach((l) => l());
  }, []);

  return { user, session: null, loading, signOut, signIn };
}