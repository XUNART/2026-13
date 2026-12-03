import React, { useEffect, useRef } from 'react';
import {
  buildRadialLookup,
  MINERAL_PALETTES,
  MineralPaletteId,
  PlateShape,
} from '../physics/chladniMath';

export type PointerTool = 'scatter' | 'damp';

export interface ChladniCanvasProps {
  shape: PlateShape;
  n: number;
  m: number;
  mix: number;
  amplitude: number; // 0.1 to 1.5
  resonanceQ: number; // 0 to 1
  isRunning: boolean;
  showField: boolean;
  paletteId: MineralPaletteId;
  pointerTool: PointerTool;
  scatterTrigger: number;
  micLevel: number;
  onRegisterSnapshot?: (fn: () => void) => void;
}

const PARTICLE_COUNT = 21000;

export const ChladniCanvas: React.FC<ChladniCanvasProps> = ({
  shape,
  n,
  m,
  mix,
  amplitude,
  resonanceQ,
  isRunning,
  showField,
  paletteId,
  pointerTool,
  scatterTrigger,
  micLevel,
  onRegisterSnapshot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest simulation parameters in a ref for 60fps loop access
  const paramsRef = useRef({
    shape,
    n,
    m,
    mix,
    amplitude,
    resonanceQ,
    isRunning,
    showField,
    paletteId,
    pointerTool,
    micLevel,
  });

  useEffect(() => {
    paramsRef.current = {
      shape,
      n,
      m,
      mix,
      amplitude,
      resonanceQ,
      isRunning,
      showField,
      paletteId,
      pointerTool,
      micLevel,
    };
  }, [shape, n, m, mix, amplitude, resonanceQ, isRunning, showField, paletteId, pointerTool, micLevel]);

  // Typed arrays for zero-GC particle simulation
  const particlesRef = useRef<{
    px: Float32Array;
    py: Float32Array;
    vx: Float32Array;
    vy: Float32Array;
    size: Float32Array;
    tier: Uint8Array;
  } | null>(null);

  // Pointer interaction state in normalized [-1, 1] coordinates
  const pointerRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    prevX: number;
    prevY: number;
  }>({
    active: false,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
  });

  // Initialize particle buffers once
  if (!particlesRef.current) {
    const px = new Float32Array(PARTICLE_COUNT);
    const py = new Float32Array(PARTICLE_COUNT);
    const vx = new Float32Array(PARTICLE_COUNT);
    const vy = new Float32Array(PARTICLE_COUNT);
    const size = new Float32Array(PARTICLE_COUNT);
    const tier = new Uint8Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      px[i] = (Math.random() * 2 - 1) * 0.96;
      py[i] = (Math.random() * 2 - 1) * 0.96;
      vx[i] = 0;
      vy[i] = 0;
      size[i] = 0.85 + Math.random() * 1.15;
      const r = Math.random();
      tier[i] = r < 0.48 ? 0 : r < 0.82 ? 1 : 2;
    }
    particlesRef.current = { px, py, vx, vy, size, tier };
  }

  // Scatter sand when triggered externally or plate shape switches
  useEffect(() => {
    const p = particlesRef.current;
    if (!p) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      if (shape === 'circular') {
        const angle = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * 0.95;
        p.px[i] = Math.cos(angle) * rad;
        p.py[i] = Math.sin(angle) * rad;
      } else {
        p.px[i] = (Math.random() * 2 - 1) * 0.96;
        p.py[i] = (Math.random() * 2 - 1) * 0.96;
      }
      p.vx[i] = (Math.random() - 0.5) * 0.025;
      p.vy[i] = (Math.random() - 0.5) * 0.025;
    }
  }, [scatterTrigger, shape]);

  // Register PNG snapshot exporter
  useEffect(() => {
    if (!onRegisterSnapshot) return;
    onRegisterSnapshot(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `chladni-${paramsRef.current.shape}-n${paramsRef.current.n}-m${paramsRef.current.m}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }, [onRegisterSnapshot]);

  // Precompute circular radial LUT whenever n, m, shape changes
  const radialLutRef = useRef<{ n: number; m: number; lut: Float32Array } | null>(null);

  // Offscreen wave amplitude field cache
  const lastFieldKeyRef = useRef<string>('');

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    if (!fieldCanvasRef.current) {
      const fc = document.createElement('canvas');
      fc.width = 148;
      fc.height = 148;
      fieldCanvasRef.current = fc;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const side = Math.max(260, Math.min(rect.width, rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.floor(side);
      height = Math.floor(side);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      lastFieldKeyRef.current = '';
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let rafId = 0;

    const renderFieldOverlay = (
      curShape: PlateShape,
      curN: number,
      curM: number,
      curMix: number,
      lut: Float32Array | null
    ) => {
      const fc = fieldCanvasRef.current;
      if (!fc) return;
      const key = `${curShape}-${curN}-${curM}-${curMix.toFixed(2)}`;
      if (lastFieldKeyRef.current === key) return;
      lastFieldKeyRef.current = key;

      const fctx = fc.getContext('2d');
      if (!fctx) return;
      const fw = fc.width;
      const fh = fc.height;
      const img = fctx.createImageData(fw, fh);
      const data = img.data;
      const pi = Math.PI;
      const norm = 1 + Math.abs(curMix) || 1;
      const lutSteps = lut ? lut.length - 1 : 0;

      for (let py = 0; py < fh; py++) {
        const y = (py / (fh - 1)) * 2 - 1;
        const v = (y + 1) * 0.5;
        for (let px = 0; px < fw; px++) {
          const x = (px / (fw - 1)) * 2 - 1;
          const idx = (py * fw + px) * 4;

          let w = 0;
          if (curShape === 'square') {
            const u = (x + 1) * 0.5;
            w =
              (Math.cos(curN * pi * u) * Math.cos(curM * pi * v) +
                curMix * Math.cos(curM * pi * u) * Math.cos(curN * pi * v)) /
              norm;
          } else {
            const r = Math.hypot(x, y);
            if (r > 1) {
              data[idx + 3] = 0;
              continue;
            }
            const theta = Math.atan2(y, x);
            const pos = r * lutSteps;
            const i0 = Math.min(lutSteps - 1, Math.floor(pos));
            const frac = pos - i0;
            const radial = lut ? lut[i0] * (1 - frac) + lut[i0 + 1] * frac : 0;
            w = radial * (curN === 0 ? 1 : Math.cos(curN * theta));
          }

          const mag = Math.min(1, Math.abs(w) * 1.45);
          if (w >= 0) {
            // Warm champagne gold antinode (+ phase)
            data[idx] = 229;
            data[idx + 1] = 178;
            data[idx + 2] = 92;
            data[idx + 3] = Math.floor(mag * mag * 82);
          } else {
            // Cool sapphire cyan antinode (- phase)
            data[idx] = 56;
            data[idx + 1] = 189;
            data[idx + 2] = 248;
            data[idx + 3] = Math.floor(mag * mag * 76);
          }
        }
      }
      fctx.putImageData(img, 0, 0);
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const ctx = canvas.getContext('2d');
      const particles = particlesRef.current;
      if (!ctx || !particles || width === 0) return;

      const {
        shape: curShape,
        n: curN,
        m: curM,
        mix: curMix,
        amplitude: curAmp,
        resonanceQ: curQ,
        isRunning: running,
        showField: fieldVisible,
        paletteId: curPaletteId,
        pointerTool: curTool,
        micLevel: curMicLevel,
      } = paramsRef.current;

      // Ensure Bessel lookup table is up to date for circular plates
      let lut: Float32Array | null = null;
      if (curShape === 'circular') {
        if (!radialLutRef.current || radialLutRef.current.n !== curN || radialLutRef.current.m !== curM) {
          radialLutRef.current = {
            n: curN,
            m: curM,
            lut: buildRadialLookup(curN, curM, 256),
          };
        }
        lut = radialLutRef.current.lut;
      }

      const palette = MINERAL_PALETTES.find((p) => p.id === curPaletteId) || MINERAL_PALETTES[0];
      const [r1, g1, b1] = palette.primary;
      const [r2, g2, b2] = palette.secondary;

      const effectiveDrive = curAmp * (0.45 + 0.65 * curQ + curMicLevel * 0.45);
      const ptr = pointerRef.current;

      // Update particle physics
      if (running) {
        const { px, py, vx, vy } = particles;
        const pi = Math.PI;
        const norm = 1 + Math.abs(curMix) || 1;
        const eps = 0.012;
        const lutSteps = lut ? lut.length - 1 : 0;

        // Acoustic gradient pull vs chaotic bounce
        const gradientStrength = 0.014 * (0.35 + 0.85 * curQ) * Math.min(1.4, effectiveDrive);
        const kickStrength = 0.018 * effectiveDrive * (1.18 - 0.52 * curQ);
        const damping = 0.72;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          let x = px[i];
          let y = py[i];

          let w = 0;
          let wx = 0;
          let wy = 0;

          if (curShape === 'square') {
            const u = (x + 1) * 0.5;
            const v = (y + 1) * 0.5;
            const nPi = curN * pi;
            const mPi = curM * pi;
            const cnU = Math.cos(nPi * u);
            const cmV = Math.cos(mPi * v);
            const cmU = Math.cos(mPi * u);
            const cnV = Math.cos(nPi * v);

            w = (cnU * cmV + curMix * cmU * cnV) / norm;

            // Exact analytical spatial derivatives dw/dx, dw/dy (half factor from u=(x+1)/2)
            const snU = Math.sin(nPi * u);
            const smV = Math.sin(mPi * v);
            const smU = Math.sin(mPi * u);
            const snV = Math.sin(nPi * v);
            wx = (-0.5 * nPi * snU * cmV - 0.5 * curMix * mPi * smU * cnV) / norm;
            wy = (-0.5 * mPi * cnU * smV - 0.5 * curMix * nPi * cmU * snV) / norm;
          } else {
            const r = Math.hypot(x, y);
            const theta = Math.atan2(y, x);
            const evalCirc = (cx: number, cy: number) => {
              const cr = Math.min(1, Math.hypot(cx, cy));
              const ct = Math.atan2(cy, cx);
              const pos = cr * lutSteps;
              const i0 = Math.min(lutSteps - 1, Math.floor(pos));
              const frac = pos - i0;
              const rad = lut ? lut[i0] * (1 - frac) + lut[i0 + 1] * frac : 0;
              return rad * (curN === 0 ? 1 : Math.cos(curN * ct));
            };
            const pos = Math.min(1, r) * lutSteps;
            const i0 = Math.min(lutSteps - 1, Math.floor(pos));
            const frac = pos - i0;
            const radial = lut ? lut[i0] * (1 - frac) + lut[i0 + 1] * frac : 0;
            w = radial * (curN === 0 ? 1 : Math.cos(curN * theta));

            wx = (evalCirc(x + eps, y) - evalCirc(x - eps, y)) / (2 * eps);
            wy = (evalCirc(x, y + eps) - evalCirc(x, y - eps)) / (2 * eps);
          }

          // Finger damping tool locally suppresses standing wave amplitude
          let localAmp = Math.abs(w);
          let dampFactor = 1;
          if (ptr.active && curTool === 'damp') {
            const dx = x - ptr.x;
            const dy = y - ptr.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 0.075) {
              dampFactor = Math.min(1, d2 / 0.075);
              localAmp *= dampFactor;
            }
          }

          // Gradient descent on W^2 drives sand toward nodal lines W=0
          const gradScale = -2 * w * gradientStrength * dampFactor;
          let nvx = vx[i] * damping + wx * gradScale;
          let nvy = vy[i] * damping + wy * gradScale;

          // Acoustic stochastic vibration proportional to local wave amplitude
          if (localAmp > 0.012) {
            const jitter = localAmp * kickStrength;
            nvx += (Math.random() - 0.5) * jitter;
            nvy += (Math.random() - 0.5) * jitter;
          } else {
            // Very slight thermal micro-settle inside nodal valley
            nvx += (Math.random() - 0.5) * 0.0005;
            nvy += (Math.random() - 0.5) * 0.0005;
          }

          // Interactive cursor scatter air-puff
          if (ptr.active && curTool === 'scatter') {
            const dx = x - ptr.x;
            const dy = y - ptr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 0.048 && distSq > 1e-6) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / 0.22) * 0.035;
              nvx += (dx / dist) * force + (ptr.x - ptr.prevX) * 0.32;
              nvy += (dy / dist) * force + (ptr.y - ptr.prevY) * 0.32;
            }
          }

          x += nvx;
          y += nvy;

          // Plate boundary containment
          if (curShape === 'square') {
            if (x > 0.975) {
              x = 0.975;
              nvx *= -0.4;
            } else if (x < -0.975) {
              x = -0.975;
              nvx *= -0.4;
            }
            if (y > 0.975) {
              y = 0.975;
              nvy *= -0.4;
            } else if (y < -0.975) {
              y = -0.975;
              nvy *= -0.4;
            }
          } else {
            const r = Math.hypot(x, y);
            if (r > 0.972) {
              const s = 0.972 / r;
              x *= s;
              y *= s;
              nvx *= -0.35;
              nvy *= -0.35;
            }
          }

          px[i] = x;
          py[i] = y;
          vx[i] = nvx;
          vy[i] = nvy;
        }
      }

      ptr.prevX = ptr.x;
      ptr.prevY = ptr.y;

      // Render stage
      ctx.save();
      ctx.scale(dpr, dpr);

      const pad = 18;
      const plateSize = width - pad * 2;
      const halfPlate = plateSize * 0.5;
      const cx = width * 0.5;
      const cy = height * 0.5;

      // Clear outer frame cleanly
      ctx.fillStyle = '#06070A';
      ctx.fillRect(0, 0, width, height);

      // Clip to plate geometry
      ctx.save();
      ctx.beginPath();
      if (curShape === 'square') {
        ctx.roundRect(pad, pad, plateSize, plateSize, 4);
      } else {
        ctx.arc(cx, cy, halfPlate, 0, Math.PI * 2);
      }
      ctx.clip();

      // Anodized dark obsidian metal plate surface with subtle radial lighting
      const plateGrad = ctx.createRadialGradient(
        cx - plateSize * 0.12,
        cy - plateSize * 0.14,
        plateSize * 0.05,
        cx,
        cy,
        plateSize * 0.72
      );
      plateGrad.addColorStop(0, '#13161F');
      plateGrad.addColorStop(0.55, '#0C0E14');
      plateGrad.addColorStop(1, '#08090D');
      ctx.fillStyle = plateGrad;
      ctx.fillRect(pad, pad, plateSize, plateSize);

      // Optional Standing Wave Amplitude Field Overlay (Antinode Heatmap)
      if (fieldVisible && fieldCanvasRef.current) {
        renderFieldOverlay(curShape, curN, curM, curMix, lut);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(fieldCanvasRef.current, pad, pad, plateSize, plateSize);
      }

      // Subtle calibration grid lines on plate
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, pad);
      ctx.lineTo(cx, pad + plateSize);
      ctx.moveTo(pad, cy);
      ctx.lineTo(pad + plateSize, cy);
      ctx.stroke();

      // Batch-render 21,000 sand particles in 3 GPU path passes
      const { px, py, size, tier } = particles;

      // Tier 0: Fine ambient quartz dust
      ctx.fillStyle = `rgba(${r1}, ${g1}, ${b1}, 0.42)`;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (tier[i] !== 0) continue;
        const sx = cx + px[i] * halfPlate;
        const sy = cy + py[i] * halfPlate;
        const s = size[i] * 0.9;
        ctx.rect(sx, sy, s, s);
      }
      ctx.fill();

      // Tier 1: Primary mineral grains
      ctx.fillStyle = `rgba(${r1}, ${g1}, ${b1}, 0.78)`;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (tier[i] !== 1) continue;
        const sx = cx + px[i] * halfPlate;
        const sy = cy + py[i] * halfPlate;
        const s = size[i] * 1.08;
        ctx.rect(sx, sy, s, s);
      }
      ctx.fill();

      // Tier 2: Specular highlight quartz crystals
      ctx.fillStyle = `rgba(${r2}, ${g2}, ${b2}, 0.95)`;
      ctx.beginPath();
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (tier[i] !== 2) continue;
        const sx = cx + px[i] * halfPlate;
        const sy = cy + py[i] * halfPlate;
        const s = size[i] * 1.25;
        ctx.rect(sx, sy, s, s);
      }
      ctx.fill();

      // Central brass mounting bolt (where the acoustic transducer drives the plate)
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#181A20';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(229, 184, 105, 0.55)';
      ctx.stroke();

      // Interactive pointer reticle
      if (ptr.active) {
        const mx = cx + ptr.x * halfPlate;
        const my = cy + ptr.y * halfPlate;
        ctx.beginPath();
        ctx.arc(mx, my, curTool === 'damp' ? 28 : 22, 0, Math.PI * 2);
        ctx.strokeStyle =
          curTool === 'damp' ? 'rgba(110, 231, 183, 0.55)' : 'rgba(229, 184, 105, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore(); // end plate clip

      // Crisp metallic bevel border around plate
      ctx.beginPath();
      if (curShape === 'square') {
        ctx.roundRect(pad, pad, plateSize, plateSize, 4);
      } else {
        ctx.arc(cx, cy, halfPlate, 0, Math.PI * 2);
      }
      ctx.strokeStyle = 'rgba(229, 184, 105, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle degree/scale ticks outside plate rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      if (curShape === 'square') {
        for (let t = 0; t <= 8; t++) {
          const offset = pad + (plateSize * t) / 8;
          const len = t % 4 === 0 ? 5 : 2.5;
          ctx.beginPath();
          ctx.moveTo(offset, pad - 4);
          ctx.lineTo(offset, pad - 4 - len);
          ctx.moveTo(offset, pad + plateSize + 4);
          ctx.lineTo(offset, pad + plateSize + 4 + len);
          ctx.stroke();
        }
      } else {
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          const len = a % 6 === 0 ? 6 : 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (halfPlate + 4), cy + Math.sin(ang) * (halfPlate + 4));
          ctx.lineTo(
            cx + Math.cos(ang) * (halfPlate + 4 + len),
            cy + Math.sin(ang) * (halfPlate + 4 + len)
          );
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const updatePointer = (clientX: number, clientY: number, isDown?: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pad = 18;
    const halfPlate = (rect.width - pad * 2) * 0.5;
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const nx = Math.max(-1, Math.min(1, (clientX - cx) / halfPlate));
    const ny = Math.max(-1, Math.min(1, (clientY - cy) / halfPlate));

    if (isDown !== undefined) {
      pointerRef.current.active = isDown;
      pointerRef.current.prevX = nx;
      pointerRef.current.prevY = ny;
    }
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updatePointer(e.clientX, e.clientY, true);
        }}
        onPointerMove={(e) => {
          if (pointerRef.current.active) {
            updatePointer(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          pointerRef.current.active = false;
        }}
        onPointerCancel={() => {
          pointerRef.current.active = false;
        }}
        className="touch-none cursor-crosshair"
        aria-label="克拉尼声波共振粒子金属板交互画布"
      />
    </div>
  );
};
