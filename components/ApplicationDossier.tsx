"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import {
  ACADEMIC_BRANCHES,
  ACADEMIC_YEARS,
  DEPARTMENT_DETAILS,
  RECRUITMENT_DOMAINS,
  type RecruitmentDomain,
} from "@/lib/recruitment-data";
import {
  applicationSchema,
  STEP_FIELDS,
  type ApplicationFormInput,
  type ApplicationFormValues,
} from "@/lib/application-schema";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const DRAFT_STORAGE_KEY = "genxcode_2026_apply_draft_v2";
const WHATSAPP_CHANNEL_URL =
  "https://whatsapp.com/channel/0029VbDWVfRIN9ien14MPB1t";

const STEP_TABS = [
  { step: 1 as const, label: "Identity" },
  { step: 2 as const, label: "Pitch" },
];

interface SubmissionReceipt {
  applicationId: string;
  fullName: string;
  createdAt: string;
}

export function ApplicationDossier() {
  const sectionRef = useRef<HTMLElement>(null);
  const stepPanelRef = useRef<HTMLDivElement>(null);
  const hasLoadedDraftRef = useRef(false);

  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [apiError, setApiError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormInput, unknown, ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      branch: "",
      year: "SY",
      rollNumber: "",
      primaryDomain: "" as unknown as RecruitmentDomain,
      secondaryDomain: "",
      skills: [],
      githubUrl: "",
      linkedinUrl: "",
      portfolioUrl: "",
      resumeUrl: "",
      whyJoin: "",
      projectHighlight: "",
      website: "",
    },
  });

  // Load saved draft from localStorage once on mount (SSR-safe)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          values?: Partial<ApplicationFormInput>;
        };
        if (parsed.values) {
          const validPrimary = (
            RECRUITMENT_DOMAINS as readonly string[]
          ).includes(String(parsed.values.primaryDomain ?? ""))
            ? (parsed.values.primaryDomain as RecruitmentDomain)
            : ("" as unknown as RecruitmentDomain);
          const validSecondary = (
            RECRUITMENT_DOMAINS as readonly string[]
          ).includes(String(parsed.values.secondaryDomain ?? ""))
            ? (parsed.values.secondaryDomain as RecruitmentDomain)
            : "";

          reset({
            ...getValues(),
            ...parsed.values,
            // Normalize retired/optional metadata fields so stale drafts never block submission
            primaryDomain: validPrimary,
            secondaryDomain: validSecondary,
            skills: [],
            githubUrl: "",
            linkedinUrl: "",
            portfolioUrl: "",
            resumeUrl: "",
            website: "",
          });
        }
      }
    } catch {
      // Ignore corrupted local draft
    } finally {
      hasLoadedDraftRef.current = true;
    }
  }, [getValues, reset]);

  // Smooth step transition animation
  useEffect(() => {
    const el = stepPanelRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    gsap.fromTo(
      el,
      { y: 12, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.32,
        ease: "power3.out",
        clearProps: "transform,opacity",
      }
    );
  }, [currentStep]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>(".apply-reveal", section);
        if (items.length === 0) return;

        const rect = section.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.92) return;

        gsap.from(items, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            once: true,
            fastScrollEnd: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const watched = useWatch({ control });

  // Persist draft in localStorage as the applicant types
  useEffect(() => {
    if (!hasLoadedDraftRef.current || receipt) return;
    try {
      const { website: _ignored, ...safeValues } = watched;
      void _ignored;
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          values: safeValues,
        })
      );
    } catch {
      // Ignore quota / private-mode storage errors
    }
  }, [watched, receipt]);

  // Automatic redirect to GenXCode WhatsApp Channel after successful submission
  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(() => {
      window.location.assign(WHATSAPP_CHANNEL_URL);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  const whyLength = (watched.whyJoin ?? "").length;
  const highlightLength = (watched.projectHighlight ?? "").length;

  const handleNextStep = async () => {
    setApiError(null);
    const valid = await trigger(STEP_FIELDS[1], { shouldFocus: true });
    if (!valid) return;
    setCurrentStep(2);
  };

  const handleJumpStep = async (targetStep: 1 | 2) => {
    setApiError(null);
    if (targetStep === 1) {
      setCurrentStep(1);
      return;
    }
    const valid = await trigger(STEP_FIELDS[1], { shouldFocus: true });
    if (!valid) return;
    setCurrentStep(2);
  };

  const handleInvalidSubmit = (formErrors: FieldErrors<ApplicationFormInput>) => {
    const firstKey = Object.keys(formErrors)[0] as
      | keyof ApplicationFormInput
      | undefined;
    const firstMsg = firstKey
      ? (formErrors[firstKey]?.message as string | undefined)
      : undefined;

    setApiError(
      firstMsg || "Please complete all required fields before submitting."
    );

    if (firstKey && STEP_FIELDS[1].includes(firstKey)) {
      setCurrentStep(1);
    }
  };

  const onSubmit = async (values: ApplicationFormValues) => {
    setApiError(null);
    try {
      const response = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        applicationId?: string;
        fullName?: string;
        createdAt?: string;
      };

      if (!response.ok) {
        setApiError(
          payload.error ||
            "Could not submit your application. Please review your details and retry."
        );
        return;
      }

      if (!payload.applicationId) {
        setApiError("Unexpected server response. Please try again.");
        return;
      }

      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }

      setReceipt({
        applicationId: payload.applicationId,
        fullName: payload.fullName || values.fullName,
        createdAt: payload.createdAt || new Date().toISOString(),
      });
    } catch {
      setApiError(
        "Network error while submitting your application. Your draft is saved locally."
      );
    }
  };

  const handleCopyReceiptId = async () => {
    if (!receipt || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(receipt.applicationId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleStartAnother = () => {
    setReceipt(null);
    setApiError(null);
    setCurrentStep(1);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    reset({
      fullName: "",
      email: "",
      phone: "",
      branch: "",
      year: "SY",
      rollNumber: "",
      primaryDomain: "" as unknown as RecruitmentDomain,
      secondaryDomain: "",
      skills: [],
      githubUrl: "",
      linkedinUrl: "",
      portfolioUrl: "",
      resumeUrl: "",
      whyJoin: "",
      projectHighlight: "",
      website: "",
    });
  };

  const inputBaseClass =
    "w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C]/85 px-3.5 py-3 text-base text-[#EDEAE2] placeholder:text-[#8E8B82]/60 transition-colors focus:border-[#D6B88D] focus:bg-[#0A0A0C] focus:outline-none";

  return (
    <section
      ref={sectionRef}
      id="apply"
      className="relative z-20 scroll-mt-20 border-t border-[#EDEAE2]/[0.09] bg-[#0D0D10] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="apply-reveal mb-12 flex flex-col justify-between gap-4 border-b border-[#EDEAE2]/[0.09] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[#D6B88D]">
              Apply Now
            </p>
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-[#EDEAE2] sm:text-4xl">
              Send us your application.
            </h2>
          </div>

          <p className="max-w-xs text-sm text-[#8E8B82]">
            Progress saves automatically on this device so you never lose your
            answers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Production 2-Step Form (Identity -> Pitch) */}
          <div className="apply-reveal overflow-hidden rounded-2xl border border-[#EDEAE2]/[0.12] bg-[#121215] lg:col-span-8">
            <div className="grid grid-cols-2 border-b border-[#EDEAE2]/[0.09]">
              {STEP_TABS.map((tab) => {
                const isActive = currentStep === tab.step && !receipt;
                const isCompleted =
                  Boolean(receipt) || currentStep > tab.step;

                return (
                  <button
                    key={tab.step}
                    type="button"
                    disabled={Boolean(receipt)}
                    onClick={() => handleJumpStep(tab.step)}
                    className={`flex cursor-pointer items-center justify-between border-r border-[#EDEAE2]/[0.09] px-5 py-4 text-left transition-colors last:border-r-0 ${
                      isActive
                        ? "bg-[#18181C]"
                        : "bg-[#121215] hover:bg-[#18181C]/70"
                    } disabled:cursor-default`}
                  >
                    <span
                      className={`text-sm font-semibold ${
                        isActive || isCompleted
                          ? "text-[#EDEAE2]"
                          : "text-[#8E8B82]"
                      }`}
                    >
                      {tab.label}
                    </span>
                    {isCompleted && (
                      <Check
                        className="h-4 w-4 shrink-0 text-[#D6B88D]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {receipt ? (
              <div className="space-y-6 p-6 sm:p-9">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#D6B88D]/15 px-3.5 py-1.5 font-mono text-xs text-[#D6B88D]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Application Receipt</span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold tracking-tight text-[#EDEAE2] sm:text-3xl">
                    You&apos;re in the queue, {receipt.fullName}.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#8E8B82]">
                    Your application has been saved. Redirecting you to the
                    GenXCode WhatsApp Channel for task round updates and
                    announcements...
                  </p>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D6B88D]/35 bg-[#0A0A0C] p-5 sm:flex-row sm:items-center">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8B82]">
                      Application ID
                    </span>
                    <p className="mt-1 font-mono text-xl font-bold tracking-wider text-[#D6B88D] sm:text-2xl">
                      {receipt.applicationId}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={WHATSAPP_CHANNEL_URL}
                      className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#D6B88D] px-4 py-2.5 font-mono text-xs font-semibold text-[#0A0A0C] transition-all duration-300 hover:scale-[1.05]"
                    >
                      <span>Open WhatsApp</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyReceiptId}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#EDEAE2] px-4 py-2.5 font-mono text-xs font-medium text-[#0A0A0C] transition-all duration-300 hover:scale-[1.05] hover:bg-[#D6B88D]"
                    >
                      {copiedId ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copied ID</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartAnother}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#EDEAE2]/20 px-4 py-2.5 font-mono text-xs text-[#8E8B82] transition-all duration-300 hover:scale-[1.04] hover:border-[#D6B88D] hover:text-[#EDEAE2]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Submit Another Response</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)}
                noValidate
                className="p-6 sm:p-8"
              >
                {/* Hidden honeypot field for bot mitigation */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register("website")}
                  />
                </div>

                {apiError && (
                  <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-xl border border-[#E58A7B]/45 bg-[#0A0A0C] p-4 text-sm text-[#F2A699]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{apiError}</span>
                  </div>
                )}

                <div ref={stepPanelRef}>
                  {/* STEP 1 — IDENTITY */}
                  {currentStep === 1 && (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="fullName"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          Full Name *
                        </label>
                        <input
                          id="fullName"
                          type="text"
                          autoComplete="name"
                          placeholder="Aarav Kulkarni"
                          {...register("fullName")}
                          className={inputBaseClass}
                        />
                        {errors.fullName && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.fullName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="email"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          College Email *
                        </label>
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          placeholder="aarav@college.edu"
                          {...register("email")}
                          className={inputBaseClass}
                        />
                        {errors.email && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.email.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="phone"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          WhatsApp Phone (10-digit Indian mobile) *
                        </label>
                        <input
                          id="phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="9876543210"
                          {...register("phone")}
                          className={inputBaseClass}
                        />
                        {errors.phone && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.phone.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="branch"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          Branch / Department *
                        </label>
                        <select
                          id="branch"
                          {...register("branch")}
                          className={inputBaseClass}
                        >
                          <option value="">Select branch</option>
                          {ACADEMIC_BRANCHES.map((branch) => (
                            <option key={branch} value={branch}>
                              {branch}
                            </option>
                          ))}
                        </select>
                        {errors.branch && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.branch.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="rollNumber"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          Roll Number / PRN *
                        </label>
                        <input
                          id="rollNumber"
                          type="text"
                          placeholder="24104018"
                          {...register("rollNumber")}
                          className={inputBaseClass}
                        />
                        {errors.rollNumber && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.rollNumber.message}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <span className="mb-2 block text-xs font-medium text-[#8E8B82]">
                          Academic Year *
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {ACADEMIC_YEARS.map((yr) => {
                            const selected = watched.year === yr;
                            return (
                              <button
                                key={yr}
                                type="button"
                                onClick={() =>
                                  setValue("year", yr, {
                                    shouldValidate: true,
                                  })
                                }
                                aria-pressed={selected}
                                className={`cursor-pointer rounded-lg border py-2.5 font-mono text-sm font-medium transition-all duration-200 hover:scale-[1.03] ${
                                  selected
                                    ? "border-[#D6B88D] bg-[#D6B88D] text-[#0A0A0C]"
                                    : "border-[#EDEAE2]/15 bg-[#0A0A0C]/75 text-[#EDEAE2] hover:border-[#D6B88D]/60"
                                }`}
                              >
                                {yr}
                              </button>
                            );
                          })}
                        </div>
                        {errors.year && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.year.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="primaryDomain"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          Preferred Department *
                        </label>
                        <select
                          id="primaryDomain"
                          {...register("primaryDomain")}
                          className={inputBaseClass}
                        >
                          <option value="">Select department</option>
                          {RECRUITMENT_DOMAINS.map((dept, index) => (
                            <option key={dept} value={dept}>
                              {index + 1}. {dept}
                            </option>
                          ))}
                        </select>
                        {errors.primaryDomain && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.primaryDomain.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="secondaryDomain"
                          className="mb-2 block text-xs font-medium text-[#8E8B82]"
                        >
                          Secondary Department (Optional)
                        </label>
                        <select
                          id="secondaryDomain"
                          {...register("secondaryDomain")}
                          className={inputBaseClass}
                        >
                          <option value="">None</option>
                          {RECRUITMENT_DOMAINS.map((dept, index) => (
                            <option key={dept} value={dept}>
                              {index + 1}. {dept}
                            </option>
                          ))}
                        </select>
                        {errors.secondaryDomain && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.secondaryDomain.message}
                          </p>
                        )}
                      </div>

                      {watched.primaryDomain &&
                        DEPARTMENT_DETAILS[
                          watched.primaryDomain as RecruitmentDomain
                        ] && (
                          <div className="rounded-xl border border-[#D6B88D]/25 bg-[#0A0A0C]/75 p-4 sm:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D6B88D]">
                                Committee Responsibilities
                              </span>
                              <span className="font-mono text-[10px] text-[#8E8B82]">
                                {
                                  DEPARTMENT_DETAILS[
                                    watched.primaryDomain as RecruitmentDomain
                                  ].structure
                                }
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#EDEAE2]/85 sm:text-sm">
                              {
                                DEPARTMENT_DETAILS[
                                  watched.primaryDomain as RecruitmentDomain
                                ].responsibilities
                              }
                            </p>
                          </div>
                        )}
                    </div>
                  )}

                  {/* STEP 2 — PITCH */}
                  {currentStep === 2 && (
                    <div className="space-y-6">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label
                            htmlFor="whyJoin"
                            className="text-xs font-medium text-[#8E8B82]"
                          >
                            Why do you want to join GenXCode? *
                          </label>
                          <span
                            className={`font-mono text-[11px] ${
                              whyLength > 1500
                                ? "text-[#E58A7B]"
                                : whyLength >= 30
                                  ? "text-[#D6B88D]"
                                  : "text-[#8E8B82]"
                            }`}
                          >
                            {whyLength} / 1500 (min 30)
                          </span>
                        </div>
                        <textarea
                          id="whyJoin"
                          rows={4}
                          maxLength={1500}
                          placeholder="What excites you about building with GenXCode, and what do you hope to ship this year?"
                          {...register("whyJoin")}
                          className={`${inputBaseClass} resize-y`}
                        />
                        {errors.whyJoin && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.whyJoin.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label
                            htmlFor="projectHighlight"
                            className="text-xs font-medium text-[#8E8B82]"
                          >
                            Tell us about something you&apos;ve built or solved
                            (Optional)
                          </label>
                          <span
                            className={`font-mono text-[11px] ${
                              highlightLength > 1500
                                ? "text-[#E58A7B]"
                                : highlightLength > 0
                                  ? "text-[#D6B88D]"
                                  : "text-[#8E8B82]"
                            }`}
                          >
                            {highlightLength} / 1500
                          </span>
                        </div>
                        <textarea
                          id="projectHighlight"
                          rows={5}
                          maxLength={1500}
                          placeholder="Walk us through a project, bug hunt, hardware build, design study, or campus event you helped execute."
                          {...register("projectHighlight")}
                          className={`${inputBaseClass} resize-y`}
                        />
                        {errors.projectHighlight && (
                          <p className="mt-1.5 text-xs text-[#E58A7B]">
                            {errors.projectHighlight.message}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Form Step Navigation */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDEAE2]/[0.09] pt-6">
                  {currentStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#EDEAE2]/20 px-4 py-2.5 text-xs font-medium text-[#EDEAE2] transition-all duration-300 hover:scale-[1.05] hover:border-[#D6B88D]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span className="font-mono text-[11px] text-[#8E8B82]/85">
                      Draft auto-saved locally
                    </span>
                  )}

                  {currentStep === 1 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="group inline-flex cursor-pointer items-center gap-4 rounded-[14px] border border-[#EDEAE2]/15 bg-[#0A0A0C] p-1.5 pl-5 text-sm font-medium text-[#EDEAE2] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.06] hover:bg-[#EDEAE2] hover:text-[#0A0A0C] active:scale-[0.98]"
                    >
                      <span>Continue to Pitch</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#D6B88D] text-[#0A0A0C] transition-colors duration-300 group-hover:bg-[#0A0A0C] group-hover:text-[#D6B88D]">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="group inline-flex cursor-pointer items-center gap-4 rounded-[14px] border border-[#EDEAE2]/15 bg-[#0A0A0C] p-1.5 pl-5 text-sm font-medium text-[#EDEAE2] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.06] hover:bg-[#EDEAE2] hover:text-[#0A0A0C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>
                        {isSubmitting
                          ? "Submitting Application..."
                          : "Submit Application"}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#D6B88D] text-[#0A0A0C] transition-colors duration-300 group-hover:bg-[#0A0A0C] group-hover:text-[#D6B88D]">
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Right: Live Application Summary */}
          <aside className="apply-reveal lg:sticky lg:top-24 lg:col-span-4">
            <div className="rounded-2xl border border-[#EDEAE2]/[0.12] bg-[#0A0A0C]/90 p-6">
              <div className="flex items-center justify-between border-b border-[#EDEAE2]/[0.09] pb-4">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#D6B88D]">
                  Summary
                </span>
                <span className="rounded-full border border-[#EDEAE2]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#8E8B82]">
                  {receipt ? "Submitted" : "Draft"}
                </span>
              </div>

              <div className="mt-5 space-y-5">
                <div>
                  <span className="text-xs text-[#8E8B82]">Applicant</span>
                  <p className="mt-1 truncate text-xl font-bold text-[#EDEAE2]">
                    {watched.fullName?.trim()
                      ? watched.fullName.trim()
                      : "Your Name"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 border-y border-[#EDEAE2]/[0.09] py-4 text-sm">
                  <div>
                    <span className="block text-xs text-[#8E8B82]">
                      Branch / Year
                    </span>
                    <span className="mt-1 block truncate font-medium text-[#EDEAE2]">
                      {watched.branch || "—"} ·{" "}
                      <span className="text-[#D6B88D]">
                        {watched.year ?? "SY"}
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-[#8E8B82]">
                      Roll / PRN
                    </span>
                    <span className="mt-1 block truncate font-mono text-sm text-[#EDEAE2]">
                      {watched.rollNumber?.trim()
                        ? watched.rollNumber.trim().toUpperCase()
                        : "—"}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs text-[#8E8B82]">College Email</span>
                  <p className="mt-1 truncate text-sm text-[#EDEAE2]">
                    {watched.email?.trim() ? watched.email.trim() : "—"}
                  </p>
                </div>

                <div className="border-t border-[#EDEAE2]/[0.09] pt-4">
                  <span className="text-xs text-[#8E8B82]">
                    Preferred Department
                  </span>
                  <p className="mt-1 truncate text-sm font-medium text-[#D6B88D]">
                    {watched.primaryDomain || "—"}
                  </p>
                  {watched.secondaryDomain && (
                    <p className="mt-1 truncate text-xs text-[#8E8B82]">
                      Secondary: {watched.secondaryDomain}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
