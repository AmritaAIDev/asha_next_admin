import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "FAQs" };

const faqs = [
  ["What is ASHA?", "ASHA is your friendly AI companion for mental well-being. She listens, understands, and helps you create simple, personalized plans to feel better—one step at a time."],
  ["Is ASHA a real person?", "No. ASHA is an AI companion created to support your mental well-being. While she is not a real person, she is designed to feel caring, understanding, and always here for you."],
  ["Can ASHA replace a counselor?", "No. ASHA cannot replace a counselor, psychologist, psychiatrist, doctor, or emergency service. ASHA offers supportive guidance and self-help tools, but professional care should be contacted when needed."],
  ["What can I talk to ASHA about?", "You can talk to ASHA about study stress, exam pressure, motivation, overthinking, low mood, friendships, family pressure, confidence, time management, and daily emotional challenges."],
  ["Can I use Malayalam, Hindi, or English?", "Yes. ASHA supports comfortable language use in Malayalam, Hindi, and English. Choose your preferred language before starting and change it later from your profile."],
  ["Is my information private?", "Your privacy matters. ASHA explains how conversations are stored, protected, and used, and you can manage or delete your chat history."],
  ["How does ASHA create my plan?", "ASHA understands your concern through conversation and then suggests simple steps, resources, and coping tools based on what you share."],
  ["Can I change my language?", "Yes. You can change language from the language selector or settings."],
  ["Can I delete my chat history?", "Yes. You can delete or manage your chat history."],
  ["What if I feel unsafe?", "If you feel unsafe or feel like harming yourself or someone else, contact a trusted adult, local emergency service, nearby hospital, counselor, or mental-health professional immediately. ASHA is not an emergency service."],
];

export default function FaqsPage() {
  return (
    <section className="site-section">
      <div className="site-wrap faq-layout">
        <aside>
          <h1>FAQs</h1>
          <p className="lead">Straight answers about what ASHA is, and what ASHA is not.</p>
          <Link href="/safety" className="site-btn" style={{ marginTop: 16 }}>Safety resources</Link>
        </aside>
        <div className="faq">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
