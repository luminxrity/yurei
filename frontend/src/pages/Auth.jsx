import React, { useState } from "react";
import { useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { Lines } from "../components/Motion";
import { useApp } from "../lib/store";
import { api, errMsg } from "../lib/api";

export default function Auth() {
  const [sp] = useSearchParams();
  const [mode, setMode] = useState(sp.get("mode") === "register" ? "register" : "login");
  const [f, setF] = useState({ pseudo: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, onAuth } = useApp();
  const nav = useNavigate();
  if (user) return <Navigate to={user.role === "admin" ? "/admin" : "/profil"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post(mode === "login" ? "/auth/login" : "/auth/register", mode === "login" ? { email: f.email, password: f.password } : f);
      onAuth(data);
      nav(data.user.role === "admin" ? "/admin" : mode === "register" ? "/profil?tab=carte" : "/profil");
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto grid max-w-[1100px] gap-12 px-5 py-[100px] sm:px-10 md:grid-cols-2 lg:gap-20 lg:py-[120px]" data-testid="auth-page">
      <div className="relative hidden min-h-[520px] overflow-hidden bg-stone md:block">
        <img src="/assets/brand/logo-yurei-anthracite.png" alt="YUREI" className="absolute left-1/2 top-[42%] w-1/2 -translate-x-1/2 -translate-y-1/2 opacity-90" />
        <div className="absolute bottom-10 left-10 font-display text-4xl font-light"><Lines lines={["Bienvenue chez YUREI."]} /></div>
      </div>
      <form onSubmit={submit} className="md:py-6" data-testid="auth-form">
        <div className="mb-12 flex gap-8 border-b border-line">
          {[["login", "Connexion"], ["register", "Créer un compte"]].map(([k, l]) => (
            <button type="button" key={k} onClick={() => setMode(k)} className="tab -mb-px pb-4" data-on={mode === k} data-testid={`auth-tab-${k}`}>{l}</button>
          ))}
        </div>
        <h1 className="mb-10 font-display text-4xl font-light">{mode === "login" ? "Connexion" : "Créer un compte"}</h1>
        <div className="space-y-6">
          {mode === "register" && (
            <label className="block"><span className="label mb-2 block text-ink-2">Pseudo</span><input className="field" value={f.pseudo} onChange={set("pseudo")} required minLength={2} data-testid="auth-pseudo-input" /></label>
          )}
          <label className="block"><span className="label mb-2 block text-ink-2">Email</span><input className="field" type="email" value={f.email} onChange={set("email")} required data-testid="auth-email-input" /></label>
          <label className="block"><span className="label mb-2 block text-ink-2">Mot de passe</span><input className="field" type="password" value={f.password} onChange={set("password")} required minLength={mode === "register" ? 10 : undefined} maxLength={72} data-testid="auth-password-input" /></label>
          {mode === "register" && <p className="-mt-3 text-xs text-ink-2">10 caractères minimum. Maximum 72 octets UTF-8.</p>}
        </div>
        {err && <p className="mt-6 border-l border-ink pl-3 text-sm text-ink" data-testid="auth-error">{err}</p>}
        <button className="btn-primary mt-10 w-full" disabled={busy} data-testid="auth-submit-btn">{busy ? "…" : mode === "login" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
    </div>
  );
}
