import { PDFDocument, rgb, StandardFonts, degrees } from "pdf-lib";
import type { DesignElement, DesignTemplate, Product } from "./types";
import { applyVariableRow } from "./fit-text";
import { printFileName } from "./utils";
import { rasteriseDesignPng } from "./png-encode";

export interface GeneratedFile {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  fileType: "pdf" | "png" | "csv_bundle";
}

/**
 * Server-side print-file generation.
 * Outputs follow: OrderID_ProductType_Date_Output
 */
export async function generatePrintFiles(opts: {
  orderId: string;
  orderNumber: string;
  product: Product;
  canvas: DesignTemplate;
  variableRows?: Record<string, string>[];
  sizeId?: string;
}): Promise<GeneratedFile[]> {
  const { orderId, product, canvas, variableRows, sizeId } = opts;
  const date = new Date();
  const typeSlug = product.slug.replace(/-/g, "");
  const files: GeneratedFile[] = [];
  const size =
    product.sizeOptions.find((s) => s.id === sizeId) || product.sizeOptions[0];

  // If customer uploaded finished PDF/AI artwork, include the original bytes
  if (canvas.uploadedArtwork?.dataUrl) {
    const raw = dataUrlToBytes(canvas.uploadedArtwork.dataUrl);
    if (raw) {
      const ext =
        canvas.uploadedArtwork.fileName.split(".").pop()?.toLowerCase() ||
        "bin";
      const mime = canvas.uploadedArtwork.mimeType || "application/octet-stream";
      files.push({
        fileName: `${printFileName(orderId, typeSlug, date, "UploadedArtwork")}.${ext}`,
        mimeType: mime,
        bytes: raw,
        fileType: mime.includes("pdf") ? "pdf" : "csv_bundle",
      });
    }
  }

  if (variableRows?.length && product.supportsVariableData) {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await pdf.embedFont(StandardFonts.Helvetica);

    for (const row of variableRows) {
      const fitted = applyVariableRow(
        canvas.elements,
        product.template.placeholders,
        row
      );
      const pageCanvas = { ...canvas, elements: fitted };
      await drawPage(pdf, pageCanvas, product, size, font, fontReg);
    }

    const bytes = await pdf.save();
    files.push({
      fileName: `${printFileName(orderId, typeSlug, date, "VariableData")}.pdf`,
      mimeType: "application/pdf",
      bytes,
      fileType: "pdf",
    });

    const headers = Array.from(
      new Set(variableRows.flatMap((r) => Object.keys(r)))
    );
    const csv = [
      headers.join(","),
      ...variableRows.map((r) =>
        headers.map((h) => csvEscape(r[h] ?? "")).join(",")
      ),
    ].join("\n");
    files.push({
      fileName: `${printFileName(orderId, typeSlug, date, "Data")}.csv`,
      mimeType: "text/csv",
      bytes: new TextEncoder().encode(csv),
      fileType: "csv_bundle",
    });
  } else {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await pdf.embedFont(StandardFonts.Helvetica);
    await drawPage(pdf, canvas, product, size, font, fontReg);
    const bytes = await pdf.save();
    files.push({
      fileName: `${printFileName(orderId, typeSlug, date, "PrintReady")}.pdf`,
      mimeType: "application/pdf",
      bytes,
      fileType: "pdf",
    });
  }

  // Real PNG production preview (PRD: high-resolution PDF and PNG)
  const pngBytes = rasteriseDesignPng(canvas, product);
  files.push({
    fileName: `${printFileName(orderId, typeSlug, date, "Preview")}.png`,
    mimeType: "image/png",
    bytes: pngBytes,
    fileType: "png",
  });

  return files;
}

async function drawPage(
  pdf: PDFDocument,
  canvas: DesignTemplate,
  product: Product,
  size: { widthMm: number; heightMm: number } | undefined,
  fontBold: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontReg: Awaited<ReturnType<PDFDocument["embedFont"]>>
) {
  const bleedPt = product.bleedMm * 2.83465;
  const widthPt = (size?.widthMm ?? 100) * 2.83465 + bleedPt * 2;
  const heightPt = (size?.heightMm ?? 100) * 2.83465 + bleedPt * 2;
  const page = pdf.addPage([widthPt, heightPt]);

  const bg = hexToRgb(canvas.background || "#ffffff");
  page.drawRectangle({
    x: 0,
    y: 0,
    width: widthPt,
    height: heightPt,
    color: rgb(bg.r, bg.g, bg.b),
  });

  const sx = (widthPt - bleedPt * 2) / canvas.artboardWidth;
  const sy = (heightPt - bleedPt * 2) / canvas.artboardHeight;

  for (const el of canvas.elements) {
    const rotation = el.rotation || 0;
    if (el.type === "text" && el.text) {
      const color = hexToRgb(el.color || "#111111");
      const fontSize = (el.fontSize || 16) * Math.min(sx, sy);
      const font = (el.fontWeight || 400) >= 600 ? fontBold : fontReg;
      const textWidth = font.widthOfTextAtSize(el.text, fontSize);
      let x = bleedPt + el.x * sx;
      if (el.align === "center") {
        x = bleedPt + el.x * sx + (el.width * sx - textWidth) / 2;
      } else if (el.align === "right") {
        x = bleedPt + el.x * sx + el.width * sx - textWidth;
      }
      const y =
        heightPt - bleedPt - el.y * sy - fontSize - (el.height * sy - fontSize) / 2;

      page.drawText(el.text, {
        x: Math.max(bleedPt, x),
        y: Math.max(bleedPt, y),
        size: fontSize,
        font,
        color: rgb(color.r, color.g, color.b),
        rotate: degrees(rotation),
      });
    }

    if (el.type === "shape") {
      const fill = hexToRgb(el.fill || el.color || "#cccccc");
      page.drawRectangle({
        x: bleedPt + el.x * sx,
        y: heightPt - bleedPt - el.y * sy - el.height * sy,
        width: el.width * sx,
        height: el.height * sy,
        color: rgb(fill.r, fill.g, fill.b),
        rotate: degrees(rotation),
      });
    }
  }

  page.drawText(
    `Bleed ${product.bleedMm}mm · ${product.dpi}dpi · ${size?.widthMm ?? "?"}×${size?.heightMm ?? "?"}mm`,
    {
      x: bleedPt,
      y: 4,
      size: 6,
      font: fontReg,
      color: rgb(0.6, 0.6, 0.6),
    }
  );
}

function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const match = /^data:([^;]+);base64,([\s\S]+)$/.exec(dataUrl);
  if (!match) return null;
  try {
    return Uint8Array.from(Buffer.from(match[2], "base64"));
  } catch {
    return null;
  }
}

function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full || "ffffff", 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

function csvEscape(s: string) {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = (cols[i] ?? "").trim();
    });
    return row;
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else inQ = !inQ;
    } else if (c === "," && !inQ) {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out;
}
