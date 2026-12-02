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
    )
      v = v.slice(1, -1);
    env[t.slice(0, i).trim()] = v;
  }
  return env;
}

const env = loadEnv(".env.local");
const admin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function loadCatalogue() {
  // Dynamic import of TS source through Node + tsx
  const mod = await import("../src/lib/catalogue.ts");
  return { DIVISIONS: mod.DIVISIONS, PRODUCTS: mod.PRODUCTS };
}

function productToRow(product) {
  return {
    id: product.id,
    division_id: product.divisionId,
    slug: product.slug,
    name: product.name,
    description: product.description,
    base_price: product.basePrice,
    size_options: product.sizeOptions.map((s) => ({
      id: s.id,
      label: s.label,
      width_mm: s.widthMm,
      height_mm: s.heightMm,
      price_factor: s.priceFactor,
    })),
    material_options: product.materialOptions.map((m) => ({
      id: m.id,
      label: m.label,
      price_factor: m.priceFactor,
      note: m.note,
    })),
    orientation_options: product.orientationOptions,
    volume_discounts: product.volumeDiscounts.map((v) => ({
      min_qty: v.minQty,
      discount_pct: v.discountPct,
    })),
    min_qty: product.minQty,
    max_qty: product.maxQty,
    print_area: product.printArea,
    bleed_mm: product.bleedMm,
    dpi: product.dpi,
    supports_variable_data: product.supportsVariableData,
    template: product.template,
    is_active: product.isActive,
  };
}

async function ensureBucket(name, isPublic) {
  const { data } = await admin.storage.listBuckets();
  if (!data?.some((b) => b.name === name)) {
    const { error } = await admin.storage.createBucket(name, {
      public: isPublic,
    });
    if (error) console.error("bucket", name, error.message);
    else console.log("created bucket", name);
  }
}

async function upsertUser(email, password, fullName, role, company) {
  const list = await admin.auth.admin.listUsers({ perPage: 200 });
  const existing = list.data.users.find((u) => u.email === email);
  let userId = existing?.id;
  if (!existing) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, company, role },
    });
    if (error) {
      console.error("createUser", email, error.message);
      return null;
    }
    userId = data.user.id;
    console.log("created user", email);
  } else {
    await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, company, role },
    });
    console.log("updated user", email);
  }

  const { error } = await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
    company,
    role,
  });
  if (error) console.error("profile", email, error.message);
  return userId;
}

async function main() {
  const { DIVISIONS, PRODUCTS } = await loadCatalogue();

  for (const d of DIVISIONS) {
    const { error } = await admin.from("product_divisions").upsert({
      id: d.id,
      name: d.name,
      tagline: d.tagline,
      description: d.description,
      accent: d.accent,
      sort_order: d.sortOrder,
      gallery_images: d.galleryImages,
    });
    if (error) console.error("division", d.id, error.message);
  }
  console.log("divisions upserted", DIVISIONS.length);

  // Clear uuid-era products if needed — delete then insert text ids
  await admin.from("products").delete().neq("id", "");

  let productOk = 0;
  for (const p of PRODUCTS) {
    const { error } = await admin.from("products").upsert(productToRow(p));
    if (error) console.error("product", p.id, error.message);
    else productOk++;
  }
  console.log("products upserted", productOk, "/", PRODUCTS.length);
  if (productOk === 0) {
    console.error(
      "\nRun supabase/app-ready.sql in the SQL Editor first, then re-run:\n  npx tsx scripts/seed-supabase.mjs\n"
    );
    process.exit(1);
  }

  await ensureBucket("print-files", false);
  await ensureBucket("designs", true);
  await ensureBucket("proofs", true);

  await upsertUser(
    "admin@digitalheroes.print",
    "AdminHeroes2026!",
    "Studio Admin",
    "admin",
    "Digital Heroes Print"
  );
  await upsertUser(
    "customer@digitalheroes.print",
    "CustomerDemo2026!",
    "Jordan Lee",
    "customer",
    "Trail Collective"
  );

  console.log("\nSeed complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
