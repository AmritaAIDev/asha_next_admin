"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMock } from "@/lib/config";
import { useSession } from "@/lib/session";

const LINKS = [
  { href: "/superadmin/organizations", label: "Organizations" },
  { href: "/superadmin/counselors", label: "Counselors" },
  { href: "/superadmin/log", label: "Delivery log" },
  { href: "/superadmin/simulator", label: "Message simulator" },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user, restoring, signOut } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!restoring && !user) {
      const from = path && path !== "/" ? `?from=${encodeURIComponent(path)}` : "";
      router.replace(`/superadmin${from}`);
    }
  }, [restoring, user, path, router]);

  if (restoring || !user) return <div className="center">Loading the console…</div>;

  return (
    <div className={open ? "shell menu-open" : "shell"}>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className="sidebar">
        <div className="brand">
          <strong>Asha</strong>
          <span>SUPERADMIN</span>
        </div>
        <nav>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              <span className={path.startsWith(l.href) ? "nav-btn active" : "nav-btn"}>{l.label}</span>
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who">Signed in as</div>
          <div className="name">{user.username}</div>
          <button className="linkish" type="button" onClick={() => void signOut()}>Log out</button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button type="button" onClick={() => setOpen(true)}>Menu</button>
          <strong>Asha superadmin</strong>
        </div>
        {useMock && (
          <div className="mock-banner">Sample data mode. Nothing is saved to a server; reload resets everything. Password is demo1234.</div>
        )}
        <div className="page">{children}</div>
      </div>
    </div>
  );
}
