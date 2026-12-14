import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { getProfile, updateProfile } from "../services/profileService.js";
import { Btn, Heading, Section } from "../components/ui.jsx";

export function Profile({ notify }) {
  const { user, configured } = useAuth();
  const [username, setUsername] = useState(user?.user_metadata?.username || "");
  const [showInLeaderboard, setShowInLeaderboard] = useState(true);
  const [loading, setLoading] = useState(configured);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!configured || !user) return undefined;
    let active = true;
    getProfile(user.id)
      .then((profile) => {
        if (!active) return;
        setUsername(profile.username);
        setShowInLeaderboard(profile.show_in_leaderboard);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [configured, user]);

  async function save() {
    if (!configured || !user) return;
    const cleanUsername = username.trim();
    if (cleanUsername.length < 2 || cleanUsername.length > 24) {
      notify("Nick musi mieć od 2 do 24 znaków.");
      return;
    }
    setSaving(true);
    try {
      const profile = await updateProfile(user.id, {
        username: cleanUsername,
        showInLeaderboard,
      });
      setUsername(profile.username);
      setShowInLeaderboard(profile.show_in_leaderboard);
      setError("");
      notify("Zapisano ustawienia profilu.");
    } catch (requestError) {
      notify(requestError.message || "Nie udało się zapisać profilu.");
    } finally {
      setSaving(false);
    }
  }

  const visibleUsername = username || "Konto demonstracyjne";

  return (
    <>
      <Heading
        over="USTAWIENIA KONTA"
        title="Mój profil"
        desc="Zarządzaj nickiem widocznym w symulatorze."
      />
      <div className="profilegrid">
        <Section title="Dane profilu">
          <div className="profileuser">
            <div className="avatar">
              {visibleUsername.slice(0, 2).toUpperCase()}
            </div>
            <b>{visibleUsername}</b>
            <small>
              {configured ? "Uczestnik symulacji" : "Konto niepodłączone"}
            </small>
          </div>
          <label htmlFor="profile-username">NICK W RANKINGACH</label>
          <input
            id="profile-username"
            autoComplete="nickname"
            minLength={2}
            maxLength={24}
            value={username}
            disabled={!configured || loading}
            onChange={(event) => setUsername(event.target.value)}
          />
          <small>Od 2 do 24 znaków. Adres e-mail nie jest publikowany.</small>
          {error && <p className="profile-error">{error}</p>}
          <Btn onClick={save} disabled={!configured || loading || saving}>
            {saving ? "Zapisywanie…" : "Zapisz zmiany"}
          </Btn>
        </Section>
        <Section title="Ustawienia symulacji">
          <label
            className="setting setting-toggle"
            htmlFor="leaderboard-visibility"
          >
            <span>Widoczność w rankingu</span>
            <input
              id="leaderboard-visibility"
              type="checkbox"
              checked={showInLeaderboard}
              disabled={!configured || loading}
              onChange={(event) => setShowInLeaderboard(event.target.checked)}
            />
          </label>
          <div className="setting">
            <span>Powiadomienia</span>
            <small>Brak aktywnych alertów</small>
          </div>
          <div className="setting">
            <span>Format waluty</span>
            <b>Polski złoty (PLN)</b>
          </div>
          <div className="setting">
            <span>Motyw</span>
            <b>Jasny</b>
          </div>
          <small className="profile-note">
            <ShieldCheck size={14} /> Dane profilu są zapisane na koncie
            Supabase.
          </small>
        </Section>
      </div>
    </>
  );
}
