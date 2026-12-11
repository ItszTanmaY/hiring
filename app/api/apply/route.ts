import { NextResponse, type NextRequest } from "next/server";
import {
  createApplicantRecord,
  describeSafeDbError,
  getActiveDbProvider,
} from "@/lib/applicants-repo";
import {
  checkDistributedRateLimit,
  checkIpRateLimit,
  getClientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";
import {
  applicationSchema,
  hasUnsafeMongoKeys,
  normalizeEmail,
  normalizeIndianPhone,
  normalizeRollNumber,
} from "@/lib/application-schema";

const MAX_BODY_BYTES = 32_768;

export async function POST(request: NextRequest) {
  try {
    // 1. Server-side recruitment gate (open unless explicitly set to "false")
    if (process.env.RECRUITMENT_OPEN === "false") {
      return NextResponse.json(
        { error: "Recruitment is currently closed." },
        { status: 403 }
      );
    }

    // 2. Fast in-memory IP burst limit (max 5 requests / minute)
    const ip = getClientIp(request);
    const burstLimit = checkIpRateLimit(`apply-1m:${ip}`, 5, 60_000);
    if (!burstLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many submission attempts. Please wait a minute and try again.",
        },
        {
          status: 429,
          headers: rateLimitHeaders(burstLimit),
        }
      );
    }

    // 3. Enforce max payload size & parse JSON safely
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload too large." },
        { status: 413 }
      );
    }

    let rawText: string;
    try {
      rawText = await request.text();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload too large." },
        { status: 413 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (
      !rawBody ||
      typeof rawBody !== "object" ||
      Array.isArray(rawBody) ||
      hasUnsafeMongoKeys(rawBody)
    ) {
      return NextResponse.json(
        { error: "Malformed or unsafe request payload." },
        { status: 400 }
      );
    }

    // 4. Hidden honeypot check (silently reject bots without saving or returning 201)
    const maybeHoneypot = (rawBody as { website?: unknown }).website;
    if (typeof maybeHoneypot === "string" && maybeHoneypot.trim().length > 0) {
      return NextResponse.json({ ignored: true }, { status: 200 });
    }

    // 5. Shared Zod validation
    const parsed = applicationSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message || "Please check your form inputs.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    // 6. Verify active database provider (Supabase Postgres preferred, MongoDB supported)
    if (!getActiveDbProvider()) {
      return NextResponse.json(
        {
          error:
            "Application database is not configured yet. Add Supabase (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) or MONGODB_URI in Vercel Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    }

    // Distributed rate limit across serverless instances (max 10 submissions / 10 minutes per IP)
    const sustainedLimit = await checkDistributedRateLimit(
      `apply-10m:${ip}`,
      10,
      600_000
    );
    if (!sustainedLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many submissions from this network. Please wait a few minutes and try again.",
        },
        {
          status: 429,
          headers: rateLimitHeaders(sustainedLimit),
        }
      );
    }

    const data = parsed.data;
    const result = await createApplicantRecord({
      data,
      emailNormalized: normalizeEmail(data.email),
      phoneNormalized: normalizeIndianPhone(data.phone),
      rollNumberNormalized: normalizeRollNumber(data.rollNumber),
    });

    if (result.status === "duplicate") {
      return NextResponse.json({ error: result.detail }, { status: 409 });
    }

    return NextResponse.json(result.applicant, { status: 201 });
  } catch (error) {
    console.error("[POST /api/apply] Error:", error);
    return NextResponse.json(
      {
        error: describeSafeDbError(
          getActiveDbProvider(),
          error,
          "Unable to submit your application right now. Please try again shortly."
        ),
      },
      { status: 500 }
    );
  }
}
