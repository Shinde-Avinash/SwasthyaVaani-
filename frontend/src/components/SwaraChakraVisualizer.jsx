import React, { useEffect, useRef } from "react";
import { Loader2, Pause, Play } from "lucide-react";

const STAR_PASTELS = [
  "#FFE680", // starlight gold
  "#7CE8FF", // prism cyan
  "#FFA6D5", // lotus rose
  "#C9B6FF", // lavender
  "#8BFFCE", // mint
];

function drawFourPointStar(ctx, x, y, outerR, innerR, rotation, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export default function SwaraChakraVisualizer({
  analyserRef,
  isPlaying,
  isSwitching,
  doctorGender = "male",
  isDark = false,
  onTogglePlay,
}) {
  const canvasRef = useRef(null);

  // Initialize 34 ambient orbiting stars once
  const ambientStarsRef = useRef(
    Array.from({ length: 34 }, (_, i) => ({
      angle: (i / 34) * Math.PI * 2 + Math.random() * 0.2,
      radius: 46 + (i % 7) * 8.5 + Math.random() * 4,
      speed: (0.0012 + (i % 4) * 0.0005) * (i % 2 === 0 ? 1 : -1),
      size: i % 3 === 0 ? 3.2 : 1.7,
      isDiamond: i % 3 === 0,
      phase: Math.random() * Math.PI * 2,
      color: STAR_PASTELS[i % STAR_PASTELS.length],
    }))
  );

  const stateRef = useRef({
    isPlaying,
    isSwitching,
    doctorGender,
    isDark,
    hueOffset: doctorGender === "female" ? 335 : 195,
    angleOuter: 0,
    angleInner: 0,
    smoothEnergy: 0,
    prevEnergy: 0,
    ripples: [],
    burstStars: [],
    smoothBins: new Float32Array(32),
  });

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.isSwitching = isSwitching;
    stateRef.current.isDark = isDark;
    if (stateRef.current.doctorGender !== doctorGender) {
      stateRef.current.doctorGender = doctorGender;
      // Nudge hue phase toward cool-prism (male) or warm-prism (female)
      stateRef.current.hueOffset = doctorGender === "female" ? 335 : 195;
    }
  }, [isPlaying, isSwitching, doctorGender, isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const SIZE = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);

    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const freqData = new Uint8Array(128);
    let rafId = null;
    const startTime = performance.now();

    const makeRainbowConic = (offsetDeg, alpha = 1, sat = 88, light = 56) => {
      const grad = ctx.createConicGradient(((offsetDeg % 360) * Math.PI) / 180, cx, cy);
      for (let s = 0; s <= 6; s++) {
        const stop = s / 6;
        const hue = (offsetDeg + s * 60) % 360;
        grad.addColorStop(stop, `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`);
      }
      return grad;
    };

    const draw = (now) => {
      const t = (now - startTime) / 1000;
      const st = stateRef.current;
      ctx.clearRect(0, 0, SIZE, SIZE);

      // Sample live audio frequency data
      let rawEnergy = 0;
      let lowEnergy = 0;
      const analyser = analyserRef?.current;
      if (st.isPlaying && analyser) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        let lowSum = 0;
        for (let i = 1; i < 36; i++) {
          const val = freqData[i] / 255;
          sum += val;
          if (i < 10) lowSum += val;
        }
        rawEnergy = sum / 35;
        lowEnergy = lowSum / 9;
        for (let i = 0; i < 32; i++) {
          const target = freqData[i + 1] / 255;
          st.smoothBins[i] = st.smoothBins[i] * 0.68 + target * 0.32;
        }
      } else {
        for (let i = 0; i < 32; i++) {
          st.smoothBins[i] *= 0.9;
        }
      }

      st.smoothEnergy = st.smoothEnergy * 0.78 + rawEnergy * 0.22;

      // Advance rainbow hue flow & mandala rotations
      const hueSpeed = st.isSwitching ? 1.8 : st.isPlaying ? 0.55 + st.smoothEnergy * 1.4 : 0.16;
      st.hueOffset = (st.hueOffset + hueSpeed) % 360;

      const rotMul = st.isSwitching ? 2.5 : st.isPlaying ? 1.0 + st.smoothEnergy * 1.7 : 0.22;
      st.angleOuter += 0.004 * rotMul;
      st.angleInner -= 0.0055 * rotMul;

      // Beat-triggered rainbow ripple + starburst particles
      const delta = st.smoothEnergy - st.prevEnergy;
      if (st.isPlaying && delta > 0.05 && st.smoothEnergy > 0.16) {
        if (st.ripples.length < 5) {
          st.ripples.push({
            radius: 34,
            alpha: 0.78,
            hue: (st.hueOffset + Math.random() * 90) % 360,
          });
        }
        // Cap total particles at ~60 (34 ambient + max 26 burst stars)
        const count = Math.min(4, 26 - st.burstStars.length);
        for (let b = 0; b < count; b++) {
          const bAngle = Math.random() * Math.PI * 2;
          st.burstStars.push({
            x: cx + Math.cos(bAngle) * 44,
            y: cy + Math.sin(bAngle) * 44,
            vx: Math.cos(bAngle) * (0.9 + Math.random() * 1.1),
            vy: Math.sin(bAngle) * (0.9 + Math.random() * 1.1),
            size: 2.8 + Math.random() * 2.2,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.12,
            alpha: 0.95,
            hue: (st.hueOffset + b * 55 + Math.random() * 40) % 360,
          });
        }
      }
      st.prevEnergy = st.smoothEnergy;

      // ---------------------------------------------------------
      // LAYER 1: Ambient Rainbow Aura + Soft Contrast Backdrop
      // ---------------------------------------------------------
      const idleBreath = 0.5 + 0.5 * Math.sin(t * 1.8);
      const auraR = 88 + (st.isPlaying ? lowEnergy * 20 : idleBreath * 6);
      const h1 = st.hueOffset;
      const h2 = (st.hueOffset + 120) % 360;
      const h3 = (st.hueOffset + 240) % 360;

      // Subtle deep cosmic core contrast so bright stars & rainbow pop in both light & dark modes
      const contrastGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 94);
      contrastGrad.addColorStop(0, st.isDark ? "rgba(11, 19, 25, 0.36)" : "rgba(38, 20, 44, 0.30)");
      contrastGrad.addColorStop(0.55, st.isDark ? "rgba(18, 29, 38, 0.16)" : "rgba(52, 26, 56, 0.14)");
      contrastGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = contrastGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 94, 0, Math.PI * 2);
      ctx.fill();

      const auraAlpha = st.isDark
        ? st.isPlaying ? 0.36 + st.smoothEnergy * 0.28 : 0.24 + idleBreath * 0.08
        : st.isPlaying ? 0.28 + st.smoothEnergy * 0.24 : 0.16 + idleBreath * 0.06;
      const auraSat = st.isDark ? 94 : 88;
      const auraLight = st.isDark ? 62 : 56;
      const auraGrad = ctx.createRadialGradient(cx, cy, 22, cx, cy, auraR);
      auraGrad.addColorStop(0, `hsla(${h1}, ${auraSat}%, ${auraLight}%, ${auraAlpha})`);
      auraGrad.addColorStop(0.5, `hsla(${h2}, ${auraSat}%, ${auraLight}%, ${auraAlpha * 0.55})`);
      auraGrad.addColorStop(0.82, `hsla(${h3}, ${auraSat}%, ${auraLight}%, ${auraAlpha * 0.22})`);
      auraGrad.addColorStop(1, `hsla(${h3}, ${auraSat}%, ${auraLight}%, 0)`);
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // ---------------------------------------------------------
      // LAYER 2: Counter-Rotating Rainbow Mandala Rings
      // ---------------------------------------------------------
      // Outer dotted rainbow orbit
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st.angleOuter);
      ctx.translate(-cx, -cy);
      ctx.strokeStyle = makeRainbowConic(st.hueOffset, st.isSwitching ? 0.9 : 0.65, 88, 54);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2.5, 5.5]);
      ctx.beginPath();
      ctx.arc(cx, cy, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner scalloped rainbow temple-petals ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(st.angleInner);
      ctx.translate(-cx, -cy);
      ctx.strokeStyle = makeRainbowConic((st.hueOffset + 90) % 360, st.isPlaying ? 0.72 : 0.45, 90, 55);
      ctx.lineWidth = 1.25;
      const petals = 16;
      const baseR = 76 + (st.isPlaying ? st.smoothEnergy * 5 : idleBreath * 1.5);
      ctx.beginPath();
      for (let p = 0; p < petals; p++) {
        const a1 = (p / petals) * Math.PI * 2;
        const aMid = ((p + 0.5) / petals) * Math.PI * 2;
        const a2 = ((p + 1) / petals) * Math.PI * 2;
        if (p === 0) ctx.moveTo(cx + Math.cos(a1) * baseR, cy + Math.sin(a1) * baseR);
        ctx.quadraticCurveTo(
          cx + Math.cos(aMid) * (baseR + 7),
          cy + Math.sin(aMid) * (baseR + 7),
          cx + Math.cos(a2) * baseR,
          cy + Math.sin(a2) * baseR
        );
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // ---------------------------------------------------------
      // LAYER 3: 64-Point Symmetrical Radial Rainbow Frequency Lotus Wave
      // ---------------------------------------------------------
      const points = 64;
      const waveCoords = [];
      const coreR = 36;
      for (let i = 0; i < points; i++) {
        const angle = (i / points) * Math.PI * 2 - Math.PI / 2;
        const binIdx = i < 32 ? i : 63 - i;
        const binVal = st.smoothBins[binIdx] || 0;
        const idleWave = 2.4 * Math.sin(t * 2.2 + i * 0.35) + 1.8 * Math.cos(t * 1.4 - i * 0.25);
        const amp = st.isPlaying
          ? binVal * 46 + 4.5 + idleWave * 0.35
          : st.isSwitching
          ? 7 + 5.5 * Math.sin(t * 6.5 + i * 0.5)
          : 6 + idleWave * 0.7;

        const r = coreR + Math.max(2, amp);
        waveCoords.push({
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
        });
      }

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < points; i++) {
        const curr = waveCoords[i];
        const next = waveCoords[(i + 1) % points];
        const mx = (curr.x + next.x) / 2;
        const my = (curr.y + next.y) / 2;
        if (i === 0) {
          const prev = waveCoords[points - 1];
          ctx.moveTo((prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
        }
        ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
      }
      ctx.closePath();

      ctx.fillStyle = makeRainbowConic(
        st.hueOffset,
        st.isPlaying ? 0.34 + st.smoothEnergy * 0.22 : 0.22,
        90,
        56
      );
      ctx.fill();

      ctx.lineWidth = 2.2;
      ctx.strokeStyle = makeRainbowConic(
        (st.hueOffset + 25) % 360,
        st.isPlaying ? 0.95 : 0.72,
        92,
        54
      );
      ctx.stroke();
      ctx.restore();

      // ---------------------------------------------------------
      // LAYER 4: Harmonic Rainbow Ripple Pulses
      // ---------------------------------------------------------
      for (let rIdx = st.ripples.length - 1; rIdx >= 0; rIdx--) {
        const rip = st.ripples[rIdx];
        rip.radius += 1.45;
        rip.alpha *= 0.952;
        if (rip.alpha < 0.03 || rip.radius > 104) {
          st.ripples.splice(rIdx, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(${rip.hue}, 90%, 58%, ${rip.alpha})`;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      }

      // ---------------------------------------------------------
      // LAYER 5: Twinkling Orbiting Starfield + Beat Starbursts
      // ---------------------------------------------------------
      const stars = ambientStarsRef.current;
      for (let sIdx = 0; sIdx < stars.length; sIdx++) {
        const star = stars[sIdx];
        star.angle += star.speed * (st.isPlaying ? 1.8 : 0.7);
        const twinkle = 0.45 + 0.55 * Math.sin(t * 3.1 + star.phase);
        const sx = cx + Math.cos(star.angle) * star.radius;
        const sy = cy + Math.sin(star.angle) * star.radius;
        const alpha = (st.isPlaying ? 0.5 + st.smoothEnergy * 0.45 : 0.42) * twinkle;

        if (star.isDiamond) {
          drawFourPointStar(
            ctx,
            sx,
            sy,
            star.size * (0.85 + twinkle * 0.35),
            star.size * 0.35,
            t * 0.6 + star.phase,
            star.color,
            alpha
          );
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = star.color;
          ctx.beginPath();
          ctx.arc(sx, sy, star.size * (0.7 + twinkle * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Beat-triggered outward starbursts
      for (let bIdx = st.burstStars.length - 1; bIdx >= 0; bIdx--) {
        const bs = st.burstStars[bIdx];
        bs.x += bs.vx;
        bs.y += bs.vy;
        bs.rot += bs.vRot;
        bs.alpha *= 0.945;
        if (bs.alpha < 0.04) {
          st.burstStars.splice(bIdx, 1);
          continue;
        }
        drawFourPointStar(
          ctx,
          bs.x,
          bs.y,
          bs.size,
          bs.size * 0.34,
          bs.rot,
          `hsla(${bs.hue}, 95%, 68%, ${bs.alpha})`,
          bs.alpha
        );
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyserRef]);

  return (
    <div className="relative w-[220px] h-[220px] mx-auto flex items-center justify-center select-none">
      <canvas
        ref={canvasRef}
        className="w-[220px] h-[220px] block"
        aria-hidden="true"
      />

      {/* LAYER 6: Interactive Center Play/Pause Medallion with Rotating Rainbow Ring */}
      <div
        className="absolute w-[62px] h-[62px] rounded-full p-[3px] shadow-[0_6px_22px_rgba(38,20,44,0.35)] hover:scale-105 active:scale-95 transition-transform"
        style={{
          background:
            "conic-gradient(from 0deg, #ff5e7e, #ffb347, #ffe66d, #4ce0b3, #4ea8de, #9b5de5, #ff5e7e)",
        }}
      >
        <button
          type="button"
          disabled={isSwitching}
          onClick={onTogglePlay}
          aria-label={isPlaying ? "Pause explanation" : "Play explanation"}
          className="w-full h-full rounded-full bg-gradient-to-br from-[#2B122E] via-[#4B182E] to-[#261428] text-white flex items-center justify-center shadow-[inset_0_2px_6px_rgba(255,255,255,0.22)] disabled:opacity-75"
        >
          {isSwitching ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#FFE680]" />
          ) : isPlaying ? (
            <Pause className="w-6 h-6" />
          ) : (
            <Play className="w-6 h-6 ml-0.5" />
          )}
        </button>
      </div>
    </div>
  );
}
