import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);

  // So layouts can redirect back after login (e.g. Stripe return → login → order)
  response.headers.set(
    "x-pathname",
    `${request.nextUrl.pathname}${request.nextUrl.search}`
  );

  return response;
}

export const config = {
  matcher: [
    /*
     * Refresh session on app pages (skip static assets).
     * Especially needed for /dashboard/* after Stripe Checkout return.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
