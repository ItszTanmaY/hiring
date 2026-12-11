import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";
import { Applicant, type ApplicantStatus } from "@/models/Applicant";
import type { ApplicationFormValues } from "@/lib/application-schema";
import {
  ALL_ACCEPTED_YEARS,
  RECRUITMENT_DOMAINS,
} from "@/lib/recruitment-data";

export type DbProvider = "supabase" | "mongodb";

export interface AdminApplicantDTO {
  _id: string;
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  rollNumber: string;
  branch: string;
  year: string;
  primaryDomain: string;
  secondaryDomain: string;
  skills: string[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  resumeUrl: string;
  whyJoin: string;
  projectHighlight: string;
  status: ApplicantStatus;
  rating: number;
  reviewerNotes: string;
  createdAt: string;
}

export interface ApplicantMetricsDTO {
  total: number;
  filtered: number;
  byDomain: Record<string, number>;
  byYear: Record<string, number>;
  byStatus: Record<string, number>;
}

const VALID_STATUSES = [
  "new",
  "under_review",
  "shortlisted",
  "rejected",
] as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getActiveDbProvider(): DbProvider | null {
  if (isSupabaseConfigured()) return "supabase";
  if (process.env.MONGODB_URI?.trim()) return "mongodb";
  return null;
}

/**
 * Maps database runtime errors into safe, actionable messages without
 * exposing secrets, tokens, or connection URIs.
 */
export function describeSafeDbError(
  provider: DbProvider | null,
  error: unknown,
  fallbackMessage: string
): string {
  const obj =
    error && typeof error === "object"
      ? (error as { code?: string | number; message?: string; details?: string; name?: string })
      : {};
  const code = String(obj.code ?? "");
  const text = `${obj.name ?? ""} ${obj.message ?? ""} ${obj.details ?? ""}`;

  if (provider === "supabase") {
    if (
      code === "42P01" ||
      code === "PGRST205" ||
      /does not exist|schema cache|relation .*applicants/i.test(text)
    ) {
      return "Supabase table 'public.applicants' does not exist yet. Run supabase/schema.sql in Supabase SQL Editor.";
    }
    if (/invalid api key|jwt|unauthorized|permission denied|401|403/i.test(text)) {
      return "Supabase key was rejected. Verify NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables.";
    }
    if (/fetch failed|enotfound|econnrefused|network/i.test(text)) {
      return "Unable to reach Supabase URL. Verify NEXT_PUBLIC_SUPABASE_URL in Vercel Environment Variables.";
    }
  }

  if (provider === "mongodb") {
    if (/bad auth|authentication failed|auth failed/i.test(text)) {
      return "MongoDB authentication failed. Verify the database username and password in MONGODB_URI.";
    }
    if (/querySrv|ENOTFOUND|ECONNREFUSED/i.test(text)) {
      return "MongoDB cluster host could not be resolved. Check your MONGODB_URI cluster host (e.g. cluster0.1aesvgn.mongodb.net) or connect Supabase.";
    }
    if (/ServerSelectionError|timed out|whitelist|topology/i.test(text)) {
      return "Cannot reach MongoDB Atlas (connection timed out). Allow 0.0.0.0/0 in Atlas Network Access, or switch to Supabase env vars.";
    }
  }

  return fallbackMessage;
}

function generateApplicationId(): string {
  const token = randomBytes(3).toString("hex").toString().toUpperCase().slice(0, 4);
  return `GXC-2026-${token}`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sanitizePostgrestFilterTerm(value: string): string {
  // Strip characters that can interfere with PostgREST `.or(...)` syntax or ILIKE wildcards
  return value.replace(/[%_,()]/g, " ").trim();
}

interface SupabaseApplicantRow {
  id: string;
  application_id: string;
  full_name: string;
  email: string;
  phone: string;
  roll_number: string;
  branch: string;
  year: string;
  primary_domain: string;
  secondary_domain: string;
  skills: string[] | null;
  github_url: string;
  linkedin_url: string;
  portfolio_url: string;
  resume_url: string;
  why_join: string;
  project_highlight: string;
  status: ApplicantStatus;
  rating: number;
  reviewer_notes: string;
  created_at: string;
}

function mapSupabaseRowToDTO(row: SupabaseApplicantRow): AdminApplicantDTO {
  return {
    _id: row.id,
    applicationId: row.application_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    rollNumber: row.roll_number,
    branch: row.branch,
    year: row.year,
    primaryDomain: row.primary_domain || "General",
    secondaryDomain: row.secondary_domain || "",
    skills: row.skills ?? [],
    githubUrl: row.github_url || "",
    linkedinUrl: row.linkedin_url || "",
    portfolioUrl: row.portfolio_url || "",
    resumeUrl: row.resume_url || "",
    whyJoin: row.why_join,
    projectHighlight: row.project_highlight || "",
    status: row.status,
    rating: row.rating ?? 0,
    reviewerNotes: row.reviewer_notes || "",
    createdAt: row.created_at,
  };
}

function isMongoDuplicateKeyError(error: unknown): {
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

export interface CreateApplicantPayload {
  data: ApplicationFormValues;
  emailNormalized: string;
  phoneNormalized: string;
  rollNumberNormalized: string;
}

export type CreateApplicantResult =
  | {
      status: "created";
      applicant: {
        applicationId: string;
        fullName: string;
        primaryDomain: string;
        createdAt: string;
      };
    }
  | {
      status: "duplicate";
      detail: string;
    };

export async function createApplicantRecord(
  payload: CreateApplicantPayload
): Promise<CreateApplicantResult> {
  const provider = getActiveDbProvider();
  if (!provider) {
    throw new Error("No database provider configured.");
  }

  const { data, emailNormalized, phoneNormalized, rollNumberNormalized } =
    payload;

  if (provider === "supabase") {
    const supabase = getSupabaseAdmin();

    const { data: existingRows, error: existingErr } = await supabase
      .from("applicants")
      .select("email_normalized, roll_number_normalized")
      .or(
        `email_normalized.eq.${emailNormalized},roll_number_normalized.eq.${rollNumberNormalized}`
      )
      .limit(1);

    if (existingErr) {
      throw existingErr;
    }

    const existing = existingRows?.[0] as
      | { email_normalized?: string; roll_number_normalized?: string }
      | undefined;

    if (existing) {
      const detail =
        existing.email_normalized === emailNormalized
          ? "An application with this college email has already been submitted."
          : "An application with this Roll Number / PRN has already been submitted.";
      return { status: "duplicate", detail };
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      const applicationId = generateApplicationId();
      const { data: inserted, error: insertErr } = await supabase
        .from("applicants")
        .insert({
          application_id: applicationId,
          full_name: data.fullName,
          email: emailNormalized,
          email_normalized: emailNormalized,
          phone: phoneNormalized,
          roll_number: data.rollNumber,
          roll_number_normalized: rollNumberNormalized,
          branch: data.branch,
          year: data.year,
          primary_domain: data.primaryDomain,
          secondary_domain: data.secondaryDomain,
          skills: data.skills,
          github_url: data.githubUrl,
          linkedin_url: data.linkedinUrl,
          portfolio_url: data.portfolioUrl,
          resume_url: data.resumeUrl,
          why_join: data.whyJoin,
          project_highlight: data.projectHighlight,
        })
        .select("application_id, full_name, primary_domain, created_at")
        .single();

      if (!insertErr && inserted) {
        return {
          status: "created",
          applicant: {
            applicationId: inserted.application_id,
            fullName: inserted.full_name,
            primaryDomain: inserted.primary_domain,
            createdAt: inserted.created_at,
          },
        };
      }

      if (insertErr?.code === "23505") {
        const msg = `${insertErr.message ?? ""} ${insertErr.details ?? ""}`;
        if (msg.includes("application_id") && attempt < 2) {
          continue;
        }
        const detail = msg.includes("roll_number")
          ? "An application with this Roll Number / PRN has already been submitted."
          : msg.includes("email")
            ? "An application with this college email has already been submitted."
            : "You have already submitted an application.";
        return { status: "duplicate", detail };
      }

      throw insertErr;
    }

    throw new Error("Could not allocate an application ID.");
  }

  // MongoDB fallback
  await connectDB();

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
    return { status: "duplicate", detail };
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const applicationId = generateApplicationId();
    try {
      const created = await Applicant.create({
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

      return {
        status: "created",
        applicant: {
          applicationId: created.applicationId,
          fullName: created.fullName,
          primaryDomain: created.primaryDomain,
          createdAt: created.createdAt.toISOString(),
        },
      };
    } catch (err) {
      const dup = isMongoDuplicateKeyError(err);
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
        return { status: "duplicate", detail };
      }
      throw err;
    }
  }

  throw new Error("Could not allocate an application ID.");
}

export interface ListApplicantsParams {
  rawQuery: string;
  domain: string;
  year: string;
  status: string;
}

function buildMetrics(
  allRecords: { primaryDomain?: string; year?: string; status?: string }[],
  filteredCount: number
): ApplicantMetricsDTO {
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

    if (row.year) {
      byYear[row.year] = (byYear[row.year] ?? 0) + 1;
    }

    if (row.status && row.status in byStatus) {
      byStatus[row.status] += 1;
    }
  }

  return {
    total: allRecords.length,
    filtered: filteredCount,
    byDomain,
    byYear,
    byStatus,
  };
}

export async function listApplicantsWithMetrics(
  params: ListApplicantsParams
): Promise<{ applicants: AdminApplicantDTO[]; metrics: ApplicantMetricsDTO }> {
  const provider = getActiveDbProvider();
  if (!provider) {
    throw new Error("No database provider configured.");
  }

  const validDomain =
    params.domain &&
    (params.domain === "General" ||
      (RECRUITMENT_DOMAINS as readonly string[]).includes(params.domain))
      ? params.domain
      : "";

  const validYear =
    params.year && (ALL_ACCEPTED_YEARS as readonly string[]).includes(params.year)
      ? params.year
      : "";

  const validStatus =
    params.status && (VALID_STATUSES as readonly string[]).includes(params.status)
      ? params.status
      : "";

  if (provider === "supabase") {
    const supabase = getSupabaseAdmin();

    let listQuery = supabase
      .from("applicants")
      .select("*")
      .order("created_at", { ascending: false });

    if (validDomain) listQuery = listQuery.eq("primary_domain", validDomain);
    if (validYear) listQuery = listQuery.eq("year", validYear);
    if (validStatus) listQuery = listQuery.eq("status", validStatus);

    if (params.rawQuery) {
      const term = sanitizePostgrestFilterTerm(params.rawQuery);
      if (term) {
        const pat = `%${term}%`;
        listQuery = listQuery.or(
          `full_name.ilike.${pat},email.ilike.${pat},roll_number.ilike.${pat},roll_number_normalized.ilike.${pat},application_id.ilike.${pat}`
        );
      }
    }

    const [filteredRes, allRes] = await Promise.all([
      listQuery,
      supabase.from("applicants").select("primary_domain, year, status"),
    ]);

    if (filteredRes.error) throw filteredRes.error;
    if (allRes.error) throw allRes.error;

    const applicants = (
      (filteredRes.data ?? []) as SupabaseApplicantRow[]
    ).map(mapSupabaseRowToDTO);

    const metricsRows = (
      (allRes.data ?? []) as {
        primary_domain?: string;
        year?: string;
        status?: string;
      }[]
    ).map((r) => ({
      primaryDomain: r.primary_domain,
      year: r.year,
      status: r.status,
    }));

    return {
      applicants,
      metrics: buildMetrics(metricsRows, applicants.length),
    };
  }

  // MongoDB fallback
  await connectDB();

  const filter: Record<string, unknown> = {};
  if (validDomain) filter.primaryDomain = validDomain;
  if (validYear) filter.year = validYear;
  if (validStatus) filter.status = validStatus;

  if (params.rawQuery) {
    const safePattern = new RegExp(escapeRegex(params.rawQuery), "i");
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
    Applicant.find({}).select("primaryDomain year status").lean(),
  ]);

  const normalizedApplicants: AdminApplicantDTO[] = applicants.map((doc) => ({
    _id: String(doc._id),
    applicationId: doc.applicationId,
    fullName: doc.fullName,
    email: doc.email,
    phone: doc.phone,
    rollNumber: doc.rollNumber,
    branch: doc.branch,
    year: doc.year,
    primaryDomain: doc.primaryDomain || "General",
    secondaryDomain: doc.secondaryDomain || "",
    skills: doc.skills ?? [],
    githubUrl: doc.githubUrl || "",
    linkedinUrl: doc.linkedinUrl || "",
    portfolioUrl: doc.portfolioUrl || "",
    resumeUrl: doc.resumeUrl || "",
    whyJoin: doc.whyJoin,
    projectHighlight: doc.projectHighlight || "",
    status: doc.status,
    rating: doc.rating ?? 0,
    reviewerNotes: doc.reviewerNotes || "",
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
  }));

  return {
    applicants: normalizedApplicants,
    metrics: buildMetrics(allRecords, normalizedApplicants.length),
  };
}

export function isValidApplicantIdForProvider(
  id: string,
  provider: DbProvider
): boolean {
  if (provider === "supabase") {
    return UUID_REGEX.test(id);
  }
  return mongoose.isValidObjectId(id);
}

export async function updateApplicantReviewRecord(
  id: string,
  updates: {
    status?: ApplicantStatus;
    rating?: number;
    reviewerNotes?: string;
  }
): Promise<AdminApplicantDTO | null> {
  const provider = getActiveDbProvider();
  if (!provider) {
    throw new Error("No database provider configured.");
  }

  if (provider === "supabase") {
    const supabase = getSupabaseAdmin();
    const dbUpdates: Record<string, unknown> = {};
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.rating !== undefined) dbUpdates.rating = updates.rating;
    if (updates.reviewerNotes !== undefined) {
      dbUpdates.reviewer_notes = updates.reviewerNotes;
    }

    const { data, error } = await supabase
      .from("applicants")
      .update(dbUpdates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return mapSupabaseRowToDTO(data as SupabaseApplicantRow);
  }

  await connectDB();
  const updated = await Applicant.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) return null;

  return {
    _id: String(updated._id),
    applicationId: updated.applicationId,
    fullName: updated.fullName,
    email: updated.email,
    phone: updated.phone,
    rollNumber: updated.rollNumber,
    branch: updated.branch,
    year: updated.year,
    primaryDomain: updated.primaryDomain || "General",
    secondaryDomain: updated.secondaryDomain || "",
    skills: updated.skills ?? [],
    githubUrl: updated.githubUrl || "",
    linkedinUrl: updated.linkedinUrl || "",
    portfolioUrl: updated.portfolioUrl || "",
    resumeUrl: updated.resumeUrl || "",
    whyJoin: updated.whyJoin,
    projectHighlight: updated.projectHighlight || "",
    status: updated.status,
    rating: updated.rating ?? 0,
    reviewerNotes: updated.reviewerNotes || "",
    createdAt:
      updated.createdAt instanceof Date
        ? updated.createdAt.toISOString()
        : String(updated.createdAt),
  };
}
