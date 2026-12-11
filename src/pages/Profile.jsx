import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { Btn, Heading, Section } from "../components/ui.jsx";

export function Profile({ notify }) {
  const { user, configured } = useAuth();
  const username = user?.user_metadata?.username || "Tryb demonstracyjny";

  return (
    <>
      <Heading
        over="USTAWIENIA KONTA"
        title="Mój profil"
        desc="Zarządzaj danymi widocznymi w symulatorze."
      />
      <div className="profilegrid">
        <Section title="Dane profilu">
          <div className="profileuser">
            <div className="avatar">{username.slice(0, 2).toUpperCase()}</div>
            <b>{username}</b>
            <small>
              {configured ? "Uczestnik symulacji" : "Konto niepodłączone"}
            </small>
          </div>
          <label>NICK W RANKINGACH</label>
          <input value={username} readOnly />
          <small>Nick publiczny w rankingach. E-mail pozostaje prywatny.</small>
          <label>ADRES E-MAIL</label>
          <input value={user?.email || "Niedostępny w trybie demo"} readOnly />
          <Btn
            onClick={() =>
              notify("Edycja profilu wymaga skonfigurowania Supabase.")
            }
          >
            Zapisz zmiany
          </Btn>
        </Section>
        <Section title="Ustawienia symulacji">
          <div className="setting">
            Powiadomienia o zleceniach <button>●</button>
          </div>
          <div className="setting">
            Widoczność w rankingu <button>●</button>
          </div>
          <div className="setting">
            Format waluty <b>Polski złoty (PLN)</b>
          </div>
          <div className="setting">
            Motyw <b>Jasny</b>
          </div>
          <small>
            <ShieldCheck size={14} />{" "}
            {configured
              ? "Dane konta z Supabase Auth."
              : "Tryb demonstracyjny · konto niepodłączone."}
          </small>
        </Section>
      </div>
    </>
  );
}
