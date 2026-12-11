"use client";

import { useEffect, useRef, type MutableRefObject } from "react";

interface HeroCanvasProps {
  scrollProgressRef: MutableRefObject<number>;
}

interface Shard {
  x: number;
  y: number;
  z: number;
  size: number;
  rot: number;
  rotSpeed: number;
  driftSpeed: number;
  phase: number;
  tone: "mint" | "orchid" | "lavender";
}

function createShards(): Shard[] {
  const items: Shard[] = [];
  for (let i = 0; i < 16; i++) {
    const seed = (i * 137.5) % 360;
    const rad = (seed * Math.PI) / 180;
    const dist = 0.24 + ((i * 19) % 44) / 100;
    const tone: Shard["tone"] =
      i % 6 === 0 ? "mint" : i % 2 === 0 ? "orchid" : "lavender";
    items.push({
      x: Math.cos(rad) * dist,
      y: Math.sin(rad) * dist * 0.7,
      z: ((i % 5) - 2) * 0.35,
      size: 6 + (i % 4) * 3.5,
      rot: seed,
      rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 3) * 0.004),
      driftSpeed: 0.4 + (i % 5) * 0.16,
      phase: i * 0.9,
      tone,
    });
  }
  return items;
}

function drawCelAsteroid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation: number,
  fillDark: string,
  fillMid: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  const pts: [number, number][] = [
    [-0.95, -0.35],
    [-0.45, -0.92],
    [0.35, -0.88],
    [0.98, -0.28],
    [0.85, 0.52],
    [0.2, 0.95],
    [-0.65, 0.78],
    [-1.02, 0.18],
  ];

  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.closePath();
  ctx.fillStyle = fillDark;
  ctx.fill();

  // Lit top-left facet
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * r, pts[0][1] * r);
  ctx.lineTo(pts[1][0] * r, pts[1][1] * r);
  ctx.lineTo(pts[2][0] * r, pts[2][1] * r);
  ctx.lineTo(0.05 * r, -0.1 * r);
  ctx.lineTo(-0.35 * r, 0.2 * r);
  ctx.closePath();
  ctx.fillStyle = fillMid;
  ctx.fill();

  // Crisp cel-shaded ink outline & internal ridge lines
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px * r, py * r);
    else ctx.lineTo(px * r, py * r);
  });
  ctx.closePath();
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pts[0][0] * r, pts[0][1] * r);
  ctx.lineTo(-0.35 * r, 0.2 * r);
  ctx.lineTo(pts[5][0] * r, pts[5][1] * r);
  ctx.moveTo(-0.35 * r, 0.2 * r);
  ctx.lineTo(0.05 * r, -0.1 * r);
  ctx.lineTo(pts[3][0] * r, pts[3][1] * r);
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
}

function drawMintCrystal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Subtle mint glow halo
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
  glow.addColorStop(0, "rgba(185, 255, 130, 0.26)");
  glow.addColorStop(1, "rgba(185, 255, 130, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Hexagonal faceted crystal
  const hex: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    hex.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  ctx.beginPath();
  hex.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = "#B9FF82";
  ctx.fill();

  // Lighter top facet
  ctx.beginPath();
  ctx.moveTo(hex[4][0], hex[4][1]);
  ctx.lineTo(hex[5][0], hex[5][1]);
  ctx.lineTo(hex[0][0], hex[0][1]);
  ctx.lineTo(0, -r * 0.12);
  ctx.closePath();
  ctx.fillStyle = "#D4FFB0";
  ctx.fill();

  // Slightly deeper bottom-right facet
  ctx.beginPath();
  ctx.moveTo(hex[0][0], hex[0][1]);
  ctx.lineTo(hex[1][0], hex[1][1]);
  ctx.lineTo(hex[2][0], hex[2][1]);
  ctx.lineTo(0, r * 0.22);
  ctx.closePath();
  ctx.fillStyle = "#8BE863";
  ctx.fill();

  // Dark-violet ink outline & inner crystal facet lines
  ctx.beginPath();
  hex.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(hex[4][0], hex[4][1]);
  ctx.lineTo(0, -r * 0.12);
  ctx.lineTo(hex[0][0], hex[0][1]);
  ctx.moveTo(0, -r * 0.12);
  ctx.lineTo(0, r * 0.22);
  ctx.lineTo(hex[2][0], hex[2][1]);
  ctx.moveTo(0, r * 0.22);
  ctx.lineTo(hex[3][0], hex[3][1]);
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.restore();
}

function drawCelProbe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tiltX: number,
  tiltY: number,
  time: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08 + tiltX * 0.08);

  // Soft purple aura behind probe
  const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
  aura.addColorStop(0, "rgba(216, 168, 255, 0.3)");
  aura.addColorStop(0.55, "rgba(130, 56, 200, 0.15)");
  aura.addColorStop(1, "rgba(81, 27, 130, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Glowing blue-violet thruster ring underneath
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, r * 0.96, r * 0.36, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#5B4AE6";
  ctx.fill();
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 1.75;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, r * 0.96, r * 0.22, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#9FB8FF";
  ctx.fill();
  ctx.restore();

  // Main sphere body clipped for clean cel-shaded shadow & highlight bands
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  // Mid lilac base
  ctx.fillStyle = "#B673EA";
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Top-left bright lilac highlight
  ctx.beginPath();
  ctx.arc(-r * 0.26, -r * 0.28, r * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = "#D8A8FF";
  ctx.fill();

  // Stepped deeper violet shadow on bottom-right
  ctx.beginPath();
  ctx.arc(r * 0.12, r * 0.18, r * 1.05, 0, Math.PI * 2);
  ctx.rect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = "rgba(86, 32, 140, 0.42)";
  ctx.beginPath();
  ctx.arc(r * 0.58, r * 0.55, r * 1.08, 0, Math.PI * 2);
  ctx.fill();

  // Panel seam lines
  ctx.strokeStyle = "rgba(22, 9, 35, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.82, r * 1.02, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.02, r * 0.58, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer crisp dark-violet sphere ink outline
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Recessed rounded-rectangular visor window
  const vw = r * 0.92;
  const vh = r * 0.62;
  const vx = -vw * 0.48 + tiltX * 6;
  const vy = -vh * 0.52 + tiltY * 5 + Math.sin(time * 1.4) * 1.5;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(vx, vy, vw, vh, r * 0.18);
  ctx.fillStyle = "#2E1252";
  ctx.fill();
  ctx.clip();

  // Inner visor gradient & diagonal specular bands
  const visorGrad = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
  visorGrad.addColorStop(0, "#4B1E80");
  visorGrad.addColorStop(1, "#230B40");
  ctx.fillStyle = visorGrad;
  ctx.fillRect(vx, vy, vw, vh);

  ctx.fillStyle = "rgba(216, 168, 255, 0.34)";
  ctx.beginPath();
  ctx.moveTo(vx + vw * 0.14, vy - 10);
  ctx.lineTo(vx + vw * 0.34, vy - 10);
  ctx.lineTo(vx + vw * 0.08, vy + vh + 10);
  ctx.lineTo(vx - vw * 0.12, vy + vh + 10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(216, 168, 255, 0.18)";
  ctx.beginPath();
  ctx.moveTo(vx + vw * 0.42, vy - 10);
  ctx.lineTo(vx + vw * 0.5, vy - 10);
  ctx.lineTo(vx + vw * 0.24, vy + vh + 10);
  ctx.lineTo(vx + vw * 0.16, vy + vh + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Visor dark ink rim
  ctx.beginPath();
  ctx.roundRect(vx, vy, vw, vh, r * 0.18);
  ctx.strokeStyle = "#160923";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

export function HeroCanvas({ scrollProgressRef }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const shards = createShards();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;

      const scrollP = Math.max(0, Math.min(1, scrollProgressRef.current));
      const tiltX = (pointer.x - 0.5) * 2;
      const tiltY = (pointer.y - 0.5) * 2;

      ctx.clearRect(0, 0, width, height);

      // 1. Luminous Cyera royal-purple radial nebula gradient
      const orbAnchorX =
        width * (width < 640 ? 0.56 : 0.62) -
        tiltX * 16 -
        scrollP * width * 0.08;
      const orbAnchorY =
        height * (width < 640 ? 0.34 : 0.4) -
        tiltY * 12 +
        scrollP * height * 0.05;

      const bgGrad = ctx.createRadialGradient(
        orbAnchorX,
        orbAnchorY,
        0,
        orbAnchorX,
        orbAnchorY,
        Math.max(width, height) * 0.85
      );
      bgGrad.addColorStop(0, "#7C34BA");
      bgGrad.addColorStop(0.28, "#5A218E");
      bgGrad.addColorStop(0.6, "#37105E");
      bgGrad.addColorStop(1, "#1D0736");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Expanding orbital reticle rings behind probe
      const probeRadius =
        Math.min(width, height) *
        (width < 640 ? 0.165 : 0.15) *
        (1 + scrollP * 0.25);

      [1.45, 1.9, 2.4].forEach((mult, idx) => {
        ctx.save();
        ctx.translate(orbAnchorX, orbAnchorY);
        ctx.rotate(time * (idx % 2 === 0 ? 0.09 : -0.07) + idx);
        ctx.beginPath();
        ctx.arc(0, 0, probeRadius * (mult + scrollP * 0.45), 0, Math.PI * 2);
        if (idx === 0) {
          ctx.strokeStyle = `rgba(185, 255, 130, ${0.22 + scrollP * 0.45})`;
          ctx.lineWidth = 1.2;
        } else if (idx === 1) {
          ctx.setLineDash([4, 9]);
          ctx.strokeStyle = `rgba(216, 168, 255, ${0.26 + scrollP * 0.3})`;
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = "rgba(251, 251, 251, 0.12)";
          ctx.lineWidth = 0.85;
        }
        ctx.stroke();
        ctx.restore();
      });

      // 3. Cel-shaded lilac spherical probe
      drawCelProbe(
        ctx,
        orbAnchorX,
        orbAnchorY + Math.sin(time * 0.9) * 5,
        probeRadius,
        tiltX,
        tiltY,
        time
      );

      // 4. Sweeping purple planetary horizon arc rising from bottom-left
      const arcCenterX = width * 0.14 + tiltX * 14;
      const arcCenterY = height * 1.48 + scrollP * 60;
      const arcRadius = Math.max(width, height) * 0.78;

      ctx.save();
      ctx.beginPath();
      ctx.arc(arcCenterX, arcCenterY, arcRadius, Math.PI * 1.12, Math.PI * 1.92);
      ctx.lineTo(arcCenterX + arcRadius, height + 120);
      ctx.lineTo(-100, height + 120);
      ctx.closePath();

      const planetGrad = ctx.createLinearGradient(0, height * 0.68, width * 0.55, height);
      planetGrad.addColorStop(0, "#7D36BD");
      planetGrad.addColorStop(0.28, "#561D8B");
      planetGrad.addColorStop(1, "#280B48");
      ctx.fillStyle = planetGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(arcCenterX, arcCenterY, arcRadius, Math.PI * 1.12, Math.PI * 1.92);
      ctx.strokeStyle = "#160923";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // 5. Corner cel-shaded dark-plum asteroids framing composition
      const scaleFactor = Math.min(width, height) / 800;
      drawCelAsteroid(
        ctx,
        width * 0.02 - tiltX * 18,
        height * 0.34 - tiltY * 14,
        85 * scaleFactor,
        0.3 + Math.sin(time * 0.4) * 0.04,
        "#481A78",
        "#7832B8"
      );
      drawCelAsteroid(
        ctx,
        width * 0.58 - tiltX * 10,
        height * 0.08 - tiltY * 8,
        52 * scaleFactor,
        -0.4 + Math.cos(time * 0.5) * 0.05,
        "#250B42",
        "#41166E"
      );
      drawCelAsteroid(
        ctx,
        width * 0.9 - tiltX * 16,
        height * 0.14 - tiltY * 12,
        68 * scaleFactor,
        0.8,
        "#210A3B",
        "#3A1363"
      );
      drawCelAsteroid(
        ctx,
        width * 0.86 - tiltX * 22,
        height * 0.88 - tiltY * 16,
        105 * scaleFactor,
        -0.25,
        "#4A1B7A",
        "#6D2BA6"
      );

      // 6. Signature glowing mint-lime faceted crystal in bottom-left foreground
      drawMintCrystal(
        ctx,
        width * (width < 640 ? 0.16 : 0.15) - tiltX * 24,
        height * (width < 640 ? 0.84 : 0.82) - tiltY * 18 + Math.sin(time * 1.1) * 5,
        (width < 640 ? 28 : 42) * Math.max(0.85, scaleFactor),
        time * 0.18
      );

      // 7. Floating low-poly lavender, orchid & mint shards
      shards.forEach((s) => {
        const floatY = Math.sin(time * s.driftSpeed + s.phase) * 14;
        const floatX = Math.cos(time * s.driftSpeed * 0.7 + s.phase) * 10;
        const sx =
          width * 0.5 +
          s.x * width +
          floatX +
          tiltX * (18 * (1 + s.z));
        const sy =
          height * 0.48 +
          s.y * height +
          floatY +
          tiltY * (14 * (1 + s.z)) -
          scrollP * 38 * (1 + s.z);

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(s.rot + time * s.rotSpeed * 28);
        const r = s.size * (1 + s.z * 0.25);

        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();

        if (s.tone === "mint") {
          ctx.fillStyle = "#B9FF82";
          ctx.strokeStyle = "#160923";
        } else if (s.tone === "orchid") {
          ctx.fillStyle = "#EE84F5";
          ctx.strokeStyle = "#160923";
        } else {
          ctx.fillStyle = "#D6AEF9";
          ctx.strokeStyle = "#160923";
        }
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      });
    };

    const tick = () => {
      time += 0.015;
      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.tx = e.clientX / Math.max(window.innerWidth, 1);
      pointer.ty = e.clientY / Math.max(window.innerHeight, 1);
    };

    resize();
    drawFrame();

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }
    window.addEventListener("resize", resize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", resize);
    };
  }, [scrollProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
