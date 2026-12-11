"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ORG_STATUS_LABEL, type AlertLevel, type OrgStatus } from "@/lib/types";

export function Pill({ text, bg, fg }: { text: string; bg: string; fg: string }) {
  return <span className="pill" style={{ background: bg, color: fg }}>{text}</span>;
}

export function StatusChip({ status, long = false }: { status: OrgStatus; long?: boolean }) {
  if (status === "active") return <Pill text={long ? "Active · alerts on" : "Active"} bg="var(--success-bg)" fg="var(--success)" />;
  if (status === "draft") return <Pill text="Draft · alerts off" bg="var(--warning-bg)" fg="var(--warning)" />;
  return <Pill text={long ? "Inactive · alerts off" : ORG_STATUS_LABEL[status]} bg="var(--neutral-bg)" fg="var(--neutral-ink)" />;
}

export function LevelChip({ level }: { level: AlertLevel }) {
  if (level === "high") return <Pill text="High" bg="var(--danger-bg)" fg="var(--danger)" />;
  if (level === "medium") return <Pill text="Medium" bg="var(--medium-bg)" fg="var(--medium-ink)" />;
  if (level === "test") return <Pill text="Test" bg="var(--test-bg)" fg="var(--test-ink)" />;
  return <Pill text="Low" bg="var(--neutral-bg)" fg="var(--neutral-ink)" />;
}

export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  chip,
  actions,
}: {
  title: string;
  subtitle?: string;
  crumbs?: { label: string; href?: string }[];
  chip?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header>
      {crumbs.length > 0 && (
        <div className="crumbs">
          {crumbs.map((c, i) => (
            <span key={c.label}>
              {i > 0 && " / "}
              {c.href ? <Link href={c.href}>{c.label}</Link> : c.label}
            </span>
          ))}
        </div>
      )}
      <div className="head">
        <div className="title-row">
          <h1 className="title">{title}</h1>
          {chip}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );
}

export function Banner({
  kind = "info",
  children,
  action,
}: {
  kind?: "info" | "success" | "warning" | "danger";
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={`banner ${kind}`}>
      <div>{children}</div>
      {action}
    </div>
  );
}

export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}{required && <em> *</em>}</span>
      {children}
      {error ? <small className="err">{error}</small> : hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function Button({
  kind = "primary",
  className,
  type,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "outline" | "accent" | "danger" | "text" }) {
  const cls = kind === "primary" ? "btn" : kind === "text" ? "btn btn-text" : `btn btn-${kind}`;
  return <button className={`${cls} ${className ?? ""}`} type={type ?? "button"} {...props} />;
}

export function Table({
  columns,
  rows,
  empty,
  attention,
}: {
  columns: string[];
  rows: ReactNode[][];
  empty: string;
  attention?: boolean[];
}) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((c, i) => <th key={`${c}-${i}`}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i} className={attention?.[i] ? "attention" : undefined}>
              {cells.map((cell, j) => <td key={j}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
