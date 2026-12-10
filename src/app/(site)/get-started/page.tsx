import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Get Started" };

const steps = [
  ["Open ASHA", "When your college shares ASHA, you start in the app. This website does not create accounts."],
  ["Choose language", "Select the language you’re most comfortable with."],
  ["Start chatting with ASHA", "Begin your first conversation and feel heard."],
];
const next = [
  ["/images/get_started_listen.png", "ASHA listens", "Share what’s on your mind. ASHA listens with empathy and without judgment."],
  ["/images/get_started_suggest.png", "ASHA suggests resources", "Get helpful resources, tools, and guidance that fit your needs."],
  ["/images/get_started_plan.png", "ASHA builds your plan", "Work together to create small steps toward your well-being goals."],
];
const trust = [
  ["You’re in safe and caring hands", "ASHA is here to support you, privately and responsibly."],
  ["Your privacy matters", "Your conversations are private and secure. We never share your personal information."],
  ["Safe and secure", "We use strong security measures to keep your information protected."],
  ["Here to care", "ASHA is built with care to support your mental well-being—anytime you need."],
];

export default function GetStartedPage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <h1>Get started with ASHA</h1>
            <p className="lead">Friendly conversations, kept private, here for your growth. There is no sign-up form on this website.</p>
            <div className="pill-row" style={{ marginTop: 16 }}>
              <span>Friendly conversations</span>
              <span>Private and secure</span>
              <span>Here for your growth</span>
            </div>
            <div className="site-actions">
              <Link href="/how-it-works" className="site-btn">See how it works</Link>
              <Link href="/faqs" className="site-btn secondary">Read FAQs</Link>
            </div>
          </div>
          <Image src="/images/get_started_upper.png" alt="" width={640} height={480} style={{ width: "100%", height: "auto" }} />
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap site-grid g3">
          {steps.map(([title, text], i) => (
            <article className="site-card" key={title}>
              <div className="step-num" style={{ background: "var(--secondary)", margin: "0 0 12px" }}>{i + 1}</div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap site-grid g3">
          {next.map(([src, title, text]) => (
            <article className="site-card feature" key={title}>
              <Image src={src} alt="" width={280} height={180} />
              <h3 style={{ marginTop: 12 }}>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap site-grid g4">
          {trust.map(([title, text]) => (
            <article className="site-card" key={title}>
              <h3 style={{ fontSize: 18 }}>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
