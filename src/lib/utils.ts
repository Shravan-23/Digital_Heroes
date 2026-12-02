import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "") {
  const id =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return prefix ? `${prefix}-${id}` : id;
}

export function orderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `DH-${stamp}-${rand}`;
}

export function invoiceNumber(seq: number) {
  return `INV-${new Date().getFullYear()}-${String(seq).padStart(5, "0")}`;
}

export function printFileName(
  orderId: string,
  productType: string,
  date: Date,
  kind: string
) {
  const d = date.toISOString().slice(0, 10).replace(/-/g, "");
  const safe = productType.replace(/\s+/g, "");
  return `${orderId}_${safe}_${d}_${kind}`;
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
