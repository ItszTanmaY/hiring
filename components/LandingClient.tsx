"use client";

import { useCallback, useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLenis } from "lenis/react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { HeroCanvas } from "@/components/HeroCanvas";
import { EditorialManifesto } from "@/components/EditorialManifesto";
import { PinnedPillarShowcase } from "@/components/PinnedPillarShowcase";
import { SelectionProcess } from "@/components/SelectionProcess";
import { ApplicationDossier } from "@/components/ApplicationDossier";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function LandingClient() {
  const rootRef = useRef<HTMLDivElement>(null);
  const topProgressRef = useRef<HTMLDivElement>(null);
  const heroScrollRef = useRef<number>(0);
  const lenis = useLenis();

  const scrollToSection = useCallback(
    (sectionId: string) => {
      const target = document.getElementById(sectionId);
      if (!target) return;

      if (lenis) {
        lenis.scrollTo(target, {
          offset: -64,
          duration: 1.05,
        });
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [lenis]
  );

  useEffect(() => {
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          ScrollTrigger.refresh();
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useGSAP(
    () => {
      const container = rootRef.current;
      if (!container) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (topProgressRef.current) {
          gsap.to(topProgressRef.current, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: container,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
            },
          });
        }

        const heroTl = gsap.timeline({ defaults: { ease: "power4.out" } });
        heroTl
          .from(".hero-line", {
            yPercent: 108,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            clearProps: "transform,opacity",
          })
          .from(
            ".hero-cta-pill",
            {
              scaleX: 0.9,
              y: 12,
              opacity: 0,
              duration: 0.55,
              ease: "expo.out",
              clearProps: "transform,opacity",
            },
            "-=0.4"
          )
          .from(
            ".hero-meta",
            {
              y: 10,
              opacity: 0,
              duration: 0.45,
              stagger: 0.05,
              ease: "power3.out",
              clearProps: "transform,opacity",
            },
            "-=0.45"
          );

        const heroSection = container.querySelector<HTMLElement>("#hero-section");
        const heroStage = container.querySelector<HTMLElement>(".hero-stage");
        if (heroSection && heroStage) {
          gsap.to(heroStage, {
            scale: 0.95,
            opacity: 0.3,
            yPercent: -5,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: true,
              onUpdate: (self) => {
                heroScrollRef.current = self.progress;
              },
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-screen flex-col bg-[#0A0A0C] text-[#EDEAE2]"
    >
      {/* Top scroll progress line */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[1.5px] bg-transparent"
      >
        <div
          ref={topProgressRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#8E8B82] via-[#D6B88D] to-[#EDEAE2]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Tactile monochrome film grain overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] bg-noise-overlay opacity-[0.075] mix-blend-soft-light"
      />

      {/* Nocturne Atelier Top Navigation — Increased Type Scale, Clean Typographic Mark */}
      <header className="sticky top-0 z-50 border-b border-[#EDEAE2]/[0.08] bg-[#0A0A0C]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              if (lenis) {
                lenis.scrollTo(0, { duration: 1 });
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold tracking-[-0.03em] text-[#EDEAE2] transition-all duration-300 hover:scale-[1.04] hover:text-[#D6B88D] sm:gap-3 sm:text-xl"
          >
            <Image
              src="/images/genxcode-logo.webp"
              alt="GenXCode logo"
              width={36}
              height={36}
              priority
              className="h-8 w-8 rounded-lg object-contain sm:h-9 sm:w-9"
            />
            <span>GenXCode</span>
          </a>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => scrollToSection("apply")}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[10px] bg-[#EDEAE2] px-5 text-sm font-semibold tracking-[-0.01em] text-[#0A0A0C] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.07] hover:bg-[#D6B88D] hover:shadow-[0_10px_30px_rgba(214,184,141,0.22)] active:scale-[0.98] sm:px-6 sm:text-[15px]"
            >
              Apply Now
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1">
        {/* Nocturne Atelier Luminous 100dvh Starting Hero */}
        <section
          id="hero-section"
          className="relative flex min-h-[calc(100dvh-4.5rem)] flex-col justify-between overflow-hidden bg-[#0A0A0C]"
        >
          <HeroCanvas scrollProgressRef={heroScrollRef} />

          {/* Tactile hero grain + center contrast scrim so hero copy stays crisp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-noise-overlay opacity-[0.08]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(ellipse_66%_56%_at_50%_48%,rgba(10,10,12,0.78),rgba(10,10,12,0.34)_62%,transparent_100%)]"
          />

          <div className="hero-stage relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10 text-center sm:px-6 lg:px-8">
            <p className="hero-meta mb-6 inline-flex items-center gap-2 rounded-full border border-[#D6B88D]/25 bg-[#121215]/75 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#D6B88D] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D6B88D]" />
              <span>Recruitment 2026</span>
            </p>

            <h1 className="max-w-4xl text-[clamp(2rem,4.6vw,3.9rem)] font-bold leading-[1.1] tracking-[-0.035em] text-[#EDEAE2] drop-shadow-[0_8px_32px_rgba(10,10,12,0.75)]">
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <span className="hero-line block">Build With GenXCode.</span>
              </span>
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <span className="hero-line block">
                  Ship Projects That{" "}
                  <span className="text-[#D6B88D]">Matter.</span>
                </span>
              </span>
            </h1>

            <p className="hero-meta mt-5 max-w-lg text-sm leading-relaxed text-[#EDEAE2]/80 drop-shadow-[0_2px_12px_rgba(10,10,12,0.8)] sm:text-base">
              Our college tech collective for students who want to build real
              software, AI, security, and hardware together.
            </p>

            {/* Nocturne Atelier Pill CTA with Distinct Hover Zoom & Gold Inversion */}
            <div className="hero-cta-pill mt-9 flex flex-col items-center gap-6">
              <button
                type="button"
                onClick={() => scrollToSection("apply")}
                className="group inline-flex cursor-pointer items-center gap-5 rounded-[16px] border border-[#EDEAE2]/18 bg-[#121215]/95 p-2 pl-6 shadow-[0_20px_54px_rgba(0,0,0,0.65)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.09] hover:border-[#D6B88D]/65 hover:bg-[#EDEAE2] hover:shadow-[0_26px_68px_rgba(214,184,141,0.22)] active:scale-[0.98]"
              >
                <span className="cta-shimmer-text text-[15px] font-semibold tracking-wide sm:text-base">
                  Start Application
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-[10.4px] bg-[#D6B88D] text-[#0A0A0C] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#0A0A0C] group-hover:text-[#D6B88D]">
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("about")}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#8E8B82] transition-all duration-300 hover:scale-[1.05] hover:text-[#D6B88D]"
              >
                <span>Scroll to explore</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Smooth Scroll-Swept Text Reveal */}
        <EditorialManifesto />

        {/* High-Craft Pinned Horizontal 3-Chapter Showcase */}
        <PinnedPillarShowcase />

        {/* Clean Interactive Selection Process */}
        <SelectionProcess />

        {/* Clean 2-Step Application Form (#apply) */}
        <ApplicationDossier />
      </main>

      {/* Clean Editorial Footer */}
      <footer className="relative z-20 border-t border-[#EDEAE2]/[0.09] bg-[#121215] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[#8E8B82] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-tight text-[#EDEAE2]">
              GenXCode
            </span>
            <span className="text-[#D6B88D]/40">·</span>
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8E8B82]">
              Recruitment 2026
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (lenis) {
                lenis.scrollTo(0, { duration: 1 });
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#EDEAE2]/15 bg-[#0A0A0C]/60 px-3.5 py-2 text-[#EDEAE2] transition-all duration-300 hover:scale-[1.06] hover:border-[#D6B88D] hover:text-[#D6B88D]"
          >
            <span>Back to top</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
