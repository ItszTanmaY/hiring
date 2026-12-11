"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SELECTION_STAGES } from "@/lib/recruitment-data";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function SelectionProcess() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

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
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-[#F6E8FF]/[0.12] pb-8 sm:flex-row sm:items-end">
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

        <div className="divide-y divide-[#F6E8FF]/[0.12]">
          {SELECTION_STAGES.map((stage, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={stage.title}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className={`process-row grid cursor-pointer grid-cols-1 gap-4 py-8 transition-opacity duration-300 sm:grid-cols-12 sm:items-baseline ${
                  isActive ? "opacity-100" : "opacity-65 hover:opacity-95"
                }`}
              >
                <div className="flex items-center gap-3.5 sm:col-span-5">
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

                <div className="sm:col-span-7">
                  <p className="text-sm leading-relaxed text-[#D4BCE8] sm:text-base">
                    {stage.summary}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
