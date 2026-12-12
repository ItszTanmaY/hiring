"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const MANIFESTO_LINES = [
  {
    id: "line-1",
    lead: "GenXCode is our college tech collective ",
    highlight: "for student builders",
  },
  {
    id: "line-2",
    lead: "who want to ship ",
    highlight: "real software, hardware, and research",
  },
  {
    id: "line-3",
    lead: "instead of ",
    highlight: "just talking about it.",
  },
];

export function EditorialManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const hairlineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const sweeps = gsap.utils.toArray<HTMLElement>(
          ".manifesto-sweep",
          section
        );
        const rows = gsap.utils.toArray<HTMLElement>(
          ".manifesto-line-wrap",
          section
        );
        const stats = gsap.utils.toArray<HTMLElement>(
          ".manifesto-stat",
          section
        );

        if (sweeps.length === 0) return;

        gsap.from(rows, {
          y: 22,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: section,
            start: "top 82%",
            once: true,
            fastScrollEnd: true,
          },
        });

        gsap.set(sweeps, { clipPath: "inset(0 100% 0 0)" });

        const scrubTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top 72%",
            end: "bottom 62%",
            scrub: 0.65,
            fastScrollEnd: true,
          },
        });

        sweeps.forEach((sweep, idx) => {
          scrubTl.to(
            sweep,
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 1,
              ease: "none",
            },
            idx * 0.52
          );
        });

        if (hairlineRef.current) {
          scrubTl.fromTo(
            hairlineRef.current,
            { scaleX: 0 },
            { scaleX: 1, duration: 1.1, ease: "none" },
            0.2
          );
        }

        if (stats.length > 0) {
          gsap.from(stats, {
            y: 24,
            opacity: 0,
            duration: 0.7,
            stagger: 0.12,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: stats[0],
              start: "top 88%",
              once: true,
              fastScrollEnd: true,
            },
          });
        }

        const gridBackdrop = section.querySelector<HTMLElement>(".manifesto-grid");
        if (gridBackdrop) {
          gsap.fromTo(
            gridBackdrop,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: "none",
              scrollTrigger: {
                trigger: section,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            }
          );
        }

        const kicker = section.querySelector<HTMLElement>(".manifesto-kicker");
        if (kicker) {
          gsap.from(kicker, {
            x: -18,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: section,
              start: "top 82%",
              once: true,
              fastScrollEnd: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="about"
      className="relative z-20 overflow-hidden border-t border-[#EDEAE2]/[0.09] bg-[#0A0A0C] py-24 sm:py-36"
    >
      {/* Subtle radial-faded architectural grid backdrop with scroll parallax */}
      <div
        aria-hidden="true"
        className="manifesto-grid pointer-events-none absolute -inset-y-16 inset-x-0 bg-[linear-gradient(to_right,rgba(237,234,226,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(237,234,226,0.045)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_78%_68%_at_50%_45%,#000_30%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_42%,rgba(214,184,141,0.1),transparent)]"
      />

      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <p className="manifesto-kicker mb-10 font-mono text-xs uppercase tracking-[0.18em] text-[#D6B88D]">
          About GenXCode
        </p>

        <div className="space-y-3 sm:space-y-4">
          {MANIFESTO_LINES.map((line) => (
            <div
              key={line.id}
              className="manifesto-line-wrap relative pb-[0.1em] text-[clamp(1.45rem,3.1vw,2.6rem)] font-semibold leading-[1.24] tracking-[-0.025em]"
            >
              <p aria-hidden="true" className="select-none text-[#EDEAE2]/[0.15]">
                {line.lead}
                <span>{line.highlight}</span>
              </p>

              <p className="manifesto-sweep absolute inset-0 text-[#EDEAE2]">
                {line.lead}
                <span className="text-[#D6B88D]">{line.highlight}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <div className="h-px w-full overflow-hidden bg-[#EDEAE2]/[0.09]">
            <div
              ref={hairlineRef}
              className="h-full w-full origin-left bg-[#D6B88D]"
            />
          </div>

          <div className="grid grid-cols-1 gap-8 pt-8 sm:grid-cols-3">
            <div className="manifesto-stat">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8B82]">
                Who can apply
              </p>
              <p className="mt-2 text-lg font-semibold text-[#EDEAE2]">
                FY, SY, TY &amp; Final Year
              </p>
            </div>
            <div className="manifesto-stat">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8B82]">
                How we work
              </p>
              <p className="mt-2 text-lg font-semibold text-[#EDEAE2]">
                Weekly build sprints
              </p>
            </div>
            <div className="manifesto-stat">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E8B82]">
                What we value
              </p>
              <p className="mt-2 text-lg font-semibold text-[#D6B88D]">
                Curiosity &amp; follow-through
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
