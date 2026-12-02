import { getProductById } from "./catalogue";
import {
  orderCompletedEmail,
  orderPlacedEmail,
  proofApprovedEmail,
  proofChangesEmail,
  proofReadyEmail,
  sendAppEmail,
} from "./email";
import {
  mapDesign,
  mapEvent,
  mapInvoice,
  mapOrder,
  mapPrintFile,
  mapProfile,
  mapProof,
} from "./mappers";
import { calculatePrice, formatMoney, toAccountingPayload } from "./pricing";
import { generatePrintFiles, parseCsv } from "./print-engine";
import type { SessionUser } from "./store/types";
import { createAdminClient } from "./supabase/admin";
import type {
  Design,
  DesignTemplate,
  Order,
  OrderStatus,
  ProductConfig,
} from "./types";
import { PIPELINE } from "./types";
import { invoiceNumber, orderNumber, uid } from "./utils";

async function ensurePrintBucket() {
  const admin = createAdminClient();
  const { data } = await admin.storage.listBuckets();
  if (!data?.some((b) => b.name === "print-files")) {
    await admin.storage.createBucket("print-files", { public: false });
  }
}

export async function createDesign(
  user: SessionUser,
  input: {
    productId: string;
    name: string;
    config: ProductConfig;
    canvasJson: DesignTemplate;
    previewUrl?: string;
  }
): Promise<Design> {
  const product = getProductById(input.productId);
  if (!product) throw new Error("Product not found");

  const preview =
    input.previewUrl && input.previewUrl.length > 200_000
      ? undefined
      : input.previewUrl;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("designs")
    .insert({
      user_id: user.id,
      product_id: input.productId,
      name: input.name,
      config: input.config,
      canvas_json: input.canvasJson,
      preview_url: preview,
      is_approved: false,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapDesign(data, product);
}

export async function updateDesign(
  user: SessionUser,
  designId: string,
  patch: Partial<
    Pick<Design, "name" | "config" | "canvasJson" | "previewUrl" | "isApproved">
  >
) {
  const admin = createAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("designs")
    .select("*")
    .eq("id", designId)
    .single();
  if (findErr || !existing) throw new Error("Design not found");
  if (existing.user_id !== user.id && user.role !== "admin") {
    throw new Error("Forbidden");
  }

  const preview =
    patch.previewUrl && patch.previewUrl.length > 200_000
      ? undefined
      : patch.previewUrl;

  const { data, error } = await admin
    .from("designs")
    .update({
      name: patch.name ?? existing.name,
      config: patch.config ?? existing.config,
      canvas_json: patch.canvasJson ?? existing.canvas_json,
      preview_url: preview ?? existing.preview_url,
      is_approved:
        patch.isApproved === undefined ? existing.is_approved : patch.isApproved,
      updated_at: new Date().toISOString(),
    })
    .eq("id", designId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapDesign(data, getProductById(String(data.product_id)));
}

export async function placeOrder(
  user: SessionUser,
  input: {
    productId: string;
    designId?: string;
    config: ProductConfig;
    canvasJson?: DesignTemplate;
    variableDataCsv?: string;
    demoPay?: boolean;
    stripeSessionId?: string;
  }
): Promise<Order> {
  const product = getProductById(input.productId);
  if (!product) throw new Error("Product not found");

  const price = calculatePrice(product, input.config);
  const admin = createAdminClient();
  const { data: profileRow } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  let designId = input.designId;
  if (!designId && input.canvasJson) {
    const design = await createDesign(user, {
      productId: product.id,
      name: `${product.name} · draft`,
      config: input.config,
      canvasJson: input.canvasJson,
    });
    designId = design.id;
  }

  const number = orderNumber();
  const now = new Date().toISOString();
  const paid = Boolean(input.demoPay || input.stripeSessionId);

  const { data: orderRow, error } = await admin
    .from("orders")
    .insert({
      order_number: number,
      user_id: user.id,
      product_id: product.id,
      design_id: designId || null,
      status: paid ? "proof" : "order",
      config: input.config,
      quantity: price.quantity,
      unit_price: price.unitPrice,
      discount_pct: price.discountPct,
      subtotal: price.subtotal,
      tax_pct: price.taxPct,
      tax_amount: price.taxAmount,
      total: price.total,
      currency: price.currency,
      payment_status: paid ? "paid" : "pending",
      paid_at: paid ? now : null,
      stripe_session_id: input.stripeSessionId || null,
      files_unlocked: false,
      variable_data_csv: input.variableDataCsv || null,
      accounting_payload: toAccountingPayload(
        number,
        profileRow?.full_name || user.fullName,
        user.email,
        `${product.name} · qty ${price.quantity}`,
        price.quantity,
        price.perUnitFinal,
        price.taxPct,
        price.total
      ),
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  await admin.from("order_events").insert({
    order_id: orderRow.id,
    to_status: orderRow.status,
    note: paid
      ? input.stripeSessionId
        ? "Order paid via Stripe"
        : "Order paid (demo checkout)"
      : "Order captured — awaiting payment",
    actor_id: user.id,
  });

  if (designId) {
    const { data: design } = await admin
      .from("designs")
      .select("*")
      .eq("id", designId)
      .single();
    if (design) {
      await admin.from("proofs").insert({
        order_id: orderRow.id,
        version: 1,
        status: "pending",
        canvas_json: design.canvas_json,
        preview_url: design.preview_url,
      });
      await admin.from("order_events").insert({
        order_id: orderRow.id,
        from_status: "artwork",
        to_status: "proof",
        note: "Proof v1 generated",
        actor_id: user.id,
      });
    }
  }

  const invCount = await admin
    .from("invoices")
    .select("*", { count: "exact", head: true });
  await admin.from("invoices").insert({
    order_id: orderRow.id,
    invoice_number: invoiceNumber((invCount.count || 0) + 1),
    line_items: [
      {
        description: product.name,
        qty: price.quantity,
        unitPrice: price.perUnitFinal,
        total: price.subtotal,
      },
    ],
  });

  const mail = orderPlacedEmail(
    user.fullName,
    number,
    formatMoney(price.total)
  );
  await sendAppEmail({
    to: user.email,
    ...mail,
    meta: { orderId: orderRow.id },
  });

  if (designId) {
    const proofMail = proofReadyEmail(user.fullName, number, 1);
    await sendAppEmail({
      to: user.email,
      ...proofMail,
      meta: { orderId: orderRow.id, version: 1 },
    });
  }

  return (await getOrderById(orderRow.id))!;
}

export async function getOrderById(id: string): Promise<Order | null> {
  const admin = createAdminClient();
  const { data: row } = await admin.from("orders").select("*").eq("id", id).maybeSingle();
  if (!row) return null;
  return hydrateOrder(row);
}

export async function listOrdersForUser(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return Promise.all((data || []).map((row) => hydrateOrder(row)));
}

export async function listAllOrders(filters?: {
  status?: OrderStatus;
  q?: string;
  productId?: string;
}) {
  const admin = createAdminClient();
  let query = admin.from("orders").select("*").order("created_at", { ascending: false });
  if (filters?.status) query = query.eq("status", filters.status);
  if (filters?.productId) query = query.eq("product_id", filters.productId);
  const { data } = await query;
  let rows = data || [];

  if (filters?.q) {
    const q = filters.q.toLowerCase();
    const { data: profiles } = await admin.from("profiles").select("*");
    const byId = new Map((profiles || []).map((p) => [p.id, p]));
    rows = rows.filter((o) => {
      const user = byId.get(o.user_id);
      return (
        String(o.order_number).toLowerCase().includes(q) ||
        String(user?.email || "")
          .toLowerCase()
          .includes(q) ||
        String(user?.full_name || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }

  return Promise.all(rows.map((row) => hydrateOrder(row)));
}

async function hydrateOrder(row: Record<string, unknown>): Promise<Order> {
  const admin = createAdminClient();
  const product = getProductById(String(row.product_id));
  const [{ data: design }, { data: proofs }, { data: printFiles }, { data: user }] =
    await Promise.all([
      row.design_id
        ? admin.from("designs").select("*").eq("id", row.design_id).maybeSingle()
        : Promise.resolve({ data: null }),
      admin
        .from("proofs")
        .select("*")
        .eq("order_id", row.id)
        .order("version", { ascending: true }),
      admin.from("print_files").select("*").eq("order_id", row.id),
      admin.from("profiles").select("*").eq("id", row.user_id).maybeSingle(),
    ]);

  return mapOrder(row, {
    product: product,
    design: design ? mapDesign(design, product) : undefined,
    proofs: (proofs || []).map(mapProof),
    printFiles: (printFiles || []).map(mapPrintFile),
    user: user ? mapProfile(user) : undefined,
  });
}

export async function advanceOrder(
  adminUser: SessionUser,
  orderId: string,
  toStatus: OrderStatus,
  note?: string
) {
  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();
  if (!order) throw new Error("Order not found");

  const from = order.status as OrderStatus;
  if (toStatus !== "cancelled") {
    const fromIdx = PIPELINE.indexOf(from);
    const toIdx = PIPELINE.indexOf(toStatus);
    if (toIdx < 0) throw new Error("Invalid status");
    if (toIdx < fromIdx - 1) {
      throw new Error("Cannot skip backwards more than one stage");
    }
  }

  const { error } = await admin
    .from("orders")
    .update({ status: toStatus, updated_at: new Date().toISOString() })
    .eq("id", orderId);
  if (error) throw new Error(error.message);

  await admin.from("order_events").insert({
    order_id: orderId,
    from_status: from,
    to_status: toStatus,
    note,
    actor_id: adminUser.id,
  });

  if (toStatus === "completed") {
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", order.user_id)
      .single();
    if (profile) {
      const mail = orderCompletedEmail(
        profile.full_name || "there",
        order.order_number
      );
      await sendAppEmail({
        to: profile.email,
        ...mail,
        meta: { orderId },
      });
    }
  }

  return getOrderById(orderId);
}

export async function requestProofChanges(
  user: SessionUser,
  orderId: string,
  message: string,
  canvasJson?: DesignTemplate
) {
  const admin = createAdminClient();
  const order = await getOrderById(orderId);
  if (!order) throw new Error("Order not found");
  if (order.userId !== user.id && user.role !== "admin") {
    throw new Error("Forbidden");
  }
  if (order.filesUnlocked) {
    throw new Error("Order already approved for production");
  }

  const proofs = order.proofs || [];
  const latest = [...proofs].sort((a, b) => b.version - a.version)[0];
  if (!latest) throw new Error("No proof to revise");

  await admin
    .from("proofs")
    .update({ status: "changes_requested", change_request: message })
    .eq("id", latest.id);

  const nextVersion = latest.version + 1;
  const designCanvas =
    canvasJson ||
    order.design?.canvasJson ||
    latest.canvasJson;

  await admin.from("proofs").insert({
    order_id: orderId,
    version: nextVersion,
    status: "pending",
    canvas_json: designCanvas,
  });

  if (canvasJson && order.designId) {
    await admin
      .from("designs")
      .update({
        canvas_json: canvasJson,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.designId);
  }

  await admin
    .from("orders")
    .update({ status: "proof", updated_at: new Date().toISOString() })
    .eq("id", orderId);

  const mail = proofChangesEmail(user.fullName, order.orderNumber, message);
  await sendAppEmail({
    to: user.email,
    ...mail,
    meta: { orderId, version: nextVersion },
  });

  return getOrderById(orderId);
}

export async function approveProof(
  user: SessionUser,
  orderId: string,
  version: number
) {
  const order = await getOrderById(orderId);
  if (!order) throw new Error("Order not found");
  if (order.userId !== user.id && user.role !== "admin") {
    throw new Error("Forbidden");
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { data: proof } = await admin
    .from("proofs")
    .select("*")
    .eq("order_id", orderId)
    .eq("version", version)
    .maybeSingle();
  if (!proof) throw new Error("Proof version not found");

  await admin
    .from("proofs")
    .update({
      status: "approved",
      approved_by: user.id,
      approved_at: now,
    })
    .eq("id", proof.id);

  await admin
    .from("orders")
    .update({
      files_unlocked: true,
      status: "production",
      updated_at: now,
    })
    .eq("id", orderId);

  if (order.designId) {
    await admin
      .from("designs")
      .update({ is_approved: true, updated_at: now })
      .eq("id", order.designId);
  }

  await admin.from("order_events").insert({
    order_id: orderId,
    from_status: "proof",
    to_status: "production",
    note: `Proof v${version} approved — print files unlocked`,
    actor_id: user.id,
  });

  await materialisePrintFiles(orderId);

  const mail = proofApprovedEmail(user.fullName, order.orderNumber);
  await sendAppEmail({
    to: user.email,
    ...mail,
    meta: { orderId, version },
  });

  return getOrderById(orderId);
}

async function materialisePrintFiles(orderId: string) {
  const order = await getOrderById(orderId);
  if (!order?.product || !order.filesUnlocked) return;

  const canvas =
    order.proofs?.find((p) => p.status === "approved")?.canvasJson ||
    order.design?.canvasJson ||
    order.product.template;

  const rows = order.variableDataCsv
    ? parseCsv(order.variableDataCsv)
    : undefined;

  const generated = await generatePrintFiles({
    orderId: order.orderNumber,
    orderNumber: order.orderNumber,
    product: order.product,
    canvas,
    variableRows: rows,
  });

  await ensurePrintBucket();
  const admin = createAdminClient();

  for (const file of generated) {
    const path = `${order.id}/${file.fileName}`;
    const { error: upErr } = await admin.storage
      .from("print-files")
      .upload(path, file.bytes, {
        contentType: file.mimeType,
        upsert: true,
      });
    if (upErr) {
      // Fallback: store tiny marker path still downloadable via admin API bytes cache
      console.error("storage upload failed", upErr.message);
    }
    await admin.from("print_files").insert({
      order_id: orderId,
      file_type: file.fileType,
      file_name: file.fileName,
      storage_path: path,
      file_size: file.bytes.byteLength,
    });

    // Keep a local mirror for reliable download in this runtime
    const { promises: fs } = await import("fs");
    const pathMod = await import("path");
    const dir = pathMod.join(process.cwd(), "data", "files");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(pathMod.join(dir, file.fileName), file.bytes);
  }
}

export async function reorderFromDesign(
  user: SessionUser,
  designId: string,
  quantity?: number
) {
  const admin = createAdminClient();
  const { data: design } = await admin
    .from("designs")
    .select("*")
    .eq("id", designId)
    .maybeSingle();
  if (!design) throw new Error("Design not found");
  if (design.user_id !== user.id) throw new Error("Forbidden");

  const config = {
    ...(design.config as ProductConfig),
    quantity: quantity || (design.config as ProductConfig).quantity,
  };

  return placeOrder(user, {
    productId: design.product_id,
    designId: design.id,
    config,
    canvasJson: design.canvas_json as DesignTemplate,
    demoPay: true,
  });
}

export async function getAnalytics() {
  const admin = createAdminClient();
  const { data: orders } = await admin.from("orders").select("*");
  const rows = orders || [];
  const paid = rows.filter((o) => o.payment_status === "paid");
  const revenue = paid.reduce((s, o) => s + Number(o.total), 0);
  const byStatus: Record<string, number> = {};
  const byDivision: Record<string, number> = {};
  for (const o of rows) {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    const product = getProductById(o.product_id);
    if (product) {
      byDivision[product.divisionId] =
        (byDivision[product.divisionId] || 0) + 1;
    }
  }
  const { count: customerCount } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "customer");

  const recent = await Promise.all(
    [...rows]
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .slice(0, 8)
      .map((o) => hydrateOrder(o))
  );

  return {
    orderCount: rows.length,
    revenue,
    paidCount: paid.length,
    customerCount: customerCount || 0,
    byStatus,
    byDivision,
    recent,
  };
}

export async function listDesigns(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("designs")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  return (data || []).map((d) =>
    mapDesign(d, getProductById(String(d.product_id)))
  );
}

export async function getInvoiceForOrder(
  orderId: string,
  userId: string,
  isAdmin: boolean
) {
  const order = await getOrderById(orderId);
  if (!order) throw new Error("Order not found");
  if (order.userId !== userId && !isAdmin) throw new Error("Forbidden");
  const admin = createAdminClient();
  const { data: invoice } = await admin
    .from("invoices")
    .select("*")
    .eq("order_id", orderId)
    .maybeSingle();
  if (!invoice) throw new Error("Invoice not found");
  return { invoice: mapInvoice(invoice), order };
}

export async function listOrderEvents(orderId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("order_events")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });
  return (data || []).map(mapEvent);
}

export async function downloadPrintFileBytes(storagePath: string, fileName: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("print-files")
    .download(storagePath);
  if (!error && data) {
    return Buffer.from(await data.arrayBuffer());
  }

  // Local mirror fallback (serverless / storage lag)
  const { promises: fs } = await import("fs");
  const pathMod = await import("path");
  const local = pathMod.join(process.cwd(), "data", "files", fileName);
  return fs.readFile(local);
}

export async function markOrderPaid(
  orderId: string,
  stripeSessionId: string
) {
  const admin = createAdminClient();
  const now = new Date().toISOString();
  await admin
    .from("orders")
    .update({
      payment_status: "paid",
      paid_at: now,
      stripe_session_id: stripeSessionId,
      status: "proof",
      updated_at: now,
    })
    .eq("id", orderId);
  await admin.from("order_events").insert({
    order_id: orderId,
    to_status: "proof",
    note: `Stripe payment confirmed (${stripeSessionId})`,
  });
}

// silence unused in case tree-shaking
void uid;
