import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabase, supabaseConfigured } from "../services/supabase.js";
import { captureLoginSnapshot } from "../services/portfolioService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [loginSnapshot, setLoginSnapshot] = useState(null);
  const capturedUser = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Nie udało się odczytać sesji:", error.message);
      const nextSession = data?.session ?? null;
      setSession(nextSession);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (!nextSession?.user) {
        capturedUser.current = null;
        setLoginSnapshot(null);
      } else if (
        event === "SIGNED_IN" &&
        capturedUser.current !== nextSession.user.id
      ) {
        capturedUser.current = nextSession.user.id;
        window.setTimeout(() => {
          captureLoginSnapshot()
            .then(setLoginSnapshot)
            .catch((snapshotError) =>
              console.error(
                "Nie udało się zapisać podsumowania logowania:",
                snapshotError,
              ),
            );
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configured: supabaseConfigured,
      loginSnapshot,
    }),
    [session, loading, loginSnapshot],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth musi być użyte wewnątrz AuthProvider");
  return context;
}
