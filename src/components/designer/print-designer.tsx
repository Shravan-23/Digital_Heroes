"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DesignElement, DesignTemplate, PrintArea, Product, ProductConfig } from "@/lib/types";
import { calculatePrice, formatMoney } from "@/lib/pricing";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { uid } from "@/lib/utils";
import { useRouter } from "next/navigation";

const FONTS = ["Space Grotesk", "IBM Plex Sans", "Georgia", "Courier New"];

type Props = {
  product: Product;
  initialConfig?: ProductConfig;
  initialCanvas?: DesignTemplate;
  designId?: string;
};

export function PrintDesigner({
  product,
  initialConfig,
  initialCanvas,
  designId,
}: Props) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [config, setConfig] = useState<ProductConfig>(
    initialConfig ?? {
      sizeId: product.sizeOptions[0].id,
      materialId: product.materialOptions[0].id,
      orientation: product.orientationOptions[0],
      quantity: Math.max(product.minQty, product.supportsVariableData ? 50 : 100),
    }
  );

  const [canvas, setCanvas] = useState<DesignTemplate>(
    initialCanvas ?? structuredClone(product.template)
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    canvas.elements[0]?.id ?? null
  );
  const [mode, setMode] = useState<"design" | "upload">("design");
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState(
    product.supportsVariableData
      ? "Race number,Rider name\n001,Alex Morgan\n014,Sam Rivera\n107,Chris Patel"
      : ""
  );
  const [designName, setDesignName] = useState(`${product.name} draft`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState<{
    id: string;
    ox: number;
    oy: number;
  } | null>(null);

  const price = useMemo(
    () => calculatePrice(product, config),
    [product, config]
  );
  const selected = canvas.elements.find((e) => e.id === selectedId) ?? null;
  const printArea = product.printArea;

  const draw = useCallback(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const { artboardWidth: w, artboardHeight: h } = canvas;
    el.width = w;
    el.height = h;

    ctx.fillStyle = canvas.background || "#fff";
    ctx.fillRect(0, 0, w, h);

    // print area overlay
    const pa = {
      x: printArea.x * w,
      y: printArea.y * h,
      w: printArea.w * w,
      h: printArea.h * h,
    };
    ctx.fillStyle = "rgba(18,18,18,0.045)";
    ctx.fillRect(0, 0, w, h);
    ctx.clearRect(pa.x, pa.y, pa.w, pa.h);
    ctx.fillStyle = canvas.background || "#fff";
    ctx.fillRect(pa.x, pa.y, pa.w, pa.h);

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "#FF5A1F";
    ctx.lineWidth = 2;
    ctx.strokeRect(pa.x, pa.y, pa.w, pa.h);
    ctx.setLineDash([]);

    for (const item of canvas.elements) {
      drawElement(ctx, item, item.id === selectedId);
    }

    ctx.fillStyle = "rgba(255,90,31,0.9)";
    ctx.font = "600 11px IBM Plex Sans";
    ctx.fillText("PRINT AREA", pa.x + 8, pa.y + 16);
  }, [canvas, printArea, selectedId]);

  useEffect(() => {
    draw();
  }, [draw]);

  function updateElement(id: string, patch: Partial<DesignElement>) {
    setCanvas((prev) => ({
      ...prev,
      elements: prev.elements.map((e) => {
        if (e.id !== id) return e;
        const next = { ...e, ...patch };
        return clampToPrintArea(next, printArea, prev.artboardWidth, prev.artboardHeight);
      }),
    }));
  }

  function addText() {
    const el: DesignElement = clampToPrintArea(
      {
        id: uid("txt"),
        type: "text",
        x: canvas.artboardWidth * printArea.x + 24,
        y: canvas.artboardHeight * printArea.y + 24,
        width: 200,
        height: 40,
        rotation: 0,
        text: "New text",
        fontFamily: "Space Grotesk",
        fontSize: 24,
        fontWeight: 600,
        color: "#111111",
        align: "left",
      },
      printArea,
      canvas.artboardWidth,
      canvas.artboardHeight
    );
    setCanvas((c) => ({ ...c, elements: [...c.elements, el] }));
    setSelectedId(el.id);
  }

  function removeSelected() {
    if (!selectedId) return;
    setCanvas((c) => ({
      ...c,
      elements: c.elements.filter((e) => e.id !== selectedId),
    }));
    setSelectedId(null);
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (mode !== "design") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = canvas.artboardWidth / rect.width;
    const scaleY = canvas.artboardHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const hit = [...canvas.elements]
      .reverse()
      .find(
        (el) =>
          x >= el.x && x <= el.x + el.width && y >= el.y && y <= el.y + el.height
      );

    if (hit) {
      setSelectedId(hit.id);
      setDrag({ id: hit.id, ox: x - hit.x, oy: y - hit.y });
      e.currentTarget.setPointerCapture(e.pointerId);
    } else {
      setSelectedId(null);
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = canvas.artboardWidth / rect.width;
    const scaleY = canvas.artboardHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX - drag.ox;
    const y = (e.clientY - rect.top) * scaleY - drag.oy;
    updateElement(drag.id, { x, y });
  }

  function onPointerUp() {
    setDrag(null);
  }

  async function onUpload(file: File) {
    const ok = [
      "application/pdf",
      "image/png",
      "image/svg+xml",
      "application/postscript",
      "image/vnd.adobe.illustrator",
    ];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (
      !ok.includes(file.type) &&
      !["pdf", "png", "svg", "ai"].includes(ext || "")
    ) {
      setError("Upload PDF, SVG, AI or PNG only");
      return;
    }
    if (file.size > 4_500_000) {
      setError("Upload must be under 4.5MB for this demo pipeline");
      return;
    }

    setUploadName(file.name);
    setMode("upload");
    setError(null);
    const url = await readAsDataURL(file);

    if (file.type.startsWith("image/") || ext === "svg" || ext === "png") {
      const el: DesignElement = clampToPrintArea(
        {
          id: uid("img"),
          type: "image",
          x: canvas.artboardWidth * printArea.x + 10,
          y: canvas.artboardHeight * printArea.y + 10,
          width: canvas.artboardWidth * printArea.w - 20,
          height: canvas.artboardHeight * printArea.h - 20,
          rotation: 0,
          src: url,
        },
        printArea,
        canvas.artboardWidth,
        canvas.artboardHeight
      );
      setCanvas((c) => ({
        ...c,
        uploadedArtwork: undefined,
        elements: [...c.elements.filter((e) => e.type !== "image"), el],
      }));
      setSelectedId(el.id);
      return;
    }

    // PDF / AI — store original bytes for production + place a locked marker in the print area
    const marker: DesignElement = clampToPrintArea(
      {
        id: uid("upload"),
        type: "text",
        x: canvas.artboardWidth * printArea.x + 24,
        y: canvas.artboardHeight * printArea.y + 24,
        width: canvas.artboardWidth * printArea.w - 48,
        height: 72,
        rotation: 0,
        text: `UPLOADED · ${file.name}`,
        fontFamily: "Space Grotesk",
        fontSize: 22,
        fontWeight: 700,
        color: "#0E7490",
        align: "center",
        locked: true,
      },
      printArea,
      canvas.artboardWidth,
      canvas.artboardHeight
    );
    setCanvas((c) => ({
      ...c,
      uploadedArtwork: {
        fileName: file.name,
        mimeType: file.type || (ext === "ai" ? "application/postscript" : "application/pdf"),
        dataUrl: url,
      },
      elements: [
        ...c.elements.filter((e) => !e.id.startsWith("upload")),
        marker,
      ],
    }));
    setSelectedId(marker.id);
  }

  function capturePreview() {
    const source = canvasRef.current;
    if (!source || source.width < 2 || source.height < 2) return undefined;

    // Scale down + JPEG so previews stay under DB size limits
    const maxEdge = 480;
    const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
    const w = Math.max(1, Math.round(source.width * scale));
    const h = Math.max(1, Math.round(source.height * scale));
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext("2d");
    if (!ctx) return undefined;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);

    let url = tmp.toDataURL("image/jpeg", 0.72);
    if (url.length > 180_000) url = tmp.toDataURL("image/jpeg", 0.5);
    if (url.length > 180_000) url = tmp.toDataURL("image/jpeg", 0.35);
    return url;
  }

  async function saveAndCheckout() {
    setBusy(true);
    setError(null);
    try {
      draw();
      const previewUrl = capturePreview();
      const payload = {
        productId: product.id,
        designId,
        designName,
        config,
        canvasJson: canvas,
        previewUrl,
        variableDataCsv: product.supportsVariableData ? csvText : undefined,
      };

      // Stripe Checkout TEST mode — redirects to Stripe, no real money
      const stripeRes = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (stripeRes.status === 401) {
        const next = `${window.location.pathname}${window.location.search}`;
        window.location.assign(`/login?next=${encodeURIComponent(next)}`);
        return;
      }
      const stripeData = await stripeRes.json();
      if (!stripeRes.ok || !stripeData.url) {
        throw new Error(
          stripeData.error ||
            "Stripe test checkout failed. Check STRIPE_SECRET_KEY=sk_test_..."
        );
      }
      window.location.href = stripeData.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  async function saveDesignOnly() {
    setBusy(true);
    setError(null);
    try {
      draw();
      const previewUrl = capturePreview();
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          name: designName,
          config,
          canvasJson: canvas,
          previewUrl,
        }),
      });
      if (res.status === 401) {
        const next = `${window.location.pathname}${window.location.search}`;
        window.location.assign(`/login?next=${encodeURIComponent(next)}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      router.push("/dashboard/designs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={mode === "design" ? "primary" : "soft"}
            type="button"
            onClick={() => setMode("design")}
          >
            Design in browser
          </Button>
          <Button
            size="sm"
            variant={mode === "upload" ? "primary" : "soft"}
            type="button"
            onClick={() => fileRef.current?.click()}
          >
            Upload artwork
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.svg,.ai,.png,application/pdf,image/png,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onUpload(f);
            }}
          />
          {uploadName ? (
            <span className="text-xs text-ink-soft">Uploaded: {uploadName}</span>
          ) : null}
        </div>

        <div className="panel overflow-hidden p-3 md:p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">
              Real-time proof preview
            </p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="soft" onClick={addText}>
                Add text
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={removeSelected}
                disabled={!selectedId}
              >
                Delete
              </Button>
            </div>
          </div>
          <div className="overflow-auto bg-[#dcdcd6] p-3 md:p-6">
            <canvas
              ref={canvasRef}
              className="mx-auto max-w-full cursor-grab touch-none bg-white shadow-[0_20px_60px_rgba(0,0,0,0.12)] active:cursor-grabbing"
              style={{
                width: "100%",
                maxWidth: 720,
                aspectRatio: `${canvas.artboardWidth} / ${canvas.artboardHeight}`,
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            />
          </div>
          <p className="mt-3 text-xs text-ink-soft">
            Editing is locked to the dashed print area. Elements cannot leave the
            producible zone — unprintable artwork cannot be created.
          </p>
        </div>

        {product.supportsVariableData ? (
          <div className="panel p-4">
            <p className="label">Variable data CSV (server-side merge)</p>
            <Textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="font-mono text-xs"
            />
            <p className="mt-2 text-xs text-ink-soft">
              Columns should match placeholder names (e.g. Race number, Rider
              name). One print file is generated per row after proof approval.
            </p>
          </div>
        ) : null}
      </div>

      <aside className="space-y-4">
        <div className="panel p-4">
          <p className="label">Configuration</p>
          <div className="space-y-3">
            <Select
              label="Size"
              value={config.sizeId}
              onChange={(e) =>
                setConfig((c) => ({ ...c, sizeId: e.target.value }))
              }
            >
              {product.sizeOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Select
              label="Material"
              value={config.materialId}
              onChange={(e) =>
                setConfig((c) => ({ ...c, materialId: e.target.value }))
              }
            >
              {product.materialOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Select
              label="Orientation"
              value={config.orientation}
              onChange={(e) =>
                setConfig((c) => ({
                  ...c,
                  orientation: e.target.value as "portrait" | "landscape",
                }))
              }
            >
              {product.orientationOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>
            <Input
              label="Quantity"
              type="number"
              min={product.minQty}
              max={product.maxQty}
              value={config.quantity}
              onChange={(e) =>
                setConfig((c) => ({ ...c, quantity: Number(e.target.value) }))
              }
            />
          </div>
        </div>

        {selected ? (
          <div className="panel space-y-3 p-4">
            <p className="label">
              {selected.type === "text" ? "Text inspector" : "Element inspector"}
            </p>
            {selected.type === "text" ? (
              <>
                <Input
                  label="Content"
                  value={selected.text || ""}
                  onChange={(e) =>
                    updateElement(selected.id, { text: e.target.value })
                  }
                />
                <Select
                  label="Font"
                  value={selected.fontFamily || FONTS[0]}
                  onChange={(e) =>
                    updateElement(selected.id, { fontFamily: e.target.value })
                  }
                >
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Font size"
                  type="number"
                  min={8}
                  max={220}
                  value={selected.fontSize || 16}
                  onChange={(e) =>
                    updateElement(selected.id, {
                      fontSize: Number(e.target.value),
                    })
                  }
                />
                <Input
                  label="Colour"
                  type="color"
                  value={selected.color || "#111111"}
                  onChange={(e) =>
                    updateElement(selected.id, { color: e.target.value })
                  }
                />
                <Select
                  label="Align"
                  value={selected.align || "left"}
                  onChange={(e) =>
                    updateElement(selected.id, {
                      align: e.target.value as "left" | "center" | "right",
                    })
                  }
                >
                  <option value="left">Left</option>
                  <option value="center">Centre</option>
                  <option value="right">Right</option>
                </Select>
              </>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Width"
                type="number"
                min={20}
                value={Math.round(selected.width)}
                onChange={(e) =>
                  updateElement(selected.id, {
                    width: Number(e.target.value),
                  })
                }
              />
              <Input
                label="Height"
                type="number"
                min={20}
                value={Math.round(selected.height)}
                onChange={(e) =>
                  updateElement(selected.id, {
                    height: Number(e.target.value),
                  })
                }
              />
            </div>
            <Input
              label="Rotation (degrees)"
              type="number"
              min={-180}
              max={180}
              step={1}
              value={selected.rotation || 0}
              onChange={(e) =>
                updateElement(selected.id, {
                  rotation: Number(e.target.value),
                })
              }
            />
            <p className="text-xs text-ink-soft">
              Drag to reposition. Width, height and rotation stay inside the print
              area.
            </p>
          </div>
        ) : (
          <div className="panel p-4 text-sm text-ink-soft">
            Select an element to edit fonts, size, colour, resize and rotate.
            Movement is constrained to the print area.
          </div>
        )}

        <div className="panel overflow-hidden">
          <div className="bg-ink px-4 py-3 text-white">
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent">
              Checkout total
            </p>
            <p className="font-display text-3xl font-semibold">
              {formatMoney(price.total)}
            </p>
            <p className="text-sm text-white/65">
              {formatMoney(price.perUnitFinal)} / unit
              {price.discountPct > 0
                ? ` · ${price.discountPct}% volume discount`
                : ""}
            </p>
          </div>
          <div className="space-y-3 p-4">
            <Input
              label="Design name"
              value={designName}
              onChange={(e) => setDesignName(e.target.value)}
            />
            {error ? (
              <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            <Button
              className="w-full"
              disabled={busy}
              onClick={saveAndCheckout}
              type="button"
            >
              {busy ? "Redirecting to Stripe…" : "Pay with Stripe (test)"}
            </Button>
            <Button
              className="w-full"
              variant="soft"
              disabled={busy}
              onClick={saveDesignOnly}
              type="button"
            >
              Save design only
            </Button>
            <p className="text-[11px] leading-relaxed text-ink-soft">
              Opens Stripe Checkout in <strong>test mode</strong> — no real
              money. Use card <code>4242 4242 4242 4242</code>, any future
              expiry, any CVC.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function drawElement(
  ctx: CanvasRenderingContext2D,
  el: DesignElement,
  selected: boolean
) {
  ctx.save();
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  if (el.rotation) {
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  if (el.type === "text") {
    ctx.fillStyle = el.color || "#111";
    ctx.font = `${el.fontWeight || 400} ${el.fontSize || 16}px ${el.fontFamily || "sans-serif"}`;
    ctx.textAlign = el.align || "left";
    ctx.textBaseline = "middle";
    const x =
      el.align === "center"
        ? el.x + el.width / 2
        : el.align === "right"
          ? el.x + el.width
          : el.x;
    if (el.letterSpacing) {
      drawTrackedText(ctx, el.text || "", x, el.y + el.height / 2, el.letterSpacing);
    } else {
      ctx.fillText(el.text || "", x, el.y + el.height / 2);
    }
  } else if (el.type === "image" && el.src) {
    const img = imageCache.get(el.src);
    if (img?.complete) {
      ctx.drawImage(img, el.x, el.y, el.width, el.height);
    } else if (!img) {
      const image = new Image();
      image.onload = () => {
        imageCache.set(el.src!, image);
      };
      image.src = el.src;
      imageCache.set(el.src, image);
    }
  } else if (el.type === "shape") {
    ctx.fillStyle = el.fill || "#ccc";
    if (el.shape === "circle") {
      ctx.beginPath();
      ctx.ellipse(
        el.x + el.width / 2,
        el.y + el.height / 2,
        el.width / 2,
        el.height / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else {
      ctx.fillRect(el.x, el.y, el.width, el.height);
    }
  }

  if (selected) {
    ctx.strokeStyle = "#1F6FEB";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(el.x - 2, el.y - 2, el.width + 4, el.height + 4);
  }
  ctx.restore();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number
) {
  const align = ctx.textAlign;
  let cursor = x;
  if (align === "center") {
    const total =
      ctx.measureText(text).width + Math.max(0, text.length - 1) * tracking;
    cursor = x - total / 2;
    ctx.textAlign = "left";
  } else if (align === "right") {
    const total =
      ctx.measureText(text).width + Math.max(0, text.length - 1) * tracking;
    cursor = x - total;
    ctx.textAlign = "left";
  }
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + tracking;
  }
  ctx.textAlign = align;
}

const imageCache = new Map<string, HTMLImageElement>();

function clampToPrintArea(
  el: DesignElement,
  area: PrintArea,
  boardW: number,
  boardH: number
): DesignElement {
  const minX = area.x * boardW;
  const minY = area.y * boardH;
  const maxX = (area.x + area.w) * boardW;
  const maxY = (area.y + area.h) * boardH;

  const width = Math.min(el.width, maxX - minX);
  const height = Math.min(el.height, maxY - minY);
  const x = Math.min(Math.max(el.x, minX), maxX - width);
  const y = Math.min(Math.max(el.y, minY), maxY - height);
  return { ...el, x, y, width, height };
}

function readAsDataURL(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
