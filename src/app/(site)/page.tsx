import Image from "next/image";
import Link from "next/link";
import { Collaboration, Partners } from "@/components/site/SiteChrome";

const concerns = [
  ["Academic Stress", "Navigate study pressure, exams, and motivation with gentle support.", "📖", "#C6764A"],
  ["Family Stress", "Talk through family expectations and find calm ways to cope.", "🏠", "#6B9E78"],
  ["Social Stress", "Explore friendships, social pressure, and feeling understood.", "👥", "#4A7FA8"],
];
const steps = [
  ["Talk to ASHA", "Share what’s on your mind in your own words.", "#6B9E78"],
  ["ASHA Understands", "Gentle follow-ups help ASHA understand you better.", "#C6764A"],
  ["Get Helpful Support", "Receive caring guidance and practical resources.", "#7B6BA8"],
  ["Follow Your Plan", "Take small, achievable steps at your pace.", "#4A7FA8"],
  ["Track Progress", "Return anytime to reflect and keep growing.", "#6B9E78"],
];
const trust = [
  ["For Youth Ages 12–24", "#DCEAD9"],
  ["Private & Secure", "#F5F0E6"],
  ["Multilingual Support", "#DCE8F2"],
  ["Built with Care & Empathy", "#E8E0F0"],
];

export default function HomePage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <h1>Your calm companion<br />for life’s challenges <span style={{ color: "var(--green)" }}>♥</span></h1>
            <p className="lead">ASHA is an AI-powered support system for adolescents and young adults. Talk about what’s on your mind, get understanding, guidance, and tools to help you feel better and grow stronger every day.</p>
            <div className="site-actions">
              <Link href="/how-it-works" className="site-btn">Learn How It Works</Link>
              <Link href="/what-is-asha" className="site-btn secondary">What is ASHA?</Link>
            </div>
            <Partners />
          </div>
          <Image src="/images/home_page_image.png" alt="ASHA companion" width={900} height={700} priority style={{ width: "100%", height: "auto" }} />
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap">
          <h2>What ASHA Can Help You With</h2>
          <div className="site-grid g3">
            {concerns.map(([title, text, icon, color]) => (
              <article className="site-card" key={title}>
                <div className="icon-bubble" style={{ background: `${color}22` }}>{icon}</div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap">
          <h2>How ASHA Works</h2>
          <div className="site-grid g5">
            {steps.map(([title, text, color], i) => (
              <article className="site-card center" key={title}>
                <div className="step-num" style={{ background: color }}>{i + 1}</div>
                <h3 style={{ fontSize: 18 }}>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap">
          <h2>Always Here for You</h2>
          <p className="lead center">Support designed for young people—with privacy, empathy, and care.</p>
          <div className="site-grid g4" style={{ marginTop: 24 }}>
            {trust.map(([title, bg]) => (
              <article className="site-card trust" key={title} style={{ background: bg }}>{title}</article>
            ))}
          </div>
        </div>
      </section>
      <Collaboration />
    </>
  );
}
