import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { Applicant } from "@/models/Applicant";
import {
  checkIpRateLimit,
  getClientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";
import {
  ALL_ACCEPTED_YEARS,
  RECRUITMENT_DOMAINS,
} from "@/lib/recruitment-data";

const VALID_STATUSES = [
  "new",
  "under_review",
  "shortlisted",
  "rejected",
] as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

  if (!process.env.MONGODB_URI) {
    return NextResponse.json(
      {
        error:
          "Database is not connected yet (add MONGODB_URI in your Vercel Environment Variables and redeploy).",
      },
      { status: 503 }
    );
  }

  try {
    await connectDB();

    const { searchParams } = request.nextUrl;
    const rawQuery = (searchParams.get("q") ?? "").trim().slice(0, 80);
    const domain = (searchParams.get("primaryDomain") ?? "").trim();
    const year = (searchParams.get("year") ?? "").trim();
    const status = (searchParams.get("status") ?? "").trim();

    const filter: Record<string, unknown> = {};

    if (
      domain &&
      (domain === "General" ||
        (RECRUITMENT_DOMAINS as readonly string[]).includes(domain))
    ) {
      filter.primaryDomain = domain;
    }

    if (year && (ALL_ACCEPTED_YEARS as readonly string[]).includes(year)) {
      filter.year = year;
    }

    if (status && (VALID_STATUSES as readonly string[]).includes(status)) {
      filter.status = status;
    }

    if (rawQuery) {
      const safePattern = new RegExp(escapeRegex(rawQuery), "i");
      filter.$or = [
        { fullName: safePattern },
        { email: safePattern },
        { rollNumber: safePattern },
        { rollNumberNormalized: safePattern },
        { applicationId: safePattern },
      ];
    }

    const [applicants, allRecords] = await Promise.all([
      Applicant.find(filter).sort({ createdAt: -1 }).lean(),
      Applicant.find({})
        .select("primaryDomain year status")
        .lean(),
    ]);

    const byDomain: Record<string, number> = {};
    const byYear: Record<string, number> = {};
    const byStatus: Record<string, number> = {
      new: 0,
      under_review: 0,
      shortlisted: 0,
      rejected: 0,
    };

    for (const row of allRecords) {
      const d = row.primaryDomain || "General";
      byDomain[d] = (byDomain[d] ?? 0) + 1;

      const y = row.year;
      if (y) {
        byYear[y] = (byYear[y] ?? 0) + 1;
      }

      if (row.status && row.status in byStatus) {
        byStatus[row.status] += 1;
      }
    }

    return NextResponse.json(
      {
        applicants,
        metrics: {
          total: allRecords.length,
          filtered: applicants.length,
          byDomain,
          byYear,
          byStatus,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/applicants] Error:", error);
    return NextResponse.json(
      { error: "Unable to load applicants right now." },
      { status: 500 }
    );
  }
}
