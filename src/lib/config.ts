const COMMITTED = "https://asha-be.amritaai.org";

export const useMock = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export const IDLE_MS = 30 * 60 * 1000;

export function apiBaseUrl(): string {
  const defined = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  if (defined) return defined;
  if (typeof window !== "undefined") {
    const page = window.location;
    if (page.pathname.startsWith("/console")) return page.origin;
    if (page.hostname === "localhost" || page.hostname === "127.0.0.1") return "http://localhost:8000";
  }
  return COMMITTED;
}
