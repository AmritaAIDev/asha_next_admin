"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { coordinatorUser, signOutCoordinator } from "@/lib/coordinator";

export default function CoordinatorShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const name = coordinatorUser();
    setUser(name);
    setReady(true);
    if (!name) router.replace("/login");
  }, [router]);

  if (!ready || !user) return <div className="center">Loading…</div>;

  return (
    <div className={open ? "shell menu-open" : "shell"}>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className="sidebar">
        <div className="brand">
          <strong>Asha</strong>
          <span>COORDINATOR</span>
        </div>
        <nav>
          <Link href="/students" onClick={() => setOpen(false)}>
            <span className={path.startsWith("/students") ? "nav-btn active" : "nav-btn"}>Students</span>
          </Link>
        </nav>
        <div className="side-foot">
          <div className="who">Signed in as</div>
          <div className="name">{user}</div>
          <button
            className="linkish"
            type="button"
            onClick={() => {
              signOutCoordinator();
              router.replace("/login");
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button type="button" onClick={() => setOpen(true)}>Menu</button>
          <strong>Student coordinator</strong>
        </div>
        <div className="mock-banner">Sample mode. Students you add stay in this browser. Password is coord1234.</div>
        <div className="page">{children}</div>
      </div>
    </div>
  );
}
