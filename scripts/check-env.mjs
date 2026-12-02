import { readFileSync } from "fs";

const raw = readFileSync(".env.local", "utf8");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i < 0) continue;
  let v = t.slice(i + 1).trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  env[t.slice(0, i).trim()] = v;
}

const u = env.NEXT_PUBLIC_SUPABASE_URL || "";
const a = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const s = env.SUPABASE_SERVICE_ROLE_KEY || "";

let urlHost = "";
try {
  urlHost = u ? new URL(u).host : "";
} catch {
  urlHost = "invalid";
}

console.log(
  JSON.stringify(
    {
      hasUrl: Boolean(u && !u.includes("your-project")),
      urlHost,
      hasAnon: Boolean(a && a !== "your-anon-key" && a.length > 20),
      hasService: Boolean(s && s !== "your-service-role-key" && s.length > 20),
      demo: env.NEXT_PUBLIC_DEMO_MODE,
      keysPresent: Object.keys(env),
    },
    null,
    2
  )
);
