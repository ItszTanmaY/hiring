import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Applicant } from "@/models/Applicant";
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

function generateApplicationId(): string {
  const token = randomBytes(3).toString("hex").toUpperCase().slice(0, 4);
  return `GXC-2026-${token}`;
}

function isDuplicateKeyError(error: unknown): {
  isDuplicate: boolean;
  field?: string;
} {
  if (!error || typeof error !== "object") {
    return { isDuplicate: false };
  }
  const errObj = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
    cause?: { code?: number; keyPattern?: Record<string, unknown> };
  };
  const code = errObj.code ?? errObj.cause?.code;
  if (code !== 11000) {
    return { isDuplicate: false };
  }
  const pattern = errObj.keyPattern ?? errObj.cause?.keyPattern ?? {};
  const field = Object.keys(pattern)[0];
  return { isDuplicate: true, field };
}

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

    const data = parsed.data;
    const emailNormalized = normalizeEmail(data.email);
    const phoneNormalized = normalizeIndianPhone(data.phone);
    const rollNumberNormalized = normalizeRollNumber(data.rollNumber);

    // 6. Connect to MongoDB, verify duplicates & persist applicant atomically
    if (!process.env.MONGODB_URI) {
      return NextResponse.json(
        {
          error:
            "Application database is not configured yet (MONGODB_URI is missing on the server).",
        },
        { status: 503 }
      );
    }

    await connectDB();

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

    const existing = await Applicant.findOne({
      $or: [{ emailNormalized }, { rollNumberNormalized }],
    })
      .select("emailNormalized rollNumberNormalized")
      .lean();

    if (existing) {
      const detail =
        existing.emailNormalized === emailNormalized
          ? "An application with this college email has already been submitted."
          : "An application with this Roll Number / PRN has already been submitted.";
      return NextResponse.json({ error: detail }, { status: 409 });
    }

    let created = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const applicationId = generateApplicationId();
      try {
        created = await Applicant.create({
          applicationId,
          fullName: data.fullName,
          email: emailNormalized,
          emailNormalized,
          phone: phoneNormalized,
          rollNumber: data.rollNumber,
          rollNumberNormalized,
          branch: data.branch,
          year: data.year,
          primaryDomain: data.primaryDomain,
          secondaryDomain: data.secondaryDomain,
          skills: data.skills,
          githubUrl: data.githubUrl,
          linkedinUrl: data.linkedinUrl,
          portfolioUrl: data.portfolioUrl,
          resumeUrl: data.resumeUrl,
          whyJoin: data.whyJoin,
          projectHighlight: data.projectHighlight,
        });
        break;
      } catch (err) {
        const dup = isDuplicateKeyError(err);
        if (dup.isDuplicate) {
          if (dup.field === "applicationId" && attempt < 2) {
            continue;
          }
          const detail =
            dup.field === "rollNumberNormalized"
              ? "An application with this Roll Number / PRN has already been submitted."
              : dup.field === "email" || dup.field === "emailNormalized"
                ? "An application with this college email has already been submitted."
                : "You have already submitted an application.";
          return NextResponse.json({ error: detail }, { status: 409 });
        }
        throw err;
      }
    }

    if (!created) {
      return NextResponse.json(
        { error: "Could not allocate an application ID. Please retry." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        applicationId: created.applicationId,
        fullName: created.fullName,
        primaryDomain: created.primaryDomain,
        createdAt: created.createdAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/apply] Error:", error);
    return NextResponse.json(
      {
        error:
          "Unable to submit your application right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
