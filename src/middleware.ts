import { NextResponse, type NextRequest } from "next/server";

/**
 * Intentionally network-free.
 * Session reads happen in Server Components via the JWT cookie (getSession),
 * so every click does not wait on a Supabase Auth round-trip (~800ms+).
 * Dashboard/admin layouts still gate access with getSession().
 */
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
  ],
};
