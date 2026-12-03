"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "./ui";

type Props = {
  initial: {
    email: string;
    fullName: string;
    company: string;
    phone: string;
  };
};

export function ProfileSettingsForm({ initial }: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.fullName);
  const [company, setCompany] = useState(initial.company);
  const [phone, setPhone] = useState(initial.phone);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(false);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, company, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setOk(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel space-y-4 p-6">
      <Input label="Email" value={initial.email} disabled />
      <p className="-mt-2 text-xs text-ink-soft">
        Email is the account login and stays lowercase. Contact support to change
        it.
      </p>
      <Input
        label="Full name"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
        minLength={2}
      />
      <Input
        label="Company"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
      />
      <Input
        label="Phone"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      {error ? (
        <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {ok ? (
        <p className="rounded-[2px] bg-emerald-50 px-3 py-2 text-sm text-ok">
          Profile saved.
        </p>
      ) : null}
      <Button type="submit" disabled={busy || fullName.trim().length < 2}>
        {busy ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
