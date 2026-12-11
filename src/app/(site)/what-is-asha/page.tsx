import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "What is ASHA" };

const blocks = [
  ["Who ASHA is for", ["Teens and young people (12–24 years)", "Anyone feeling stressed, overwhelmed or low", "Those who want someone to talk to, anytime"]],
  ["Why ASHA matters", ["Stress and anxiety are common, but support isn’t always easy to find", "ASHA makes support accessible, private and stigma-free", "Small conversations can lead to big change"]],
  ["What ASHA helps with", ["Understanding stress, anxiety and emotions", "Coping with overthinking, worry and low mood", "Building confidence and self-awareness", "Setting goals and forming healthier habits", "Finding the right resources when you need more help"]],
  ["What makes ASHA different", ["Calm, kind and judgment-free conversations", "Culturally aware and youth-friendly", "Speaks your language", "Evidence-informed guidance you can trust"]],
];
const values = [
  ["Built for Indian youth", "Designed with Indian culture, language and real-life challenges in mind."],
  ["Private & secure", "Your chats are confidential and protected. Your trust is our priority."],
  ["Supportive not judgmental", "ASHA listens with empathy and respect. You are in control, always."],
  ["On your terms", "Simple, friendly and available anytime—on your terms and at your pace."],
];

export default function WhatIsAshaPage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <h1>What is ASHA?</h1>
            <p className="lead">ASHA is your calm AI companion. She listens without judgment and helps you understand stress, feel supported, and take small steps forward—at your pace, in a way that feels right for you.</p>
            <div className="site-actions">
              <Link href="/how-it-works" className="site-btn">See How It Works</Link>
              <Link href="/features" className="site-btn secondary">Explore features</Link>
            </div>
            <p className="muted" style={{ marginTop: 18 }}>Talk to ASHA in your language — Malayalam, Hindi, and English.</p>
          </div>
          <Image src="/images/asha_standing.png" alt="ASHA" width={640} height={720} style={{ width: "100%", height: "auto" }} />
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap site-grid g2">
          {blocks.map(([title, items]) => (
            <article className="site-card" key={title as string}>
              <h3>{title as string}</h3>
              <ul className="ticks">{(items as string[]).map((item) => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap site-grid g4">
          {values.map(([title, text]) => (
            <article className="site-card" key={title}>
              <h3 style={{ fontSize: 20 }}>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
