import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, getAdminCookieOptions } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.set(ADMIN_COOKIE_NAME, "", getAdminCookieOptions(0));
  return response;
}
