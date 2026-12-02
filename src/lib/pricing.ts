import type { PriceBreakdown, Product, ProductConfig } from "./types";
import { CURRENCY, TAX_PCT } from "./types";

/**
 * Instant per-unit pricing engine.
 * unit = base × sizeFactor × materialFactor
 * volume discount applied from quantity floors
 * totals are VAT-inclusive at checkout confirmation
 */
export function calculatePrice(
  product: Product,
  config: ProductConfig
): PriceBreakdown {
  const size = product.sizeOptions.find((s) => s.id === config.sizeId);
  const material = product.materialOptions.find(
    (m) => m.id === config.materialId
  );

  if (!size) throw new Error("Invalid size selection");
  if (!material) throw new Error("Invalid material selection");

  const qty = clamp(
    Math.floor(config.quantity || product.minQty),
    product.minQty,
    product.maxQty
  );

  const unitPrice = round2(
    product.basePrice * size.priceFactor * material.priceFactor
  );

  const discountPct = resolveVolumeDiscount(product, qty);
  const discountedUnit = round2(unitPrice * (1 - discountPct / 100));
  const subtotal = round2(discountedUnit * qty);
  const taxAmount = round2(subtotal * (TAX_PCT / 100));
  const total = round2(subtotal + taxAmount);

  return {
    basePrice: product.basePrice,
    sizeFactor: size.priceFactor,
    materialFactor: material.priceFactor,
    unitPrice,
    quantity: qty,
    discountPct,
    subtotal,
    taxPct: TAX_PCT,
    taxAmount,
    total,
    currency: CURRENCY,
    perUnitFinal: discountedUnit,
  };
}

function resolveVolumeDiscount(product: Product, qty: number): number {
  const tiers = [...product.volumeDiscounts].sort(
    (a, b) => b.minQty - a.minQty
  );
  for (const tier of tiers) {
    if (qty >= tier.minQty) return tier.discountPct;
  }
  return 0;
}

export function formatMoney(
  amount: number,
  currency: string = CURRENCY
): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Xero-ready accounting payload shape */
export function toAccountingPayload(
  orderNumber: string,
  contactName: string,
  contactEmail: string,
  lineDescription: string,
  qty: number,
  unitPrice: number,
  taxPct: number,
  total: number
) {
  return {
    Type: "ACCREC",
    Contact: { Name: contactName, EmailAddress: contactEmail },
    Date: new Date().toISOString().slice(0, 10),
    DueDate: new Date().toISOString().slice(0, 10),
    LineAmountTypes: "Exclusive",
    Reference: orderNumber,
    Status: "AUTHORISED",
    LineItems: [
      {
        Description: lineDescription,
        Quantity: qty,
        UnitAmount: unitPrice,
        AccountCode: "200",
        TaxType: "OUTPUT2",
        TaxAmount: round2(unitPrice * qty * (taxPct / 100)),
      },
    ],
    Total: total,
    CurrencyCode: CURRENCY,
  };
}
