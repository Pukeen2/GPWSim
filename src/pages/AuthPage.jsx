import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { supabase, supabaseConfigured } from "../services/supabase.js";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (!supabaseConfigured) {
      setMessage(
        "Dodaj URL Supabase i klucz anon do pliku .env.local, aby włączyć konta.",
      );
      return;
    }

    setBusy(true);
    const result = isRegister
      ? await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username },
            emailRedirectTo: new URL(
              import.meta.env.BASE_URL,
              window.location.origin,
            ).toString(),
          },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);

    if (result.error) {
      setMessage(result.error.message);
      return;
    }
    if (isRegister && !result.data.session) {
      setMessage(
        "Konto utworzone. Potwierdź adres e-mail, a potem zaloguj się.",
      );
      return;
    }
    navigate(location.state?.from || "/dashboard", { replace: true });
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/dashboard">
          <Activity size={19} /> Crypto Simulator
        </Link>
        <p className="auth-eyebrow">SYMULATOR INWESTYCYJNY</p>
        <h1>{isRegister ? "Utwórz konto" : "Zaloguj się"}</h1>
        <p className="auth-copy">
          {isRegister
            ? "Załóż konto, by zachować swój portfel i historię."
            : "Zaloguj się, aby otworzyć swój portfel symulacyjny."}
        </p>
        {!supabaseConfigured && (
          <p className="auth-notice">
            Logowanie nie jest skonfigurowane. Podgląd demonstracyjny pozostaje
            dostępny.
          </p>
        )}
        <form onSubmit={submit}>
          {isRegister && (
            <label>
              Nick w rankingu
              <input
                autoComplete="nickname"
                minLength={2}
                maxLength={24}
                required
                value={username}
                onChange={(event) => setUsername(event.target.value.trim())}
              />
            </label>
          )}
          <label>
            E-mail
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Hasło
            <input
              autoComplete={isRegister ? "new-password" : "current-password"}
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}
          <button className="auth-submit" disabled={busy} type="submit">
            {busy
              ? "Proszę czekać…"
              : isRegister
                ? "Utwórz konto"
                : "Zaloguj się"}
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? "Masz już konto?" : "Nie masz jeszcze konta?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Zaloguj się" : "Zarejestruj się"}
          </Link>
        </p>
      </section>
      <p className="auth-disclaimer">
        Edukacyjna symulacja · Wirtualne środki · Bez prawdziwych transakcji
      </p>
    </main>
  );
}
