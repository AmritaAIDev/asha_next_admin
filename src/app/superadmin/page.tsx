"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner, Button, Field } from "@/components/ui";
import { useMock } from "@/lib/config";
import { errorText, useSession } from "@/lib/session";
import { ApiError } from "@/lib/types";

function destination(from: string | null) {
  if (from && from.startsWith("/superadmin/")) return from;
  return "/superadmin/organizations";
}

export default function SuperadminLoginPage() {
  const { signIn, user, restoring, signedOutReason, serverLabel } = useSession();
  const router = useRouter();
  const from = useSearchParams().get("from");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    if (restoring || !user) return;
    router.replace(destination(from));
  }, [restoring, user, from, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn(login, password);
      router.replace(destination(from));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <aside className="login-side">
        <h1>Asha</h1>
        <div>SUPERADMIN</div>
        <p style={{ maxWidth: 420, opacity: 0.85 }}>
          Set up colleges, their counselors and High-risk contacts, then turn alerts on. Students type the college code when they register.
        </p>
      </aside>
      <main className="login-form">
        <form className="login-box" onSubmit={(e) => void submit(e)}>
          {useMock && <Banner kind="warning">Sample data mode: sign in with any username and password demo1234. Username “student” is refused.</Banner>}
          <h1 className="title">Superadmin sign in</h1>
          <p className="subtitle" style={{ marginTop: -8 }}>Use your Asha staff username or email. Server: {serverLabel}.</p>
          {signedOutReason && !error && <Banner>{signedOutReason}</Banner>}
          {error && <Banner kind="danger">{error}</Banner>}
          <Field label="Username or email" required>
            <input value={login} autoComplete="username" onChange={(e) => setLogin(e.target.value)} />
          </Field>
          <Field label="Password" required>
            <input type={show ? "text" : "password"} value={password} autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
          <Button type="submit" disabled={busy || restoring}>{busy ? "Signing in…" : "Sign in"}</Button>
          <button className="linkish" type="button" style={{ color: "var(--primary)" }} onClick={() => setForgot(true)}>Forgot password</button>
        </form>
      </main>
      {forgot && (
        <div className="modal-back" onClick={() => setForgot(false)}>
          <div className="modal" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
            <h2>Forgot password</h2>
            <p>Ask an Asha super-admin to reset your password. Staff passwords can’t be reset from the console yet.</p>
            <div className="footer-row"><Button onClick={() => setForgot(false)}>OK</Button></div>
          </div>
        </div>
      )}
    </div>
  );
}
