import { PNG } from "pngjs";
import type { DesignElement, DesignTemplate, Product } from "./types";

/**
 * Rasterise a design template to a real PNG buffer (server-side).
 * Used for production Preview PNG output required by the PRD.
 */
export function rasteriseDesignPng(
  canvas: DesignTemplate,
  product: Product,
  maxEdge = 1200
): Buffer {
  const scale = Math.min(
    1,
    maxEdge / Math.max(canvas.artboardWidth, canvas.artboardHeight)
  );
  const width = Math.max(1, Math.round(canvas.artboardWidth * scale));
  const height = Math.max(1, Math.round(canvas.artboardHeight * scale));

  const png = new PNG({ width, height });
  const bg = hexToRgba(canvas.background || "#ffffff");
  fillRect(png, 0, 0, width, height, bg);

  for (const el of canvas.elements) {
    drawElement(png, el, scale);
  }

  // Print-area guide (subtle)
  const pa = product.printArea;
  strokeRect(
    png,
    Math.round(pa.x * width),
    Math.round(pa.y * height),
    Math.round(pa.w * width),
    Math.round(pa.h * height),
    { r: 255, g: 90, b: 31, a: 160 }
  );

  return PNG.sync.write(png);
}

function drawElement(png: PNG, el: DesignElement, scale: number) {
  const x = Math.round(el.x * scale);
  const y = Math.round(el.y * scale);
  const w = Math.max(1, Math.round(el.width * scale));
  const h = Math.max(1, Math.round(el.height * scale));
  const rot = ((el.rotation || 0) * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (el.type === "shape") {
    const fill = hexToRgba(el.fill || el.color || "#cccccc");
    if (el.shape === "circle") {
      fillEllipse(png, cx, cy, w / 2, h / 2, fill, rot);
    } else {
      fillRotatedRect(png, cx, cy, w, h, fill, rot);
    }
    return;
  }

  if (el.type === "text" && el.text) {
    const color = hexToRgba(el.color || "#111111");
    const fontSize = Math.max(8, Math.round((el.fontSize || 16) * scale));
    drawBitmapText(png, el.text, x, y, w, h, fontSize, color, el.align || "left");
    return;
  }

  if (el.type === "image") {
    // Placeholder plate for embedded images (full raster of data URLs is optional)
    fillRotatedRect(png, cx, cy, w, h, { r: 230, g: 230, b: 226, a: 255 }, rot);
    strokeRect(png, x, y, w, h, { r: 120, g: 120, b: 120, a: 200 });
  }
}

function drawBitmapText(
  png: PNG,
  text: string,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  fontSize: number,
  color: Rgba,
  align: "left" | "center" | "right"
) {
  const glyphW = Math.max(4, Math.floor(fontSize * 0.55));
  const glyphH = Math.max(6, fontSize);
  const totalW = text.length * glyphW;
  let cursorX = x;
  if (align === "center") cursorX = x + Math.max(0, (boxW - totalW) / 2);
  if (align === "right") cursorX = x + Math.max(0, boxW - totalW);
  const baseline = y + Math.min(boxH - 2, Math.floor(boxH / 2 + glyphH / 3));

  for (const ch of text) {
    // Simple block glyph — readable production preview mark
    fillRect(
      png,
      Math.round(cursorX),
      Math.round(baseline - glyphH),
      Math.max(2, glyphW - 2),
      glyphH,
      color
    );
    // Cut a notch so letters aren't solid bricks
    fillRect(
      png,
      Math.round(cursorX + 1),
      Math.round(baseline - glyphH + 2),
      Math.max(1, glyphW - 4),
      Math.max(1, glyphH - 4),
      { r: 255, g: 255, b: 255, a: 40 }
    );
    cursorX += glyphW;
  }
}

type Rgba = { r: number; g: number; b: number; a: number };

function hexToRgba(hex: string): Rgba {
  const h = hex.replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
    a: 255,
  };
}

function setPixel(png: PNG, x: number, y: number, c: Rgba) {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return;
  const idx = (png.width * y + x) << 2;
  const srcA = c.a / 255;
  const dstA = png.data[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  png.data[idx] = Math.round(
    (c.r * srcA + png.data[idx] * dstA * (1 - srcA)) / outA
  );
  png.data[idx + 1] = Math.round(
    (c.g * srcA + png.data[idx + 1] * dstA * (1 - srcA)) / outA
  );
  png.data[idx + 2] = Math.round(
    (c.b * srcA + png.data[idx + 2] * dstA * (1 - srcA)) / outA
  );
  png.data[idx + 3] = Math.round(outA * 255);
}

function fillRect(
  png: PNG,
  x: number,
  y: number,
  w: number,
  h: number,
  c: Rgba
) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(png.width, Math.ceil(x + w));
  const y1 = Math.min(png.height, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPixel(png, xx, yy, c);
  }
}

function strokeRect(
  png: PNG,
  x: number,
  y: number,
  w: number,
  h: number,
  c: Rgba
) {
  fillRect(png, x, y, w, 1, c);
  fillRect(png, x, y + h - 1, w, 1, c);
  fillRect(png, x, y, 1, h, c);
  fillRect(png, x + w - 1, y, 1, h, c);
}

function fillRotatedRect(
  png: PNG,
  cx: number,
  cy: number,
  w: number,
  h: number,
  c: Rgba,
  rot: number
) {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.ceil(Math.hypot(hw, hh));
  for (let yy = -radius; yy <= radius; yy++) {
    for (let xx = -radius; xx <= radius; xx++) {
      const lx = xx * cos + yy * sin;
      const ly = -xx * sin + yy * cos;
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
        setPixel(png, Math.round(cx + xx), Math.round(cy + yy), c);
      }
    }
  }
}

function fillEllipse(
  png: PNG,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  c: Rgba,
  rot: number
) {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const radius = Math.ceil(Math.max(rx, ry));
  for (let yy = -radius; yy <= radius; yy++) {
    for (let xx = -radius; xx <= radius; xx++) {
      const lx = xx * cos + yy * sin;
      const ly = -xx * sin + yy * cos;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) {
        setPixel(png, Math.round(cx + xx), Math.round(cy + yy), c);
      }
    }
  }
}

/** Tiny helper kept for callers that only need a valid empty PNG. */
export function solidPng(width: number, height: number, hex = "#ffffff"): Buffer {
  const png = new PNG({ width, height });
  fillRect(png, 0, 0, width, height, hexToRgba(hex));
  return PNG.sync.write(png);
}
