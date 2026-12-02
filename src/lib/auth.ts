import type { SessionUser } from "./store/types";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { mapProfile } from "./mappers";

export async function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  company?: string;
}) {
  const email = input.email.trim().toLowerCase();
  if (!email || input.password.length < 8) {
    throw new Error("Valid email and password (8+ chars) required");
  }

  const fullName = input.fullName.trim() || email.split("@")[0];
  const admin = createAdminClient();

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      company: input.company?.trim() || null,
      role: "customer",
    },
  });

  if (createErr) throw new Error(createErr.message);
  if (!created.user) throw new Error("Registration failed");

  await admin.from("profiles").upsert({
    id: created.user.id,
    email,
    full_name: fullName,
    company: input.company?.trim() || null,
    role: "customer",
  });

  const supabase = await createClient();
  const { error: loginErr } = await supabase.auth.signInWithPassword({
    email,
    password: input.password,
  });
  if (loginErr) throw new Error(loginErr.message);

  return {
    id: created.user.id,
    email,
    fullName,
    role: "customer" as const,
  } satisfies SessionUser;
}

export async function loginUser(email: string, password: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Login failed");

  const profile = await getProfileById(data.user.id);
  return {
    id: data.user.id,
    email: data.user.email || email,
    fullName: profile?.fullName || data.user.email || "User",
    role: profile?.role || "customer",
  } satisfies SessionUser;
}

export async function logoutUser() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function getSession(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const profile = await getProfileById(data.user.id);
  return {
    id: data.user.id,
    email: data.user.email || "",
    fullName: profile?.fullName || data.user.email || "User",
    role: profile?.role || "customer",
  };
}

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function requireAdmin() {
  const session = await requireUser();
  if (session.role !== "admin") throw new Error("Forbidden");
  return session;
}

export async function getProfile() {
  const session = await getSession();
  if (!session) return null;
  return getProfileById(session.id);
}

async function getProfileById(id: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return data ? mapProfile(data) : null;
}
