import { NextResponse } from "next/server";
import { getProductById, getProductBySlug } from "@/lib/catalogue";
import { calculatePrice } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const product =
      getProductById(body.productId) || getProductBySlug(body.slug);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    const price = calculatePrice(product, body.config);
    return NextResponse.json({ price });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Pricing failed" },
      { status: 400 }
    );
  }
}
