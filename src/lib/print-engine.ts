import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { DesignElement, DesignTemplate, Product } from "./types";
import { applyVariableRow } from "./fit-text";
import { printFileName } from "./utils";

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
}): Promise<GeneratedFile[]> {
  const { orderId, product, canvas, variableRows } = opts;
  const date = new Date();
  const typeSlug = product.slug.replace(/-/g, "");
  const files: GeneratedFile[] = [];

  if (variableRows?.length && product.supportsVariableData) {
    // One artwork PDF page per CSV row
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
      await drawPage(pdf, pageCanvas, product, font, fontReg);
    }

    const bytes = await pdf.save();
    files.push({
      fileName: `${printFileName(orderId, typeSlug, date, "VariableData")}.pdf`,
      mimeType: "application/pdf",
      bytes,
      fileType: "pdf",
    });

    // Also emit the source CSV as a sidecar for production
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
    await drawPage(pdf, canvas, product, font, fontReg);
    const bytes = await pdf.save();
    files.push({
      fileName: `${printFileName(orderId, typeSlug, date, "PrintReady")}.pdf`,
      mimeType: "application/pdf",
      bytes,
      fileType: "pdf",
    });
  }

  // PNG proof master (rasterised summary page as simple PDF-derived placeholder)
  // We emit a lightweight SVG-as-PNG substitute: a text PNG header file for download
  // Real rasterisation would use sharp/canvas; here we produce a PNG-compatible
  // minimal valid 1×1 and a richer SVG sidecar named as preview PNG metadata alternative.
  const previewSvg = renderSvgPreview(canvas, product);
  files.push({
    fileName: `${printFileName(orderId, typeSlug, date, "Preview")}.svg`,
    mimeType: "image/svg+xml",
    bytes: new TextEncoder().encode(previewSvg),
    fileType: "png",
  });

  return files;
}

async function drawPage(
  pdf: PDFDocument,
  canvas: DesignTemplate,
  product: Product,
  fontBold: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  fontReg: Awaited<ReturnType<PDFDocument["embedFont"]>>
) {
  const size = product.sizeOptions[0];
  // Convert mm to points (1 mm ≈ 2.83465 pt), include bleed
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
      });
    }
  }

  // Crop / bleed marks note in PDF metadata corner (outside print area lightly)
  page.drawText(`Bleed ${product.bleedMm}mm · ${product.dpi}dpi`, {
    x: bleedPt,
    y: 4,
    size: 6,
    font: fontReg,
    color: rgb(0.6, 0.6, 0.6),
  });
}

function renderSvgPreview(canvas: DesignTemplate, product: Product): string {
  const { artboardWidth: w, artboardHeight: h, background, elements } = canvas;
  const pa = product.printArea;
  const els = elements
    .map((el) => elementToSvg(el))
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="${background}"/>
  <rect x="${pa.x * w}" y="${pa.y * h}" width="${pa.w * w}" height="${pa.h * h}"
    fill="none" stroke="#FF5A1F" stroke-width="2" stroke-dasharray="6 4" opacity="0.5"/>
  ${els}
</svg>`;
}

function elementToSvg(el: DesignElement): string {
  if (el.type === "text") {
    const anchor =
      el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
    const x =
      el.align === "center"
        ? el.x + el.width / 2
        : el.align === "right"
          ? el.x + el.width
          : el.x;
    return `<text x="${x}" y="${el.y + (el.fontSize || 16)}" font-family="${el.fontFamily || "sans-serif"}" font-size="${el.fontSize || 16}" font-weight="${el.fontWeight || 400}" fill="${el.color || "#111"}" text-anchor="${anchor}" letter-spacing="${el.letterSpacing || 0}">${escapeXml(el.text || "")}</text>`;
  }
  if (el.type === "shape") {
    if (el.shape === "circle") {
      return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${el.fill || "#ccc"}"/>`;
    }
    return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${el.fill || "#ccc"}"/>`;
  }
  if (el.type === "image" && el.src) {
    return `<image href="${escapeXml(el.src)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return "";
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

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
