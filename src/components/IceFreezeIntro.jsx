import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../utils/audioEngine';

const FREEZE_DURATION_MS = 3000;
const SHATTER_TOTAL_MS = 1850;

function clipPolygonByHalfPlane(poly, px, py, nx, ny) {
  if (poly.length === 0) return [];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a.x - px) * nx + (a.y - py) * ny;
    const db = (b.x - px) * nx + (b.y - py) * ny;
    if (da <= 0) {
      out.push(a);
      if (db > 0) {
        const t = da / (da - db);
        out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    } else if (db <= 0) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function signedArea2D(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    a += p1.x * p2.y - p2.x * p1.y;
  }
  return a;
}

function rotate3D(x, y, z, rx, ry, rz) {
  const crx = Math.cos(rx);
  const srx = Math.sin(rx);
  const y1 = y * crx - z * srx;
  const z1 = y * srx + z * crx;

  const cry = Math.cos(ry);
  const sry = Math.sin(ry);
  const x2 = x * cry + z1 * sry;
  const z2 = -x * sry + z1 * cry;

  const crz = Math.cos(rz);
  const srz = Math.sin(rz);
  const x3 = x2 * crz - y1 * srz;
  const y3 = x2 * srz + y1 * crz;

  return { x: x3, y: y3, z: z2 };
}

function faceNormal3D(p0, p1, p2) {
  const ux = p1.x - p0.x;
  const uy = p1.y - p0.y;
  const uz = p1.z - p0.z;
  const vx = p2.x - p0.x;
  const vy = p2.y - p0.y;
  const vz = p2.z - p0.z;
  // Cross product u x v (in screen+z coord system for clockwise winding from front: points outward)
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

// Synthesizes a realistic frosted glacier-teal ice wall texture with organic frost mottling & edge hoarfrost needles
function createRealIceTexture(width, height) {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const texCanvas = document.createElement('canvas');
  texCanvas.width = w;
  texCanvas.height = h;
  const tctx = texCanvas.getContext('2d');
  if (!tctx) return texCanvas;

  // 1. Deep frosted arctic glacier base (brighter icy aqua center -> deeper cold teal-slate perimeter)
  const baseGrad = tctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.08,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.75
  );
  baseGrad.addColorStop(0, 'rgba(134, 218, 228, 0.72)');
  baseGrad.addColorStop(0.32, 'rgba(72, 152, 170, 0.76)');
  baseGrad.addColorStop(0.72, 'rgba(42, 102, 118, 0.84)');
  baseGrad.addColorStop(1, 'rgba(26, 68, 82, 0.90)');
  tctx.fillStyle = baseGrad;
  tctx.fillRect(0, 0, w, h);

  // 2. Mottled granular ice noise & crystalline frost blotches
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
        const val = smooth * 0.65 + Math.random() * 0.35;
        const idx = (y * blotchSize + x) * 4;

        if (val > 0.55) {
          d[idx] = 222;
          d[idx + 1] = 249;
          d[idx + 2] = 252;
          d[idx + 3] = Math.min(255, Math.floor((val - 0.5) * 280));
        } else {
          d[idx] = 16;
          d[idx + 1] = 58;
          d[idx + 2] = 72;
          d[idx + 3] = Math.min(255, Math.floor((0.55 - val) * 240));
        }
      }
    }
    bctx.putImageData(img, 0, 0);

    tctx.save();
    tctx.globalAlpha = 0.44;
    tctx.drawImage(blotchCanvas, 0, 0, w, h);
    tctx.globalAlpha = 0.24;
    const pat = tctx.createPattern(blotchCanvas, 'repeat');
    if (pat) {
      tctx.fillStyle = pat;
      tctx.fillRect(0, 0, w, h);
    }
    tctx.restore();
  }

  // 3. Subtle crystalline ice striations & hairline imperfections on slab faces
  tctx.save();
  tctx.strokeStyle = 'rgba(232, 252, 255, 0.14)';
  tctx.lineWidth = 0.85;
  tctx.beginPath();
  const lines = Math.min(700, Math.round((w * h) / 2200));
  for (let i = 0; i < lines; i++) {
    const sx = Math.random() * w;
    const sy = Math.random() * h;
    const len = 14 + Math.random() * 58;
    const ang = Math.random() * Math.PI;
    tctx.moveTo(sx, sy);
    tctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
  }
  tctx.stroke();

  // Outer hoarfrost needle rim
  const drawFrostRim = (count, isHorizontal, sideSign) => {
    for (let i = 0; i < count; i++) {
      const pos = Math.random();
      const xS = isHorizontal ? pos * w : sideSign > 0 ? -4 : w + 4;
      const yS = isHorizontal ? (sideSign > 0 ? -4 : h + 4) : pos * h;
      const reach = (isHorizontal ? h : w) * (0.04 + Math.random() * 0.085);
      const baseA = isHorizontal ? (sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : sideSign > 0 ? 0 : Math.PI;
      const tilt = baseA + (Math.random() - 0.5) * 0.35;
      const tipX = xS + Math.cos(tilt) * reach;
      const tipY = yS + Math.sin(tilt) * reach;
      const hb = 2.5 + Math.random() * 11;
      const perp = tilt + Math.PI * 0.5;
      const grad = tctx.createLinearGradient(xS, yS, tipX, tipY);
      grad.addColorStop(0, 'rgba(235, 251, 255, 0.72)');
      grad.addColorStop(1, 'rgba(235, 251, 255, 0)');
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.moveTo(xS + Math.cos(perp) * hb, yS + Math.sin(perp) * hb);
      tctx.lineTo(tipX, tipY);
      tctx.lineTo(xS - Math.cos(perp) * hb, yS - Math.sin(perp) * hb);
      tctx.closePath();
      tctx.fill();
    }
  };
  drawFrostRim(Math.max(100, Math.round(w / 7)), true, 1);
  drawFrostRim(Math.max(100, Math.round(w / 7)), true, -1);
  drawFrostRim(Math.max(80, Math.round(h / 7)), false, 1);
  drawFrostRim(Math.max(80, Math.round(h / 7)), false, -1);
  tctx.restore();

  return texCanvas;
}

// Build radial Voronoi 3D ice blocks matching thick carved glacial wall aesthetics:
// smaller blocks near the center breach -> progressively larger thick slabs toward corners
function buildVoronoiIceWall(width, height) {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const cx0 = w * 0.5;
  const cy0 = h * 0.5;
  const maxR = Math.hypot(cx0, cy0);

  const aspect = w / h;
  const stretchX = aspect > 1.15 ? 1.16 : 1.0;
  const stretchY = aspect < 0.85 ? 1.16 : 1.0;

  const seeds = [{ x: cx0 + (Math.random() - 0.5) * 16, y: cy0 + (Math.random() - 0.5) * 16 }];
  const rings = [
    { rFrac: 0.048, count: 7 },
    { rFrac: 0.115, count: 13 },
    { rFrac: 0.20, count: 18 },
    { rFrac: 0.305, count: 22 },
    { rFrac: 0.44, count: 24 },
    { rFrac: 0.61, count: 24 },
    { rFrac: 0.84, count: 22 },
  ];

  for (const ring of rings) {
    const baseR = ring.rFrac * maxR;
    for (let k = 0; k < ring.count; k++) {
      const a = (k / ring.count) * Math.PI * 2 + (Math.random() - 0.5) * (Math.PI / ring.count) * 1.15;
      const r = baseR * (0.85 + Math.random() * 0.3);
      const sx = cx0 + Math.cos(a) * r * stretchX;
      const sy = cy0 + Math.sin(a) * r * stretchY;
      if (sx > -90 && sx < w + 90 && sy > -90 && sy < h + 90) {
        seeds.push({ x: sx, y: sy });
      }
    }
  }

  const blocks = [];

  for (let i = 0; i < seeds.length; i++) {
    const s = seeds[i];
    let poly = [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: 0, y: h },
    ];

    for (let j = 0; j < seeds.length; j++) {
      if (i === j) continue;
      const o = seeds[j];
      const mx = (s.x + o.x) * 0.5;
      const my = (s.y + o.y) * 0.5;
      poly = clipPolygonByHalfPlane(poly, mx, my, o.x - s.x, o.y - s.y);
      if (poly.length < 3) break;
    }

    if (poly.length < 3) continue;
    let a2 = signedArea2D(poly);
    if (Math.abs(a2) < 12) continue;
    if (a2 < 0) {
      poly.reverse();
    }

    let sumX = 0;
    let sumY = 0;
    for (let k = 0; k < poly.length; k++) {
      sumX += poly[k].x;
      sumY += poly[k].y;
    }
    const origX = sumX / poly.length;
    const origY = sumY / poly.length;

    const pts = poly.map((p) => ({ dx: p.x - origX, dy: p.y - origY }));
    let minDx = Infinity;
    let maxDx = -Infinity;
    let minDy = Infinity;
    let maxDy = -Infinity;
    for (let k = 0; k < pts.length; k++) {
      if (pts[k].dx < minDx) minDx = pts[k].dx;
      if (pts[k].dx > maxDx) maxDx = pts[k].dx;
      if (pts[k].dy < minDy) minDy = pts[k].dy;
      if (pts[k].dy > maxDy) maxDy = pts[k].dy;
    }

    const sx = Math.max(0, Math.min(w - 1, Math.floor(origX + minDx) - 2));
    const sy = Math.max(0, Math.min(h - 1, Math.floor(origY + minDy) - 2));
    const ex = Math.min(w, Math.ceil(origX + maxDx) + 2);
    const ey = Math.min(h, Math.ceil(origY + maxDy) + 2);

    const dxCenter = origX - cx0;
    const dyCenter = origY - cy0;
    const distCenter = Math.hypot(dxCenter, dyCenter);
    const distRatio = Math.min(1, distCenter / maxR);
    const outAngle = Math.atan2(dyCenter, dxCenter);

    // Inner ring chunks blow out immediately at 3.0s; outer ring cracks wide then blasts outward cleanly over ~0.38s
    const breakDelay = distRatio < 0.2 ? Math.random() * 35 : (distRatio - 0.16) * 440 + Math.random() * 55;
    const crackRevealThreshold = Math.max(0, distRatio * 0.85 - 0.1 + (Math.random() - 0.5) * 0.14);

    // 3D thick ice depth (24px center chunks -> 44px heavy outer ice blocks)
    const thickness = 24 + distRatio * 20;
    const halfD = thickness * 0.5;

    // Speed profile: center punches hard TOWARD camera + outward radially; outer slabs peel, tilt & blast out/down
    const radialSpeed = distRatio < 0.35
      ? 5.5 + Math.random() * 7.5
      : 3.4 + distRatio * 6.5 + Math.random() * 3.0;
    const forwardZSpeed = distRatio < 0.38
      ? -(7.5 + Math.random() * 9.5)
      : -(3.2 + Math.random() * 6.5);

    blocks.push({
      poly,
      pts,
      origX,
      origY,
      // 3D world coords centered on screen middle (front surface lies exactly on z=0 plane at rest!)
      worldX: origX - cx0,
      worldY: origY - cy0,
      worldZ: halfD,
      vx: Math.cos(outAngle) * radialSpeed + (Math.random() - 0.5) * 2.2,
      vy: Math.sin(outAngle) * radialSpeed + (Math.random() - 0.5) * 2.0,
      vz: forwardZSpeed,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: (Math.random() - 0.5) * 0.085,
      vry: (Math.random() - 0.5) * 0.085,
      vrz: (Math.random() - 0.5) * 0.065,
      halfD,
      sx,
      sy,
      sw: Math.max(1, ex - sx),
      sh: Math.max(1, ey - sy),
      destX: sx - origX,
      destY: sy - origY,
      distRatio,
      outAngle,
      breakDelay,
      crackRevealThreshold,
      broken: false,
      alpha: 1,
      lumBias: (Math.random() - 0.5) * 0.16,
      frontLocal: pts.map((p) => ({ x: p.dx, y: p.dy, z: -halfD })),
      backLocal: pts.map((p) => ({ x: p.dx * 0.93, y: p.dy * 0.93, z: halfD })),
    });
  }

  return blocks;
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
    let focalLength = Math.max(width, height) * 0.86;
    let iceTexture = createRealIceTexture(width, height);
    let blocks = buildVoronoiIceWall(width, height);
    let chips = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      focalLength = Math.max(width, height) * 0.86;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      iceTexture = createRealIceTexture(width, height);
      blocks = buildVoronoiIceWall(width, height);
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
            audioEngine.playIceCrack(0.85);
          }
        }
      });

      // Clicking reveals extra Voronoi cracks around click coordinates immediately
      if (currentPhase === 'frozen' && e && typeof e.clientX === 'number') {
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          const d = Math.hypot(b.origX - e.clientX, b.origY - e.clientY);
          if (d < 190) {
            b.crackRevealThreshold = 0;
          }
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

    // Light direction pointing slightly from center-front-top toward viewer/outward blocks
    const lightDir = { x: -0.35, y: -0.45, z: -0.82 };

    const draw3DBlock = (b, cxScreen, cyScreen, alphaOverride = null) => {
      const alpha = alphaOverride !== null ? alphaOverride : b.alpha;
      if (alpha <= 0.01 || b.worldZ < -focalLength * 0.72) return;

      const kCount = b.frontLocal.length;
      const T3 = [];
      const B3 = [];
      const Tp = [];
      const Bp = [];

      for (let k = 0; k < kCount; k++) {
        const tf = b.frontLocal[k];
        const tb = b.backLocal[k];
        const tr = rotate3D(tf.x, tf.y, tf.z, b.rx, b.ry, b.rz);
        const br = rotate3D(tb.x, tb.y, tb.z, b.rx, b.ry, b.rz);

        const twx = b.worldX + tr.x;
        const twy = b.worldY + tr.y;
        const twz = b.worldZ + tr.z;
        const bwx = b.worldX + br.x;
        const bwy = b.worldY + br.y;
        const bwz = b.worldZ + br.z;

        T3.push({ x: twx, y: twy, z: twz });
        B3.push({ x: bwx, y: bwy, z: bwz });

        const sT = focalLength / Math.max(25, focalLength + twz);
        const sB = focalLength / Math.max(25, focalLength + bwz);
        Tp.push({ x: cxScreen + twx * sT, y: cyScreen + twy * sT });
        Bp.push({ x: cxScreen + bwx * sB, y: cyScreen + bwy * sB });
      }

      // 1. Draw visible 3D extruded ice block side walls (backface-culled via clockwise projected area > 0)
      for (let k = 0; k < kCount; k++) {
        const next = (k + 1) % kCount;
        const quad2D = [Tp[k], Bp[k], Bp[next], Tp[next]];
        if (signedArea2D(quad2D) <= 0.5) continue;

        const norm = faceNormal3D(T3[k], B3[k], B3[next]);
        const dot = Math.max(0, norm.x * lightDir.x + norm.y * lightDir.y + norm.z * lightDir.z);

        // Luminous arctic aqua/mint side walls when catching breach light; deep glacier slate in shadow
        const breachGlow = Math.max(0, 1 - b.distRatio * 0.9);
        const lit = Math.min(1, dot * 0.85 + breachGlow * 0.38);

        const rCol = Math.round(22 + lit * 175);
        const gCol = Math.round(84 + lit * 162);
        const bCol = Math.round(104 + lit * 145);

        ctx.beginPath();
        ctx.moveTo(quad2D[0].x, quad2D[0].y);
        ctx.lineTo(quad2D[1].x, quad2D[1].y);
        ctx.lineTo(quad2D[2].x, quad2D[2].y);
        ctx.lineTo(quad2D[3].x, quad2D[3].y);
        ctx.closePath();

        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(0.88 * alpha).toFixed(3)})`;
        ctx.fill();

        // Crisp glowing aqua/white beveled corner edge between 3D ice walls
        ctx.strokeStyle = `rgba(195, 250, 255, ${((0.32 + lit * 0.52) * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      // 2. Draw Front Face (and Back Face if chunk tumbles > 90deg) using exact projected polygon clip + 3D affine texture
      const frontArea = signedArea2D(Tp);
      const revBack = [...Bp].reverse();
      const backArea = signedArea2D(revBack);

      const renderPlanarFace = (facePts, isBackFace) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(facePts[0].x, facePts[0].y);
        for (let k = 1; k < facePts.length; k++) {
          ctx.lineTo(facePts[k].x, facePts[k].y);
        }
        ctx.closePath();

        // Compute 3D affine basis mapping local (dx, dy) -> projected screen face
        const faceZ = isBackFace ? b.halfD : -b.halfD;
        const faceScale = isBackFace ? 0.93 : 1;
        const o3 = rotate3D(0, 0, faceZ, b.rx, b.ry, b.rz);
        const xAxis3 = rotate3D(faceScale, 0, faceZ, b.rx, b.ry, b.rz);
        const yAxis3 = rotate3D(0, faceScale, faceZ, b.rx, b.ry, b.rz);
        const sCtr = focalLength / Math.max(25, focalLength + b.worldZ + o3.z);

        const ox = cxScreen + (b.worldX + o3.x) * sCtr;
        const oy = cyScreen + (b.worldY + o3.y) * sCtr;
        const ax = (xAxis3.x - o3.x) * sCtr;
        const ay = (xAxis3.y - o3.y) * sCtr;
        const cxm = (yAxis3.x - o3.x) * sCtr;
        const cym = (yAxis3.y - o3.y) * sCtr;

        ctx.save();
        ctx.clip();
        ctx.globalAlpha = alpha;
        ctx.transform(ax, ay, cxm, cym, ox, oy);
        ctx.drawImage(iceTexture, b.sx, b.sy, b.sw, b.sh, b.destX, b.destY, b.sw, b.sh);

        // Specular aqua/white facet illumination proportional to face normal
        const fNorm = rotate3D(0, 0, isBackFace ? 1 : -1, b.rx, b.ry, b.rz);
        const spec = Math.max(0, fNorm.x * lightDir.x + fNorm.y * lightDir.y + fNorm.z * lightDir.z);
        const rimHighlight = Math.max(0, 0.14 + spec * 0.34 + b.lumBias - b.distRatio * 0.22);
        if (rimHighlight > 0.02) {
          ctx.fillStyle = `rgba(195, 248, 255, ${rimHighlight.toFixed(3)})`;
          ctx.fillRect(b.destX, b.destY, b.sw, b.sh);
        }
        ctx.restore();

        // Deep carved V-crevice outer shadow + glossy icy aqua chamfer bevel
        ctx.strokeStyle = `rgba(9, 34, 44, ${(0.78 * alpha).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.strokeStyle = `rgba(186, 246, 255, ${(0.64 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
      };

      if (frontArea > 0.5) {
        renderPlanarFace(Tp, false);
      } else if (backArea > 0.5) {
        renderPlanarFace(revBack, true);
      }
    };

    let animId = 0;

    const render = (now) => {
      const dt = Math.min(2.2, Math.max(0.25, (now - prevTime) / 16.667));
      prevTime = now;
      const elapsed = now - startTime;
      const cxScreen = width * 0.5;
      const cyScreen = height * 0.5;

      ctx.clearRect(0, 0, width, height);

      if (currentPhase === 'frozen') {
        const freezeRatio = Math.min(1, elapsed / 420);
        const easedFrost = 1 - Math.pow(1 - freezeRatio, 3);

        const targetBlur = +(easedFrost * 8.0).toFixed(1);
        if (Math.abs(targetBlur - lastBlur) >= 0.3 && overlayRef.current) {
          lastBlur = targetBlur;
          const blurVal = `blur(${targetBlur}px) saturate(0.95)`;
          overlayRef.current.style.backdropFilter = blurVal;
          overlayRef.current.style.webkitBackdropFilter = blurVal;
        }

        // Pre-shatter thick ice fracture sound cues
        if (elapsed >= 1650 && crackStage < 1) {
          crackStage = 1;
          audioEngine.playIceCrack(0.6);
        } else if (elapsed >= 2180 && crackStage < 2) {
          crackStage = 2;
          audioEngine.playIceCrack(0.85);
        } else if (elapsed >= 2660 && crackStage < 3) {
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

          // Small crisp aqua/white 3D ice splinters exploding out of the center portal
          chips = Array.from({ length: 120 }, () => {
            const ang = Math.random() * Math.PI * 2;
            const r = Math.random() * 140;
            const sp = 2.8 + Math.random() * 12;
            return {
              x: cxScreen + Math.cos(ang) * r,
              y: cyScreen + Math.sin(ang) * r,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              size: 2.0 + Math.random() * 4.5,
              rot: Math.random() * Math.PI * 2,
              vr: (Math.random() - 0.5) * 0.25,
              alpha: 0.9,
              isBright: Math.random() < 0.65,
            };
          });
        } else {
          ctx.save();
          if (elapsed > 2650) {
            const amp = ((elapsed - 2650) / 350) * 2.5;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
          }

          // 1. Intact frozen glacier-teal Voronoi ice sheet
          ctx.save();
          ctx.globalAlpha = easedFrost;
          ctx.drawImage(iceTexture, 0, 0, width, height);
          ctx.restore();

          // 2. Deep 3D carved Voronoi crevices & sunlit bevel edges emerging from center outward (1.5s -> 3.0s)
          const crackProgress = elapsed < 1480 ? 0 : Math.min(1, (elapsed - 1480) / 1450);

          if (crackProgress > 0) {
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            for (let i = 0; i < blocks.length; i++) {
              const b = blocks[i];
              if (crackProgress < b.crackRevealThreshold) continue;

              const localGrow = Math.min(1, (crackProgress - b.crackRevealThreshold) * 2.6);
              const poly = b.poly;

              // Subtle pressure shift on cracked blocks near 3.0s so seams physically open into 3D crevices
              const squeeze = Math.max(0.955, 1 - localGrow * 0.025);

              ctx.beginPath();
              for (let k = 0; k < poly.length; k++) {
                const px = b.origX + (poly[k].x - b.origX) * squeeze;
                const py = b.origY + (poly[k].y - b.origY) * squeeze;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();

              // Deep 3D V-groove crevice shadow between interlocking thick blocks
              ctx.strokeStyle = `rgba(9, 34, 44, ${(0.88 * localGrow).toFixed(2)})`;
              ctx.lineWidth = 2.2 + localGrow * 3.0;
              ctx.stroke();

              // Crisp bright icy aqua-white chamfered edge rim catching light
              ctx.strokeStyle = `rgba(174, 244, 252, ${(0.72 * localGrow).toFixed(2)})`;
              ctx.lineWidth = 1.1;
              ctx.stroke();
            }

            // Soft backlit frosty light peeking from central tension aperture just before 3.0s
            if (crackProgress > 0.55) {
              const glowAlpha = (crackProgress - 0.55) * 0.42;
              const portalGrad = ctx.createRadialGradient(
                cxScreen,
                cyScreen,
                4,
                cxScreen,
                cyScreen,
                Math.min(width, height) * 0.25
              );
              portalGrad.addColorStop(0, `rgba(218, 253, 255, ${glowAlpha.toFixed(3)})`);
              portalGrad.addColorStop(1, 'rgba(218, 253, 255, 0)');
              ctx.fillStyle = portalGrad;
              ctx.fillRect(0, 0, width, height);
            }
          }

          ctx.restore();
        }
      }

      if (currentPhase === 'shattering') {
        const shatterElapsed = now - shatterTime;

        // Flash bright frosty radial burst in the very first 140ms as center punches open
        if (shatterElapsed < 180) {
          const burstAlpha = (1 - shatterElapsed / 180) * 0.45;
          const bGrad = ctx.createRadialGradient(
            cxScreen,
            cyScreen,
            0,
            cxScreen,
            cyScreen,
            Math.min(width, height) * 0.42
          );
          bGrad.addColorStop(0, `rgba(235, 254, 255, ${burstAlpha.toFixed(3)})`);
          bGrad.addColorStop(1, 'rgba(130, 230, 242, 0)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // Update all Voronoi ice blocks (unbroken outer wall stays locked until radial breach wave reaches it!)
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];

          if (!b.broken) {
            if (shatterElapsed >= b.breakDelay) {
              b.broken = true;
            } else {
              // Outer wall blocks tilt slightly & heave open right before their ring detaches
              const preFrac = Math.max(0, (shatterElapsed - (b.breakDelay - 140)) / 140);
              if (preFrac > 0) {
                b.rx = Math.sin(b.outAngle) * preFrac * 0.22;
                b.ry = -Math.cos(b.outAngle) * preFrac * 0.22;
                b.worldZ = b.halfD - preFrac * 8;
              }
            }
          }

          if (b.broken) {
            b.worldX += b.vx * dt;
            b.worldY += b.vy * dt;
            b.worldZ += b.vz * dt;
            b.vy += 0.22 * dt; // Subtle gravity pull while blasting radially/forward
            b.vx *= Math.pow(0.996, dt);
            b.rx += b.vrx * dt;
            b.ry += b.vry * dt;
            b.rz += b.vrz * dt;

            // Fade smoothly before flying past the camera plane or late in shatter
            if (b.worldZ < -focalLength * 0.48 || shatterElapsed > 1250) {
              b.alpha = Math.max(0, b.alpha - 0.032 * dt);
            }
          }
        }

        // Sort blocks back-to-front by worldZ so foreground 3D chunks flying toward viewer render cleanly over outer wall
        const renderOrder = [...blocks].sort((a, b) => b.worldZ - a.worldZ);

        let anyVisible = false;
        for (let i = 0; i < renderOrder.length; i++) {
          const b = renderOrder[i];
          if (b.alpha <= 0.01 || b.worldZ < -focalLength * 0.72) continue;

          // Skip blocks already projected way outside screen bounds
          const scale = focalLength / Math.max(25, focalLength + b.worldZ);
          const estX = cxScreen + b.worldX * scale;
          const estY = cyScreen + b.worldY * scale;
          const margin = 380 * scale;
          if (estX < -margin || estX > width + margin || estY < -margin || estY > height + margin) {
            continue;
          }

          anyVisible = true;
          draw3DBlock(b, cxScreen, cyScreen);
        }

        // Render flying sharp 3D ice splinters blasting out of center aperture
        for (let i = chips.length - 1; i >= 0; i--) {
          const c = chips[i];
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 0.24 * dt;
          c.rot += c.vr * dt;
          c.alpha -= 0.015 * dt;
          if (c.alpha <= 0.02 || c.x < -40 || c.x > width + 40 || c.y > height + 40) {
            chips.splice(i, 1);
            continue;
          }
          anyVisible = true;
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.isBright
            ? `rgba(218, 253, 255, ${c.alpha.toFixed(2)})`
            : `rgba(88, 206, 222, ${c.alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(-c.size, -c.size * 0.5);
          ctx.lineTo(c.size, -c.size * 0.2);
          ctx.lineTo(c.size * 0.4, c.size);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        if (!anyVisible || shatterElapsed >= SHATTER_TOTAL_MS) {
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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/65 border border-cyan-100/50 backdrop-blur-md text-[10px] font-mono tracking-wider uppercase text-cyan-50 shadow-lg pointer-events-none animate-pulse">
          Ovoz uchun ekranni bosing // Muzlamoqda
        </div>
      )}
    </div>
  );
}
