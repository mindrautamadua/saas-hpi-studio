import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "bpc_session";

/**
 * Gate optimistik (cek ada/tidaknya cookie sesi). Validasi sebenarnya di
 * AuthProvider + /api/auth/me. Halaman isian publik (/isian/*) dikecualikan.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Halaman isian karyawan eksternal — tanpa login.
  if (pathname.startsWith("/isian")) return NextResponse.next();

  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isLogin = pathname === "/login";

  if (!hasSession && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }
  if (hasSession && isLogin) {
    return NextResponse.redirect(new URL("/", request.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon|apple-icon|manifest|.*\\.).*)"],
};
