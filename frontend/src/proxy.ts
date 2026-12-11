import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "sid";
/** `/verifikasi/:token` adalah tujuan QR pada dokumen bertanda tangan: dibuka tanpa login. */
const PUBLIC_PATHS = ["/login", "/verifikasi"];

/**
 * Pemeriksaan keberadaan cookie sesi saja (FE spec §3). Validasi sebenarnya tetap di backend: cookie palsu atau
 * kedaluwarsa menghasilkan 401 dari API, yang mengarahkan kembali ke /login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!hasSession && !isPublic) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  // Sengaja tidak mengalihkan /login → / bila cookie ada: cookie bisa basi (backend 401), dan pengalihan itu
  // membuat loop dengan handler 401 di SessionProvider. Setelah login berhasil, form mengarahkan sendiri.
  return NextResponse.next();
}

export const config = {
  // Lewati aset statis dan API (diteruskan oleh rewrites)
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\..*).*)"],
};
