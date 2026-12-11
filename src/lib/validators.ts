const orgCode = /^[A-Z0-9-]{3,12}$/;
const indianMobile = /^[6-9]\d{9}$/;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const orgCodeHelp = "3–12 letters, numbers or hyphens. Students enter this code when they register.";
export const orgCodeError = "Use 3–12 letters, numbers or hyphens.";
export const mobileError = "Enter a 10-digit Indian mobile number starting with 6–9.";
export const mobileHelp = "10 digits starting 6–9. Saved as +91.";

export function normalizeOrgCode(input: string) {
  return input.trim().toUpperCase();
}

export function validateOrgCode(input: string | null | undefined): string | null {
  const code = normalizeOrgCode(input ?? "");
  if (!code) return "Short code is required.";
  if (!orgCode.test(code)) return orgCodeError;
  return null;
}

export function validateRequired(input: string | null | undefined, label: string, min = 1, max = 120): string | null {
  const v = (input ?? "").trim();
  if (!v) return `${label} is required.`;
  if (v.length < min) return `${label} must be at least ${min} characters.`;
  if (v.length > max) return `${label} must be at most ${max} characters.`;
  return null;
}

export function mobileDigits(input: string | null | undefined): string | null {
  let digits = (input ?? "").replace(/[\s\-()]/g, "");
  if (digits.startsWith("+")) {
    if (!digits.startsWith("+91")) return null;
    digits = digits.slice(3);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return indianMobile.test(digits) ? digits : null;
}

export function normalizeMobile(input: string | null | undefined): string | null {
  const d = mobileDigits(input);
  return d == null ? null : `+91${d}`;
}

export function validateMobile(input: string | null | undefined, required = true): string | null {
  const v = (input ?? "").trim();
  if (!v) return required ? "Mobile number is required." : null;
  return mobileDigits(v) == null ? mobileError : null;
}

export function validateEmail(input: string | null | undefined): string | null {
  const v = (input ?? "").trim();
  if (!v) return null;
  return emailRe.test(v) ? null : "Enter a valid email address.";
}

export function formatPhone(stored: string | null | undefined): string {
  const d = mobileDigits(stored);
  if (d == null) return stored ?? "";
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

export function formatDateTime(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
