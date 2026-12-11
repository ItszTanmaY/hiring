"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  LogOut,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  ALL_ACCEPTED_YEARS,
  RECRUITMENT_DOMAINS,
} from "@/lib/recruitment-data";

export type ApplicantStatus =
  | "new"
  | "under_review"
  | "shortlisted"
  | "rejected";

export interface ApplicantRecord {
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

interface MetricsData {
  total: number;
  filtered: number;
  byDomain: Record<string, number>;
  byYear: Record<string, number>;
  byStatus: Record<string, number>;
}

const STATUS_OPTIONS: { value: ApplicantStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "under_review", label: "Under Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_BADGE_CLASS: Record<ApplicantStatus, string> = {
  new: "border-[#D6B88D]/40 bg-[#D6B88D]/15 text-[#D6B88D]",
  under_review: "border-[#EDEAE2]/25 bg-[#18181C] text-[#EDEAE2]",
  shortlisted: "border-[#A9C9A4]/50 bg-[#A9C9A4]/15 text-[#A9C9A4]",
  rejected: "border-[#E58A7B]/40 bg-[#E58A7B]/10 text-[#F2A699]",
};

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function AdminDashboard() {
  const [applicants, setApplicants] = useState<ApplicantRecord[]>([]);
  const [metrics, setMetrics] = useState<MetricsData>({
    total: 0,
    filtered: 0,
    byDomain: {},
    byYear: {},
    byStatus: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Drawer state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<ApplicantStatus>("new");
  const [editRating, setEditRating] = useState<number>(0);
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingReview, setSavingReview] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");
  const [clearingDb, setClearingDb] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 240);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const params = new URLSearchParams();
        if (debouncedQuery) params.set("q", debouncedQuery);
        if (domainFilter) params.set("primaryDomain", domainFilter);
        if (yearFilter) params.set("year", yearFilter);
        if (statusFilter) params.set("status", statusFilter);

        const queryStr = params.toString();
        const response = await fetch(
          `/api/applicants${queryStr ? `?${queryStr}` : ""}`,
          { cache: "no-store" }
        );

        if (!active) return;

        if (response.status === 401) {
          window.location.reload();
          return;
        }

        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
          applicants?: ApplicantRecord[];
          metrics?: MetricsData;
        };

        if (!active) return;

        if (!response.ok) {
          setError(payload.error || "Failed to load applicants.");
          return;
        }

        setError(null);
        setApplicants(payload.applicants ?? []);
        if (payload.metrics) {
          setMetrics(payload.metrics);
        }
      } catch {
        if (active) {
          setError("Network error while fetching applicants.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [debouncedQuery, domainFilter, yearFilter, statusFilter, refreshTick]);

  const triggerRefresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  const selectedApplicant = useMemo(
    () => applicants.find((item) => item._id === selectedId) ?? null,
    [applicants, selectedId]
  );

  const openDrawer = (record: ApplicantRecord) => {
    setSelectedId(record._id);
    setEditStatus(record.status);
    setEditRating(record.rating ?? 0);
    setEditNotes(record.reviewerNotes ?? "");
    setSaveMessage(null);
    setSaveError(null);
    setConfirmingDeleteId(false);
  };

  const handleSaveReview = async () => {
    if (!selectedApplicant) return;
    setSavingReview(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const response = await fetch(
        `/api/applicants/${encodeURIComponent(selectedApplicant._id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: editStatus,
            rating: editRating,
            reviewerNotes: editNotes,
          }),
        }
      );

      if (response.status === 401) {
        window.location.reload();
        return;
      }

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        applicant?: ApplicantRecord;
      };

      if (!response.ok || !payload.applicant) {
        setSaveError(payload.error || "Failed to save review updates.");
        return;
      }

      const updated = payload.applicant;
      setApplicants((prev) =>
        prev.map((row) => (row._id === updated._id ? updated : row))
      );
      setSaveMessage("Saved");
      triggerRefresh();
    } catch {
      setSaveError("Network error while saving review.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteApplicant = async () => {
    if (!selectedApplicant) return;
    setDeletingRecord(true);
    setSaveError(null);

    try {
      const response = await fetch(
        `/api/applicants/${encodeURIComponent(selectedApplicant._id)}`,
        { method: "DELETE" }
      );

      if (response.status === 401) {
        window.location.reload();
        return;
      }

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        deleted?: boolean;
      };

      if (!response.ok || !payload.deleted) {
        setSaveError(payload.error || "Failed to delete applicant.");
        return;
      }

      setApplicants((prev) =>
        prev.filter((row) => row._id !== selectedApplicant._id)
      );
      setSelectedId(null);
      setConfirmingDeleteId(false);
      triggerRefresh();
    } catch {
      setSaveError("Network error while deleting applicant.");
    } finally {
      setDeletingRecord(false);
    }
  };

  const handleClearDatabase = async () => {
    if (clearConfirmText.trim() !== "DELETE") {
      setClearError('Type "DELETE" to confirm clearing all database records.');
      return;
    }

    setClearingDb(true);
    setClearError(null);

    try {
      const response = await fetch("/api/applicants", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE_ALL" }),
      });

      if (response.status === 401) {
        window.location.reload();
        return;
      }

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        deletedCount?: number;
      };

      if (!response.ok) {
        setClearError(payload.error || "Failed to clear database.");
        return;
      }

      setSelectedId(null);
      setClearModalOpen(false);
      setClearConfirmText("");
      triggerRefresh();
    } catch {
      setClearError("Network error while clearing database.");
    } finally {
      setClearingDb(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      window.location.reload();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Application ID",
      "Full Name",
      "Email",
      "Phone",
      "Roll Number",
      "Branch",
      "Year",
      "Primary Department",
      "Secondary Department",
      "Skills",
      "GitHub URL",
      "LinkedIn URL",
      "Portfolio URL",
      "Resume URL",
      "Why Join",
      "Project Highlight",
      "Status",
      "Rating",
      "Reviewer Notes",
      "Submitted At",
    ];

    const rows = applicants.map((app) => [
      app.applicationId,
      app.fullName,
      app.email,
      app.phone,
      app.rollNumber,
      app.branch,
      app.year,
      app.primaryDomain,
      app.secondaryDomain,
      (app.skills ?? []).join(", "),
      app.githubUrl,
      app.linkedinUrl,
      app.portfolioUrl,
      app.resumeUrl,
      app.whyJoin,
      app.projectHighlight,
      app.status,
      app.rating,
      app.reviewerNotes,
      app.createdAt,
    ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((cells) => cells.map(escapeCsvCell).join(",")),
    ];

    const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `genxcode-applicants-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const domainMetricsList = useMemo(() => {
    const entries: [string, number][] = RECRUITMENT_DOMAINS.map((domain) => [
      domain,
      metrics.byDomain[domain] ?? 0,
    ]);
    if (metrics.byDomain["General"]) {
      entries.unshift(["General", metrics.byDomain["General"]]);
    }
    return entries;
  }, [metrics.byDomain]);

  const yearMetricsList = useMemo(() => {
    const baseYears: string[] = ["FE", "SE", "TE", "BE"];
    const extraYears = ["FY", "SY", "TY", "Final"].filter(
      (yr) => (metrics.byYear[yr] ?? 0) > 0
    );
    return [...baseYears, ...extraYears].map((yr) => [
      yr,
      metrics.byYear[yr] ?? 0,
    ]) as [string, number][];
  }, [metrics.byYear]);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#EDEAE2]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#EDEAE2]/[0.09] bg-[#0A0A0C]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/images/genxcode-logo.webp"
              alt="GenXCode logo"
              width={28}
              height={28}
              className="h-7 w-7 object-contain"
              priority
            />
            <span className="text-base font-semibold text-[#EDEAE2]">
              GenXCode Admin
            </span>
            <span className="hidden rounded-full border border-[#D6B88D]/35 bg-[#D6B88D]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#D6B88D] sm:inline-block">
              Cohort 2026
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EDEAE2]/15 px-3 py-2 font-mono text-xs text-[#8E8B82] transition-colors hover:border-[#D6B88D] hover:text-[#EDEAE2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Public Site</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#EDEAE2]/15 bg-[#121215] px-3.5 py-2 font-mono text-xs text-[#EDEAE2] transition-all duration-200 hover:bg-[#EDEAE2] hover:text-[#0A0A0C] disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Metrics Strip */}
        <section aria-label="Applicant metrics" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#EDEAE2]/[0.1] bg-[#121215] p-5 lg:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#D6B88D]">
              Total Applicants
            </p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-[#EDEAE2]">
              {metrics.total}
            </p>
            <p className="mt-2 font-mono text-xs text-[#8E8B82]">
              Shortlisted: {metrics.byStatus.shortlisted ?? 0} · New:{" "}
              {metrics.byStatus.new ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EDEAE2]/[0.1] bg-[#121215] p-5 lg:col-span-5">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8B82]">
              By Department
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {domainMetricsList.map(([domain, count]) => (
                <div
                  key={domain}
                  title={domain}
                  className="rounded-lg border border-[#EDEAE2]/[0.08] bg-[#0A0A0C]/75 px-3 py-2"
                >
                  <p className="truncate text-[11px] text-[#8E8B82]">{domain}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#EDEAE2]">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EDEAE2]/[0.1] bg-[#121215] p-5 lg:col-span-4">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8B82]">
              By Academic Year
            </p>
            <div className="grid grid-cols-4 gap-2">
              {yearMetricsList.map(([yr, count]) => (
                <div
                  key={yr}
                  className="rounded-lg border border-[#EDEAE2]/[0.08] bg-[#0A0A0C]/75 px-2.5 py-2 text-center"
                >
                  <p className="font-mono text-[11px] text-[#D6B88D]">{yr}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#EDEAE2]">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Filter & Search Bar */}
        <section className="rounded-2xl border border-[#EDEAE2]/[0.1] bg-[#121215] p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8B82]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, roll, ID..."
                aria-label="Search applicants"
                className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] py-2.5 pl-10 pr-3.5 text-base text-[#EDEAE2] placeholder:text-[#8E8B82]/55 focus:border-[#D6B88D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                aria-label="Filter by Department"
                className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] px-3 py-2.5 text-base text-[#EDEAE2] focus:border-[#D6B88D] focus:outline-none"
              >
                <option value="">All Departments</option>
                {RECRUITMENT_DOMAINS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Filter by Year"
                className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] px-3 py-2.5 text-base text-[#EDEAE2] focus:border-[#D6B88D] focus:outline-none"
              >
                <option value="">All Years</option>
                {ALL_ACCEPTED_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by Status"
                className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] px-3 py-2.5 text-base text-[#EDEAE2] focus:border-[#D6B88D] focus:outline-none"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
              <button
                type="button"
                onClick={triggerRefresh}
                disabled={loading}
                aria-label="Refresh applicants"
                title="Refresh"
                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] p-2.5 text-[#EDEAE2] transition-colors hover:border-[#D6B88D] hover:text-[#D6B88D] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={applicants.length === 0}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#D6B88D] px-3 py-2.5 font-mono text-xs font-semibold text-[#0A0A0C] transition-all duration-200 hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClearError(null);
                  setClearConfirmText("");
                  setClearModalOpen(true);
                }}
                disabled={metrics.total === 0}
                aria-label="Clear database"
                title="Clear all database records"
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E58A7B]/40 bg-[#0A0A0C] px-3 py-2.5 font-mono text-xs font-medium text-[#E58A7B] transition-colors hover:bg-[#E58A7B]/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="md:hidden lg:inline">Clear</span>
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#E58A7B]/45 bg-[#121215] p-4 text-sm text-[#F2A699]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Applicants Table (Desktop) & Cards (Mobile) */}
        <section className="overflow-hidden rounded-2xl border border-[#EDEAE2]/[0.1] bg-[#121215]">
          <div className="flex items-center justify-between border-b border-[#EDEAE2]/[0.08] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#EDEAE2]">
              Applicants ({applicants.length})
            </h2>
            <span className="font-mono text-[11px] text-[#8E8B82]">
              Click any row to review
            </span>
          </div>

          {loading && applicants.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8E8B82]">
              Loading applicants...
            </div>
          ) : applicants.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8E8B82]">
              No applicants match the current filters.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#EDEAE2]/[0.08] bg-[#0A0A0C]/60 font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Candidate</th>
                      <th className="px-5 py-3.5">Roll / Year</th>
                      <th className="px-5 py-3.5">Department</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDEAE2]/[0.07]">
                    {applicants.map((app) => (
                      <tr
                        key={app._id}
                        onClick={() => openDrawer(app)}
                        className="cursor-pointer transition-colors hover:bg-[#18181C]"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#D6B88D]">
                          {app.applicationId}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#EDEAE2]">
                            {app.fullName}
                          </p>
                          <p className="text-xs text-[#8E8B82]">{app.email}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#EDEAE2]/85">
                          {app.rollNumber} · {app.year}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#8E8B82]">
                          {app.primaryDomain}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                              STATUS_BADGE_CLASS[app.status]
                            }`}
                          >
                            {app.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#D6B88D]">
                          {app.rating > 0 ? `${app.rating} / 5` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-[#EDEAE2]/[0.08] md:hidden">
                {applicants.map((app) => (
                  <button
                    key={app._id}
                    type="button"
                    onClick={() => openDrawer(app)}
                    className="flex w-full cursor-pointer flex-col gap-2 p-4 text-left transition-colors hover:bg-[#18181C]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#D6B88D]">
                        {app.applicationId}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          STATUS_BADGE_CLASS[app.status]
                        }`}
                      >
                        {app.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="font-semibold text-[#EDEAE2]">
                      {app.fullName}
                    </p>
                    <p className="text-xs text-[#8E8B82]">
                      {app.branch} · {app.year} · {app.rollNumber}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Slide-Over Detail Drawer */}
      {selectedApplicant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Review ${selectedApplicant.fullName}`}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedId(null)}
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[#EDEAE2]/[0.12] bg-[#0A0A0C] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EDEAE2]/[0.1] pb-5">
              <div>
                <p className="font-mono text-xs text-[#D6B88D]">
                  {selectedApplicant.applicationId}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#EDEAE2]">
                  {selectedApplicant.fullName}
                </h2>
                <p className="mt-1 text-xs text-[#8E8B82]">
                  {selectedApplicant.email} · {selectedApplicant.phone}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close drawer"
                className="cursor-pointer rounded-lg border border-[#EDEAE2]/15 bg-[#121215] p-2 text-[#EDEAE2] hover:border-[#D6B88D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {/* Academic & Domain Metadata */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#EDEAE2]/[0.09] bg-[#121215] p-4 text-sm">
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#8E8B82]">
                    Branch &amp; Year
                  </span>
                  <p className="mt-1 font-medium text-[#EDEAE2]">
                    {selectedApplicant.branch} · {selectedApplicant.year}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#8E8B82]">
                    Roll / PRN
                  </span>
                  <p className="mt-1 font-mono text-[#EDEAE2]">
                    {selectedApplicant.rollNumber}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#8E8B82]">
                    Preferred Department
                  </span>
                  <p className="mt-1 font-medium text-[#D6B88D]">
                    {selectedApplicant.primaryDomain}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#8E8B82]">
                    Secondary Department
                  </span>
                  <p className="mt-1 text-[#EDEAE2]">
                    {selectedApplicant.secondaryDomain || "—"}
                  </p>
                </div>
              </div>

              {selectedApplicant.skills && selectedApplicant.skills.length > 0 && (
                <div>
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApplicant.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[#EDEAE2]/15 bg-[#121215] px-2.5 py-1 font-mono text-xs text-[#EDEAE2]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Verified External Links */}
              {(() => {
                const links = [
                  { label: "GitHub", url: getSafeExternalUrl(selectedApplicant.githubUrl) },
                  { label: "LinkedIn", url: getSafeExternalUrl(selectedApplicant.linkedinUrl) },
                  { label: "Portfolio", url: getSafeExternalUrl(selectedApplicant.portfolioUrl) },
                  { label: "Resume", url: getSafeExternalUrl(selectedApplicant.resumeUrl) },
                ].filter((item): item is { label: string; url: string } =>
                  Boolean(item.url)
                );

                if (links.length === 0) return null;

                return (
                  <div>
                    <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]">
                      Verified Links
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {links.map((link) => (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6B88D]/40 bg-[#121215] px-3 py-1.5 font-mono text-xs text-[#D6B88D] hover:bg-[#D6B88D] hover:text-[#0A0A0C]"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Essays */}
              <div className="space-y-4">
                <div className="rounded-xl border border-[#EDEAE2]/[0.09] bg-[#121215] p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#D6B88D]">
                    Why GenXCode?
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#EDEAE2]">
                    {selectedApplicant.whyJoin}
                  </p>
                </div>

                {selectedApplicant.projectHighlight && (
                  <div className="rounded-xl border border-[#EDEAE2]/[0.09] bg-[#121215] p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#D6B88D]">
                      Built / Solved
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#EDEAE2]">
                      {selectedApplicant.projectHighlight}
                    </p>
                  </div>
                )}
              </div>

              {/* Reviewer Controls */}
              <div className="space-y-4 border-t border-[#EDEAE2]/[0.1] pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drawer-status"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]"
                    >
                      Status
                    </label>
                    <select
                      id="drawer-status"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as ApplicantStatus)
                      }
                      className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#121215] px-3 py-2.5 text-base text-[#EDEAE2] focus:border-[#D6B88D] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]">
                      Rating ({editRating}/5)
                    </span>
                    <div className="flex items-center gap-1.5 pt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setEditRating((prev) => (prev === star ? 0 : star))
                          }
                          aria-label={`Rate ${star} out of 5`}
                          className="cursor-pointer rounded p-1 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= editRating
                                ? "fill-[#D6B88D] text-[#D6B88D]"
                                : "text-[#8E8B82]/45"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="drawer-notes"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#8E8B82]"
                  >
                    Reviewer Notes
                  </label>
                  <textarea
                    id="drawer-notes"
                    rows={3}
                    maxLength={2000}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Internal review notes..."
                    className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#121215] px-3.5 py-2.5 text-base text-[#EDEAE2] placeholder:text-[#8E8B82]/45 focus:border-[#D6B88D] focus:outline-none"
                  />
                </div>

                {saveError && (
                  <p className="text-xs text-[#E58A7B]">{saveError}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {!confirmingDeleteId ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingDeleteId(true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E58A7B]/35 bg-[#121215] px-3.5 py-2.5 font-mono text-xs text-[#E58A7B] transition-colors hover:bg-[#E58A7B]/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete Entry</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDeleteApplicant}
                          disabled={deletingRecord}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#E58A7B] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#0A0A0C] transition-opacity disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {deletingRecord ? "Deleting..." : "Confirm Delete"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingDeleteId(false)}
                          disabled={deletingRecord}
                          className="cursor-pointer rounded-[10px] border border-[#EDEAE2]/15 px-3 py-2.5 font-mono text-xs text-[#8E8B82] hover:text-[#EDEAE2]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {saveMessage && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#D6B88D]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saveMessage}</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveReview}
                    disabled={savingReview || deletingRecord}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#D6B88D] px-5 py-2.5 font-mono text-xs font-semibold text-[#0A0A0C] transition-all duration-200 hover:scale-[1.04] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{savingReview ? "Saving..." : "Save Review"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Database Confirmation Modal */}
      {clearModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Clear all database records"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          onClick={() => !clearingDb && setClearModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E58A7B]/40 bg-[#121215] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E58A7B]">
                  Danger Zone
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#EDEAE2]">
                  Clear All Applicants?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !clearingDb && setClearModalOpen(false)}
                aria-label="Close modal"
                className="cursor-pointer rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] p-1.5 text-[#8E8B82] hover:text-[#EDEAE2]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#8E8B82]">
              This will permanently delete all{" "}
              <span className="font-semibold text-[#EDEAE2]">
                {metrics.total}
              </span>{" "}
              application record{metrics.total === 1 ? "" : "s"} from your
              Supabase database. Export CSV first if you want a backup.
            </p>

            <div className="mt-5">
              <label
                htmlFor="confirm-delete-input"
                className="mb-2 block font-mono text-xs text-[#EDEAE2]"
              >
                Type <span className="text-[#E58A7B]">DELETE</span> to confirm:
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] px-3.5 py-2.5 font-mono text-base text-[#EDEAE2] placeholder:text-[#8E8B82]/45 focus:border-[#E58A7B] focus:outline-none"
              />
            </div>

            {clearError && (
              <p className="mt-2.5 text-xs text-[#E58A7B]">{clearError}</p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setClearModalOpen(false)}
                disabled={clearingDb}
                className="cursor-pointer rounded-lg border border-[#EDEAE2]/15 px-4 py-2 font-mono text-xs text-[#8E8B82] hover:text-[#EDEAE2]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearDatabase}
                disabled={clearingDb || clearConfirmText.trim() !== "DELETE"}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#E58A7B] px-4 py-2 font-mono text-xs font-semibold text-[#0A0A0C] transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{clearingDb ? "Clearing..." : "Delete All Records"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
