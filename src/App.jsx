import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import Info from "./screens/Info.jsx";
import Auth from "./screens/Auth.jsx";
import Select from "./screens/Select.jsx";
import TwoFactor from "./screens/TwoFactor.jsx";
import Game from "./game/Game.jsx";
import Aurora from "./Aurora.jsx";

export default function App() {
  return <AppInner />;
}

function AppInner() {
  const [screen, setScreen] = useState("info"); // info | auth | select | game
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [prof, setProf] = useState(null);
  const [, setTick] = useState(0);
  const tfaKey = (u) => "ps_2fa_" + u.uid, tfaOk = (u) => { try { return JSON.parse(localStorage.getItem(tfaKey(u))).exp > Date.now(); } catch { return false; } };

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setReady(true); }), []);
  if (!ready) return <><Aurora /><div className="page">Yuklanmoqda...</div></>;

  const W = (el) => <><Aurora />{el}</>;
  if (screen === "info") return W(<Info user={user} onNext={() => setScreen(user ? "select" : "auth")} />);
  if (!user) return W(<Auth onDone={() => setScreen("select")} onBack={() => setScreen("info")} />);
  if (!tfaOk(user)) return W(<TwoFactor user={user} onVerified={() => { localStorage.setItem(tfaKey(user), JSON.stringify({ exp: Date.now() + 12 * 3600e3 })); setTick((t) => t + 1); }} onLogout={() => { localStorage.removeItem(tfaKey(user)); auth.signOut(); setScreen("info"); }} />);
  if (screen === "game" && prof) return <Game prof={prof} user={user} onExit={() => setScreen("select")} />;
  return W(<Select user={user} onStart={(p) => { setProf(p); setScreen("game"); }} onLogout={() => { localStorage.removeItem(tfaKey(user)); auth.signOut(); setScreen("info"); }} />);
}
