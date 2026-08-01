import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const AUTH_META_COOKIE = "bright_ecom_auth_meta";

function hasAdminRole(request: NextRequest): boolean {
  const raw = request.cookies.get(AUTH_META_COOKIE)?.value;
  if (!raw) return false;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as { roles?: unknown };
    return Array.isArray(parsed.roles) && parsed.roles.includes("admin");
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname.startsWith("/admin/login")) {
      return NextResponse.next();
    }
    if (hasAdminRole(request)) {
      return NextResponse.next();
    }
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/cart" || pathname.startsWith("/profile")) {
    if (hasAdminRole(request)) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/cart", "/profile", "/profile/:path*"],
};
