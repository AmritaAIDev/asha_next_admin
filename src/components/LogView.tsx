"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { errorText, useSession } from "@/lib/session";
import {
  CHANNEL_LABEL,
  OUTCOME_LABEL,
  RANGE_LABEL,
  anyFailed,
  isSkipped,
  rowAttempts,
  rowNeedsAttention,
  type AlertLevel,
  type LogFilter,
  type LogRange,
  type LogRow,
  type Organization,
} from "@/lib/types";
import { formatDateTime, formatPhone } from "@/lib/validators";
import { Banner, Button, Field, LevelChip, PageHeader, Table } from "./ui";

function statusOf(r: LogRow) {
  if (isSkipped(r.outcome) || r.outcome === "low_recorded") return { text: OUTCOME_LABEL[r.outcome], cls: "muted" };
  if (!r.channels.length) return { text: "—", cls: "muted" };
  const retry = r.channels.find((c) => c.status === "retrying");
  if (retry) {
    const mins = retry.nextRetryAt ? Math.min(60, Math.max(1, Math.round((retry.nextRetryAt.getTime() - Date.now()) / 60000))) : null;
    return { text: mins == null ? "Retrying" : `Retrying · next in ${mins} min`, cls: "warn" };
  }
  const failed = r.channels.filter((c) => c.status === "failed");
  const delivered = r.channels.filter((c) => c.status === "delivered");
  const suffix = r.resolved ? " · resent" : "";
  if (failed.length === r.channels.length) {
    if (r.channels.length > 1) return { text: `Failed on ${r.channels.length === 2 ? "both" : "all"}${suffix}`, cls: "bad" };
    return { text: failed[0].error ? `Failed · ${failed[0].error}${suffix}` : `Failed${suffix}`, cls: "bad" };
  }
  if (failed.length) {
    return {
      text: `${delivered.map((c) => CHANNEL_LABEL[c.channel]).join(" + ")} delivered · ${failed.map((c) => CHANNEL_LABEL[c.channel]).join(" + ")} failed`,
      cls: "warn",
    };
  }
  if (delivered.length === r.channels.length) return { text: "Delivered", cls: "ok" };
  return { text: "Sending…", cls: "muted" };
}

export function LogView({
  fixedOrganizationId,
  initialOrganizationId,
  compact = false,
}: {
  fixedOrganizationId?: string;
  initialOrganizationId?: string;
  compact?: boolean;
}) {
  const { api, handleAuthError, confirm, toast } = useSession();
  const [filter, setFilter] = useState<LogFilter>({
    organizationId: fixedOrganizationId ?? initialOrganizationId,
    range: compact ? "month" : "week",
  });
  const [rows, setRows] = useState<LogRow[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [attention, setAttention] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!api || fixedOrganizationId) return;
    let pageNo = 1;
    const all: Organization[] = [];
    const run = async () => {
      while (pageNo <= 10) {
        const p = await api.listOrganizations({ page: pageNo });
        all.push(...p.results);
        if (!p.hasMore) break;
        pageNo += 1;
      }
      setOrgs(all);
    };
    void run().catch(() => undefined);
  }, [api, fixedOrganizationId]);

  useEffect(() => {
    if (!api) return;
    let cancel = false;
    setLoading(true);
    setError(null);
    Promise.all([api.listLog(filter, page), api.countNeedsAttention()])
      .then(([log, count]) => {
        if (cancel) return;
        setRows((prev) => (page === 1 ? log.results : [...prev, ...log.results]));
        setHasMore(log.hasMore);
        setAttention(count);
      })
      .catch((e) => {
        if (cancel) return;
        handleAuthError(e);
        setError(errorText(e));
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [api, filter, page, handleAuthError]);

  function setPart(part: Partial<LogFilter>) {
    setPage(1);
    setFilter((f) => ({ ...f, ...part }));
  }

  async function resend(row: LogRow) {
    if (!api) return;
    const failed = row.channels.filter((c) => c.status === "failed");
    const numbers = failed
      .map((c) => `${CHANNEL_LABEL[c.channel]} ${c.channel === "email" ? (c.phone ?? "") : formatPhone(c.phone)}`)
      .join(", ");
    const ok = await confirm({
      title: `Resend to ${row.recipientName ?? "recipient"}?`,
      message: `This resends ${failed.map((c) => CHANNEL_LABEL[c.channel]).join(" and ")} to the number or email on file now. Last attempt went to ${numbers}. Old rows keep the old number.`,
      confirmLabel: "Resend",
    });
    if (!ok) return;
    try {
      for (const c of failed) await api.resendDelivery(c.deliveryId);
      toast("Resent. New rows were added to the log.");
      setPage(1);
      setFilter((f) => ({ ...f }));
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  const shown = compact ? rows.slice(0, 5) : rows;

  return (
    <div>
      {!compact && attention > 0 && (
        <Banner kind="danger" action={<Button kind="outline" onClick={() => setPart({ needsAttentionOnly: true, status: undefined })}>Show them</Button>}>
          {attention} High alert{attention === 1 ? "" : "s"} failed on every channel and {attention === 1 ? "has" : "have"} not been resent.
        </Banner>
      )}
      {!compact && (
        <div className="filters">
          {!fixedOrganizationId && (
            <Field label="Organization">
              <select value={filter.organizationId ?? ""} onChange={(e) => setPart({ organizationId: e.target.value || undefined })}>
                <option value="">All organizations</option>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Level">
            <select value={filter.level ?? ""} onChange={(e) => setPart({ level: (e.target.value || undefined) as AlertLevel | undefined })}>
              <option value="">All levels</option>
              {(["high", "medium", "low", "test"] as AlertLevel[]).map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select value={filter.status ?? ""} onChange={(e) => setPart({ status: (e.target.value || undefined) as LogFilter["status"], needsAttentionOnly: false })}>
              <option value="">Any status</option>
              <option value="delivered">Delivered</option>
              <option value="failed">Failed</option>
              <option value="retrying">Retrying</option>
              <option value="skipped">Skipped</option>
            </select>
          </Field>
          <Field label="When">
            <select value={filter.range} onChange={(e) => setPart({ range: e.target.value as LogRange })}>
              {(Object.keys(RANGE_LABEL) as LogRange[]).map((r) => <option key={r} value={r}>{RANGE_LABEL[r]}</option>)}
            </select>
          </Field>
        </div>
      )}
      {error && <Banner kind="danger">{error}</Banner>}
      <Table
        columns={compact
          ? ["Time", "Level", "Student ref", "Recipient", "Delivery"]
          : ["Time", "Level", ...(fixedOrganizationId ? [] : ["Organization"]), "Student ref", "Recipient", "Channel", "Status", "Attempts"]}
        empty={loading ? "Loading…" : "No alerts match these filters."}
        attention={shown.map(rowNeedsAttention)}
        rows={shown.map((r) => {
          const status = statusOf(r);
          const recipient = r.recipientName ? <>{r.recipientName}{r.recipientLabel && <span className="muted"> · {r.recipientLabel}</span>}</> : "—";
          if (compact) {
            return [
              formatDateTime(r.time),
              <LevelChip key="l" level={r.level} />,
              <span key="s" className="mono">{r.studentRef ?? "—"}</span>,
              recipient,
              <span key="st" className={status.cls}>{status.text}</span>,
            ];
          }
          return [
            formatDateTime(r.time),
            <LevelChip key="l" level={r.level} />,
            ...(fixedOrganizationId ? [] : [r.organizationName ?? <span key="o" className="muted">Unrouted</span>]),
            <span key="s" className="mono">{r.studentRef ?? "—"}</span>,
            recipient,
            r.channels.length ? r.channels.map((c) => CHANNEL_LABEL[c.channel]).join(" + ") : "—",
            <span key="st" className={status.cls}>{status.text}</span>,
            <span key="a">
              {r.channels.length ? `${rowAttempts(r)}${anyFailed(r) ? " / 4" : ""}` : "0"}
              {anyFailed(r) && !r.resolved && (
                <> <Button kind={rowNeedsAttention(r) ? "danger" : "outline"} onClick={() => void resend(r)}>Resend</Button></>
              )}
            </span>,
          ];
        })}
      />
      {!compact && (
        <div className="footer-row" style={{ justifyContent: "space-between" }}>
          <span className="muted">{loading ? "Loading…" : `${rows.length} rows`}</span>
          {hasMore && <Button kind="outline" disabled={loading} onClick={() => setPage((p) => p + 1)}>Load more</Button>}
        </div>
      )}
      {compact && <div style={{ marginTop: 12 }}><Link href={fixedOrganizationId ? `/superadmin/organizations/${fixedOrganizationId}/log` : "/superadmin/log"}>View full log</Link></div>}
    </div>
  );
}

export default function DeliveryLogPage({ organizationId }: { organizationId?: string }) {
  return (
    <div className="stack">
      <PageHeader
        title="Delivery log"
        subtitle="Every alert and test message, one row per recipient. Message text is not shown here. While SMS and WhatsApp are simulated, the Message simulator shows what each phone received."
        actions={<Link href="/superadmin/simulator" className="btn btn-outline">Message simulator</Link>}
      />
      <LogView initialOrganizationId={organizationId} />
    </div>
  );
}
