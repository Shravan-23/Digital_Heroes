import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv(path) {
  const env = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i < 0) continue;
      let v = t.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      )
        v = v.slice(1, -1);
      env[t.slice(0, i).trim()] = v;
    }
  } catch {}
  return env;
}

const BASE = process.env.BASE_URL || "http://localhost:3000";
const env = loadEnv(".env.local");
const results = [];

function pass(name, detail = "") {
  results.push({ name, ok: true, detail });
}
function fail(name, detail = "") {
  results.push({ name, ok: false, detail });
}

function storeCookies(jar, res) {
  for (const c of res.headers.getSetCookie?.() || []) jar.push(c.split(";")[0]);
}

async function main() {
  // Pages
  for (const path of ["/", "/gallery", "/products/race-number-plates", "/login", "/register"]) {
    const res = await fetch(BASE + path);
    res.ok ? pass(`Page ${path}`, String(res.status)) : fail(`Page ${path}`, String(res.status));
  }

  // Pricing + volume discount
  const priceRes = await fetch(BASE + "/api/pricing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      productId: "44d3db61-de68-49a4-a28d-d9f243c0cc40",
      config: {
        sizeId: "a5",
        materialId: "synth-white",
        orientation: "landscape",
        quantity: 100,
      },
    }),
  });
  const price = await priceRes.json();
  if (priceRes.ok && price.price?.discountPct === 12 && price.price?.total > 0) {
    pass("Live pricing + volume discount", `discount ${price.price.discountPct}% total ${price.price.total}`);
  } else {
    fail("Live pricing + volume discount", JSON.stringify(price));
  }

  // Register new user
  const email = `audit_${Date.now()}@test.print`;
  const jar = [];
  let res = await fetch(BASE + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "AuditTest2026!",
      fullName: "Audit User",
      company: "Audit Co",
    }),
  });
  storeCookies(jar, res);
  const reg = await res.json();
  res.ok && reg.user ? pass("Signup", reg.user.email) : fail("Signup", reg.error || res.status);

  // Login demo customer
  const cJar = [];
  res = await fetch(BASE + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "customer@digitalheroes.print",
      password: "CustomerDemo2026!",
    }),
  });
  storeCookies(cJar, res);
  const login = await res.json();
  res.ok && login.user?.role === "customer"
    ? pass("Customer login", login.user.email)
    : fail("Customer login", login.error || res.status);

  // Place order with CSV
  res = await fetch(BASE + "/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cJar.join("; "),
    },
    body: JSON.stringify({
      productId: "44d3db61-de68-49a4-a28d-d9f243c0cc40",
      designName: "Audit Race Job",
      config: {
        sizeId: "a5",
        materialId: "synth-white",
        orientation: "landscape",
        quantity: 50,
      },
      canvasJson: {
        artboardWidth: 840,
        artboardHeight: 592,
        background: "#ffffff",
        elements: [
          {
            id: "number",
            type: "text",
            x: 80,
            y: 180,
            width: 680,
            height: 220,
            rotation: 0,
            text: "001",
            fontSize: 160,
            fontWeight: 700,
            color: "#FF5A1F",
            align: "center",
          },
        ],
      },
      variableDataCsv: "Race number,Rider name\n001,Alex\n014,Sam\n107,Chris",
      demoPay: true,
    }),
  });
  const orderPayload = await res.json();
  const order = orderPayload.order;
  res.ok && order?.proofs?.length
    ? pass("Order + proof v1", `${order.orderNumber} status=${order.status}`)
    : fail("Order + proof v1", orderPayload.error || res.status);

  // Request changes
  if (order?.id) {
    res = await fetch(BASE + `/api/orders/${order.id}/proof`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cJar.join("; "),
      },
      body: JSON.stringify({ action: "changes", message: "Make number larger" }),
    });
    const changed = await res.json();
    const versions = changed.order?.proofs?.length || 0;
    res.ok && versions >= 2
      ? pass("Proof change request / versioning", `versions=${versions}`)
      : fail("Proof change request / versioning", changed.error || res.status);

    // Approve latest
    const latest = [...(changed.order?.proofs || [])].sort(
      (a, b) => b.version - a.version
    )[0];
    res = await fetch(BASE + `/api/orders/${order.id}/proof`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cJar.join("; "),
      },
      body: JSON.stringify({ action: "approve", version: latest.version }),
    });
    const approved = await res.json();
    const files = approved.order?.printFiles || [];
    const hasPdf = files.some((f) => f.fileName.includes("VariableData") || f.fileName.includes("PrintReady"));
    const hasCsv = files.some((f) => f.fileName.endsWith(".csv"));
    res.ok && approved.order?.filesUnlocked && hasPdf
      ? pass("Proof approval gate + print files", `files=${files.length} csv=${hasCsv}`)
      : fail("Proof approval gate + print files", approved.error || JSON.stringify(files.map((f) => f.fileName)));

    // Customer cannot download production files
    if (files[0]) {
      res = await fetch(BASE + `/api/orders/${order.id}/files/${files[0].id}`, {
        headers: { Cookie: cJar.join("; ") },
      });
      res.status === 403
        ? pass("Customer blocked from production files", String(res.status))
        : fail("Customer blocked from production files", String(res.status));
    }

    // Invoice
    res = await fetch(BASE + `/api/invoices/${order.id}`, {
      headers: { Cookie: cJar.join("; ") },
    });
    const inv = await res.text();
    res.ok && inv.includes("Invoice")
      ? pass("Invoice download", String(res.status))
      : fail("Invoice download", String(res.status));

    // Reorder
    res = await fetch(BASE + `/api/orders/${order.id}/reorder`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cJar.join("; "),
      },
      body: "{}",
    });
    const reordered = await res.json();
    res.ok && reordered.order?.id
      ? pass("One-click reorder", reordered.order.orderNumber)
      : fail("One-click reorder", reordered.error || res.status);

    // Admin login + download + pipeline
    const aJar = [];
    res = await fetch(BASE + "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@digitalheroes.print",
        password: "AdminHeroes2026!",
      }),
    });
    storeCookies(aJar, res);
    const admin = await res.json();
    res.ok && admin.user?.role === "admin"
      ? pass("Admin login", admin.user.email)
      : fail("Admin login", admin.error || res.status);

    res = await fetch(BASE + "/api/orders", { headers: { Cookie: aJar.join("; ") } });
    const jobs = await res.json();
    jobs.orders?.length > 0
      ? pass("Admin job list", `count=${jobs.orders.length}`)
      : fail("Admin job list", "empty");

    if (files[0]) {
      res = await fetch(BASE + `/api/orders/${order.id}/files/${files[0].id}`, {
        headers: { Cookie: aJar.join("; ") },
      });
      const buf = Buffer.from(await res.arrayBuffer());
      res.ok && buf.length > 0
        ? pass("Admin production file download", `${buf.length} bytes`)
        : fail("Admin production file download", String(res.status));
    }

    res = await fetch(BASE + `/api/orders/${order.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: aJar.join("; "),
      },
      body: JSON.stringify({ status: "completed", note: "Audit complete" }),
    });
    const advanced = await res.json();
    res.ok && advanced.order?.status === "completed"
      ? pass("Admin pipeline advance", advanced.order.status)
      : fail("Admin pipeline advance", advanced.error || res.status);

    res = await fetch(BASE + "/api/admin/analytics", {
      headers: { Cookie: aJar.join("; ") },
    });
    const analytics = await res.json();
    res.ok && analytics.analytics
      ? pass("Admin analytics", `orders=${analytics.analytics.orderCount}`)
      : fail("Admin analytics", analytics.error || res.status);
  }

  // Stripe
  const stripeKey = env.STRIPE_SECRET_KEY || "";
  const stripeReady =
    stripeKey &&
    !stripeKey.includes("xxx") &&
    stripeKey.startsWith("sk_");
  stripeReady
    ? pass("Stripe keys configured", "secret present")
    : fail("Stripe live keys", "not configured — demo checkout only");

  // Supabase runtime usage
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anon) {
    const sb = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await sb.from("product_divisions").select("id");
    !error && data?.length === 6
      ? pass("Supabase schema reachable", `divisions=${data.length}`)
      : fail("Supabase schema reachable", error?.message || "no data");

    const { count, error: oErr } = await sb
      .from("orders")
      .select("*", { count: "exact", head: true });
    // orders table exists; count may be 0 because app uses local store
    !oErr
      ? pass("Supabase orders table exists", `count=${count ?? 0}`)
      : fail("Supabase orders table exists", oErr.message);
  } else {
    fail("Supabase env", "missing");
  }

  // Deploy checks
  env.NEXT_PUBLIC_APP_URL?.includes("localhost")
    ? fail("Public live URL (Vercel)", "still localhost — not deployed")
    : pass("Public live URL", env.NEXT_PUBLIC_APP_URL);

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(JSON.stringify({ passed, failed, results }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
