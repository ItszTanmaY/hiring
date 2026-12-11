import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import {
  describeSafeDbError,
  getActiveDbProvider,
  listApplicantsWithMetrics,
} from "@/lib/applicants-repo";
import {
  checkIpRateLimit,
  getClientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const isAuthed = await verifyAdminSession();
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`admin-read:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: rateLimitHeaders(rate) }
    );
  }

  if (!getActiveDbProvider()) {
    return NextResponse.json(
      {
        error:
          "Database is not connected yet (add NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY or MONGODB_URI in Vercel Environment Variables and redeploy).",
      },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = request.nextUrl;
    const result = await listApplicantsWithMetrics({
      rawQuery: (searchParams.get("q") ?? "").trim().slice(0, 80),
      domain: (searchParams.get("primaryDomain") ?? "").trim(),
      year: (searchParams.get("year") ?? "").trim(),
      status: (searchParams.get("status") ?? "").trim(),
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[GET /api/applicants] Error:", error);
    return NextResponse.json(
      {
        error: describeSafeDbError(
          getActiveDbProvider(),
          error,
          "Unable to load applicants right now."
        ),
      },
      { status: 500 }
    );
  }
}
