import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import {
  deleteAllApplicantRecords,
  describeSafeSupabaseError,
  listApplicantsWithMetrics,
} from "@/lib/applicants-repo";
import {
  getMissingSupabaseEnvVars,
  isSupabaseConfigured,
} from "@/lib/supabase-admin";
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

  if (!isSupabaseConfigured()) {
    const missing = getMissingSupabaseEnvVars().join(", ");
    return NextResponse.json(
      {
        error: `Supabase is not connected yet (missing ${missing} in Vercel Environment Variables — add them and redeploy).`,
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
        error: describeSafeSupabaseError(
          error,
          "Unable to load applicants right now."
        ),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const isAuthed = await verifyAdminSession();
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`admin-clear:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many delete requests. Please wait a minute." },
      { status: 429, headers: rateLimitHeaders(rate) }
    );
  }

  if (!isSupabaseConfigured()) {
    const missing = getMissingSupabaseEnvVars().join(", ");
    return NextResponse.json(
      {
        error: `Supabase is not connected yet (missing ${missing} in Vercel Environment Variables — add them and redeploy).`,
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      confirm?: unknown;
    };
    if (body.confirm !== "DELETE_ALL") {
      return NextResponse.json(
        { error: "Confirmation token 'DELETE_ALL' is required." },
        { status: 400 }
      );
    }

    const deletedCount = await deleteAllApplicantRecords();
    return NextResponse.json({ deletedCount }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/applicants] Error:", error);
    return NextResponse.json(
      {
        error: describeSafeSupabaseError(
          error,
          "Unable to clear database right now."
        ),
      },
      { status: 500 }
    );
  }
}
