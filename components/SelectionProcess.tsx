"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { SELECTION_STAGES } from "@/lib/recruitment-data";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function SelectionProcess() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const activeStage = SELECTION_STAGES[activeIndex] ?? SELECTION_STAGES[0];

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rows = gsap.utils.toArray<HTMLElement>(".process-row", section);

        rows.forEach((row, idx) => {
          ScrollTrigger.create({
            trigger: row,
            start: "top 62%",
            end: "bottom 42%",
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });
        });

        const rect = section.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.9) {
          gsap.from(rows, {
            y: 22,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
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
      id="process"
      className="relative z-20 scroll-mt-20 border-t border-[#F6E8FF]/[0.12] bg-[#1B0832] py-24 sm:py-32"
    >
      {/* Subtle radial-faded dot matrix texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(216,168,255,0.16)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_75%_48%,#000_25%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 flex flex-col justify-between gap-4 border-b border-[#F6E8FF]/[0.12] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[#B9FF82]">
              Selection Process
            </p>
            <h2 className="text-3xl font-bold tracking-[-0.03em] text-[#FBFBFB] sm:text-4xl">
              From application to core team.
            </h2>
          </div>

          <p className="max-w-xs text-sm text-[#D4BCE8]">
            Simple, practical, and built around what you actually want to make.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left: Interactive Stage Rows */}
          <div className="divide-y divide-[#F6E8FF]/[0.12] border-t border-[#F6E8FF]/[0.12] lg:col-span-7">
            {SELECTION_STAGES.map((stage, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={stage.title}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  aria-pressed={isActive}
                  className={`process-row group relative block w-full cursor-pointer py-7 text-left transition-all duration-300 sm:py-8 ${
                    isActive ? "opacity-100" : "opacity-60 hover:opacity-95"
                  }`}
                >
                  {/* Animated left highlight bar */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-7 bottom-7 w-[2px] rounded-full transition-all duration-300 sm:top-8 sm:bottom-8 ${
                      isActive ? "bg-[#B9FF82] opacity-100" : "opacity-0"
                    }`}
                  />

                  <div className={isActive ? "pl-5 transition-all duration-300" : "pl-0 transition-all duration-300"}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 shrink-0 rounded-full transition-all duration-300 ${
                            isActive
                              ? "bg-[#B9FF82] shadow-[0_0_10px_rgba(185,255,130,0.65)]"
                              : "bg-[#9C7EB8]/50"
                          }`}
                        />
                        <h3 className="text-xl font-semibold tracking-tight text-[#FBFBFB] sm:text-2xl">
                          {stage.title}
                        </h3>
                      </div>

                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-all duration-300 ${
                          isActive
                            ? "translate-x-0 text-[#B9FF82] opacity-100"
                            : "-translate-x-1 text-[#D4BCE8] opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-[#D4BCE8] sm:text-base">
                      {stage.summary}
                    </p>

                    <p
                      className={`mt-3 font-mono text-xs transition-colors duration-300 ${
                        isActive ? "text-[#C98BF2]" : "text-[#9C7EB8]"
                      }`}
                    >
                      {stage.expectation}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Relatable Visual Showcase Frame */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#F6E8FF]/18 bg-[#160923] shadow-[0_24px_64px_rgba(16,6,27,0.55)]">
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                {SELECTION_STAGES.map((stage, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <div
                      key={stage.title}
                      aria-hidden={!active}
                      className={`absolute inset-0 transition-all duration-500 ease-out ${
                        active
                          ? "scale-100 opacity-100"
                          : "pointer-events-none scale-[1.04] opacity-0"
                      }`}
                    >
                      <Image
                        src={stage.image}
                        alt={stage.imageAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover"
                      />
                    </div>
                  );
                })}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#250B44]/25 mix-blend-color"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160923] via-[#160923]/35 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B9FF82]">
                    {activeStage.title}
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-[#FBFBFB] sm:text-base">
                    {activeStage.caption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
