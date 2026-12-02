import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv(path) {
  const env = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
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
  return env;
}

const env = loadEnv(".env.local");
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;

async function probe(label, key) {
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from("product_divisions")
    .select("id,name")
    .limit(10);
  return {
    label,
    ok: !error,
    count: data?.length ?? 0,
    rows: data?.map((r) => r.id) ?? [],
    error: error
      ? { code: error.code, message: error.message, hint: error.hint }
      : null,
  };
}

const results = [];
if (anon) results.push(await probe("anon", anon));
if (service) results.push(await probe("service", service));

console.log(JSON.stringify({ urlHost: new URL(url).host, results }, null, 2));
