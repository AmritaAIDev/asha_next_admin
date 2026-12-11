import type { Metadata } from "next";
import Link from "next/link";
import Helplines from "@/components/site/Helplines";

export const metadata: Metadata = { title: "Safety" };

const columns = [
  ["When to Seek Urgent Help", ["You are thinking about hurting yourself or someone else", "You feel unsafe or at risk", "You have experienced abuse or violence", "You are having a medical emergency", "You feel unable to stay safe"]],
  ["What ASHA Can Help With", ["Stress, anxiety, and worries", "Sadness and low mood", "School, friendships, and family challenges", "Self-esteem and confidence", "Healthy habits and daily well-being", "Motivation and study pressure"]],
  ["What ASHA Cannot Do", ["ASHA is not a doctor or medical provider", "ASHA cannot diagnose or treat medical conditions", "ASHA is not a crisis service", "ASHA does not replace a counselor or therapist", "ASHA cannot guarantee specific outcomes"]],
  ["Privacy and Confidentiality", ["Your conversations with ASHA are private and secure", "ASHA does not share your data without clear policy-based reasons", "Confidentiality may be limited if someone is at serious risk of harm", "You should know how data is stored and managed"]],
  ["Safe Use Guidelines for Young Users", ["Be honest and respectful", "Do not share personal information like address, passwords, or private IDs", "Take breaks and balance screen time", "Ask for help when you need it", "Use ASHA in a safe and quiet place when possible"]],
];

export default function SafetyPage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap">
          <h1>Your Safety Comes First</h1>
          <p className="lead">ASHA is here to support you with caring conversations and helpful resources. ASHA is not emergency care and does not replace a doctor or counselor. If you are in immediate danger, please seek urgent help.</p>
          <div className="site-actions">
            <Helplines />
            <Link href="/how-it-works" className="site-btn secondary">Learn How It Works</Link>
          </div>
          <div className="pill-row" style={{ marginTop: 20 }}>
            <span>Private & Secure</span>
            <span>Built with Care</span>
            <span>For Youth Ages 12–24</span>
            <span>Supportive Guidance</span>
          </div>
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap">
          <h2>Need Immediate Help?</h2>
          <p className="lead center">If you or someone you know is in danger or having a crisis, don’t wait. You are not alone. Reaching out is a brave first step.</p>
          <div className="site-grid g3" style={{ marginTop: 24 }}>
            <article className="site-card"><h3>Talk to a Trusted Adult</h3><p>A parent, teacher, counselor, or another adult you trust.</p></article>
            <article className="site-card"><h3>Contact Local Emergency Help</h3><p>Tele-MANAS 14416 · iCALL 9152987821 · NIMHANS 080-46110007</p></article>
            <article className="site-card"><h3>Return when you are safe</h3><p>ASHA can listen after the emergency has passed. It is not a crisis line.</p></article>
          </div>
        </div>
      </section>
      <section className="site-section alt">
        <div className="site-wrap site-grid g2">
          {columns.map(([title, items]) => (
            <article className="site-card" key={title as string}>
              <h3>{title as string}</h3>
              <ul className="ticks">{(items as string[]).map((item) => <li key={item}>{item}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
