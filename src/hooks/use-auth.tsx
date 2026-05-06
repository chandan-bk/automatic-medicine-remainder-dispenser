import { useState, useCallback } from "react";

const DEMO_USER = {
  id: "demo-user-001",
  email: "demo@medminder.app",
  user_metadata: { full_name: "Demo User" },
} as any;

export function useAuth() {
  const [user, setUser] = useState<any>(DEMO_USER);
  const loading = false;

  const signOut = useCallback(() => {
    setUser(null);
  }, []);

  const signIn = useCallback(() => {
    setUser(DEMO_USER);
  }, []);

  return { user, session: null, loading, signOut, signIn };
}