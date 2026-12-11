"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  new: "border-[#C98BF2]/40 bg-[#C98BF2]/15 text-[#E6CFFF]",
  under_review: "border-[#F6E8FF]/25 bg-[#361460] text-[#FBFBFB]",
  shortlisted: "border-[#B9FF82]/50 bg-[#B9FF82]/15 text-[#B9FF82]",
  rejected: "border-[#FF8FB1]/40 bg-[#FF8FB1]/10 text-[#FF9EC0]",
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
  const router = useRouter();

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
          router.refresh();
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
  }, [debouncedQuery, domainFilter, yearFilter, statusFilter, refreshTick, router]);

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
        router.refresh();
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

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.refresh();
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
      "Primary Domain",
      "Secondary Domain",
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
    <div className="min-h-screen bg-[#1B0832] text-[#FBFBFB]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#F6E8FF]/[0.1] bg-[#220A3D]/85 backdrop-blur-md">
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
            <span className="text-sm font-semibold text-[#FBFBFB]">
              GenXCode Admin
            </span>
            <span className="hidden rounded-full border border-[#B9FF82]/35 bg-[#B9FF82]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#B9FF82] sm:inline-block">
              Cohort 2026
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#F6E8FF]/18 px-3 py-2 font-mono text-xs text-[#D4BCE8] transition-colors hover:border-[#C98BF2] hover:text-[#FBFBFB]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Public Site</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#160923] px-3.5 py-2 font-mono text-xs text-[#FBFBFB] transition-all duration-200 hover:bg-[#FBFBFB] hover:text-[#160923] disabled:opacity-60"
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
          <div className="rounded-2xl border border-[#F6E8FF]/[0.12] bg-[#280E49]/90 p-5 lg:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B9FF82]">
              Total Applicants
            </p>
            <p className="mt-2 text-4xl font-bold tracking-tight text-[#FBFBFB]">
              {metrics.total}
            </p>
            <p className="mt-2 font-mono text-xs text-[#D4BCE8]">
              Shortlisted: {metrics.byStatus.shortlisted ?? 0} · New:{" "}
              {metrics.byStatus.new ?? 0}
            </p>
          </div>

          <div className="rounded-2xl border border-[#F6E8FF]/[0.12] bg-[#280E49]/90 p-5 lg:col-span-5">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4BCE8]">
              By Domain
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {domainMetricsList.map(([domain, count]) => (
                <div
                  key={domain}
                  className="rounded-lg border border-[#F6E8FF]/[0.09] bg-[#160923]/70 px-3 py-2"
                >
                  <p className="truncate text-[11px] text-[#D4BCE8]">{domain}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#FBFBFB]">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#F6E8FF]/[0.12] bg-[#280E49]/90 p-5 lg:col-span-4">
            <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#D4BCE8]">
              By Academic Year
            </p>
            <div className="grid grid-cols-4 gap-2">
              {yearMetricsList.map(([yr, count]) => (
                <div
                  key={yr}
                  className="rounded-lg border border-[#F6E8FF]/[0.09] bg-[#160923]/70 px-2.5 py-2 text-center"
                >
                  <p className="font-mono text-[11px] text-[#C98BF2]">{yr}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#FBFBFB]">
                    {count}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Filter & Search Bar */}
        <section className="rounded-2xl border border-[#F6E8FF]/[0.12] bg-[#280E49]/90 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-4">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D4BCE8]/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, roll, ID..."
                aria-label="Search applicants"
                className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] py-2.5 pl-10 pr-3.5 text-base text-[#FBFBFB] placeholder:text-[#D4BCE8]/50 focus:border-[#B9FF82] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                aria-label="Filter by Primary Domain"
                className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] px-3 py-2.5 text-base text-[#FBFBFB] focus:border-[#B9FF82] focus:outline-none"
              >
                <option value="">All Domains</option>
                <option value="General">General</option>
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
                className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] px-3 py-2.5 text-base text-[#FBFBFB] focus:border-[#B9FF82] focus:outline-none"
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
                className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] px-3 py-2.5 text-base text-[#FBFBFB] focus:border-[#B9FF82] focus:outline-none"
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
                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#F6E8FF]/18 bg-[#160923] p-2.5 text-[#FBFBFB] transition-colors hover:border-[#B9FF82] hover:text-[#B9FF82] disabled:opacity-50"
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
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B9FF82] px-3.5 py-2.5 font-mono text-xs font-semibold text-[#160923] transition-all duration-200 hover:scale-[1.03] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#FF8FB1]/45 bg-[#160923] p-4 text-sm text-[#FF9EC0]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Applicants Table (Desktop) & Cards (Mobile) */}
        <section className="overflow-hidden rounded-2xl border border-[#F6E8FF]/[0.12] bg-[#280E49]/90">
          <div className="flex items-center justify-between border-b border-[#F6E8FF]/[0.1] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#FBFBFB]">
              Applicants ({applicants.length})
            </h2>
            <span className="font-mono text-[11px] text-[#D4BCE8]">
              Click any row to review
            </span>
          </div>

          {loading && applicants.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#D4BCE8]">
              Loading applicants...
            </div>
          ) : applicants.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#D4BCE8]">
              No applicants match the current filters.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#F6E8FF]/[0.1] bg-[#160923]/55 font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]">
                      <th className="px-5 py-3.5">ID</th>
                      <th className="px-5 py-3.5">Candidate</th>
                      <th className="px-5 py-3.5">Roll / Year</th>
                      <th className="px-5 py-3.5">Domain</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6E8FF]/[0.08]">
                    {applicants.map((app) => (
                      <tr
                        key={app._id}
                        onClick={() => openDrawer(app)}
                        className="cursor-pointer transition-colors hover:bg-[#361460]/70"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#B9FF82]">
                          {app.applicationId}
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#FBFBFB]">
                            {app.fullName}
                          </p>
                          <p className="text-xs text-[#D4BCE8]">{app.email}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#F6E8FF]">
                          {app.rollNumber} · {app.year}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#D4BCE8]">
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
                        <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-[#B9FF82]">
                          {app.rating > 0 ? `${app.rating} / 5` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (< md) */}
              <div className="divide-y divide-[#F6E8FF]/[0.1] md:hidden">
                {applicants.map((app) => (
                  <button
                    key={app._id}
                    type="button"
                    onClick={() => openDrawer(app)}
                    className="flex w-full cursor-pointer flex-col gap-2 p-4 text-left transition-colors hover:bg-[#361460]/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#B9FF82]">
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
                    <p className="font-semibold text-[#FBFBFB]">
                      {app.fullName}
                    </p>
                    <p className="text-xs text-[#D4BCE8]">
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
          className="fixed inset-0 z-50 flex justify-end bg-[#10061B]/75 backdrop-blur-sm"
          onClick={() => setSelectedId(null)}
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[#F6E8FF]/[0.15] bg-[#1B0832] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#F6E8FF]/[0.12] pb-5">
              <div>
                <p className="font-mono text-xs text-[#B9FF82]">
                  {selectedApplicant.applicationId}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-[#FBFBFB]">
                  {selectedApplicant.fullName}
                </h2>
                <p className="mt-1 text-xs text-[#D4BCE8]">
                  {selectedApplicant.email} · {selectedApplicant.phone}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close drawer"
                className="cursor-pointer rounded-lg border border-[#F6E8FF]/18 bg-[#280E49] p-2 text-[#FBFBFB] hover:border-[#B9FF82]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {/* Academic & Domain Metadata */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#F6E8FF]/[0.1] bg-[#280E49]/70 p-4 text-sm">
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#D4BCE8]">
                    Branch &amp; Year
                  </span>
                  <p className="mt-1 font-medium text-[#FBFBFB]">
                    {selectedApplicant.branch} · {selectedApplicant.year}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#D4BCE8]">
                    Roll / PRN
                  </span>
                  <p className="mt-1 font-mono text-[#FBFBFB]">
                    {selectedApplicant.rollNumber}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#D4BCE8]">
                    Primary Domain
                  </span>
                  <p className="mt-1 font-medium text-[#C98BF2]">
                    {selectedApplicant.primaryDomain}
                  </p>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#D4BCE8]">
                    Secondary Domain
                  </span>
                  <p className="mt-1 text-[#FBFBFB]">
                    {selectedApplicant.secondaryDomain || "—"}
                  </p>
                </div>
              </div>

              {selectedApplicant.skills && selectedApplicant.skills.length > 0 && (
                <div>
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApplicant.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[#F6E8FF]/15 bg-[#280E49] px-2.5 py-1 font-mono text-xs text-[#F6E8FF]"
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
                    <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]">
                      Verified Links
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {links.map((link) => (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B9FF82]/40 bg-[#160923] px-3 py-1.5 font-mono text-xs text-[#B9FF82] hover:bg-[#B9FF82] hover:text-[#160923]"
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
                <div className="rounded-xl border border-[#F6E8FF]/[0.1] bg-[#160923]/75 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#B9FF82]">
                    Why GenXCode?
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#FBFBFB]">
                    {selectedApplicant.whyJoin}
                  </p>
                </div>

                {selectedApplicant.projectHighlight && (
                  <div className="rounded-xl border border-[#F6E8FF]/[0.1] bg-[#160923]/75 p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#C98BF2]">
                      Built / Solved
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#FBFBFB]">
                      {selectedApplicant.projectHighlight}
                    </p>
                  </div>
                )}
              </div>

              {/* Reviewer Controls */}
              <div className="space-y-4 border-t border-[#F6E8FF]/[0.12] pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drawer-status"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]"
                    >
                      Status
                    </label>
                    <select
                      id="drawer-status"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as ApplicantStatus)
                      }
                      className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] px-3 py-2.5 text-base text-[#FBFBFB] focus:border-[#B9FF82] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]">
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
                                ? "fill-[#B9FF82] text-[#B9FF82]"
                                : "text-[#9C7EB8]/50"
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
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D4BCE8]"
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
                    className="w-full rounded-lg border border-[#F6E8FF]/18 bg-[#160923] px-3.5 py-2.5 text-base text-[#FBFBFB] placeholder:text-[#D4BCE8]/45 focus:border-[#B9FF82] focus:outline-none"
                  />
                </div>

                {saveError && (
                  <p className="text-xs text-[#FF8FB1]">{saveError}</p>
                )}

                <div className="flex items-center justify-between gap-3">
                  {saveMessage ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#B9FF82]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saveMessage}</span>
                    </span>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={handleSaveReview}
                    disabled={savingReview}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#B9FF82] px-5 py-2.5 font-mono text-xs font-semibold text-[#160923] transition-all duration-200 hover:scale-[1.04] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{savingReview ? "Saving..." : "Save Review"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
