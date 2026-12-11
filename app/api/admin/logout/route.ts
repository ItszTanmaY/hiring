import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, getAdminCookieOptions } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl.protocol === "https:";
  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.set(
    ADMIN_COOKIE_NAME,
    "",
    getAdminCookieOptions(0, isHttps)
  );
  return response;
}
