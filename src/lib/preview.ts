import type { DesignElement, DesignTemplate } from "./types";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function elementToSvg(el: DesignElement): string {
  const transform =
    el.rotation && el.rotation !== 0
      ? ` transform="rotate(${el.rotation} ${el.x + el.width / 2} ${el.y + el.height / 2})"`
      : "";

  if (el.type === "shape") {
    if (el.shape === "circle") {
      return `<ellipse${transform} cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${escapeXml(el.fill || "#dddddd")}"/>`;
    }
    return `<rect${transform} x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" fill="${escapeXml(el.fill || "#dddddd")}"/>`;
  }

  if (el.type === "image" && el.src) {
    return `<image${transform} href="${escapeXml(el.src)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  if (el.type === "text") {
    const size = el.fontSize || 20;
    const weight = el.fontWeight || 600;
    const family = escapeXml(el.fontFamily || "Arial");
    const color = escapeXml(el.color || "#111111");
    const align = el.align || "left";
    const anchor =
      align === "center" ? "middle" : align === "right" ? "end" : "start";
    const x =
      align === "center"
        ? el.x + el.width / 2
        : align === "right"
          ? el.x + el.width
          : el.x;
    const y = el.y + size;
    const text = escapeXml(el.text || "");
    return `<text${transform} x="${x}" y="${y}" text-anchor="${anchor}" font-family="${family}, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${text}</text>`;
  }

  return "";
}

/** Build a lightweight SVG data-URL preview from saved canvas JSON (works without a browser canvas). */
export function canvasToSvgDataUrl(template: DesignTemplate): string {
  const w = Math.max(1, template.artboardWidth || 600);
  const h = Math.max(1, template.artboardHeight || 600);
  const bg = escapeXml(template.background || "#ffffff");
  const parts = (template.elements || []).map(elementToSvg).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/>${parts}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function resolvePreviewUrl(
  previewUrl: string | null | undefined,
  canvasJson: DesignTemplate | null | undefined
): string | undefined {
  if (previewUrl && previewUrl.length > 32) return previewUrl;
  if (canvasJson?.elements?.length || canvasJson?.background) {
    return canvasToSvgDataUrl(canvasJson);
  }
  return undefined;
}

/** Max stored preview size (JPEG thumbnails are typically 20–80KB). */
export const PREVIEW_MAX_CHARS = 700_000;

export function sanitizeStoredPreview(previewUrl?: string | null) {
  if (!previewUrl) return undefined;
  if (previewUrl.length > PREVIEW_MAX_CHARS) return undefined;
  return previewUrl;
}
