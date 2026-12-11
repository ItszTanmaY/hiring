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
      className="relative flex min-h-screen flex-col bg-[#1B0832] text-[#FBFBFB]"
    >
      {/* Top scroll progress line */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[1.5px] bg-transparent"
      >
        <div
          ref={topProgressRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#C98BF2] to-[#B9FF82]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Subtle film stipple texture matching the space canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90] bg-noise-overlay opacity-[0.03]"
      />

      {/* Minimal Cyera-Styled Top Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#F6E8FF]/[0.08] bg-[#220A3D]/75 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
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
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-sm font-semibold tracking-tight text-[#FBFBFB] transition-transform duration-300 hover:scale-[1.04]"
          >
            <Image
              src="/images/genxcode-logo.webp"
              alt="GenXCode logo"
              width={28}
              height={28}
              className="h-7 w-7 object-contain"
              priority
            />
            <span>GenXCode</span>
          </a>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => scrollToSection("apply")}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[8px] bg-[#FBFBFB] px-4 text-sm font-medium text-[#6D2D93] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.06] hover:bg-[#160923] hover:text-[#FBFBFB] active:scale-[0.98]"
            >
              Apply Now
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1">
        {/* Cyera-Inspired Luminous Purple 100dvh Starting Hero */}
        <section
          id="hero-section"
          className="relative flex min-h-[calc(100dvh-4rem)] flex-col justify-between overflow-hidden bg-[#260946]"
        >
          <HeroCanvas scrollProgressRef={heroScrollRef} />

          <div className="hero-stage relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-8 text-center sm:px-6 lg:px-8">
            <div className="hero-meta mb-5 flex flex-col items-center">
              <Image
                src="/images/genxcode-logo.webp"
                alt="GenXCode"
                width={76}
                height={76}
                priority
                className="h-14 w-14 object-contain drop-shadow-[0_8px_24px_rgba(22,9,35,0.6)] sm:h-16 sm:w-16"
              />
              <p className="mt-3 rounded-full bg-[#160923]/60 px-3.5 py-1 font-mono text-xs tracking-[0.22em] text-[#FBFBFB] backdrop-blur-sm">
                code - create - conquer
              </p>
            </div>

            <h1 className="max-w-4xl text-[clamp(1.85rem,4.3vw,3.6rem)] font-semibold leading-[1.14] tracking-[-0.03em] text-[#FBFBFB] drop-shadow-[0_6px_28px_rgba(22,9,35,0.4)]">
              <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span className="hero-line block">Build With GenXCode.</span>
              </span>
              <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
                <span className="hero-line block">
                  Ship Projects That Matter.
                </span>
              </span>
            </h1>

            <p className="hero-meta mt-5 max-w-lg text-sm leading-relaxed text-[#FBFBFB]/90 drop-shadow-[0_2px_12px_rgba(22,9,35,0.65)] sm:text-base">
              Our college tech collective for students who want to build real
              software, AI, security, and hardware together.
            </p>

            {/* Exact Cyera-Style Pill CTA with Hover Zoom-In & Inversion */}
            <div className="hero-cta-pill mt-8 flex flex-col items-center gap-5">
              <button
                type="button"
                onClick={() => scrollToSection("apply")}
                className="group inline-flex cursor-pointer items-center gap-[19px] rounded-[16px] bg-[#160923] p-2 pl-6 shadow-[0_18px_48px_rgba(16,6,27,0.5)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.07] hover:bg-[#FBFBFB] active:scale-[0.98]"
              >
                <span className="cta-shimmer-text text-[15px] font-medium tracking-wide sm:text-base">
                  Start Application
                </span>
                <span className="flex h-12 w-12 items-center justify-center rounded-[10.4px] bg-[#FBFBFB] text-[#160923] transition-colors duration-300 group-hover:bg-[#160923] group-hover:text-[#FBFBFB]">
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection("about")}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#F6E8FF]/75 transition-all duration-300 hover:scale-[1.05] hover:text-[#B9FF82]"
              >
                <span>Scroll to explore</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Smooth Scroll-Swept Text Reveal */}
        <EditorialManifesto />

        {/* Pinned Horizontal 3-Chapter Showcase */}
        <PinnedPillarShowcase />

        {/* Clean Interactive Selection Process */}
        <SelectionProcess />

        {/* Clean 2-Step Application Form (#apply) */}
        <ApplicationDossier />
      </main>

      {/* Clean Footer */}
      <footer className="relative z-20 border-t border-[#F6E8FF]/[0.12] bg-[#160923] py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[#D4BCE8] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/images/genxcode-logo.webp"
              alt="GenXCode logo"
              width={22}
              height={22}
              className="h-[22px] w-[22px] object-contain"
            />
            <span className="font-semibold text-[#FBFBFB]">GenXCode</span>
            <span className="text-[#C98BF2]/40">·</span>
            <span className="font-mono text-[11px] tracking-[0.12em]">
              code - create - conquer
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#F6E8FF]/15 px-3.5 py-2 text-[#FBFBFB] transition-all duration-300 hover:scale-[1.06] hover:border-[#B9FF82] hover:text-[#B9FF82]"
          >
            <span>Back to top</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
