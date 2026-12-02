import type { DesignElement, PlaceholderRule } from "./types";

/**
 * Per-placeholder fitting: shrink-to-fit, tracking, min/max font size
 * so variable content always stays inside the print area box.
 */
export function fitPlaceholder(
  element: DesignElement,
  value: string,
  rule: PlaceholderRule,
  measureWidth: (text: string, fontSize: number, tracking: number) => number
): DesignElement {
  let fontSize = Math.min(
    rule.maxFontSize,
    element.fontSize ?? rule.maxFontSize
  );
  let tracking = element.letterSpacing ?? 0;
  const [trackMin, trackMax] = rule.trackingRange;

  if (!rule.shrinkToFit) {
    return { ...element, text: value, fontSize, letterSpacing: tracking };
  }

  const maxW = element.width;

  while (fontSize > rule.minFontSize) {
    const w = measureWidth(value, fontSize, tracking);
    if (w <= maxW) break;
    fontSize -= 1;
  }

  // If still overflowing, tighten tracking
  let w = measureWidth(value, fontSize, tracking);
  while (w > maxW && tracking > trackMin) {
    tracking -= 0.5;
    w = measureWidth(value, fontSize, tracking);
  }

  // Last resort: widen tracking only if underfilled and user prefers airy type
  if (w < maxW * 0.55 && tracking < trackMax) {
    while (tracking < trackMax) {
      const next = measureWidth(value, fontSize, tracking + 0.5);
      if (next > maxW) break;
      tracking += 0.5;
    }
  }

  return {
    ...element,
    text: value,
    fontSize: Math.max(rule.minFontSize, fontSize),
    letterSpacing: tracking,
  };
}

/** Approximate canvas text width without DOM (server-side CSV merge). */
export function approxTextWidth(
  text: string,
  fontSize: number,
  tracking = 0
): number {
  // Average glyph width heuristic for condensed display faces
  const avg = fontSize * 0.58;
  return text.length * avg + Math.max(0, text.length - 1) * tracking;
}

export function applyVariableRow(
  elements: DesignElement[],
  rules: PlaceholderRule[] | undefined,
  row: Record<string, string>
): DesignElement[] {
  if (!rules?.length) return elements;

  return elements.map((el) => {
    const rule = rules.find((r) => r.elementId === el.id);
    if (!rule) return el;
    const key = rule.name;
    const alt = rule.elementId;
    const value = row[key] ?? row[alt] ?? row[key.toLowerCase()] ?? el.text ?? "";
    return fitPlaceholder(el, String(value), rule, approxTextWidth);
  });
}
