import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../utils/audioEngine';

const FREEZE_DURATION_MS = 3000;
const SHATTER_DURATION_MS = 1700;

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
        length * 0.46,
        Math.max(2, Math.floor(segments * 0.5)),
        Math.min(0.92, thresholdBase + 0.14),
        list
      );
    }
  }

  list.push({
    pts,
    threshold: thresholdBase,
    width: 1.0 + Math.random() * 1.35,
  });
}

// Synthesizes a realistic glacier-teal ice slab surrounded by ragged white hoarfrost needles
function createRealIceTexture(width, height) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = Math.max(1, Math.floor(width));
  texCanvas.height = Math.max(1, Math.floor(height));
  const tctx = texCanvas.getContext('2d');
  if (!tctx) return texCanvas;

  // 1. Base glacier teal-blue translucent radial coat (misty frost rim -> rich arctic teal center)
  const baseGrad = tctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.12,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  baseGrad.addColorStop(0, 'rgba(62, 148, 174, 0.56)');
  baseGrad.addColorStop(0.5, 'rgba(54, 134, 162, 0.64)');
  baseGrad.addColorStop(0.82, 'rgba(130, 196, 214, 0.72)');
  baseGrad.addColorStop(1, 'rgba(232, 245, 250, 0.88)');
  tctx.fillStyle = baseGrad;
  tctx.fillRect(0, 0, width, height);

  // 2. Cloudy multi-octave mottled ice blotches (procedural cellular noise + gritty frost patina)
  const blotchSize = 140;
  const blotchCanvas = document.createElement('canvas');
  blotchCanvas.width = blotchSize;
  blotchCanvas.height = blotchSize;
  const bctx = blotchCanvas.getContext('2d');
  if (bctx) {
    const img = bctx.createImageData(blotchSize, blotchSize);
    const d = img.data;
    const coarse = new Float32Array(18 * 18);
    for (let i = 0; i < coarse.length; i++) coarse[i] = Math.random();

    for (let y = 0; y < blotchSize; y++) {
      const gy = (y / blotchSize) * 16;
      const y0 = Math.floor(gy);
      const ty = gy - y0;
      for (let x = 0; x < blotchSize; x++) {
        const gx = (x / blotchSize) * 16;
        const x0 = Math.floor(gx);
        const tx = gx - x0;

        const c00 = coarse[y0 * 18 + x0];
        const c10 = coarse[y0 * 18 + x0 + 1];
        const c01 = coarse[(y0 + 1) * 18 + x0];
        const c11 = coarse[(y0 + 1) * 18 + x0 + 1];
        const smooth =
          (c00 * (1 - tx) + c10 * tx) * (1 - ty) +
          (c01 * (1 - tx) + c11 * tx) * ty;

        const grit = Math.random() * 0.34;
        const val = smooth * 0.66 + grit;
        const idx = (y * blotchSize + x) * 4;

        if (val > 0.56) {
          d[idx] = 228;
          d[idx + 1] = 247;
          d[idx + 2] = 252;
          d[idx + 3] = Math.min(255, Math.floor((val - 0.5) * 320));
        } else {
          d[idx] = 22;
          d[idx + 1] = 86;
          d[idx + 2] = 110;
          d[idx + 3] = Math.min(255, Math.floor((0.56 - val) * 260));
        }
      }
    }
    bctx.putImageData(img, 0, 0);

    tctx.save();
    tctx.globalAlpha = 0.52;
    tctx.drawImage(blotchCanvas, 0, 0, width, height);
    tctx.globalAlpha = 0.28;
    const pattern = tctx.createPattern(blotchCanvas, 'repeat');
    if (pattern) {
      tctx.fillStyle = pattern;
      tctx.fillRect(0, 0, width, height);
    }
    tctx.restore();
  }

  // 3. Organic ice scratches & crisscrossed crystalline striations across the slab
  tctx.save();
  tctx.lineCap = 'round';
  const scratchCount = Math.min(950, Math.round((width * height) / 1700));
  tctx.strokeStyle = 'rgba(240, 250, 255, 0.14)';
  tctx.lineWidth = 0.8;
  tctx.beginPath();
  for (let i = 0; i < scratchCount; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    const len = 14 + Math.random() * 68;
    const ang = (Math.random() < 0.5 ? 0 : Math.PI * 0.5) + (Math.random() - 0.5) * 0.55;
    tctx.moveTo(sx, sy);
    tctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
  }
  tctx.stroke();

  tctx.strokeStyle = 'rgba(18, 72, 94, 0.14)';
  tctx.lineWidth = 1.0;
  tctx.beginPath();
  for (let i = 0; i < scratchCount * 0.45; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    const len = 18 + Math.random() * 55;
    const ang = Math.random() * Math.PI;
    tctx.moveTo(sx, sy);
    tctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
  }
  tctx.stroke();

  tctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  tctx.beginPath();
  for (let i = 0; i < 420; i++) {
    const fx = Math.random() * width;
    const fy = Math.random() * height;
    const fr = 0.6 + Math.random() * 1.9;
    tctx.moveTo(fx + fr, fy);
    tctx.arc(fx, fy, fr, 0, Math.PI * 2);
  }
  tctx.fill();
  tctx.restore();

  // 4. Dense jagged white hoarfrost needles jutting unevenly inward from all 4 borders
  const drawFrostNeedleEdge = (count, isHorizontal, sideSign) => {
    for (let i = 0; i < count; i++) {
      const posAlong = Math.random();
      const xStart = isHorizontal ? posAlong * width : sideSign > 0 ? -4 : width + 4;
      const yStart = isHorizontal ? (sideSign > 0 ? -4 : height + 4) : posAlong * height;

      const cornerBoost = 1 + Math.pow(Math.abs(posAlong - 0.5) * 2, 2) * 0.75;
      const reach =
        (isHorizontal ? height : width) *
        (0.055 + Math.random() * 0.115) *
        cornerBoost;

      const baseAng = isHorizontal
        ? sideSign > 0
          ? Math.PI * 0.5
          : -Math.PI * 0.5
        : sideSign > 0
          ? 0
          : Math.PI;

      const tilt = baseAng + (Math.random() - 0.5) * 0.34;
      const tipX = xStart + Math.cos(tilt) * reach;
      const tipY = yStart + Math.sin(tilt) * reach;
      const halfBase = 3 + Math.random() * 14;
      const perp = tilt + Math.PI * 0.5;

      const grad = tctx.createLinearGradient(xStart, yStart, tipX, tipY);
      const bright = Math.random() < 0.72;
      grad.addColorStop(0, bright ? 'rgba(255, 255, 255, 0.94)' : 'rgba(218, 240, 248, 0.85)');
      grad.addColorStop(0.55, bright ? 'rgba(244, 251, 255, 0.68)' : 'rgba(182, 224, 238, 0.45)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.moveTo(xStart + Math.cos(perp) * halfBase, yStart + Math.sin(perp) * halfBase);
      tctx.lineTo(tipX, tipY);
      tctx.lineTo(xStart - Math.cos(perp) * halfBase, yStart - Math.sin(perp) * halfBase);
      tctx.closePath();
      tctx.fill();
    }
  };

  const hCount = Math.max(140, Math.round(width / 4.2));
  const vCount = Math.max(120, Math.round(height / 4.2));
  drawFrostNeedleEdge(hCount, true, 1);
  drawFrostNeedleEdge(hCount, true, -1);
  drawFrostNeedleEdge(vCount, false, 1);
  drawFrostNeedleEdge(vCount, false, -1);

  // Soft outer border frost seal
  const edgeThickness = Math.max(24, Math.min(width, height) * 0.04);
  const topR = tctx.createLinearGradient(0, 0, 0, edgeThickness);
  topR.addColorStop(0, 'rgba(255,255,255,0.92)');
  topR.addColorStop(1, 'rgba(255,255,255,0)');
  tctx.fillStyle = topR;
  tctx.fillRect(0, 0, width, edgeThickness);

  const botR = tctx.createLinearGradient(0, height, 0, height - edgeThickness);
  botR.addColorStop(0, 'rgba(255,255,255,0.92)');
  botR.addColorStop(1, 'rgba(255,255,255,0)');
  tctx.fillStyle = botR;
  tctx.fillRect(0, height - edgeThickness, width, edgeThickness);

  const leftR = tctx.createLinearGradient(0, 0, edgeThickness, 0);
  leftR.addColorStop(0, 'rgba(255,255,255,0.92)');
  leftR.addColorStop(1, 'rgba(255,255,255,0)');
  tctx.fillStyle = leftR;
  tctx.fillRect(0, 0, edgeThickness, height);

  const rightR = tctx.createLinearGradient(width, 0, width - edgeThickness, 0);
  rightR.addColorStop(0, 'rgba(255,255,255,0.92)');
  rightR.addColorStop(1, 'rgba(255,255,255,0)');
  tctx.fillStyle = rightR;
  tctx.fillRect(width - edgeThickness, 0, edgeThickness, height);

  return texCanvas;
}

function buildIceFractureMesh(width, height) {
  const epicenters = [
    { x: width * (0.34 + Math.random() * 0.14), y: height * (0.38 + Math.random() * 0.14) },
    { x: width * (0.58 + Math.random() * 0.14), y: height * (0.5 + Math.random() * 0.16) },
  ];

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
      if (c > 0 && c < cols) px += (Math.random() - 0.5) * cellW * 0.68;
      if (r > 0 && r < rows) py += (Math.random() - 0.5) * cellH * 0.68;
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

      if (Math.min(d1, d2) < Math.min(width, height) * 0.26) {
        const center = {
          x: midX + (Math.random() - 0.5) * cellW * 0.24,
          y: midY + (Math.random() - 0.5) * cellH * 0.24,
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

    const pts = tri.map((p) => ({ dx: p.x - cx, dy: p.y - cy }));
    const minDx = Math.min(pts[0].dx, pts[1].dx, pts[2].dx);
    const maxDx = Math.max(pts[0].dx, pts[1].dx, pts[2].dx);
    const minDy = Math.min(pts[0].dy, pts[1].dy, pts[2].dy);
    const maxDy = Math.max(pts[0].dy, pts[1].dy, pts[2].dy);

    const maxW = Math.max(1, Math.floor(width));
    const maxH = Math.max(1, Math.floor(height));
    const sx = Math.max(0, Math.min(maxW - 1, Math.floor(cx + minDx) - 2));
    const sy = Math.max(0, Math.min(maxH - 1, Math.floor(cy + minDy) - 2));
    const ex = Math.min(maxW, Math.ceil(cx + maxDx) + 2);
    const ey = Math.min(maxH, Math.ceil(cy + maxDy) + 2);

    const d0 = Math.hypot(cx - epicenters[0].x, cy - epicenters[0].y);
    const d1 = Math.hypot(cx - epicenters[1].x, cy - epicenters[1].y);
    const ep = d0 < d1 ? epicenters[0] : epicenters[1];
    const dist = Math.max(25, Math.min(d0, d1));

    const outAngle = Math.atan2(cy - ep.y, cx - ep.x);
    const impulse = Math.max(1.5, 9.6 - dist / 95) * (0.65 + Math.random() * 0.75);

    return {
      cx,
      cy,
      pts,
      sx,
      sy,
      sw: Math.max(1, ex - sx),
      sh: Math.max(1, ey - sy),
      destX: sx - cx,
      destY: sy - cy,
      vx: Math.cos(outAngle) * impulse * 0.8 + (Math.random() - 0.5) * 2.4,
      vy: Math.sin(outAngle) * impulse * 0.55 - 1.2 + Math.random() * 2.2,
      rot: 0,
      vr: (Math.random() - 0.5) * 0.14,
      tumble: Math.random() * Math.PI * 2,
      tumbleSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.04 + Math.random() * 0.08),
      alpha: 0.96,
    };
  });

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

  return { shards, cracks, epicenters };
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
    let iceTexture = createRealIceTexture(width, height);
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
      iceTexture = createRealIceTexture(width, height);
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
        const freezeRatio = Math.min(1, elapsed / 440);
        const easedFrost = 1 - Math.pow(1 - freezeRatio, 3);

        const targetBlur = +(easedFrost * 8.5).toFixed(1);
        if (Math.abs(targetBlur - lastBlur) >= 0.3 && overlayRef.current) {
          lastBlur = targetBlur;
          const blurVal = `blur(${targetBlur}px) saturate(0.9)`;
          overlayRef.current.style.backdropFilter = blurVal;
          overlayRef.current.style.webkitBackdropFilter = blurVal;
        }

        if (elapsed >= 2050 && crackStage < 1) {
          crackStage = 1;
          audioEngine.playIceCrack(0.55);
        } else if (elapsed >= 2480 && crackStage < 2) {
          crackStage = 2;
          audioEngine.playIceCrack(0.8);
        } else if (elapsed >= 2800 && crackStage < 3) {
          crackStage = 3;
          audioEngine.playIceCrack(1.0);
        }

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

          // Frost powder & ice chips bursting along fracture seams
          dust = Array.from({ length: 150 }, () => {
            const ep = mesh.epicenters[Math.floor(Math.random() * mesh.epicenters.length)];
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.6 + Math.random() * 10.5;
            return {
              x: Math.random() < 0.58 ? ep.x + (Math.random() - 0.5) * 280 : Math.random() * width,
              y: Math.random() < 0.58 ? ep.y + (Math.random() - 0.5) * 220 : Math.random() * height * 0.85,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 1.4,
              r: 1 + Math.random() * 3.0,
              isTeal: Math.random() < 0.35,
              alpha: 0.8 + Math.random() * 0.2,
            };
          });
        } else {
          ctx.save();
          if (elapsed > 2740) {
            const amp = ((elapsed - 2740) / 260) * 2.2;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
          }

          // 1. Draw the pre-rendered textured glacier-teal & hoarfrost ice sheet
          ctx.save();
          ctx.globalAlpha = easedFrost;
          ctx.drawImage(iceTexture, 0, 0, width, height);
          ctx.restore();

          // 2. Physical deep-ice cracks fracturing right before breaking
          const crackProgress = elapsed < 1920 ? 0 : Math.min(1, (elapsed - 1920) / 1000);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let i = 0; i < mesh.cracks.length; i++) {
            const cr = mesh.cracks[i];
            if (crackProgress >= cr.threshold || cr.threshold === 0) {
              const localGrow = cr.threshold === 0
                ? 1
                : Math.min(1, (crackProgress - cr.threshold) * 3.5);
              const maxSeg = Math.max(1, Math.floor(localGrow * (cr.pts.length - 1)));

              ctx.beginPath();
              ctx.moveTo(cr.pts[0].x, cr.pts[0].y);
              for (let k = 1; k <= maxSeg; k++) {
                ctx.lineTo(cr.pts[k].x, cr.pts[k].y);
              }

              // Deep glacier fissure refraction shadow + bright white fracture rim
              ctx.strokeStyle = 'rgba(12, 54, 72, 0.72)';
              ctx.lineWidth = cr.width + 2.4;
              ctx.stroke();

              ctx.strokeStyle = 'rgba(248, 253, 255, 0.96)';
              ctx.lineWidth = cr.width;
              ctx.stroke();
            }
          }

          ctx.restore();
        }
      }

      if (currentPhase === 'shattering') {
        const shatterElapsed = now - shatterTime;

        let anyVisible = false;
        for (let i = 0; i < mesh.shards.length; i++) {
          const s = mesh.shards[i];
          s.cx += s.vx * dt;
          s.cy += s.vy * dt;
          s.vy += 0.46 * dt;
          s.vx *= Math.pow(0.992, dt);
          s.rot += s.vr * dt;
          s.tumble += s.tumbleSpeed * dt;

          if (s.cy > height * 0.78 || shatterElapsed > 1000) {
            s.alpha = Math.max(0, s.alpha - 0.024 * dt);
          }

          if (s.alpha <= 0.01 || s.cy > height + 260) continue;
          anyVisible = true;

          const tiltScale = 0.34 + Math.abs(Math.cos(s.tumble)) * 0.66;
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

          // Clip exact shard polygon and stamp its 1:1 glacier/hoarfrost texture crop
          ctx.save();
          ctx.clip();
          ctx.globalAlpha = s.alpha;
          ctx.drawImage(
            iceTexture,
            s.sx,
            s.sy,
            s.sw,
            s.sh,
            s.destX,
            s.destY,
            s.sw,
            s.sh
          );
          if (glint > 0.05) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(glint * 0.38).toFixed(3)})`;
            ctx.fillRect(s.destX, s.destY, s.sw, s.sh);
          }
          ctx.restore();

          // Physical slab thickness bevel
          ctx.strokeStyle = `rgba(20, 82, 104, ${(0.52 * s.alpha).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.stroke();

          ctx.strokeStyle = `rgba(245, 252, 255, ${((0.76 + glint * 0.24) * s.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.restore();
        }

        // Batch render falling ice powder & fractured frost specks
        for (let i = dust.length - 1; i >= 0; i--) {
          const p = dust[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 0.14 * dt;
          p.alpha -= 0.018 * dt;
          if (p.alpha <= 0.02 || p.y > height + 30) {
            dust.splice(i, 1);
          }
        }
        if (dust.length > 0) {
          anyVisible = true;
          ctx.fillStyle = 'rgba(248, 253, 255, 0.85)';
          ctx.beginPath();
          for (let i = 0; i < dust.length; i++) {
            const p = dust[i];
            if (!p.isTeal) {
              ctx.moveTo(p.x + p.r, p.y);
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            }
          }
          ctx.fill();

          ctx.fillStyle = 'rgba(130, 202, 222, 0.72)';
          ctx.beginPath();
          for (let i = 0; i < dust.length; i++) {
            const p = dust[i];
            if (p.isTeal) {
              ctx.moveTo(p.x + p.r, p.y);
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            }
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

      {phase === 'frozen' && showAudioHint && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/65 border border-sky-100/50 backdrop-blur-md text-[10px] font-mono tracking-wider uppercase text-sky-50 shadow-lg pointer-events-none animate-pulse">
          Ovoz uchun ekranni bosing // Muzlamoqda
        </div>
      )}
    </div>
  );
}
