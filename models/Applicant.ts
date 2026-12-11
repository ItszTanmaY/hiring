import { Schema, model, models, type Document, type Model } from "mongoose";

export type ApplicantStatus =
  | "new"
  | "under_review"
  | "shortlisted"
  | "rejected";

export interface IApplicant extends Document {
  applicationId: string;
  fullName: string;
  email: string;
  emailNormalized: string;
  phone: string;
  rollNumber: string;
  rollNumberNormalized: string;
  branch: string;
  year: "FE" | "SE" | "TE" | "BE" | "FY" | "SY" | "TY" | "Final";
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
  createdAt: Date;
  updatedAt: Date;
}

const applicantSchema = new Schema<IApplicant>(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    emailNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    rollNumber: {
      type: String,
      required: true,
      trim: true,
    },
    rollNumberNormalized: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: String,
      required: true,
      enum: ["FE", "SE", "TE", "BE", "FY", "SY", "TY", "Final"],
    },
    primaryDomain: {
      type: String,
      default: "General",
      trim: true,
    },
    secondaryDomain: {
      type: String,
      default: "",
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    githubUrl: {
      type: String,
      default: "",
      trim: true,
    },
    linkedinUrl: {
      type: String,
      default: "",
      trim: true,
    },
    portfolioUrl: {
      type: String,
      default: "",
      trim: true,
    },
    resumeUrl: {
      type: String,
      default: "",
      trim: true,
    },
    whyJoin: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500,
    },
    projectHighlight: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1500,
    },
    status: {
      type: String,
      enum: ["new", "under_review", "shortlisted", "rejected"],
      default: "new",
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    reviewerNotes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Applicant: Model<IApplicant> =
  models.Applicant || model<IApplicant>("Applicant", applicantSchema);
