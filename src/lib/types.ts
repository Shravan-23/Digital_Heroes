export type UserRole = "customer" | "admin" | "visitor";

export type OrderStatus =
  | "quote"
  | "order"
  | "artwork"
  | "proof"
  | "production"
  | "completed"
  | "cancelled";

export type ProofStatus =
  | "pending"
  | "changes_requested"
  | "approved"
  | "rejected";

export interface SizeOption {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  priceFactor: number;
}

export interface MaterialOption {
  id: string;
  label: string;
  priceFactor: number;
  note?: string;
}

export interface VolumeDiscount {
  minQty: number;
  discountPct: number;
}

export interface PrintArea {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProductDivision {
  id: string;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  sortOrder: number;
  galleryImages: string[];
}

export interface Product {
  id: string;
  divisionId: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  sizeOptions: SizeOption[];
  materialOptions: MaterialOption[];
  orientationOptions: ("portrait" | "landscape")[];
  volumeDiscounts: VolumeDiscount[];
  minQty: number;
  maxQty: number;
  printArea: PrintArea;
  bleedMm: number;
  dpi: number;
  supportsVariableData: boolean;
  template: DesignTemplate;
  isActive: boolean;
}

export interface DesignElement {
  id: string;
  type: "text" | "image" | "shape";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  // text
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  align?: "left" | "center" | "right";
  letterSpacing?: number;
  // image
  src?: string;
  // shape
  fill?: string;
  shape?: "rect" | "circle";
  locked?: boolean;
}

export interface UploadedArtwork {
  fileName: string;
  mimeType: string;
  /** data URL (kept under size cap for DB-friendly orders) */
  dataUrl: string;
}

export interface DesignTemplate {
  artboardWidth: number;
  artboardHeight: number;
  background: string;
  elements: DesignElement[];
  placeholders?: PlaceholderRule[];
  /** Finished artwork uploaded instead of (or alongside) in-browser design */
  uploadedArtwork?: UploadedArtwork;
}

export interface PlaceholderRule {
  elementId: string;
  name: string;
  minFontSize: number;
  maxFontSize: number;
  shrinkToFit: boolean;
  trackingRange: [number, number];
}

export interface ProductConfig {
  sizeId: string;
  materialId: string;
  orientation: "portrait" | "landscape";
  quantity: number;
  notes?: string;
}

export interface PriceBreakdown {
  basePrice: number;
  sizeFactor: number;
  materialFactor: number;
  unitPrice: number;
  quantity: number;
  discountPct: number;
  subtotal: number;
  taxPct: number;
  taxAmount: number;
  total: number;
  currency: string;
  perUnitFinal: number;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  company?: string;
  phone?: string;
  role: "customer" | "admin";
  createdAt: string;
}

export interface Design {
  id: string;
  userId: string;
  productId: string;
  name: string;
  config: ProductConfig;
  canvasJson: DesignTemplate;
  previewUrl?: string;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
  product?: Product;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  productId: string;
  designId?: string;
  status: OrderStatus;
  config: ProductConfig;
  quantity: number;
  unitPrice: number;
  discountPct: number;
  subtotal: number;
  taxPct: number;
  taxAmount: number;
  total: number;
  currency: string;
  paymentStatus: string;
  stripeSessionId?: string;
  paidAt?: string;
  filesUnlocked: boolean;
  productionNotes?: string;
  accountingPayload?: Record<string, unknown>;
  variableDataCsv?: string;
  createdAt: string;
  updatedAt: string;
  product?: Product;
  design?: Design;
  proofs?: Proof[];
  printFiles?: PrintFile[];
  user?: Profile;
}

export interface Proof {
  id: string;
  orderId: string;
  version: number;
  status: ProofStatus;
  previewUrl?: string;
  canvasJson: DesignTemplate;
  changeRequest?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface PrintFile {
  id: string;
  orderId: string;
  fileType: "pdf" | "png" | "csv_bundle";
  fileName: string;
  storagePath: string;
  fileSize?: number;
  createdAt: string;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  fromStatus?: OrderStatus;
  toStatus: OrderStatus;
  note?: string;
  actorId?: string;
  createdAt: string;
}

export interface Invoice {
  id: string;
  orderId: string;
  invoiceNumber: string;
  issuedAt: string;
  pdfPath?: string;
  lineItems: Array<{
    description: string;
    qty: number;
    unitPrice: number;
    total: number;
  }>;
}

export const PIPELINE: OrderStatus[] = [
  "quote",
  "order",
  "artwork",
  "proof",
  "production",
  "completed",
];

export const TAX_PCT = 20;
export const CURRENCY = "GBP";
