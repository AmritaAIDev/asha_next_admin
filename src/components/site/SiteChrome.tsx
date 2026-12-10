"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  ["/", "Home"],
  ["/what-is-asha", "What is ASHA?"],
  ["/how-it-works", "How it Works"],
  ["/features", "Features"],
  ["/faqs", "FAQs"],
  ["/safety", "Safety"],
] as const;

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="site-header">
      <div className="site-wrap site-header-inner">
        <Link href="/" className="site-brand" onClick={() => setOpen(false)}>
          <Image src="/images/logo.png" alt="" width={40} height={40} priority />
          <span>
            <strong>ASHA</strong>
            <span>Here to listen. Here to help.</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className={active(href) ? "on" : undefined}>{label}</Link>
          ))}
        </nav>
        <Link href="/get-started" className="site-btn sm">Get Started</Link>
        <button className="site-menu" type="button" aria-label="Menu" onClick={() => setOpen((v) => !v)}>{open ? "×" : "☰"}</button>
      </div>
      <div className={open ? "site-wrap site-mobile open" : "site-wrap site-mobile"}>
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
        ))}
        <Link href="/get-started" className="site-btn" onClick={() => setOpen(false)}>Get Started</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const [demo, setDemo] = useState(false);
  return (
    <footer className="site-footer">
      <div className="site-wrap">
        <div className="footer-grid">
          <div>
            <div className="site-brand">
              <Image src="/images/logo.png" alt="" width={36} height={36} />
              <strong>ASHA</strong>
            </div>
            <p className="muted">Your calm companion for life&apos;s challenges.</p>
          </div>
          <div>
            <h3>Explore</h3>
            <div className="footer-links">
              <Link href="/">Home</Link>
              <Link href="/what-is-asha">What is ASHA?</Link>
              <Link href="/how-it-works">How it Works</Link>
              <Link href="/features">Features</Link>
            </div>
          </div>
          <div>
            <h3>Help</h3>
            <div className="footer-links">
              <Link href="/faqs">FAQs</Link>
              <Link href="/safety">Safety</Link>
              <Link href="/get-started">Get Started</Link>
              <a href="mailto:support@asha.amritaai.org">Contact Support</a>
            </div>
          </div>
          <div className="help-box">
            <strong>Need immediate help?</strong>
            <p>If you or someone you know is in crisis, reach out to a trusted adult or local emergency service right away.</p>
            <Link href="/safety">View Safety Resources</Link>
          </div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} ASHA. All rights reserved.</span>
          <span>
            <button className="link" type="button" onClick={() => setDemo(true)}>Book a Demo</button>
            {" · "}
            <Link href="/login">Coordinator sign in</Link>
            {" · "}
            <Link href="/superadmin">Superadmin</Link>
          </span>
        </div>
      </div>
      {demo && (
        <div className="modal-back" onClick={() => setDemo(false)}>
          <div className="modal" style={{ width: 460 }} onClick={(e) => e.stopPropagation()}>
            <h2>Book a demo</h2>
            <p>Ask the ASHA team for a walkthrough. Write to support@asha.amritaai.org. This site does not collect sign-ups.</p>
            <div className="footer-row"><button className="site-btn" type="button" onClick={() => setDemo(false)}>OK</button></div>
          </div>
        </div>
      )}
    </footer>
  );
}

export function Partners() {
  return (
    <div className="partners">
      <div>
        <span className="tiny">Initiative by</span>
        <Image src="/images/asha_logo.png" alt="Amrita Vishwa Vidyapeetham" width={150} height={34} style={{ height: 34, width: "auto" }} />
        <span className="tiny">Amrita Vishwa Vidyapeetham</span>
      </div>
      <div>
        <span className="tiny">Collaborated with</span>
        <Image src="/images/drishti_logo.png" alt="DST–IITI DRISHTI CPS Foundation" width={150} height={34} style={{ height: 34, width: "auto" }} />
        <span className="tiny">DST–IITI DRISHTI CPS Foundation</span>
      </div>
    </div>
  );
}

export function Collaboration() {
  return (
    <section className="site-section alt">
      <div className="site-wrap">
        <div className="site-card" style={{ maxWidth: 880, margin: "0 auto" }}>
          <h2>Built Through Collaboration</h2>
          <p className="lead center">ASHA brings together academic research, innovation, and compassionate technology to support young people’s mental well-being.</p>
          <div className="site-grid g2" style={{ marginTop: 24 }}>
            <div className="collab-card">
              <span className="tiny">Initiative by</span>
              <Image src="/images/asha_logo.png" alt="" width={160} height={40} style={{ height: 40, width: "auto" }} />
              <strong>Amrita Vishwa Vidyapeetham</strong>
              <span className="tiny">Academic leadership and compassionate innovation.</span>
            </div>
            <div className="collab-card">
              <span className="tiny">Collaborated with</span>
              <Image src="/images/drishti_logo.png" alt="" width={160} height={40} style={{ height: 40, width: "auto" }} />
              <strong>DST–IITI DRISHTI CPS Foundation</strong>
              <span className="tiny">Supporting technology development and innovation.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
