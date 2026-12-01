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
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

// Draws an angled translucent white internal cleavage sheet dipping deep into glacier-blue ice
function drawCleavageVeil(ctx, pts, slopeNx, slopeNy, slopeDepth, lineWidth, opacity = 1, maxSeg = null) {
  const limit = maxSeg !== null ? Math.min(pts.length - 1, maxSeg) : pts.length - 1;
  if (limit < 1) return;

  const activePts = pts.slice(0, limit + 1);
  const farPts = [];
  for (let i = limit; i >= 0; i--) {
    const endTaper = i === 0 || i === pts.length - 1 ? 0.35 : 1;
    const d = slopeDepth * endTaper;
    farPts.push({
      x: activePts[i].x + slopeNx * d,
      y: activePts[i].y + slopeNy * d,
    });
  }

  const mid = activePts[Math.floor(activePts.length * 0.5)];
  const grad = ctx.createLinearGradient(
    mid.x,
    mid.y,
    mid.x + slopeNx * slopeDepth,
    mid.y + slopeNy * slopeDepth
  );
  grad.addColorStop(0, `rgba(242, 251, 255, ${(0.58 * opacity).toFixed(3)})`);
  grad.addColorStop(0.24, `rgba(175, 228, 252, ${(0.34 * opacity).toFixed(3)})`);
  grad.addColorStop(0.68, `rgba(82, 178, 228, ${(0.11 * opacity).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(40, 140, 200, 0)');

  // 1. Sloping frosted cleavage veil fading deep into the sapphire ice
  ctx.beginPath();
  ctx.moveTo(activePts[0].x, activePts[0].y);
  for (let i = 1; i < activePts.length; i++) ctx.lineTo(activePts[i].x, activePts[i].y);
  for (let i = 0; i < farPts.length; i++) ctx.lineTo(farPts[i].x, farPts[i].y);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // 2. Internal crystalline rib streaks along the depth plane
  ctx.strokeStyle = `rgba(232, 248, 255, ${(0.18 * opacity).toFixed(3)})`;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let i = 0; i < activePts.length; i++) {
    const ribLen = slopeDepth * (0.45 + ((i * 37) % 10) * 0.045);
    ctx.moveTo(activePts[i].x, activePts[i].y);
    ctx.lineTo(activePts[i].x + slopeNx * ribLen, activePts[i].y + slopeNy * ribLen);
  }
  ctx.stroke();

  // 3. Bright frosty refraction glow + sharp surface white crack edge
  ctx.beginPath();
  ctx.moveTo(activePts[0].x, activePts[0].y);
  for (let i = 1; i < activePts.length; i++) ctx.lineTo(activePts[i].x, activePts[i].y);

  ctx.strokeStyle = `rgba(175, 234, 255, ${(0.34 * opacity).toFixed(3)})`;
  ctx.lineWidth = lineWidth + 3.2;
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.93 * opacity).toFixed(3)})`;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

// Synthesizes rich deep sapphire/cobalt glacier ice with intersecting cleavage planes & frosty wisps
function createRealIceTexture(width, height) {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const texCanvas = document.createElement('canvas');
  texCanvas.width = w;
  texCanvas.height = h;
  const tctx = texCanvas.getContext('2d');
  if (!tctx) return texCanvas;

  // 1. Deep cobalt-sapphire glacial base transitioning into luminous frosted top/border ice pockets
  const baseGrad = tctx.createLinearGradient(0, 0, w * 0.25, h);
  baseGrad.addColorStop(0, 'rgba(38, 134, 188, 0.78)');
  baseGrad.addColorStop(0.35, 'rgba(18, 96, 148, 0.80)');
  baseGrad.addColorStop(0.75, 'rgba(10, 66, 110, 0.84)');
  baseGrad.addColorStop(1, 'rgba(16, 86, 136, 0.84)');
  tctx.fillStyle = baseGrad;
  tctx.fillRect(0, 0, w, h);

  // 2. Cloudy multi-scale internal glacial depth blotches & cloudy frosted mist pockets
  const blotchSize = 150;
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
        const val = smooth * 0.72 + Math.random() * 0.28;
        const idx = (y * blotchSize + x) * 4;

        if (val > 0.56) {
          d[idx] = 212;
          d[idx + 1] = 242;
          d[idx + 2] = 255;
          d[idx + 3] = Math.min(255, Math.floor((val - 0.52) * 310));
        } else {
          d[idx] = 4;
          d[idx + 1] = 38;
          d[idx + 2] = 74;
          d[idx + 3] = Math.min(255, Math.floor((0.56 - val) * 290));
        }
      }
    }
    bctx.putImageData(img, 0, 0);

    tctx.save();
    tctx.globalAlpha = 0.58;
    tctx.drawImage(blotchCanvas, 0, 0, w, h);
    tctx.globalAlpha = 0.24;
    const pat = tctx.createPattern(blotchCanvas, 'repeat');
    if (pat) {
      tctx.fillStyle = pat;
      tctx.fillRect(0, 0, w, h);
    }
    tctx.restore();
  }

  // Soft sunlit milky-white cloudy ice pockets (stronger near top/upper-corners like reference ice photo)
  for (let i = 0; i < 6; i++) {
    const px = (0.1 + Math.random() * 0.8) * w;
    const py = (0.05 + Math.random() * 0.45) * h;
    const pr = Math.min(w, h) * (0.18 + Math.random() * 0.22);
    const mist = tctx.createRadialGradient(px, py, 0, px, py, pr);
    mist.addColorStop(0, 'rgba(220, 245, 255, 0.34)');
    mist.addColorStop(0.55, 'rgba(135, 210, 245, 0.14)');
    mist.addColorStop(1, 'rgba(135, 210, 245, 0)');
    tctx.fillStyle = mist;
    tctx.fillRect(0, 0, w, h);
  }

  // 3. Intersecting internal glacial cleavage veils (slanted translucent white sheets inside deep blue ice!)
  tctx.save();
  tctx.lineCap = 'round';
  tctx.lineJoin = 'round';

  const veilCount = 16;
  for (let v = 0; v < veilCount; v++) {
    const sx = Math.random() * w;
    const sy = Math.random() * h;
    const baseAngle = (Math.random() < 0.5 ? 0.55 : -0.68) + (Math.random() - 0.5) * 0.7;
    const totalLen = Math.max(w, h) * (0.28 + Math.random() * 0.42);
    const segs = 4 + Math.floor(Math.random() * 4);
    const step = totalLen / segs;

    const pts = [{ x: sx, y: sy }];
    let cx = sx;
    let cy = sy;
    let a = baseAngle;
    for (let s = 0; s < segs; s++) {
      a += (Math.random() - 0.5) * 0.28;
      cx += Math.cos(a) * step;
      cy += Math.sin(a) * step;
      pts.push({ x: cx, y: cy });
    }

    const side = Math.random() < 0.5 ? 1 : -1;
    const slopeAngle = baseAngle + side * (Math.PI * 0.48);
    const depth = 24 + Math.random() * 46;
    drawCleavageVeil(
      tctx,
      pts,
      Math.cos(slopeAngle),
      Math.sin(slopeAngle),
      depth,
      1.1 + Math.random() * 1.1,
      0.55 + Math.random() * 0.35
    );
  }

  // 4. Crisp angular intersecting sub-surface hairline crystal stress fractures across deep blue ice
  const hairlineCount = 42;
  tctx.strokeStyle = 'rgba(225, 246, 255, 0.52)';
  tctx.lineWidth = 0.95;
  tctx.beginPath();
  for (let i = 0; i < hairlineCount; i++) {
    let hx = Math.random() * w;
    let hy = Math.random() * h;
    let ha = Math.random() * Math.PI * 2;
    tctx.moveTo(hx, hy);
    const hops = 2 + Math.floor(Math.random() * 3);
    for (let s = 0; s < hops; s++) {
      ha += (Math.random() - 0.5) * 0.85;
      const len = 32 + Math.random() * 95;
      hx += Math.cos(ha) * len;
      hy += Math.sin(ha) * len;
      tctx.lineTo(hx, hy);
    }
  }
  tctx.stroke();

  // Tiny trapped ice air bubbles & frost crystal grains
  tctx.fillStyle = 'rgba(240, 251, 255, 0.42)';
  tctx.beginPath();
  for (let i = 0; i < 320; i++) {
    const fx = Math.random() * w;
    const fy = Math.random() * h;
    const fr = 0.5 + Math.random() * 1.5;
    tctx.moveTo(fx + fr, fy);
    tctx.arc(fx, fy, fr, 0, Math.PI * 2);
  }
  tctx.fill();

  // Subtle jagged white hoarfrost rim along screen perimeter
  const drawFrostRim = (count, isHorizontal, sideSign) => {
    for (let i = 0; i < count; i++) {
      const pos = Math.random();
      const xS = isHorizontal ? pos * w : sideSign > 0 ? -4 : w + 4;
      const yS = isHorizontal ? (sideSign > 0 ? -4 : h + 4) : pos * h;
      const reach = (isHorizontal ? h : w) * (0.035 + Math.random() * 0.08);
      const baseA = isHorizontal ? (sideSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5) : sideSign > 0 ? 0 : Math.PI;
      const tilt = baseA + (Math.random() - 0.5) * 0.35;
      const tipX = xS + Math.cos(tilt) * reach;
      const tipY = yS + Math.sin(tilt) * reach;
      const hb = 2.5 + Math.random() * 11;
      const perp = tilt + Math.PI * 0.5;
      const grad = tctx.createLinearGradient(xS, yS, tipX, tipY);
      grad.addColorStop(0, 'rgba(240, 251, 255, 0.78)');
      grad.addColorStop(1, 'rgba(240, 251, 255, 0)');
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.moveTo(xS + Math.cos(perp) * hb, yS + Math.sin(perp) * hb);
      tctx.lineTo(tipX, tipY);
      tctx.lineTo(xS - Math.cos(perp) * hb, yS - Math.sin(perp) * hb);
      tctx.closePath();
      tctx.fill();
    }
  };
  drawFrostRim(Math.max(100, Math.round(w / 6.5)), true, 1);
  drawFrostRim(Math.max(100, Math.round(w / 6.5)), true, -1);
  drawFrostRim(Math.max(80, Math.round(h / 6.5)), false, 1);
  drawFrostRim(Math.max(80, Math.round(h / 6.5)), false, -1);

  tctx.restore();
  return texCanvas;
}

// Generate live spreading cleavage cracks right before shattering
function buildLiveCleavageCracks(width, height) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const liveCracks = [];

  const origins = [
    { x: cx + (Math.random() - 0.5) * 80, y: cy + (Math.random() - 0.5) * 60, delay: 0 },
    { x: cx * 0.65, y: cy * 1.15, delay: 0.18 },
    { x: cx * 1.35, y: cy * 0.85, delay: 0.25 },
  ];

  origins.forEach((orig) => {
    const rays = 6 + Math.floor(Math.random() * 3);
    for (let k = 0; k < rays; k++) {
      const baseAngle = (k / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const len = Math.max(width, height) * (0.26 + Math.random() * 0.38);
      const segs = 4 + Math.floor(Math.random() * 3);
      const step = len / segs;

      const pts = [{ x: orig.x, y: orig.y }];
      let x = orig.x;
      let y = orig.y;
      let a = baseAngle;
      for (let s = 0; s < segs; s++) {
        a += (Math.random() - 0.5) * 0.42;
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        pts.push({ x, y });
      }

      const slopeSide = k % 2 === 0 ? 1 : -1;
      const slopeAng = baseAngle + slopeSide * (Math.PI * 0.48);
      liveCracks.push({
        pts,
        threshold: Math.min(0.85, orig.delay + Math.random() * 0.38),
        slopeNx: Math.cos(slopeAng),
        slopeNy: Math.sin(slopeAng),
        slopeDepth: 22 + Math.random() * 36,
        lineWidth: 1.5 + Math.random() * 1.4,
      });
    }
  });

  return liveCracks;
}

// Build radial Voronoi 3D ice blocks: smaller chunks in center -> progressively larger outer ice slabs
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
    const a2 = signedArea2D(poly);
    if (Math.abs(a2) < 12) continue;
    if (a2 < 0) poly.reverse();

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

    const breakDelay = distRatio < 0.2 ? Math.random() * 35 : (distRatio - 0.16) * 440 + Math.random() * 55;
    const thickness = 24 + distRatio * 20;
    const halfD = thickness * 0.5;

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
    let liveCracks = buildLiveCleavageCracks(width, height);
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
      liveCracks = buildLiveCleavageCracks(width, height);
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

      // Clicking creates real radial sloped cleavage fractures right at click spot
      if (currentPhase === 'frozen' && e && typeof e.clientX === 'number') {
        for (let k = 0; k < 4; k++) {
          const ang = Math.random() * Math.PI * 2;
          const slopeAng = ang + (k % 2 === 0 ? 1 : -1) * (Math.PI * 0.48);
          const len = 75 + Math.random() * 120;
          liveCracks.push({
            pts: [
              { x: e.clientX, y: e.clientY },
              { x: e.clientX + Math.cos(ang) * len * 0.5, y: e.clientY + Math.sin(ang) * len * 0.5 },
              { x: e.clientX + Math.cos(ang + 0.2) * len, y: e.clientY + Math.sin(ang + 0.2) * len },
            ],
            threshold: 0,
            slopeNx: Math.cos(slopeAng),
            slopeNy: Math.sin(slopeAng),
            slopeDepth: 20 + Math.random() * 28,
            lineWidth: 1.5,
          });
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

    const lightDir = { x: -0.35, y: -0.45, z: -0.82 };

    const draw3DBlock = (b, cxScreen, cyScreen) => {
      const alpha = b.alpha;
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

      // 1. Visible 3D extruded sapphire-glacier side walls (backface-culled)
      for (let k = 0; k < kCount; k++) {
        const next = (k + 1) % kCount;
        const quad2D = [Tp[k], Bp[k], Bp[next], Tp[next]];
        if (signedArea2D(quad2D) <= 0.5) continue;

        const norm = faceNormal3D(T3[k], B3[k], B3[next]);
        const dot = Math.max(0, norm.x * lightDir.x + norm.y * lightDir.y + norm.z * lightDir.z);

        const breachGlow = Math.max(0, 1 - b.distRatio * 0.85);
        const lit = Math.min(1, dot * 0.85 + breachGlow * 0.35);

        // Deep arctic sapphire shadow -> luminous crystalline ice-blue side highlight
        const rCol = Math.round(14 + lit * 208);
        const gCol = Math.round(76 + lit * 168);
        const bCol = Math.round(132 + lit * 123);

        ctx.beginPath();
        ctx.moveTo(quad2D[0].x, quad2D[0].y);
        ctx.lineTo(quad2D[1].x, quad2D[1].y);
        ctx.lineTo(quad2D[2].x, quad2D[2].y);
        ctx.lineTo(quad2D[3].x, quad2D[3].y);
        ctx.closePath();

        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(0.88 * alpha).toFixed(3)})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(215, 248, 255, ${((0.36 + lit * 0.55) * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      // 2. Front / Back Planar Face with 1:1 clipped deep sapphire cleavage ice texture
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

        const fNorm = rotate3D(0, 0, isBackFace ? 1 : -1, b.rx, b.ry, b.rz);
        const spec = Math.max(0, fNorm.x * lightDir.x + fNorm.y * lightDir.y + fNorm.z * lightDir.z);
        const rimHighlight = Math.max(0, 0.12 + spec * 0.36 + b.lumBias - b.distRatio * 0.2);
        if (rimHighlight > 0.02) {
          ctx.fillStyle = `rgba(210, 246, 255, ${rimHighlight.toFixed(3)})`;
          ctx.fillRect(b.destX, b.destY, b.sw, b.sh);
        }
        ctx.restore();

        // Deep cobalt ice seam + bright frosty crystal rim highlight
        ctx.strokeStyle = `rgba(8, 42, 74, ${(0.72 * alpha).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.strokeStyle = `rgba(218, 248, 255, ${(0.78 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.1;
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

          // 1. Deep sapphire glacier ice slab with internal smoky cleavage planes
          ctx.save();
          ctx.globalAlpha = easedFrost;
          ctx.drawImage(iceTexture, 0, 0, width, height);
          ctx.restore();

          // 2. Live spreading crystalline white feathered cleavage planes (NO flat dark tiles before shattering!)
          const crackProgress = elapsed < 1450 ? 0 : Math.min(1, (elapsed - 1450) / 1500);

          if (crackProgress > 0) {
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            for (let i = 0; i < liveCracks.length; i++) {
              const lc = liveCracks[i];
              if (crackProgress >= lc.threshold || lc.threshold === 0) {
                const localGrow = lc.threshold === 0
                  ? 1
                  : Math.min(1, (crackProgress - lc.threshold) * 2.4);
                const maxSeg = Math.max(1, Math.floor(localGrow * (lc.pts.length - 1)));
                drawCleavageVeil(
                  ctx,
                  lc.pts,
                  lc.slopeNx,
                  lc.slopeNy,
                  lc.slopeDepth * localGrow,
                  lc.lineWidth,
                  0.65 + localGrow * 0.35,
                  maxSeg
                );
              }
            }

            // Luminous center backlit frost glow right before punch-through at 3.0s
            if (crackProgress > 0.58) {
              const glowAlpha = (crackProgress - 0.58) * 0.45;
              const portalGrad = ctx.createRadialGradient(
                cxScreen,
                cyScreen,
                4,
                cxScreen,
                cyScreen,
                Math.min(width, height) * 0.25
              );
              portalGrad.addColorStop(0, `rgba(228, 251, 255, ${glowAlpha.toFixed(3)})`);
              portalGrad.addColorStop(1, 'rgba(130, 215, 250, 0)');
              ctx.fillStyle = portalGrad;
              ctx.fillRect(0, 0, width, height);
            }
          }

          ctx.restore();
        }
      }

      if (currentPhase === 'shattering') {
        const shatterElapsed = now - shatterTime;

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
          bGrad.addColorStop(1, 'rgba(130, 220, 250, 0)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(0, 0, width, height);
        }

        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];

          if (!b.broken) {
            if (shatterElapsed >= b.breakDelay) {
              b.broken = true;
            } else {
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
            b.vy += 0.22 * dt;
            b.vx *= Math.pow(0.996, dt);
            b.rx += b.vrx * dt;
            b.ry += b.vry * dt;
            b.rz += b.vrz * dt;

            if (b.worldZ < -focalLength * 0.48 || shatterElapsed > 1250) {
              b.alpha = Math.max(0, b.alpha - 0.032 * dt);
            }
          }
        }

        const renderOrder = [...blocks].sort((a, b) => b.worldZ - a.worldZ);

        let anyVisible = false;
        for (let i = 0; i < renderOrder.length; i++) {
          const b = renderOrder[i];
          if (b.alpha <= 0.01 || b.worldZ < -focalLength * 0.72) continue;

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
            ? `rgba(230, 252, 255, ${c.alpha.toFixed(2)})`
            : `rgba(110, 206, 246, ${c.alpha.toFixed(2)})`;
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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/65 border border-sky-200/50 backdrop-blur-md text-[10px] font-mono tracking-wider uppercase text-sky-50 shadow-lg pointer-events-none animate-pulse">
          Ovoz uchun ekranni bosing // Muzlamoqda
        </div>
      )}
    </div>
  );
}
