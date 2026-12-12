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
    src: "/images/pillar-float-build.png",
    alt: "Floating dual-monitor coding desk setup with clean dark architecture",
    badgeA: "{ }",
    badgeB: "< />",
  },
  {
    code: "02",
    discipline: "EXPLORATION",
    src: "/images/pillar-float-curious.png",
    alt: "Floating hardware lab desk with oscilloscope, breadboard, and Raspberry Pi",
    badgeA: "0x2A",
    badgeB: "GPIO",
  },
  {
    code: "03",
    discipline: "ENGINEERING CRAFT",
    src: "/images/pillar-float-craft.png",
    alt: "Floating design and engineering studio desk with spline curves and rotary dial",
    badgeA: "BEZIER",
    badgeB: "60FPS",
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

      if (!st || window.innerWidth < 768) {
        const panel =
          sectionRef.current?.querySelectorAll(".pillar-panel")[index];
        if (panel) {
          if (lenis) {
            lenis.scrollTo(panel as HTMLElement, { offset: -80, duration: 0.85 });
          } else {
            panel.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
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

      // Desktop & tablet (>= 768px): Pinned horizontal gallery + multi-plane floating parallax
      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          const panels = gsap.utils.toArray<HTMLElement>(".pillar-panel", track);
          if (panels.length < 2) return;

          const gridBg = section.querySelector<HTMLElement>(".pillar-grid-bg");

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

          if (gridBg) {
            gsap.fromTo(
              gridBg,
              { xPercent: 0 },
              {
                xPercent: -6,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top top",
                  end: () => `+=${window.innerHeight * 2}`,
                  scrub: true,
                },
              }
            );
          }

          panels.forEach((panel, idx) => {
            const floatStage =
              panel.querySelector<HTMLElement>(".pillar-float-stage");
            const floatVisual =
              panel.querySelector<HTMLElement>(".pillar-float-visual");
            const accentA =
              panel.querySelector<HTMLElement>(".pillar-accent-a");
            const accentB =
              panel.querySelector<HTMLElement>(".pillar-accent-b");
            const kicker = panel.querySelector<HTMLElement>(".pillar-kicker");
            const title = panel.querySelector<HTMLElement>(".pillar-title");
            const copy = panel.querySelector<HTMLElement>(".pillar-copy");
            const cards = gsap.utils.toArray<HTMLElement>(".pillar-card", panel);

            if (floatStage) {
              gsap.fromTo(
                floatStage,
                { x: 84, y: 34, rotation: 2 },
                {
                  x: -84,
                  y: -34,
                  rotation: -2,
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

            if (floatVisual) {
              gsap.to(floatVisual, {
                y: -11,
                duration: 3.0 + idx * 0.3,
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
              });
            }

            if (accentA) {
              gsap.fromTo(
                accentA,
                { x: 135, y: -38 },
                {
                  x: -135,
                  y: 38,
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

            if (accentB) {
              gsap.fromTo(
                accentB,
                { x: -110, y: 32 },
                {
                  x: 110,
                  y: -32,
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

            if (kicker) {
              gsap.fromTo(
                kicker,
                { x: 18 },
                {
                  x: -18,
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

            if (title) {
              gsap.fromTo(
                title,
                { x: 32 },
                {
                  x: -32,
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

            if (copy) {
              gsap.fromTo(
                copy,
                { x: 44 },
                {
                  x: -44,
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

            cards.forEach((card, cardIdx) => {
              gsap.fromTo(
                card,
                { x: 26 + cardIdx * 12 },
                {
                  x: -(26 + cardIdx * 12),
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
            });
          });
        }
      );

      // Mobile (< 768px): Vertical stack with per-component scroll animations + floating parallax
      mm.add(
        "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        () => {
          scrollTriggerRef.current = null;
          const panels = gsap.utils.toArray<HTMLElement>(".pillar-panel", track);
          const gridBg = section.querySelector<HTMLElement>(".pillar-grid-bg");

          if (gridBg) {
            gsap.fromTo(
              gridBg,
              { yPercent: -6 },
              {
                yPercent: 6,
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

          panels.forEach((panel, idx) => {
            ScrollTrigger.create({
              trigger: panel,
              start: "top 60%",
              end: "bottom 40%",
              onEnter: () => setActiveChapter(idx),
              onEnterBack: () => setActiveChapter(idx),
            });

            const floatStage =
              panel.querySelector<HTMLElement>(".pillar-float-stage");
            const floatVisual =
              panel.querySelector<HTMLElement>(".pillar-float-visual");
            const accentA =
              panel.querySelector<HTMLElement>(".pillar-accent-a");
            const accentB =
              panel.querySelector<HTMLElement>(".pillar-accent-b");
            const kicker = panel.querySelector<HTMLElement>(".pillar-kicker");
            const title = panel.querySelector<HTMLElement>(".pillar-title");
            const copy = panel.querySelector<HTMLElement>(".pillar-copy");
            const cards = gsap.utils.toArray<HTMLElement>(".pillar-card", panel);

            if (floatStage) {
              gsap.fromTo(
                floatStage,
                { y: 38, scale: 0.94 },
                {
                  y: -34,
                  scale: 1.04,
                  ease: "none",
                  scrollTrigger: {
                    trigger: panel,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 0.45,
                  },
                }
              );
            }

            if (floatVisual) {
              gsap.to(floatVisual, {
                y: -8,
                duration: 2.8 + idx * 0.25,
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
              });
            }

            if (accentA) {
              gsap.fromTo(
                accentA,
                { y: 42, x: -10 },
                {
                  y: -42,
                  x: 10,
                  ease: "none",
                  scrollTrigger: {
                    trigger: panel,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 0.4,
                  },
                }
              );
            }

            if (accentB) {
              gsap.fromTo(
                accentB,
                { y: -32, x: 10 },
                {
                  y: 32,
                  x: -10,
                  ease: "none",
                  scrollTrigger: {
                    trigger: panel,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 0.4,
                  },
                }
              );
            }

            const rect = panel.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.96) {
              const mobileTargets = [
                kicker,
                title,
                copy,
                ...cards,
              ].filter((el): el is HTMLElement => Boolean(el));

              if (mobileTargets.length > 0) {
                gsap.from(mobileTargets, {
                  y: 18,
                  opacity: 0,
                  duration: 0.5,
                  stagger: 0.06,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: panel,
                    start: "top 96%",
                    once: true,
                    fastScrollEnd: true,
                  },
                });
              }
            }
          });
        }
      );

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
      className="relative z-20 overflow-x-clip border-y border-[#EDEAE2]/[0.09] bg-[#0D0D10]"
    >
      {/* Architectural drafting grid with scroll parallax */}
      <div
        aria-hidden="true"
        className="pillar-grid-bg pointer-events-none absolute -inset-x-24 -inset-y-16 bg-[linear-gradient(to_right,rgba(237,234,226,0.032)_1px,transparent_1px),linear-gradient(to_bottom,rgba(237,234,226,0.032)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_82%_75%_at_50%_50%,#000_25%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_68%_58%_at_74%_48%,rgba(214,184,141,0.12),transparent_70%)]"
      />

      {/* Studio Telemetry HUD: static flow on mobile, pinned top overlay on desktop */}
      <div className="relative z-30 mx-auto flex max-w-6xl flex-col gap-3 px-4 pt-10 pb-2 md:pointer-events-none md:absolute md:inset-x-0 md:top-[72px] md:flex-row md:items-center md:justify-between md:px-6 md:pt-5 md:pb-0 lg:px-8">
        <div className="flex items-center justify-between gap-3 md:justify-start">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#D6B88D] sm:text-xs">
              How We Work
            </span>
            <span className="h-3 w-px bg-[#EDEAE2]/15" aria-hidden="true" />
            <span className="font-mono text-[11px] tabular-nums text-[#8E8B82] sm:text-xs">
              0{activeChapter + 1} / 0{CORE_PILLARS.length}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#EDEAE2]/12 bg-[#121215]/90 p-1 shadow-[0_8px_28px_rgba(0,0,0,0.45)] backdrop-blur-md sm:rounded-full md:pointer-events-auto md:flex-nowrap md:gap-1.5">
          {CORE_PILLARS.map((pillar, idx) => {
            const isActive = idx === activeChapter;
            return (
              <button
                key={pillar.label}
                type="button"
                onClick={() => scrollToChapter(idx)}
                className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.04em] transition-all duration-300 sm:px-3.5 sm:text-[11px] sm:tracking-[0.12em] ${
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

      {/* Vertical stack on mobile (< md), 300%-wide horizontal track on desktop (>= md) */}
      <div
        ref={trackRef}
        className="flex w-full flex-col md:w-[300%] md:flex-row motion-reduce:md:w-full motion-reduce:md:flex-col"
      >
        {CORE_PILLARS.map((pillar, idx) => {
          const media = PILLAR_MEDIA[idx] ?? PILLAR_MEDIA[0];
          return (
            <article
              key={pillar.label}
              id={`pillar-${idx}`}
              className="pillar-panel relative flex w-full shrink-0 items-center border-b border-[#EDEAE2]/[0.08] px-4 py-9 last:border-b-0 md:min-h-[100dvh] md:w-1/3 md:overflow-hidden md:border-b-0 md:border-r md:px-6 md:pb-14 md:pt-32 md:last:border-r-0 lg:px-8 motion-reduce:md:min-h-[65vh] motion-reduce:md:w-full motion-reduce:md:border-b motion-reduce:md:border-r-0"
            >
              <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8 lg:gap-12">
                {/* Left Editorial Column */}
                <div className="relative md:col-span-6">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none -top-10 left-0 hidden select-none font-mono text-[7rem] font-bold leading-none tracking-tighter text-[#EDEAE2]/[0.035] lg:absolute lg:block"
                  >
                    {media.code}
                  </span>

                  <div className="relative">
                    <div className="pillar-kicker mb-2.5 flex items-center gap-2.5 sm:mb-3">
                      <span className="inline-flex items-center rounded-md border border-[#D6B88D]/30 bg-[#D6B88D]/10 px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.16em] text-[#D6B88D]">
                        {media.code}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E8B82] sm:text-[11px]">
                        {media.discipline}
                      </span>
                    </div>

                    <h2 className="pillar-title text-[clamp(1.7rem,3.6vw,3.2rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#EDEAE2]">
                      {pillar.title}
                    </h2>

                    <div className="pillar-copy">
                      <p className="mt-2.5 text-sm font-medium leading-snug text-[#D6B88D]/90 sm:mt-3 sm:text-[17px]">
                        {pillar.headline}
                      </p>

                      <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#8E8B82] sm:mt-3 sm:text-[15px]">
                        {pillar.description}
                      </p>
                    </div>

                    {/* Interactive Studio Principle Cards */}
                    <ul className="mt-5 space-y-2.5 sm:mt-6">
                      {pillar.highlights.map((item, itemIdx) => (
                        <li
                          key={item}
                          className="pillar-card group flex items-center justify-between gap-3 rounded-xl border border-[#EDEAE2]/[0.09] bg-[#121215]/90 px-3.5 py-2.5 transition-all duration-300 hover:border-[#D6B88D]/45 hover:bg-[#18181C] sm:px-4 sm:py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="shrink-0 font-mono text-[10px] font-semibold tracking-wider text-[#D6B88D] sm:text-xs">
                              0{itemIdx + 1}
                            </span>
                            <span className="h-3 w-px shrink-0 bg-[#EDEAE2]/12" />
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

                {/* Right Floating 3D Isometric Desk Object (Parallax + Ambient Float) */}
                <div className="relative flex items-center justify-center py-4 md:col-span-6 md:py-0">
                  {/* Ambient studio glow halo */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 inset-y-6 rounded-full bg-[radial-gradient(circle_at_50%_52%,rgba(214,184,141,0.16),transparent_68%)] blur-2xl"
                  />

                  {/* Subtle depth parallax satellite accents */}
                  <span
                    aria-hidden="true"
                    className="pillar-accent-a pointer-events-none absolute left-2 top-3 z-20 rounded-full border border-[#D6B88D]/30 bg-[#121215]/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#D6B88D] shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md sm:left-6 sm:top-4"
                  >
                    {media.badgeA}
                  </span>

                  <span
                    aria-hidden="true"
                    className="pillar-accent-b pointer-events-none absolute bottom-3 right-2 z-20 rounded-full border border-[#EDEAE2]/15 bg-[#121215]/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#EDEAE2]/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md sm:bottom-4 sm:right-6"
                  >
                    {media.badgeB}
                  </span>

                  {/* Crisp High-Res Parallax Stage + Floating Visual */}
                  <div className="pillar-float-stage relative w-full max-w-[360px] sm:max-w-[460px] md:max-w-[540px]">
                    <div className="pillar-float-visual relative aspect-[1099/710] w-full">
                      <Image
                        src={media.src}
                        alt={media.alt}
                        fill
                        quality={95}
                        priority={idx === 0}
                        sizes="(max-width: 640px) 360px, (max-width: 768px) 460px, 540px"
                        className="object-contain drop-shadow-[0_28px_48px_rgba(0,0,0,0.75)]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Bottom scrub progress hairline (desktop horizontal pin) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto hidden max-w-6xl px-4 pb-4 md:block md:px-6 md:pb-5 lg:px-8">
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
