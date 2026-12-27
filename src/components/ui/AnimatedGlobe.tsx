import React, { useEffect, useRef } from 'react';

/**
 * Lightweight, Retina-crisp 3D dotted globe with subtle great-circle flight arcs
 * inspired by Stripe's editorial globe aesthetics — zero WebGL overhead.
 */

const HUBS: Array<[number, number]> = [
  [40.71, -74.0], // New York
  [51.5, -0.12], // London
  [48.85, 2.35], // Paris
  [35.67, 139.65], // Tokyo
  [1.35, 103.82], // Singapore
  [25.2, 55.27], // Dubai
  [-33.86, 151.2], // Sydney
  [37.77, -122.41], // San Francisco
  [-22.9, -43.17], // Rio
  [28.61, 77.21], // Delhi
  [-33.92, 18.42], // Cape Town
  [30.04, 31.23], // Cairo
  [59.33, 18.06], // Stockholm
  [41.9, 12.49], // Rome
];

const ARCS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 5],
  [5, 9],
  [9, 4],
  [4, 3],
  [3, 7],
  [7, 0],
  [0, 8],
  [1, 12],
  [2, 13],
  [13, 11],
  [11, 10],
  [4, 6],
];

function latLonToVec(latDeg: number, lonDeg: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [
    Math.cos(lat) * Math.sin(lon),
    -Math.sin(lat),
    Math.cos(lat) * Math.cos(lon),
  ];
}

function rotateY(
  x: number,
  y: number,
  z: number,
  angle: number
): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c + z * s, y, -x * s + z * c];
}

function rotateX(
  x: number,
  y: number,
  z: number,
  angle: number
): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x, y * c - z * s, y * s + z * c];
}

interface AnimatedGlobeProps {
  className?: string;
}

export const AnimatedGlobe: React.FC<AnimatedGlobeProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Generate evenly distributed Fibonacci sphere lattice points
    const dotCount = 620;
    const dots: Array<[number, number, number]> = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < dotCount; i++) {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      dots.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }

    const hubVecs = HUBS.map(([lat, lon]) => latLonToVec(lat, lon));

    let width = 0;
    let height = 0;
    let rafId = 0;
    let rotation = 0.6;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      if (!prefersReduced) rotation += dt * 0.095;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.43;
      const tilt = 0.28;

      // Soft outer atmosphere glow
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius * 1.18);
      halo.addColorStop(0, 'rgba(108, 140, 255, 0.12)');
      halo.addColorStop(0.55, 'rgba(67, 217, 197, 0.045)');
      halo.addColorStop(1, 'rgba(8, 13, 25, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rim circle
      ctx.strokeStyle = 'rgba(108, 140, 255, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Draw latitude/longitude faint wireframe rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      ctx.lineWidth = 0.75;
      for (const latDeg of [-40, 0, 40]) {
        ctx.beginPath();
        let started = false;
        for (let lonDeg = 0; lonDeg <= 360; lonDeg += 6) {
          const [vx, vy, vz] = latLonToVec(latDeg, lonDeg);
          const [rx, ry, rz] = rotateX(...rotateY(vx, vy, vz, rotation), tilt);
          if (rz > 0) {
            const px = cx + rx * radius;
            const py = cy + ry * radius;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Draw sphere dots
      for (let i = 0; i < dots.length; i++) {
        const [dx, dy, dz] = dots[i];
        const [rx, ry, rz] = rotateX(...rotateY(dx, dy, dz, rotation), tilt);
        if (rz < -0.15) continue;
        const depth = (rz + 1) / 2;
        const px = cx + rx * radius;
        const py = cy + ry * radius;
        const alpha = 0.06 + Math.pow(depth, 2.2) * 0.32;
        const size = 0.7 + depth * 1.15;
        ctx.fillStyle =
          i % 13 === 0
            ? `rgba(67, 217, 197, ${alpha * 1.15})`
            : `rgba(148, 163, 184, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw great-circle arcs
      const t = now * 0.00045;
      for (let i = 0; i < ARCS.length; i++) {
        const [aIdx, bIdx] = ARCS[i];
        const a = hubVecs[aIdx];
        const b = hubVecs[bIdx];
        const segments = 32;
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, 'rgba(108, 140, 255, 0.35)');
        grad.addColorStop(1, 'rgba(67, 217, 197, 0.35)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.05;

        ctx.beginPath();
        let started = false;
        let pulsePos: [number, number] | null = null;
        const pulseStep = Math.floor(((t + i * 0.23) % 1) * segments);

        for (let s = 0; s <= segments; s++) {
          const f = s / segments;
          // Linear interpolation normalized + altitude lift
          const ix = a[0] * (1 - f) + b[0] * f;
          const iy = a[1] * (1 - f) + b[1] * f;
          const iz = a[2] * (1 - f) + b[2] * f;
          const len = Math.sqrt(ix * ix + iy * iy + iz * iz) || 1;
          const lift = 1 + Math.sin(f * Math.PI) * 0.16;
          const [rx, ry, rz] = rotateX(
            ...rotateY((ix / len) * lift, (iy / len) * lift, (iz / len) * lift, rotation),
            tilt
          );
          if (rz > -0.05) {
            const px = cx + rx * radius;
            const py = cy + ry * radius;
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
            if (s === pulseStep && !prefersReduced) {
              pulsePos = [px, py];
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();

        if (pulsePos) {
          ctx.fillStyle = 'rgba(67, 217, 197, 0.9)';
          ctx.beginPath();
          ctx.arc(pulsePos[0], pulsePos[1], 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw hub beacons
      for (const [vx, vy, vz] of hubVecs) {
        const [rx, ry, rz] = rotateX(...rotateY(vx, vy, vz, rotation), tilt);
        if (rz < 0) continue;
        const px = cx + rx * radius;
        const py = cy + ry * radius;
        const alpha = 0.35 + rz * 0.65;

        ctx.fillStyle = `rgba(108, 140, 255, ${alpha * 0.25})`;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
};
