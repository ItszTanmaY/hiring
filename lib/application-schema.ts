import { z } from "zod";
import {
  ALL_ACCEPTED_YEARS,
  RECRUITMENT_DOMAINS,
} from "@/lib/recruitment-data";

export function hasUnsafeMongoKeys(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasUnsafeMongoKeys);
  }
  if (value !== null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        return true;
      }
      if (hasUnsafeMongoKeys(nested)) {
        return true;
      }
    }
  }
  return false;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export function normalizeRollNumber(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL cannot exceed 500 characters.")
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid URL starting with http:// or https://" }
  );

export const applicationSchema = z
  .object({
    // Step 1 — Identity
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name (at least 2 characters).")
      .max(100, "Name cannot exceed 100 characters."),
    email: z
      .string()
      .trim()
      .pipe(z.email({ error: "Enter a valid college email address." })),
    phone: z
      .string()
      .trim()
      .refine((val) => /^[6-9]\d{9}$/.test(normalizeIndianPhone(val)), {
        message: "Enter a valid 10-digit Indian mobile number.",
      }),
    branch: z
      .string()
      .trim()
      .min(2, "Select your academic branch.")
      .max(80, "Branch name is too long."),
    year: z.enum(ALL_ACCEPTED_YEARS, {
      error: "Select your current academic year.",
    }),
    rollNumber: z
      .string()
      .trim()
      .min(2, "Enter your Roll Number / PRN.")
      .max(32, "Roll Number / PRN cannot exceed 32 characters.")
      .refine((val) => normalizeRollNumber(val).length >= 2, {
        message: "Roll Number / PRN must include alphanumeric characters.",
      }),

    // Optional server-compatible metadata fields (kept for DB schema compatibility)
    primaryDomain: z
      .union([z.enum(RECRUITMENT_DOMAINS), z.literal("General")])
      .default("General"),
    secondaryDomain: z
      .union([z.enum(RECRUITMENT_DOMAINS), z.literal("")])
      .default(""),
    skills: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
    githubUrl: optionalHttpUrlSchema.default(""),
    linkedinUrl: optionalHttpUrlSchema.default(""),
    portfolioUrl: optionalHttpUrlSchema.default(""),
    resumeUrl: optionalHttpUrlSchema.default(""),

    // Step 2 — Pitch
    whyJoin: z
      .string()
      .trim()
      .min(30, "Share at least 30 characters on why you want to join GenXCode.")
      .max(1500, "Keep this response within 1500 characters."),
    projectHighlight: z
      .string()
      .trim()
      .max(1500, "Keep this response within 1500 characters.")
      .default(""),

    // Hidden honeypot
    website: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (
      data.secondaryDomain &&
      data.primaryDomain !== "General" &&
      data.secondaryDomain === data.primaryDomain
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["secondaryDomain"],
        message: "Secondary domain must differ from your primary domain.",
      });
    }
  });

export type ApplicationFormInput = z.input<typeof applicationSchema>;
export type ApplicationFormValues = z.output<typeof applicationSchema>;

export const STEP_FIELDS: Record<1 | 2, (keyof ApplicationFormInput)[]> = {
  1: ["fullName", "email", "phone", "branch", "year", "rollNumber"],
  2: ["whyJoin", "projectHighlight"],
};
