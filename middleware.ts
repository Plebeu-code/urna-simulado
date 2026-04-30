import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "urna_session";

function secret(): Uint8Array {
  const s = process.env.APP_SECRET;
  if (!s) throw new Error("APP_SECRET ausente");
  return new TextEncoder().encode(s);
}

async function getRole(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = await getRole(req);

  const needsAdmin = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  const needsCandidate = pathname.startsWith("/candidato");
  const needsVoter =
    pathname.startsWith("/eleicoes") ||
    (pathname.startsWith("/api/eleicoes") && req.method !== "GET");

  if (needsAdmin) {
    if (role !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/login", req.url));
    }
  } else if (needsCandidate) {
    if (role !== "CANDIDATE" && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  } else if (needsVoter) {
    if (!role) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/candidato/:path*",
    "/eleicoes/:path*",
    "/api/admin/:path*",
    "/api/eleicoes/:path*",
  ],
};
