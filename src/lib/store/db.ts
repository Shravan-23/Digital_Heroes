import { promises as fs } from "fs";
import path from "path";
import type { DbShape } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const emptyDb = (): DbShape => ({
  accounts: [],
  designs: [],
  orders: [],
  proofs: [],
  printFiles: [],
  events: [],
  invoices: [],
  sessions: {},
});

declare global {
  var __dhDb: DbShape | undefined;
  var __dhDbWriteLock: Promise<void> | undefined;
}

async function ensureSeeded(db: DbShape): Promise<DbShape> {
  if (db.accounts.length > 0) return db;

  const now = new Date().toISOString();
  const adminId = "00000000-0000-4000-8000-000000000001";
  const customerId = "00000000-0000-4000-8000-000000000002";

  db.accounts = [
    {
      id: adminId,
      email: "admin@digitalheroes.print",
      passwordHash: hashPassword("AdminHeroes2026!"),
      fullName: "Studio Admin",
      company: "Digital Heroes Print",
      role: "admin",
      createdAt: now,
    },
    {
      id: customerId,
      email: "customer@digitalheroes.print",
      passwordHash: hashPassword("CustomerDemo2026!"),
      fullName: "Jordan Lee",
      company: "Trail Collective",
      phone: "+44 7700 900123",
      role: "customer",
      createdAt: now,
    },
  ];

  await persist(db);
  return db;
}

export function hashPassword(password: string): string {
  // Lightweight reversible-safe hash for demo (not for production secrets).
  // Production deploy should use Supabase Auth.
  let h = 0;
  const salt = "dh-print-2026";
  const input = `${salt}:${password}`;
  for (let i = 0; i < input.length; i++) {
    h = (h << 5) - h + input.charCodeAt(i);
    h |= 0;
  }
  return `dh$${Math.abs(h).toString(16)}$${Buffer.from(password).toString("base64")}`;
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

async function readFromDisk(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return { ...emptyDb(), ...JSON.parse(raw) } as DbShape;
  } catch {
    return emptyDb();
  }
}

async function persist(db: DbShape) {
  global.__dhDb = db;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Serverless / read-only FS — keep memory copy
  }
}

export async function getDb(): Promise<DbShape> {
  if (!global.__dhDb) {
    global.__dhDb = await ensureSeeded(await readFromDisk());
  }
  return global.__dhDb;
}

export async function updateDb(
  mutator: (db: DbShape) => void | Promise<void>
): Promise<DbShape> {
  const prev = global.__dhDbWriteLock ?? Promise.resolve();
  let release!: () => void;
  global.__dhDbWriteLock = new Promise<void>((r) => {
    release = r;
  });
  await prev;
  try {
    const db = await getDb();
    await mutator(db);
    await persist(db);
    return db;
  } finally {
    release();
  }
}

export function toProfile(account: DbShape["accounts"][number]) {
  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    company: account.company,
    phone: account.phone,
    role: account.role,
    createdAt: account.createdAt,
  };
}
