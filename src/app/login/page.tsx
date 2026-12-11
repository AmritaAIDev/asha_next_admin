"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner, Button, Field } from "@/components/ui";
import { coordinatorUser, signInCoordinator } from "@/lib/coordinator";

export default function CoordinatorLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (coordinatorUser()) router.replace("/students");
    else setReady(true);
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      signInCoordinator(login, password);
      router.replace("/students");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  if (!ready) return <div className="center">Loading…</div>;

  return (
    <div className="login">
      <aside className="login-side">
        <h1>Asha</h1>
        <div>STUDENT COORDINATOR</div>
        <p style={{ maxWidth: 420, opacity: 0.85 }}>
          Add the students at your college: name, age group, class if you have it, gender, and language.
        </p>
      </aside>
      <main className="login-form">
        <form className="login-box" onSubmit={(e) => void submit(e)}>
          <Banner kind="warning">Sample sign-in: any username, password coord1234.</Banner>
          <h1 className="title">Coordinator sign in</h1>
          <p className="subtitle" style={{ marginTop: -8 }}>
            For college coordinators. Superadmin staff use <Link href="/superadmin">/superadmin</Link>.
          </p>
          {error && <Banner kind="danger">{error}</Banner>}
          <Field label="Username or email" required>
            <input value={login} autoComplete="username" onChange={(e) => setLogin(e.target.value)} />
          </Field>
          <Field label="Password" required>
            <input type={show ? "text" : "password"} value={password} autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
          <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        </form>
      </main>
    </div>
  );
}
