import { createAdminClient } from "./supabase/admin";
import { normalizeEmail, validateEmail } from "./validation";

export type EmailTemplate =
  | "order_placed"
  | "proof_ready"
  | "proof_approved"
  | "proof_changes"
  | "order_completed";

/**
 * Transactional email notifications.
 * Persists every message to email_outbox.
 * Sends via Resend when RESEND_API_KEY is set; otherwise marks as "logged"
 * (still visible in Supabase for reviewers).
 */
export async function sendAppEmail(input: {
  to: string;
  subject: string;
  body: string;
  template: EmailTemplate;
  meta?: Record<string, unknown>;
}) {
  const checked = validateEmail(input.to);
  const to = checked.ok ? checked.email : normalizeEmail(input.to);
  if (!to) {
    console.error("[email] missing recipient", input.template);
    return { ok: false as const, error: "Missing recipient email" };
  }

  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("email_outbox")
    .insert({
      to_email: to,
      subject: input.subject,
      body: input.body,
      template: input.template,
      meta: input.meta || {},
      status: "queued",
    })
    .select("*")
    .single();

  if (error) {
    // Table may not exist yet — still log for reviewers
    console.info("[email]", input.template, "→", to, input.subject);
    console.error("email_outbox insert failed", error.message);
    return { ok: false as const, error: error.message };
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from:
            process.env.EMAIL_FROM ||
            "Digital Heroes Print <onboarding@resend.dev>",
          to: [to],
          subject: input.subject,
          text: input.body,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        await admin
          .from("email_outbox")
          .update({ status: "failed", meta: { ...input.meta, payload } })
          .eq("id", row.id);
        return { ok: false as const, error: "Resend failed" };
      }
      await admin
        .from("email_outbox")
        .update({
          status: "sent",
          provider_id: payload.id,
          sent_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      return { ok: true as const, id: row.id, mode: "resend" as const };
    } catch (err) {
      await admin
        .from("email_outbox")
        .update({
          status: "failed",
          meta: {
            ...input.meta,
            error: err instanceof Error ? err.message : "send error",
          },
        })
        .eq("id", row.id);
      return { ok: false as const, error: "send exception" };
    }
  }

  await admin
    .from("email_outbox")
    .update({
      status: "logged",
      sent_at: new Date().toISOString(),
      meta: {
        ...input.meta,
        note: "No RESEND_API_KEY — notification recorded in outbox",
      },
    })
    .eq("id", row.id);

  return { ok: true as const, id: row.id, mode: "outbox" as const };
}

export function orderPlacedEmail(
  name: string,
  orderNumber: string,
  total: string
) {
  return {
    subject: `Order ${orderNumber} received`,
    body: `Hi ${name},\n\nWe've received order ${orderNumber} (${total}).\nYour proof will be ready shortly for approval.\n\n— Digital Heroes Print`,
    template: "order_placed" as const,
  };
}

export function proofReadyEmail(name: string, orderNumber: string, version: number) {
  return {
    subject: `Proof v${version} ready — ${orderNumber}`,
    body: `Hi ${name},\n\nProof v${version} for ${orderNumber} is ready. Please review and approve or request changes in your dashboard.\n\n— Digital Heroes Print`,
    template: "proof_ready" as const,
  };
}

export function proofApprovedEmail(name: string, orderNumber: string) {
  return {
    subject: `Proof approved — ${orderNumber} in production`,
    body: `Hi ${name},\n\nThanks — your proof for ${orderNumber} is approved. Print-ready files are unlocked and the job is in production.\n\n— Digital Heroes Print`,
    template: "proof_approved" as const,
  };
}

export function proofChangesEmail(name: string, orderNumber: string, message: string) {
  return {
    subject: `Change request logged — ${orderNumber}`,
    body: `Hi ${name},\n\nWe've logged your change request for ${orderNumber}:\n"${message}"\nA new proof version is ready for review.\n\n— Digital Heroes Print`,
    template: "proof_changes" as const,
  };
}

export function orderCompletedEmail(name: string, orderNumber: string) {
  return {
    subject: `Order completed — ${orderNumber}`,
    body: `Hi ${name},\n\nOrder ${orderNumber} is marked completed. You can reorder anytime from saved designs.\n\n— Digital Heroes Print`,
    template: "order_completed" as const,
  };
}
