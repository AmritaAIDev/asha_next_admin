import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = { title: "Features" };

const features = [
  ["Multilingual Chat", "Talk in the language that feels most comfortable for you.", "/images/features/feature_multilingual_chat.png"],
  ["Voice Conversation", "Speak your mind. ASHA listens and responds with care.", "/images/features/feature_voice_conversation.png"],
  ["Personalized Action Plans", "Get simple, doable steps that are tailored to your needs.", "/images/features/feature_action_plans.png"],
  ["Therapeutic Reels", "Short, soothing videos to uplift your mood and mind.", "/images/features/feature_therapeutic_reels.png"],
  ["Infographics and Visual Support", "Easy-to-understand visuals to help you learn and cope better.", "/images/features/feature_infographics.png"],
  ["Progress Tracking", "Track your mood, goals, and growth over time.", "/images/features/feature_progress_tracking.png"],
  ["Conversation History", "Look back at your chats anytime for reminders and reflections.", "/images/features/feature_conversation_history.png"],
  ["Calming Music Tool", "Relax with handpicked music and breathing exercises.", "/images/features/feature_calming_music.png"],
  ["Gentle Follow-Up Support", "ASHA checks in with you because you matter.", "/images/features/feature_follow_up.png"],
  ["Private & Secure Experience", "Your conversations are confidential and always protected.", "/images/features/feature_private_secure.png"],
];

export default function FeaturesPage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-wrap site-hero-grid">
          <div>
            <h1>Features</h1>
            <p className="lead">Tools that help you talk, understand what you feel, and take a small next step—in the language that feels right.</p>
          </div>
          <Image src="/images/features_hero.png" alt="" width={720} height={480} style={{ width: "100%", height: "auto" }} />
        </div>
      </section>
      <section className="site-section">
        <div className="site-wrap site-grid g3">
          {features.map(([title, text, src]) => (
            <article className="site-card feature" key={title}>
              <Image src={src} alt="" width={320} height={180} />
              <h3 style={{ fontSize: 20, marginTop: 12 }}>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
