import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick check before any /admin page: no session cookie → go to the login page.
 * The real check (signature + expiry) happens in requireAdmin() on every admin page and action.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login") && !request.cookies.has("ba_admin")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
