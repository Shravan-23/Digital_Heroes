/** Shared form / API validators */

const EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export type EmailValidation =
  | { ok: true; email: string }
  | { ok: false; error: string };

/** Trim + force lowercase. Always store and submit emails in lowercase. */
export function normalizeEmail(raw: string): string {
  return String(raw || "").trim().toLowerCase();
}

export function validateEmail(raw: string): EmailValidation {
  const original = String(raw || "");
  const email = normalizeEmail(original);

  if (!email) {
    return { ok: false, error: "Email is required" };
  }
  if (/\s/.test(original)) {
    return { ok: false, error: "Email cannot contain spaces" };
  }
  if (email.length > 254) {
    return { ok: false, error: "Email is too long" };
  }
  if (!email.includes("@")) {
    return { ok: false, error: "Enter a valid email address (missing @)" };
  }

  const [local, domain, ...rest] = email.split("@");
  if (rest.length > 0 || !local || !domain) {
    return { ok: false, error: "Enter a valid email address" };
  }
  if (local.length > 64) {
    return { ok: false, error: "Email username is too long" };
  }
  if (email.includes("..")) {
    return { ok: false, error: "Email cannot contain consecutive dots" };
  }
  if (!domain.includes(".")) {
    return {
      ok: false,
      error: "Email domain must include a dot (e.g. name@company.com)",
    };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter a valid email address" };
  }

  return { ok: true, email };
}

export function validatePassword(
  raw: string
): { ok: true } | { ok: false; error: string } {
  const password = String(raw || "");
  if (!password) return { ok: false, error: "Password is required" };
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters" };
  }
  return { ok: true };
}
