"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLenis } from "lenis/react";
import { Check } from "lucide-react";
import { CORE_PILLARS } from "@/lib/recruitment-data";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const PILLAR_IMAGES = [
  {
    src: "/images/track-web.jpg",
    alt: "Minimalist studio workstation for building software",
  },
  {
    src: "/images/track-security.jpg",
    alt: "Hardware security key and server fins",
  },
  {
    src: "/images/track-design.jpg",
    alt: "Clean design desk with brushed metal dial and stylus",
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
            scrub: 0.15,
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
          if (photo) {
            gsap.fromTo(
              photo,
              { scale: 1.09 },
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
      className="relative z-20 overflow-hidden border-y border-[#F6E8FF]/[0.12] bg-[#250B44]"
    >
      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_72%_42%,rgba(124,52,186,0.42),transparent_70%)]"
      />

      {/* Top persistent bar cleanly below 64px sticky navbar */}
      <div className="pointer-events-none absolute inset-x-0 top-16 z-20 mx-auto flex max-w-6xl flex-col gap-2.5 px-4 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-5 lg:px-8">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B9FF82] sm:text-xs">
          How We Work
        </span>

        <div className="pointer-events-auto grid grid-cols-3 gap-1 rounded-full border border-[#F6E8FF]/15 bg-[#160923]/80 p-1 backdrop-blur-md sm:flex sm:items-center sm:gap-1.5">
          {CORE_PILLARS.map((pillar, idx) => {
            const isActive = idx === activeChapter;
            return (
              <button
                key={pillar.label}
                type="button"
                onClick={() => scrollToChapter(idx)}
                className={`cursor-pointer truncate rounded-full px-2 py-1 text-center font-mono text-[9.5px] uppercase tracking-[0.06em] transition-all duration-200 sm:px-3 sm:text-[11px] sm:tracking-[0.12em] ${
                  isActive
                    ? "bg-[#B9FF82] font-semibold text-[#160923]"
                    : "text-[#D4BCE8] hover:text-[#FBFBFB]"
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
          const media = PILLAR_IMAGES[idx] ?? PILLAR_IMAGES[0];
          return (
            <article
              key={pillar.label}
              className="pillar-panel relative flex min-h-[100dvh] w-1/3 shrink-0 items-center overflow-hidden border-r border-[#F6E8FF]/[0.08] px-4 pb-10 pt-36 last:border-r-0 sm:px-6 sm:pb-14 sm:pt-32 lg:px-8 motion-reduce:min-h-[65vh] motion-reduce:w-full motion-reduce:border-b motion-reduce:border-r-0"
            >
              <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-5 sm:gap-7 lg:grid-cols-12 lg:gap-12">
                {/* Left Content */}
                <div className="lg:col-span-6">
                  <h2 className="text-[clamp(1.65rem,3.8vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#FBFBFB]">
                    {pillar.title}
                  </h2>

                  <p className="mt-2.5 text-sm font-medium leading-snug text-[#F6E8FF] sm:mt-3 sm:text-lg">
                    {pillar.headline}
                  </p>

                  <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#D4BCE8] sm:mt-3 sm:text-[15px]">
                    {pillar.description}
                  </p>

                  {/* Concrete Craft Highlights */}
                  <ul className="mt-4 space-y-2 border-t border-[#F6E8FF]/[0.12] pt-3.5 sm:mt-6 sm:space-y-2.5 sm:pt-5">
                    {pillar.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 text-xs text-[#F6E8FF]/90 sm:text-sm"
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#B9FF82]/15 text-[#B9FF82] sm:h-5 sm:w-5">
                          <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right Editorial Framed Visual */}
                <div className="lg:col-span-6">
                  <div className="overflow-hidden rounded-2xl border border-[#F6E8FF]/18 bg-[#160923] shadow-[0_24px_64px_rgba(16,6,27,0.55)]">
                    <div className="relative aspect-[16/9] w-full overflow-hidden sm:aspect-[4/3]">
                      <Image
                        src={media.src}
                        alt={media.alt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 45vw"
                        className="pillar-photo object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[#250B44]/25 mix-blend-color"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160923]/85 via-transparent to-transparent"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[#F6E8FF]/[0.1] bg-[#160923]/90 px-4 py-3 sm:px-5 sm:py-3.5">
                      <p className="text-xs font-medium text-[#FBFBFB] sm:text-sm">
                        {pillar.caption}
                      </p>
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-[#B9FF82]">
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
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#F6E8FF]/12">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#C98BF2] to-[#B9FF82]"
            style={{ transform: "scaleX(0.04)" }}
          />
        </div>
      </div>
    </section>
  );
}
