import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft" | "onDark";
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "ghost" && "btn-ghost",
        variant === "soft" && "btn-soft",
        variant === "onDark" && "btn-on-dark",
        size === "sm" && "px-3 py-2 text-sm",
        size === "md" && "px-5 py-3 text-sm",
        size === "lg" && "px-6 py-3.5 text-base",
        className
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block">
      {label ? <span className="label">{label}</span> : null}
      <input className={cn("field", className)} {...props} />
    </label>
  );
}

export function Select({
  className,
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; children: ReactNode }) {
  return (
    <label className="block">
      {label ? <span className="label">{label}</span> : null}
      <select className={cn("field", className)} {...props}>
        {children}
      </select>
    </label>
  );
}

export function Textarea({
  className,
  label,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block">
      {label ? <span className="label">{label}</span> : null}
      <textarea className={cn("field min-h-28", className)} {...props} />
    </label>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "ok" | "warn" | "info";
}) {
  const tones = {
    neutral: "bg-paper-2 text-ink-soft",
    accent: "bg-accent-soft text-accent-deep",
    ok: "bg-emerald-50 text-ok",
    warn: "bg-amber-50 text-warn",
    info: "bg-sky-50 text-info",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em]",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  copy,
}: {
  eyebrow?: string;
  title: string;
  copy?: string;
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? (
        <p className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="font-display text-3xl font-semibold tracking-wide text-ink md:text-4xl">
        {title}
      </h2>
      <div className="press-rule mt-4 max-w-[4.5rem]" />
      {copy ? (
        <p
          className="mt-4 text-base leading-relaxed text-ink-soft"
          style={{
            fontFamily: "var(--font-body)",
            textTransform: "none",
            letterSpacing: "normal",
          }}
        >
          {copy}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="panel px-6 py-12 text-center">
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-ink-soft">{copy}</p>
    </div>
  );
}

export function StatusTone(status: string): "neutral" | "accent" | "ok" | "warn" | "info" {
  switch (status) {
    case "completed":
    case "approved":
    case "paid":
      return "ok";
    case "production":
    case "proof":
      return "info";
    case "changes_requested":
    case "cancelled":
      return "warn";
    case "order":
    case "artwork":
      return "accent";
    default:
      return "neutral";
  }
}
