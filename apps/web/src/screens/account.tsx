import { useState } from "react";
import { Strings, TopBar } from "./chrome";

// Login is required to play: username + password, or Google.
// Create an account: labels above the fields, the username rule and the password hint, and a button that
// stays disabled until the form is valid (design: register screen).
export function SignupForm({ t, toggle, onDone, onSwitch }: { t: Strings; toggle: () => void; onDone: (u: { id: string; displayName: string }) => void; onSwitch: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const usernameOk = /^[A-Za-z0-9_]{3,20}$/.test(username);
  const passwordOk = password.length >= 8 && password.length <= 128 && /\d/.test(password);
  const invalidUser = username.length > 0 && !usernameOk;
  const valid = usernameOk && passwordOk;
  const submit = async () => {
    if (!valid) return;
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }),
    });
    if (res.ok) { onDone((await res.json()) as { id: string; displayName: string }); return; }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setError(body.error === "username_taken" ? t.loginTaken : body.error === "bad_password" ? t.loginBadPass : body.error === "bad_username" ? t.usernameRuleText : t.error);
  };
  return (
    <main className="shell auth-signup">
      <TopBar t={t} toggle={toggle} />
      <h2 className="auth-title">{t.signupTitle}</h2>
      <div className="auth-form">
        <div className="field">
          <label htmlFor="su-user">{t.loginUser}</label>
          <input id="su-user" className={invalidUser ? "invalid" : ""} aria-invalid={invalidUser} aria-describedby={invalidUser ? "su-user-err" : undefined}
            value={username} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr" onChange={(e) => setUsername(e.target.value)} />
          {invalidUser && <p id="su-user-err" className="field-error" role="alert">{t.usernameRuleText}</p>}
        </div>
        <div className="field">
          <label htmlFor="su-pass">{t.loginPass}</label>
          <input id="su-pass" type="password" value={password} autoComplete="new-password" dir="ltr"
            onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
          <p className="field-hint">{t.passwordHint}</p>
        </div>
        <p className="error" role="alert">{error}</p>
      </div>
      <div className="auth-foot">
        <button className="primary sign-cta" disabled={!valid} onClick={submit}>{t.signupDo}</button>
        <button className="linklike" onClick={onSwitch}>{t.loginSwitch}</button>
      </div>
    </main>
  );
}

export function LoginScreen({ t, toggle, onDone }: { t: Strings; toggle: () => void; onDone: (u: { id: string; displayName: string }) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const submit = async () => {
    setError("");
    const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }),
    });
    if (res.ok) { onDone((await res.json()) as { id: string; displayName: string }); return; }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    setError(body.error === "wrong_credentials" ? t.loginWrong : body.error === "username_taken" ? t.loginTaken : body.error === "bad_username" ? t.loginBadUser : body.error === "bad_password" ? t.loginBadPass : t.error);
  };
  if (mode === "signup") return <SignupForm t={t} toggle={toggle} onDone={onDone} onSwitch={() => setMode("login")} />;
  return (
    <main className="shell">
      <TopBar t={t} toggle={toggle} />
      <div className="auth-hero"><img src="/pingo/pose-wave.svg" alt="" width={130} height={163} /></div>
      <div className="card stack">
        <h2 className="auth-title">{mode === "login" ? t.loginTitle : t.signupTitle}</h2>
        <label htmlFor="user">{t.loginUser}</label>
        <input id="user" value={username} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setUsername(e.target.value)} />
        <label htmlFor="pass">{t.loginPass}</label>
        <input id="pass" type="password" value={password} autoComplete={mode === "login" ? "current-password" : "new-password"} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} />
        <p className="error" role="alert">{error}</p>
        <button className="primary" disabled={!username || !password} onClick={submit}>{mode === "login" ? t.loginDo : t.signupDo}</button>
        <div className="divider"><span>{t.orLabel}</span></div>
        <a className="google" href="/api/auth/google">{t.loginGoogle}</a>
        <button className="linklike" onClick={() => setMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? t.signupSwitch : t.loginSwitch}</button>
      </div>
    </main>
  );
}
