"use client";

import { useEffect, useState } from "react";
import { errorText, useSession } from "@/lib/session";
import { CHANNEL_LABEL, LEVEL_LABEL, type SimMessage, type SimPhone, type SimulatorStatus } from "@/lib/types";
import { formatDateTime, formatPhone } from "@/lib/validators";
import { Banner, Button, PageHeader } from "./ui";

export default function SimulatorView() {
  const { api, handleAuthError, confirm, toast } = useSession();
  const [status, setStatus] = useState<SimulatorStatus | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [messages, setMessages] = useState<SimMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load(selected = phone) {
    if (!api) return;
    try {
      const sim = await api.getSimulator();
      setStatus(sim);
      const next = selected && sim.phones.some((p) => p.phone === selected) ? selected : sim.phones[0]?.phone ?? null;
      setPhone(next);
      if (next) {
        const page = await api.listSimMessages({ phone: next });
        setMessages(page.results);
      } else {
        setMessages([]);
      }
      setError(null);
    } catch (e) {
      handleAuthError(e);
      setError(errorText(e));
    }
  }

  useEffect(() => {
    void load(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  async function pick(p: SimPhone) {
    setPhone(p.phone);
    if (!api) return;
    const page = await api.listSimMessages({ phone: p.phone });
    setMessages(page.results);
  }

  async function clearAll(one?: string) {
    if (!api) return;
    const ok = await confirm({
      title: one ? "Clear this number?" : "Clear simulated messages?",
      message: one ? "Removes the simulated messages for this number." : "Removes every simulated message.",
      confirmLabel: "Clear",
      danger: true,
    });
    if (!ok) return;
    await api.clearSimMessages(one);
    toast("Cleared.");
    await load(one ? phone : null);
  }

  return (
    <div className="stack">
      <PageHeader
        title="Message simulator"
        subtitle="What each phone would have received while SMS and WhatsApp are simulated. A number ending in 0 fails on WhatsApp. A number ending in 00 also fails on SMS."
        actions={status?.phones.length ? <Button kind="danger" onClick={() => void clearAll()}>Clear all</Button> : undefined}
      />
      {error && <Banner kind="danger">{error}</Banner>}
      {status && !status.enabled && <Banner kind="warning">The live gateways are on. This page only shows messages that went through the simulator.</Banner>}
      {status && (
        <p className="muted">SMS provider: {status.smsProvider}. WhatsApp provider: {status.whatsappProvider}. Kept for {status.keepDays} days.</p>
      )}
      {!status?.phones.length && !error && <p className="empty">No simulated messages yet. Send test alerts from an organization to see them here.</p>}
      {!!status?.phones.length && (
        <div className="phones">
          <div>
            {status.phones.map((p) => (
              <button key={p.phone} type="button" className={p.phone === phone ? "phone-btn on" : "phone-btn"} onClick={() => void pick(p)}>
                <strong>{p.name || formatPhone(p.phone)}</strong>
                <div className="muted">{formatPhone(p.phone)} · {p.label || "recipient"}</div>
                <div className="muted">{p.organizationName || "—"} · {p.count} message{p.count === 1 ? "" : "s"}</div>
              </button>
            ))}
          </div>
          <div>
            <div className="section-head" style={{ marginBottom: 12 }}>
              <div>
                <div className="section-title">{phone ? formatPhone(phone) : "Phone"}</div>
                <div className="section-sub">Newest first. Failed messages never appeared on the phone.</div>
              </div>
              {phone && <Button kind="outline" onClick={() => void clearAll(phone)}>Clear this number</Button>}
            </div>
            <div className="phone">
              {messages.map((m) => (
                <div key={m.id} className={m.delivered ? "bubble" : "bubble fail"}>
                  <div className="meta">
                    {CHANNEL_LABEL[m.channel]} · {LEVEL_LABEL[m.level]} · {formatDateTime(m.createdAt)}
                    {!m.delivered && m.error ? ` · ${m.error}` : ""}
                  </div>
                  {m.text}
                </div>
              ))}
              {!messages.length && <div className="muted">No messages for this number.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
