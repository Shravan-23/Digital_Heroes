import type {
  Design,
  Invoice,
  Order,
  OrderEvent,
  PrintFile,
  Profile,
  Proof,
} from "../types";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: "customer" | "admin";
}

export interface AuthAccount {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  company?: string;
  phone?: string;
  role: "customer" | "admin";
  createdAt: string;
}

export interface DbShape {
  accounts: AuthAccount[];
  designs: Design[];
  orders: Order[];
  proofs: Proof[];
  printFiles: PrintFile[];
  events: OrderEvent[];
  invoices: Invoice[];
  sessions: Record<string, SessionUser>;
}

export type { Profile };
