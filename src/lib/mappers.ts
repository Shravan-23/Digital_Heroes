import { resolvePreviewUrl } from "./preview";
import type {
  Design,
  DesignTemplate,
  Invoice,
  Order,
  OrderEvent,
  OrderStatus,
  PrintFile,
  Product,
  ProductConfig,
  Profile,
  Proof,
  ProofStatus,
} from "./types";

export function mapProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name || ""),
    company: row.company ? String(row.company) : undefined,
    phone: row.phone ? String(row.phone) : undefined,
    role: row.role === "admin" ? "admin" : "customer",
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function mapDesign(row: Record<string, unknown>, product?: Product): Design {
  const canvasJson = (row.canvas_json || {}) as DesignTemplate;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    productId: String(row.product_id),
    name: String(row.name),
    config: (row.config || {}) as ProductConfig,
    canvasJson,
    previewUrl: resolvePreviewUrl(
      row.preview_url ? String(row.preview_url) : undefined,
      canvasJson
    ),
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    product,
  };
}

export function mapProof(row: Record<string, unknown>): Proof {
  const canvasJson = (row.canvas_json || {}) as DesignTemplate;
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    version: Number(row.version),
    status: row.status as ProofStatus,
    previewUrl: resolvePreviewUrl(
      row.preview_url ? String(row.preview_url) : undefined,
      canvasJson
    ),
    canvasJson,
    changeRequest: row.change_request ? String(row.change_request) : undefined,
    approvedBy: row.approved_by ? String(row.approved_by) : undefined,
    approvedByName: row.approved_by_name
      ? String(row.approved_by_name)
      : undefined,
    approvedAt: row.approved_at ? String(row.approved_at) : undefined,
    createdAt: String(row.created_at),
  };
}

export function mapPrintFile(row: Record<string, unknown>): PrintFile {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    fileType: row.file_type as PrintFile["fileType"],
    fileName: String(row.file_name),
    storagePath: String(row.storage_path),
    fileSize: row.file_size ? Number(row.file_size) : undefined,
    createdAt: String(row.created_at),
  };
}

export function mapOrder(
  row: Record<string, unknown>,
  extras?: {
    product?: Product;
    design?: Design;
    proofs?: Proof[];
    printFiles?: PrintFile[];
    user?: Profile;
  }
): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: String(row.user_id),
    productId: String(row.product_id),
    designId: row.design_id ? String(row.design_id) : undefined,
    status: row.status as OrderStatus,
    config: (row.config || {}) as ProductConfig,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    discountPct: Number(row.discount_pct || 0),
    subtotal: Number(row.subtotal),
    taxPct: Number(row.tax_pct),
    taxAmount: Number(row.tax_amount),
    total: Number(row.total),
    currency: String(row.currency || "GBP"),
    paymentStatus: String(row.payment_status || "pending"),
    stripeSessionId: row.stripe_session_id
      ? String(row.stripe_session_id)
      : undefined,
    paidAt: row.paid_at ? String(row.paid_at) : undefined,
    filesUnlocked: Boolean(row.files_unlocked),
    productionNotes: row.production_notes
      ? String(row.production_notes)
      : undefined,
    accountingPayload: (row.accounting_payload || undefined) as
      | Record<string, unknown>
      | undefined,
    variableDataCsv: row.variable_data_csv
      ? String(row.variable_data_csv)
      : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    product: extras?.product,
    design: extras?.design,
    proofs: extras?.proofs,
    printFiles: extras?.printFiles,
    user: extras?.user,
  };
}

export function mapInvoice(row: Record<string, unknown>): Invoice {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    invoiceNumber: String(row.invoice_number),
    issuedAt: String(row.issued_at),
    pdfPath: row.pdf_path ? String(row.pdf_path) : undefined,
    lineItems: (row.line_items || []) as Invoice["lineItems"],
  };
}

export function mapEvent(row: Record<string, unknown>): OrderEvent {
  return {
    id: String(row.id),
    orderId: String(row.order_id),
    fromStatus: row.from_status
      ? (row.from_status as OrderStatus)
      : undefined,
    toStatus: row.to_status as OrderStatus,
    note: row.note ? String(row.note) : undefined,
    actorId: row.actor_id ? String(row.actor_id) : undefined,
    createdAt: String(row.created_at),
  };
}

export function productToRow(product: Product) {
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
