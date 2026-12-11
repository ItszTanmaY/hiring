"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLenis } from "lenis/react";
import { ArrowUpRight } from "lucide-react";
import { CORE_PILLARS } from "@/lib/recruitment-data";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const PILLAR_MEDIA = [
  {
    code: "01",
    discipline: "BUILD CULTURE",
    src: "/images/pillar-build.jpg",
    alt: "Student engineers collaborating on laptops at a warm-lit studio desk",
  },
  {
    code: "02",
    discipline: "EXPLORATION",
    src: "/images/pillar-curious.jpg",
    alt: "Developer testing a hardware prototype and dark terminal rig",
  },
  {
    code: "03",
    discipline: "ENGINEERING CRAFT",
    src: "/images/pillar-craft.jpg",
    alt: "Designer and engineer refining dark-mode UI grids and components",
  },
] as const;

export function PinnedPillarShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const lenis = useLenis();
  const [activeChapter, setActiveChapter] = useState(0);

  const syncFromProgress = useCallback((p: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.04, p)})`;
    }
    const nextChapter = p < 0.34 ? 0 : p < 0.72 ? 1 : 2;
    setActiveChapter((prev) => (prev === nextChapter ? prev : nextChapter));
  }, []);

  const scrollToChapter = useCallback(
    (index: number) => {
      setActiveChapter(index);
      const st = scrollTriggerRef.current;
      if (!st) {
        const panel =
          sectionRef.current?.querySelectorAll(".pillar-panel")[index];
        panel?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      const ratio = index / Math.max(1, CORE_PILLARS.length - 1);
      const targetY = st.start + (st.end - st.start) * ratio;

      if (lenis) {
        lenis.scrollTo(targetY, { duration: 0.9 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    },
    [lenis]
  );

  useGSAP(
    () => {
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const panels = gsap.utils.toArray<HTMLElement>(".pillar-panel", track);
        if (panels.length < 2) return;

        const horizontalTween = gsap.to(track, {
          xPercent: -((panels.length - 1) / panels.length) * 100,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * 2}`,
            pin: true,
            scrub: 0.22,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              scrollTriggerRef.current = self;
              syncFromProgress(self.progress);
            },
            onRefresh: (self) => {
              scrollTriggerRef.current = self;
              syncFromProgress(self.progress);
            },
          },
        });

        scrollTriggerRef.current = horizontalTween.scrollTrigger ?? null;

        panels.forEach((panel) => {
          const photo = panel.querySelector<HTMLElement>(".pillar-photo");
          const frame = panel.querySelector<HTMLElement>(".pillar-frame");
          if (photo) {
            gsap.fromTo(
              photo,
              { scale: 1.1 },
              {
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: panel,
                  containerAnimation: horizontalTween,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              }
            );
          }
          if (frame) {
            gsap.fromTo(
              frame,
              { y: 18 },
              {
                y: -12,
                ease: "none",
                scrollTrigger: {
                  trigger: panel,
                  containerAnimation: horizontalTween,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                },
              }
            );
          }
        });
      });

      return () => {
        scrollTriggerRef.current = null;
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [syncFromProgress] }
  );

  return (
    <section
      ref={sectionRef}
      id="pillars"
      aria-label="How GenXCode works"
      className="relative z-20 overflow-hidden border-y border-[#EDEAE2]/[0.09] bg-[#0D0D10]"
    >
      {/* Architectural drafting grid + warm champagne spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(237,234,226,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(237,234,226,0.03)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_75%_at_50%_50%,#000_25%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_68%_58%_at_74%_44%,rgba(214,184,141,0.11),transparent_70%)]"
      />

      {/* Persistent Studio Telemetry HUD cleanly below 72px navbar */}
      <div className="pointer-events-none absolute inset-x-0 top-[72px] z-30 mx-auto flex max-w-6xl flex-col gap-2.5 px-4 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-5 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D6B88D] sm:text-xs">
            How We Work
          </span>
          <span className="h-3 w-px bg-[#EDEAE2]/15" aria-hidden="true" />
          <span className="font-mono text-[11px] tabular-nums text-[#8E8B82] sm:text-xs">
            0{activeChapter + 1} / 0{CORE_PILLARS.length}
          </span>
        </div>

        <div className="pointer-events-auto grid grid-cols-3 gap-1 rounded-full border border-[#EDEAE2]/12 bg-[#121215]/90 p-1 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:flex sm:items-center sm:gap-1.5">
          {CORE_PILLARS.map((pillar, idx) => {
            const isActive = idx === activeChapter;
            return (
              <button
                key={pillar.label}
                type="button"
                onClick={() => scrollToChapter(idx)}
                className={`cursor-pointer truncate rounded-full px-2 py-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.06em] transition-all duration-300 sm:px-3.5 sm:text-[11px] sm:tracking-[0.12em] ${
                  isActive
                    ? "bg-[#D6B88D] font-semibold text-[#0A0A0C] shadow-[0_2px_12px_rgba(214,184,141,0.28)]"
                    : "text-[#8E8B82] hover:text-[#EDEAE2]"
                }`}
              >
                {pillar.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 300%-wide horizontal flex track */}
      <div
        ref={trackRef}
        className="flex w-[300%] flex-row motion-reduce:w-full motion-reduce:flex-col"
      >
        {CORE_PILLARS.map((pillar, idx) => {
          const media = PILLAR_MEDIA[idx] ?? PILLAR_MEDIA[0];
          return (
            <article
              key={pillar.label}
              className="pillar-panel relative flex min-h-[100dvh] w-1/3 shrink-0 items-center overflow-hidden border-r border-[#EDEAE2]/[0.07] px-4 pb-10 pt-36 last:border-r-0 sm:px-6 sm:pb-14 sm:pt-32 lg:px-8 motion-reduce:min-h-[65vh] motion-reduce:w-full motion-reduce:border-b motion-reduce:border-r-0"
            >
              <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12">
                {/* Left Editorial Column */}
                <div className="relative lg:col-span-6">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none -top-10 left-0 hidden select-none font-mono text-[7rem] font-bold leading-none tracking-tighter text-[#EDEAE2]/[0.035] lg:absolute lg:block"
                  >
                    {media.code}
                  </span>

                  <div className="relative">
                    <div className="mb-2.5 flex items-center gap-2.5 sm:mb-3">
                      <span className="inline-flex items-center rounded-md border border-[#D6B88D]/30 bg-[#D6B88D]/10 px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.16em] text-[#D6B88D]">
                        {media.code}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8B82] sm:text-[11px]">
                        {media.discipline}
                      </span>
                    </div>

                    <h2 className="text-[clamp(1.65rem,3.6vw,3.2rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#EDEAE2]">
                      {pillar.title}
                    </h2>

                    <p className="mt-2 text-sm font-medium leading-snug text-[#D6B88D]/90 sm:mt-3 sm:text-[17px]">
                      {pillar.headline}
                    </p>

                    <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#8E8B82] sm:mt-3 sm:text-[15px]">
                      {pillar.description}
                    </p>

                    {/* Interactive Studio Principle Cards */}
                    <ul className="mt-4 space-y-2 sm:mt-6 sm:space-y-2.5">
                      {pillar.highlights.map((item, itemIdx) => (
                        <li
                          key={item}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-[#EDEAE2]/[0.09] bg-[#121215]/90 px-3.5 py-2.5 transition-all duration-300 hover:border-[#D6B88D]/45 hover:bg-[#18181C] sm:px-4 sm:py-3"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-[10px] font-semibold tracking-wider text-[#D6B88D] sm:text-xs">
                              0{itemIdx + 1}
                            </span>
                            <span className="h-3 w-px bg-[#EDEAE2]/12" />
                            <span className="text-xs font-medium text-[#EDEAE2]/90 transition-colors group-hover:text-[#EDEAE2] sm:text-sm">
                              {item}
                            </span>
                          </div>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 shrink-0 text-[#8E8B82] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D6B88D]"
                            aria-hidden="true"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right Layered Studio Frame */}
                <div className="pillar-frame relative lg:col-span-6">
                  {/* Subtle champagne studio halo behind card */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-4 rounded-3xl bg-[radial-gradient(circle_at_50%_50%,rgba(214,184,141,0.14),transparent_70%)] opacity-80 blur-xl"
                  />

                  <div className="relative overflow-hidden rounded-2xl border border-[#EDEAE2]/15 bg-[#121215] p-1.5 shadow-[0_32px_88px_rgba(0,0,0,0.75)] sm:p-2">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl sm:aspect-[4/3]">
                      <Image
                        src={media.src}
                        alt={media.alt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 45vw"
                        className="pillar-photo object-cover"
                      />

                      {/* Warm Nocturne editorial vignette */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/85 via-[#0A0A0C]/15 to-transparent"
                      />

                      {/* Subtle top-left discipline tag inside frame */}
                      <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#EDEAE2]/15 bg-[#0A0A0C]/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#EDEAE2] backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D6B88D]" />
                        <span>{pillar.label}</span>
                      </div>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-3 rounded-xl border border-[#EDEAE2]/[0.07] bg-[#0A0A0C]/90 px-3.5 py-2.5 sm:mt-2 sm:px-4 sm:py-3">
                      <p className="text-xs font-medium text-[#EDEAE2] sm:text-sm">
                        {pillar.caption}
                      </p>
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#D6B88D]">
                        GenXCode
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom scrub progress hairline */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto max-w-6xl px-4 pb-4 sm:px-6 sm:pb-5 lg:px-8">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#EDEAE2]/10">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#8E8B82] via-[#D6B88D] to-[#EDEAE2]"
            style={{ transform: "scaleX(0.04)" }}
          />
        </div>
      </div>
    </section>
  );
}
