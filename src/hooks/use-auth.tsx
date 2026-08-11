import { useCallback, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { isDemoMode, setDemoMode, DEMO_USER } from "@/lib/demo";

let cachedSession: Session | null = null;
let cachedUser: User | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  supabase.auth.getSession().then(({ data }) => {
    cachedSession = data.session;
    cachedUser = data.session?.user ?? null;
    emit();
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    cachedSession = session;
    cachedUser = session?.user ?? null;
    emit();
  });
}

export function useAuth() {
  const [, force] = useState(0);
  const [loading, setLoading] = useState(!initialized);

  useEffect(() => {
    init();
    const cb = () => {
      setLoading(false);
      force((n) => n + 1);
    };
    listeners.add(cb);
    // If session resolves synchronously after init, sync now.
    if (initialized) {
      supabase.auth.getSession().then(({ data }) => {
        cachedSession = data.session;
        cachedUser = data.session?.user ?? null;
        setLoading(false);
        force((n) => n + 1);
      });
    }
    return () => {
      listeners.delete(cb);
    };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return { user: cachedUser, session: cachedSession, loading, signOut };
}