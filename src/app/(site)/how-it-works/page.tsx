import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "How ASHA Works" };

const steps = [
  ["Choose your language", "Pick a language you’re most comfortable with."],
  ["Share your concern by typing or voice", "Tell ASHA how you’re feeling, in your own words."],
  ["ASHA asks gentle follow-up questions", "To understand better and support you meaningfully."],
  ["Get helpful support", "Such as infographics, reels, or calming exercises."],
  ["Receive a simple personalized action plan", "Small, practical steps that fit your life."],
  ["Track progress and return for follow-up", "Check in anytime. We’re here with you."],
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <h1>How ASHA Works</h1>
            <p className="lead">A simple, supportive journey from overwhelm to small steps—guided by ASHA, here for you.</p>
            <div className="pill-row" style={{ marginTop: 18 }}>
              <span>Your chats stay private</span>
              <span>Non-judgmental and caring</span>
              <span>Safe & Secure</span>
            </div>
          </div>
          <Image src="/images/how_asha_works.png" alt="How ASHA works" width={720} height={560} style={{ width: "100%", height: "auto" }} />
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap">
          <h2>See How It Works in Action</h2>
          <div className="site-grid g3">
            {steps.map(([title, text], i) => (
              <article className="site-card" key={title}>
                <div className="step-num" style={{ background: "var(--primary)", margin: "0 0 12px" }}>{i + 1}</div>
                <h3 style={{ fontSize: 20 }}>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap site-grid g3">
          <article className="site-card">
            <h3>1. Example Conversation</h3>
            <div className="chat">
              <div className="bubble-user">I feel stressed and can’t focus on my studies.</div>
              <div className="bubble-asha">I’m sorry to hear that. Can you tell me what’s been on your mind lately?</div>
            </div>
          </article>
          <article className="site-card">
            <h3>2. Suggested Support Pack</h3>
            <ul className="ticks">
              <li>Managing Exam Stress</li>
              <li>2-Minute Breathing Break</li>
              <li>Grounding in 5 Steps</li>
            </ul>
          </article>
          <article className="site-card">
            <h3>3. 3-Day Action Plan (Example)</h3>
            <ul className="ticks">
              <li>10 min breathing practice — start with a short calming exercise</li>
              <li>Focus in short blocks — try 20-minute study sessions</li>
              <li>Talk to someone you trust — share how you’re feeling</li>
            </ul>
          </article>
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap center">
          <p className="lead">You don’t have to do this alone. ASHA is here to listen, support and guide you—one small step at a time.</p>
          <div className="site-actions" style={{ justifyContent: "center" }}>
            <Link href="/features" className="site-btn">See features</Link>
            <Link href="/safety" className="site-btn secondary">Safety</Link>
          </div>
        </div>
      </section>
    </>
  );
}
