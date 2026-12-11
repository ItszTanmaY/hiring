"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Lock } from "lucide-react";

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError("Enter the administrator password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        authenticated?: boolean;
      };

      if (!response.ok || !payload.authenticated) {
        setError(payload.error || "Authentication failed.");
        return;
      }

      setPassword("");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#0A0A0C] px-4 py-12 text-[#EDEAE2]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_60%_at_50%_30%,rgba(214,184,141,0.12),transparent)]"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#EDEAE2]/[0.12] bg-[#121215]/95 p-7 shadow-[0_24px_64px_rgba(0,0,0,0.7)] sm:p-9">
        <div className="mb-8 flex items-center justify-between border-b border-[#EDEAE2]/[0.09] pb-5">
          <div className="flex items-center gap-3">
            <Image
              src="/images/genxcode-logo.webp"
              alt="GenXCode logo"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
              priority
            />
            <div>
              <p className="text-sm font-semibold text-[#EDEAE2]">
                GenXCode Admin
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6B88D]">
                Recruitment 2026
              </p>
            </div>
          </div>

          <Lock className="h-4 w-4 text-[#8E8B82]" aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#EDEAE2]">
          Reviewer Sign In
        </h1>
        <p className="mt-2 text-sm text-[#8E8B82]">
          Enter the core team password to review and evaluate incoming
          applications.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E58A7B]/45 bg-[#0A0A0C] p-3.5 text-sm text-[#F2A699]"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-xs font-medium text-[#8E8B82]"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-lg border border-[#EDEAE2]/15 bg-[#0A0A0C] px-3.5 py-3 text-base text-[#EDEAE2] placeholder:text-[#8E8B82]/50 transition-colors focus:border-[#D6B88D] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group inline-flex w-full cursor-pointer items-center justify-between rounded-[14px] border border-[#EDEAE2]/15 bg-[#0A0A0C] p-1.5 pl-5 text-sm font-medium text-[#EDEAE2] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:bg-[#EDEAE2] hover:text-[#0A0A0C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isSubmitting ? "Verifying..." : "Open Dashboard"}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#D6B88D] text-[#0A0A0C] transition-colors duration-300 group-hover:bg-[#0A0A0C] group-hover:text-[#D6B88D]">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </form>

        <div className="mt-7 border-t border-[#EDEAE2]/[0.09] pt-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-[#8E8B82] transition-colors hover:text-[#D6B88D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Recruitment Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
