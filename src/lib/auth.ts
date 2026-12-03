import { cache } from "react";
import type { SessionUser } from "./store/types";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { mapProfile } from "./mappers";
import { validateEmail, validatePassword } from "./validation";

export async function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  company?: string;
}) {
  const emailCheck = validateEmail(input.email);
  if (!emailCheck.ok) throw new Error(emailCheck.error);
  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.ok) throw new Error(passwordCheck.error);
  const email = emailCheck.email;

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
  const emailCheck = validateEmail(email);
  if (!emailCheck.ok) throw new Error(emailCheck.error);
  if (!password) throw new Error("Password is required");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailCheck.email,
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Login failed");

  const meta = data.user.user_metadata || {};
  let fullName =
    (typeof meta.full_name === "string" && meta.full_name) ||
    data.user.email ||
    "User";
  let role: "customer" | "admin" = meta.role === "admin" ? "admin" : "customer";

  // Only hit profiles DB when JWT metadata is incomplete (keeps sign-in fast)
  if (!meta.full_name || meta.role == null) {
    const profile = await getProfileByIdUncached(data.user.id);
    if (profile) {
      fullName = profile.fullName;
      role = profile.role;
      // Fire-and-forget JWT sync — do not block the login response
      void createAdminClient()
        .auth.admin.updateUserById(data.user.id, {
          user_metadata: {
            full_name: profile.fullName,
            company: profile.company || null,
            role: profile.role,
          },
        })
        .catch(() => undefined);
    }
  }

  return {
    id: data.user.id,
    email: data.user.email || email,
    fullName,
    role,
  } satisfies SessionUser;
}

export async function logoutUser() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

/**
 * Session from auth cookie. Uses getUser() so the JWT is validated/refreshed
 * (getSession-only can look logged-out after Stripe return).
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const user = data.user;
  const meta = user.user_metadata || {};
  const role = meta.role === "admin" ? "admin" : "customer";

  return {
    id: user.id,
    email: user.email || "",
    fullName:
      (typeof meta.full_name === "string" && meta.full_name) ||
      user.email ||
      "User",
    role,
  };
});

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

export const getProfile = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  return getProfileById(session.id);
});

const getProfileByIdUncached = async (id: string) => {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return data ? mapProfile(data) : null;
};

export const getProfileById = cache(getProfileByIdUncached);

export async function updateProfile(
  userId: string,
  input: { fullName: string; company?: string; phone?: string }
) {
  const fullName = input.fullName.trim();
  if (fullName.length < 2) {
    throw new Error("Full name must be at least 2 characters");
  }

  const admin = createAdminClient();
  const company = input.company?.trim() || null;
  const phone = input.phone?.trim() || null;

  const { data, error } = await admin
    .from("profiles")
    .update({
      full_name: fullName,
      company,
      phone,
    })
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  // Keep JWT claims in sync for fast header/session reads
  await admin.auth.admin
    .updateUserById(userId, {
      user_metadata: {
        full_name: fullName,
        company,
        role: data.role === "admin" ? "admin" : "customer",
      },
    })
    .catch(() => undefined);

  return mapProfile(data);
}
