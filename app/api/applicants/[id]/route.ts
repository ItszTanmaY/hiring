import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/auth";
import {
  deleteApplicantRecord,
  describeSafeSupabaseError,
  isValidApplicantId,
  updateApplicantReviewRecord,
} from "@/lib/applicants-repo";
import {
  getMissingSupabaseEnvVars,
  isSupabaseConfigured,
} from "@/lib/supabase-admin";
import { hasUnsafeMongoKeys } from "@/lib/application-schema";
import {
  checkIpRateLimit,
  getClientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";

const patchApplicantSchema = z
  .object({
    status: z
      .enum(["new", "under_review", "shortlisted", "rejected"])
      .optional(),
    rating: z.number().int().min(0).max(5).optional(),
    reviewerNotes: z.string().trim().max(2000).optional(),
  })
  .strict();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isAuthed = await verifyAdminSession();
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`admin-write:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many updates. Please wait a moment and try again." },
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
    const { id } = await context.params;
    if (!isValidApplicantId(id)) {
      return NextResponse.json(
        { error: "Invalid applicant identifier." },
        { status: 400 }
      );
    }

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 8192) {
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

    if (Buffer.byteLength(rawText, "utf8") > 8192) {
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

    const parsed = patchApplicantSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid update fields.",
        },
        { status: 400 }
      );
    }

    const updateFields: {
      status?: "new" | "under_review" | "shortlisted" | "rejected";
      rating?: number;
      reviewerNotes?: string;
    } = {};

    if (parsed.data.status !== undefined) {
      updateFields.status = parsed.data.status;
    }
    if (parsed.data.rating !== undefined) {
      updateFields.rating = parsed.data.rating;
    }
    if (parsed.data.reviewerNotes !== undefined) {
      updateFields.reviewerNotes = parsed.data.reviewerNotes;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: "No valid update fields provided." },
        { status: 400 }
      );
    }

    const updated = await updateApplicantReviewRecord(id, updateFields);
    if (!updated) {
      return NextResponse.json(
        { error: "Applicant not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ applicant: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/applicants/[id]] Error:", error);
    return NextResponse.json(
      {
        error: describeSafeSupabaseError(
          error,
          "Unable to update applicant right now."
        ),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isAuthed = await verifyAdminSession();
  if (!isAuthed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rate = checkIpRateLimit(`admin-delete:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many delete requests. Please wait a moment and try again." },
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
    const { id } = await context.params;
    if (!isValidApplicantId(id)) {
      return NextResponse.json(
        { error: "Invalid applicant identifier." },
        { status: 400 }
      );
    }

    const deleted = await deleteApplicantRecord(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Applicant not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/applicants/[id]] Error:", error);
    return NextResponse.json(
      {
        error: describeSafeSupabaseError(
          error,
          "Unable to delete applicant right now."
        ),
      },
      { status: 500 }
    );
  }
}
