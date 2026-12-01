import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../utils/audioEngine';

const FREEZE_DURATION_MS = 3000;
const SHATTER_DURATION_MS = 1650;

function generateCrackBranch(startX, startY, angle, length, segments, thresholdBase, list) {
  let x = startX;
  let y = startY;
  const pts = [{ x, y }];
  const stepLen = length / segments;
  let curAngle = angle;

  for (let i = 1; i <= segments; i++) {
    curAngle += (Math.random() - 0.5) * 0.52;
    x += Math.cos(curAngle) * stepLen;
    y += Math.sin(curAngle) * stepLen;
    pts.push({ x, y });

    if (segments >= 4 && i > 1 && i < segments && Math.random() < 0.38) {
      generateCrackBranch(
        x,
        y,
        curAngle + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55),
        length * 0.45,
        Math.max(2, Math.floor(segments * 0.5)),
        Math.min(0.92, thresholdBase + 0.14),
        list
      );
    }
  }

  list.push({
    pts,
    threshold: thresholdBase,
    width: 1.0 + Math.random() * 1.4,
  });
}

function generateFrostFern(x, y, angle, len, depth, list) {
  const ex = x + Math.cos(angle) * len;
  const ey = y + Math.sin(angle) * len;
  list.push({ x1: x, y1: y, x2: ex, y2: ey, depth, alpha: 0.14 + depth * 0.08 });

  if (depth <= 0 || len < 8) return;

  const branches = depth >= 2 ? 3 : 2;
  for (let b = 1; b <= branches; b++) {
    const t = b / (branches + 0.5);
    const bx = x + (ex - x) * t;
    const by = y + (ey - y) * t;
    const spread = 0.58 + Math.random() * 0.25;
    generateFrostFern(bx, by, angle + spread, len * 0.52, depth - 1, list);
    generateFrostFern(bx, by, angle - spread, len * 0.52, depth - 1, list);
  }
}

function buildIceFractureMesh(width, height) {
  const epicenters = [
    { x: width * (0.34 + Math.random() * 0.14), y: height * (0.38 + Math.random() * 0.14) },
    { x: width * (0.58 + Math.random() * 0.14), y: height * (0.52 + Math.random() * 0.14) },
  ];

  // Irregular jittered lattice for gap-free natural polygonal ice shards
  const cols = Math.max(7, Math.min(11, Math.round(width / 160)));
  const rows = Math.max(5, Math.min(8, Math.round(height / 145)));
  const cellW = width / cols;
  const cellH = height / rows;

  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts = [];
    for (let c = 0; c <= cols; c++) {
      let px = c * cellW;
      let py = r * cellH;
      if (c > 0 && c < cols) {
        px += (Math.random() - 0.5) * cellW * 0.68;
      }
      if (r > 0 && r < rows) {
        py += (Math.random() - 0.5) * cellH * 0.68;
      }
      rowPts.push({ x: px, y: py });
    }
    grid.push(rowPts);
  }

  const rawTriangles = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tl = grid[r][c];
      const tr = grid[r][c + 1];
      const br = grid[r + 1][c + 1];
      const bl = grid[r + 1][c];

      const midX = (tl.x + tr.x + br.x + bl.x) * 0.25;
      const midY = (tl.y + tr.y + br.y + bl.y) * 0.25;
      const d1 = Math.hypot(midX - epicenters[0].x, midY - epicenters[0].y);
      const d2 = Math.hypot(midX - epicenters[1].x, midY - epicenters[1].y);
      const nearImpact = Math.min(d1, d2) < Math.min(width, height) * 0.26;

      if (nearImpact) {
        // Finer radial splintering around impact zones
        const center = {
          x: midX + (Math.random() - 0.5) * cellW * 0.22,
          y: midY + (Math.random() - 0.5) * cellH * 0.22,
        };
        rawTriangles.push([tl, tr, center], [tr, br, center], [br, bl, center], [bl, tl, center]);
      } else if (Math.random() < 0.5) {
        rawTriangles.push([tl, tr, br], [tl, br, bl]);
      } else {
        rawTriangles.push([tl, tr, bl], [tr, br, bl]);
      }
    }
  }

  const shards = rawTriangles.map((tri) => {
    const cx = (tri[0].x + tri[1].x + tri[2].x) / 3;
    const cy = (tri[0].y + tri[1].y + tri[2].y) / 3;

    // Pick closest impact epicenter for realistic radial fracture impulse
    const d0 = Math.hypot(cx - epicenters[0].x, cy - epicenters[0].y);
    const d1 = Math.hypot(cx - epicenters[1].x, cy - epicenters[1].y);
    const ep = d0 < d1 ? epicenters[0] : epicenters[1];
    const dist = Math.max(25, Math.min(d0, d1));

    const outAngle = Math.atan2(cy - ep.y, cx - ep.x);
    const impulse = Math.max(1.5, 9.5 - dist / 95) * (0.65 + Math.random() * 0.75);

    return {
      cx,
      cy,
      pts: tri.map((p) => ({ dx: p.x - cx, dy: p.y - cy })),
      vx: Math.cos(outAngle) * impulse * 0.8 + (Math.random() - 0.5) * 2.4,
      vy: Math.sin(outAngle) * impulse * 0.55 - 1.2 + Math.random() * 2.2,
      rot: 0,
      vr: (Math.random() - 0.5) * 0.14,
      tumble: Math.random() * Math.PI * 2,
      tumbleSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.04 + Math.random() * 0.08),
      shade: Math.random(),
      alpha: 0.92,
    };
  });

  // Spiderweb internal ice stress cracks emerging right before breaking
  const cracks = [];
  epicenters.forEach((ep, epIdx) => {
    const rays = 8 + Math.floor(Math.random() * 4);
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const len = Math.min(width, height) * (0.28 + Math.random() * 0.44);
      generateCrackBranch(
        ep.x,
        ep.y,
        a,
        len,
        5 + Math.floor(Math.random() * 3),
        epIdx === 0 ? Math.random() * 0.35 : 0.25 + Math.random() * 0.4,
        cracks
      );
    }
  });

  // Feathery frost dendrite ferns creeping from edges & corners
  const frostFerns = [];
  const edgeSeeds = Math.max(14, Math.round((width + height) / 110));
  for (let i = 0; i < edgeSeeds; i++) {
    const edge = i % 4;
    let sx = 0;
    let sy = 0;
    let angle = 0;
    if (edge === 0) {
      sx = Math.random() * width;
      sy = 0;
      angle = Math.PI * 0.5 + (Math.random() - 0.5) * 0.6;
    } else if (edge === 1) {
      sx = Math.random() * width;
      sy = height;
      angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.6;
    } else if (edge === 2) {
      sx = 0;
      sy = Math.random() * height;
      angle = (Math.random() - 0.5) * 0.6;
    } else {
      sx = width;
      sy = Math.random() * height;
      angle = Math.PI + (Math.random() - 0.5) * 0.6;
    }
    const len = 55 + Math.random() * 95;
    generateFrostFern(sx, sy, angle, len, 2, frostFerns);
  }

  // Trapped micro air-bubbles and ice grains
  const bubbles = Array.from({ length: 120 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.7 + Math.random() * 2.1,
    alpha: 0.14 + Math.random() * 0.32,
  }));

  return { shards, cracks, frostFerns, bubbles, epicenters };
}

export default function IceFreezeIntro({ onShatterStart, onComplete }) {
  const overlayRef = useRef(null);
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState('frozen'); // 'frozen' -> 'shattering'
  const [showAudioHint, setShowAudioHint] = useState(false);

  const onShatterStartRef = useRef(onShatterStart);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onShatterStartRef.current = onShatterStart;
    onCompleteRef.current = onComplete;
  }, [onShatterStart, onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let mesh = buildIceFractureMesh(width, height);
    let dust = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mesh = buildIceFractureMesh(width, height);
    };

    resize();

    let currentPhase = 'frozen';
    let freezePlayed = false;
    let crackStage = 0;
    let lastBlur = -1;
    let shatterTime = 0;
    let prevTime = performance.now();
    const startTime = prevTime;

    // Attempt immediate audio unlock; show gentle tap hint only if browser blocks autoplay
    audioEngine.unlockAudio().then((ok) => {
      if (ok && currentPhase === 'frozen' && !freezePlayed) {
        freezePlayed = true;
        audioEngine.playIceFreeze();
        setShowAudioHint(false);
      } else if (!ok && currentPhase === 'frozen') {
        setShowAudioHint(true);
      }
    });

    const handleUserGesture = (e) => {
      audioEngine.unlockAudio().then((ok) => {
        if (ok) {
          setShowAudioHint(false);
          if (currentPhase === 'frozen') {
            audioEngine.playIceCrack(0.75);
          }
        }
      });

      // Add a localized crack burst where user clicked on the frozen ice
      if (currentPhase === 'frozen' && e && typeof e.clientX === 'number') {
        for (let k = 0; k < 4; k++) {
          generateCrackBranch(
            e.clientX,
            e.clientY,
            Math.random() * Math.PI * 2,
            60 + Math.random() * 85,
            4,
            0,
            mesh.cracks
          );
        }
      }
    };

    const handleKeyCapture = (e) => {
      if (currentPhase === 'frozen') {
        audioEngine.unlockAudio().then((ok) => {
          if (ok) setShowAudioHint(false);
        });
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^F\d{1,2}$/.test(e.key)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('keydown', handleKeyCapture, { capture: true });

    let animId = 0;

    const render = (now) => {
      const dt = Math.min(2.2, Math.max(0.25, (now - prevTime) / 16.667));
      prevTime = now;
      const elapsed = now - startTime;

      ctx.clearRect(0, 0, width, height);

      if (currentPhase === 'frozen') {
        const freezeRatio = Math.min(1, elapsed / 380);
        const easedFrost = 1 - Math.pow(1 - freezeRatio, 3);

        // Apply frosted backdrop blur directly without React re-renders
        const targetBlur = +(easedFrost * 7).toFixed(1);
        if (Math.abs(targetBlur - lastBlur) >= 0.3 && overlayRef.current) {
          lastBlur = targetBlur;
          const blurVal = `blur(${targetBlur}px) saturate(0.85)`;
          overlayRef.current.style.backdropFilter = blurVal;
          overlayRef.current.style.webkitBackdropFilter = blurVal;
        }

        // Pre-shatter stress crack sound cues during the final second of the freeze
        if (elapsed >= 2050 && crackStage < 1) {
          crackStage = 1;
          audioEngine.playIceCrack(0.55);
        } else if (elapsed >= 2480 && crackStage < 2) {
          crackStage = 2;
          audioEngine.playIceCrack(0.78);
        } else if (elapsed >= 2800 && crackStage < 3) {
          crackStage = 3;
          audioEngine.playIceCrack(1.0);
        }

        // Trigger full shatter right at 3.0 seconds
        if (elapsed >= FREEZE_DURATION_MS) {
          currentPhase = 'shattering';
          shatterTime = now;
          if (overlayRef.current) {
            overlayRef.current.style.backdropFilter = 'none';
            overlayRef.current.style.webkitBackdropFilter = 'none';
          }
          setPhase('shattering');
          setShowAudioHint(false);
          window.removeEventListener('keydown', handleKeyCapture, { capture: true });

          audioEngine.playIceShatter();
          if (onShatterStartRef.current) onShatterStartRef.current();

          // Spawn fine white/ice dust & crystalline mist particles
          dust = Array.from({ length: 140 }, () => {
            const ep = mesh.epicenters[Math.floor(Math.random() * mesh.epicenters.length)];
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 10;
            return {
              x: Math.random() < 0.55 ? ep.x + (Math.random() - 0.5) * 260 : Math.random() * width,
              y: Math.random() < 0.55 ? ep.y + (Math.random() - 0.5) * 220 : Math.random() * height * 0.85,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 1.5,
              r: 1 + Math.random() * 2.8,
              alpha: 0.75 + Math.random() * 0.25,
            };
          });
        } else {
          // Subtle tension micro-tremor right before breaking
          ctx.save();
          if (elapsed > 2740) {
            const amp = ((elapsed - 2740) / 260) * 2.2;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
          }

          // 1. Translucent icy frosted body coat
          const frostGrad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.5,
            Math.min(width, height) * 0.14,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.78
          );
          frostGrad.addColorStop(0, `rgba(218, 240, 255, ${0.14 * easedFrost})`);
          frostGrad.addColorStop(0.55, `rgba(195, 230, 252, ${0.28 * easedFrost})`);
          frostGrad.addColorStop(1, `rgba(235, 248, 255, ${0.56 * easedFrost})`);
          ctx.fillStyle = frostGrad;
          ctx.fillRect(-10, -10, width + 20, height + 20);

          // 2. Subtle natural fracture facet sheen across the ice sheet
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.09 * easedFrost})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (let i = 0; i < mesh.shards.length; i++) {
            const s = mesh.shards[i];
            ctx.moveTo(s.cx + s.pts[0].dx, s.cy + s.pts[0].dy);
            ctx.lineTo(s.cx + s.pts[1].dx, s.cy + s.pts[1].dy);
            ctx.lineTo(s.cx + s.pts[2].dx, s.cy + s.pts[2].dy);
          }
          ctx.stroke();

          // 3. Border frost ferns (dendrite crystals creeping inward)
          ctx.strokeStyle = `rgba(240, 249, 255, ${0.38 * easedFrost})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let i = 0; i < mesh.frostFerns.length; i++) {
            const f = mesh.frostFerns[i];
            const progress = Math.min(1, easedFrost * 1.15);
            ctx.moveTo(f.x1, f.y1);
            ctx.lineTo(f.x1 + (f.x2 - f.x1) * progress, f.y1 + (f.y2 - f.y1) * progress);
          }
          ctx.stroke();

          // 4. Frozen micro air bubbles & snow specs
          ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * easedFrost})`;
          ctx.beginPath();
          for (let i = 0; i < mesh.bubbles.length; i++) {
            const b = mesh.bubbles[i];
            ctx.moveTo(b.x + b.r, b.y);
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          }
          ctx.fill();

          // 5. Progressive jagged ice cracks appearing smoothly before 3.0s
          const crackProgress = elapsed < 1920 ? 0 : Math.min(1, (elapsed - 1920) / 1000);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 0; i < mesh.cracks.length; i++) {
            const cr = mesh.cracks[i];
            if (crackProgress >= cr.threshold || cr.threshold === 0) {
              const localGrow = cr.threshold === 0
                ? 1
                : Math.min(1, (crackProgress - cr.threshold) * 3.5);
              const ptsCount = cr.pts.length;
              const maxSeg = Math.max(1, Math.floor(localGrow * (ptsCount - 1)));

              ctx.beginPath();
              ctx.moveTo(cr.pts[0].x, cr.pts[0].y);
              for (let k = 1; k <= maxSeg; k++) {
                ctx.lineTo(cr.pts[k].x, cr.pts[k].y);
              }

              // Crisp cold blue refraction border first, then sharp bright white fracture core
              ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
              ctx.lineWidth = cr.width + 2.0;
              ctx.stroke();

              ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
              ctx.lineWidth = cr.width;
              ctx.stroke();
            }
          }

          ctx.restore();
        }
      }

      if (currentPhase === 'shattering') {
        const shatterElapsed = now - shatterTime;

        // Render tumbling ice shards
        let anyVisible = false;
        for (let i = 0; i < mesh.shards.length; i++) {
          const s = mesh.shards[i];
          s.cx += s.vx * dt;
          s.cy += s.vy * dt;
          s.vy += 0.46 * dt;
          s.vx *= Math.pow(0.992, dt);
          s.rot += s.vr * dt;
          s.tumble += s.tumbleSpeed * dt;

          if (s.cy > height * 0.78 || shatterElapsed > 980) {
            s.alpha = Math.max(0, s.alpha - 0.025 * dt);
          }

          if (s.alpha <= 0.01 || s.cy > height + 260) continue;
          anyVisible = true;

          const tiltScale = 0.32 + Math.abs(Math.cos(s.tumble)) * 0.68;
          const glint = Math.pow(Math.max(0, Math.sin(s.tumble * 2)), 3);

          ctx.save();
          ctx.translate(s.cx, s.cy);
          ctx.rotate(s.rot);
          ctx.scale(1, tiltScale);

          ctx.beginPath();
          ctx.moveTo(s.pts[0].dx, s.pts[0].dy);
          ctx.lineTo(s.pts[1].dx, s.pts[1].dy);
          ctx.lineTo(s.pts[2].dx, s.pts[2].dy);
          ctx.closePath();

          // Realistic natural ice slab translucent fill + angle glint
          const baseLight = 0.24 + s.shade * 0.22 + glint * 0.42;
          ctx.fillStyle = `rgba(218, 243, 255, ${(baseLight * s.alpha).toFixed(3)})`;
          ctx.fill();

          // Inner glacier-blue bevel tint first, then sharp white rim on top
          ctx.strokeStyle = `rgba(147, 213, 250, ${(0.38 * s.alpha).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${((0.72 + glint * 0.28) * s.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.restore();
        }

        // Render ice dust & fine frost spray
        if (dust.length > 0) {
          ctx.fillStyle = 'rgba(240, 249, 255, 0.85)';
          ctx.beginPath();
          for (let i = dust.length - 1; i >= 0; i--) {
            const p = dust[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 0.14 * dt;
            p.alpha -= 0.018 * dt;
            if (p.alpha <= 0.02 || p.y > height + 30) {
              dust.splice(i, 1);
              continue;
            }
            anyVisible = true;
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        if (!anyVisible || shatterElapsed >= SHATTER_DURATION_MS) {
          cancelAnimationFrame(animId);
          if (onCompleteRef.current) onCompleteRef.current();
          return;
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('keydown', handleKeyCapture, { capture: true });
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-[100] select-none transition-none ${
        phase === 'frozen' ? 'pointer-events-auto cursor-wait' : 'pointer-events-none'
      }`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Minimal unobtrusive audio unlock hint only if browser muted autoplay prior to click */}
      {phase === 'frozen' && showAudioHint && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/60 border border-sky-200/40 backdrop-blur-md text-[10px] font-mono tracking-wider uppercase text-sky-100/90 shadow-lg pointer-events-none animate-pulse">
          Ovoz uchun ekranni bosing // Muzlamoqda
        </div>
      )}
    </div>
  );
}
