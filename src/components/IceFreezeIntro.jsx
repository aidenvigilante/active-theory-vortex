import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../utils/audioEngine';

const FREEZE_DURATION_MS = 3000;
const SHATTER_DURATION_MS = 1800;

// Ensure clockwise winding in screen coordinates (+y down) for accurate 3D side-wall backface culling
function ensureClockwise(poly) {
  let crossSum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    crossSum += a.x * b.y - b.x * a.y;
  }
  if (crossSum < 0) poly.reverse();
  return poly;
}

// Build canonical jagged ice-fracture sub-vertices shared cleanly by neighboring shards
function getSharedJaggedEdge(vA, vB, edgeCache, onBorder, jitterMag = 11) {
  const forward = vA.id < vB.id;
  const key = forward ? `${vA.id}_${vB.id}` : `${vB.id}_${vA.id}`;
  let mids = edgeCache.get(key);

  if (!mids) {
    if (onBorder) {
      mids = [];
    } else {
      const start = forward ? vA : vB;
      const end = forward ? vB : vA;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const len = Math.hypot(dx, dy);

      if (len < 38) {
        mids = [];
      } else {
        const nx = -dy / len;
        const ny = dx / len;
        const j1 = (Math.random() - 0.5) * jitterMag * 2;
        const j2 = (Math.random() - 0.5) * jitterMag * 2;
        mids = [
          {
            x: start.x + dx * 0.34 + nx * j1,
            y: start.y + dy * 0.34 + ny * j1,
          },
          {
            x: start.x + dx * 0.68 + nx * j2,
            y: start.y + dy * 0.68 + ny * j2,
          },
        ];
      }
    }
    edgeCache.set(key, mids);
  }

  return forward ? mids : [...mids].reverse();
}

function buildPolygonFromCorners(corners, edgeCache, width, height) {
  const pts = [];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    pts.push({ x: a.x, y: a.y });

    const onBorder =
      (a.x <= 1 && b.x <= 1) ||
      (a.x >= width - 1 && b.x >= width - 1) ||
      (a.y <= 1 && b.y <= 1) ||
      (a.y >= height - 1 && b.y >= height - 1);

    const mids = getSharedJaggedEdge(a, b, edgeCache, onBorder);
    for (let m = 0; m < mids.length; m++) {
      pts.push(mids[m]);
    }
  }
  return ensureClockwise(pts);
}

// Generate realistic thick-ice cleavage fractures with oblique depth walls, spall chips, and spiderweb cross-links
function generateThickCrack(startX, startY, angle, length, segments, thresholdBase, crackList, spallList, depthBias = 1) {
  let x = startX;
  let y = startY;
  const pts = [{ x, y, w: 10 + Math.random() * 6 }];
  const stepLen = length / segments;
  let curAngle = angle;

  for (let i = 1; i <= segments; i++) {
    curAngle += (Math.random() - 0.5) * 0.58;
    x += Math.cos(curAngle) * stepLen;
    y += Math.sin(curAngle) * stepLen;
    const taper = Math.max(0.22, 1 - (i / (segments + 1)) * 0.8);
    pts.push({ x, y, w: (8 + Math.random() * 6) * taper });

    // Conchoidal ice spall chips wedged along sharp bends
    if (i < segments && Math.random() < 0.72) {
      const side = Math.random() < 0.5 ? 1 : -1;
      const spallAngle = curAngle + side * (0.45 + Math.random() * 0.85);
      const spallLen = (7 + Math.random() * 14) * taper;
      const spread = 0.35 + Math.random() * 0.35;
      spallList.push({
        threshold: Math.min(0.92, thresholdBase + (i / segments) * 0.32),
        pts: [
          { x, y },
          {
            x: x + Math.cos(spallAngle - spread) * spallLen,
            y: y + Math.sin(spallAngle - spread) * spallLen,
          },
          {
            x: x + Math.cos(spallAngle + spread) * (spallLen * 0.8),
            y: y + Math.sin(spallAngle + spread) * (spallLen * 0.8),
          },
        ],
      });
    }

    // Secondary jagged ice forks
    if (segments >= 4 && i > 1 && i < segments && Math.random() < 0.45) {
      generateThickCrack(
        x,
        y,
        curAngle + (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.65),
        length * 0.5,
        Math.max(2, Math.floor(segments * 0.55)),
        Math.min(0.9, thresholdBase + 0.14),
        crackList,
        spallList,
        depthBias * 0.85
      );
    }
  }

  // Oblique internal depth direction simulating looking through a thick frozen slab
  const slabAngle = curAngle + (depthBias > 0 ? 1.15 : -1.15);
  crackList.push({
    pts,
    threshold: thresholdBase,
    rimWidth: 1.4 + Math.random() * 1.4,
    depthDx: Math.cos(slabAngle),
    depthDy: Math.sin(slabAngle),
  });
}

// Synthesizes a realistic glacier-teal ice slab surrounded by ragged white hoarfrost needles
function createRealIceTexture(width, height) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = Math.max(1, Math.floor(width));
  texCanvas.height = Math.max(1, Math.floor(height));
  const tctx = texCanvas.getContext('2d');
  if (!tctx) return texCanvas;

  // 1. Base glacier teal-blue translucent radial coat
  const baseGrad = tctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.12,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  baseGrad.addColorStop(0, 'rgba(62, 148, 174, 0.58)');
  baseGrad.addColorStop(0.5, 'rgba(54, 134, 162, 0.66)');
  baseGrad.addColorStop(0.82, 'rgba(130, 196, 214, 0.75)');
  baseGrad.addColorStop(1, 'rgba(232, 245, 250, 0.90)');
  tctx.fillStyle = baseGrad;
  tctx.fillRect(0, 0, width, height);

  // 2. Cloudy multi-octave mottled ice blotches & granular patina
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

  // 3. Fine ice scratches & crystalline striations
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

  // 4. Dense jagged white hoarfrost needles jutting inward from all 4 borders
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
      grad.addColorStop(0, bright ? 'rgba(255, 255, 255, 0.95)' : 'rgba(218, 240, 248, 0.86)');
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

  // Larger beefy blocks + jagged sub-splits near impact zones
  const cols = Math.max(6, Math.min(9, Math.round(width / 195)));
  const rows = Math.max(4, Math.min(6, Math.round(height / 175)));
  const cellW = width / cols;
  const cellH = height / rows;

  let nextId = 1;
  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts = [];
    for (let c = 0; c <= cols; c++) {
      let px = c * cellW;
      let py = r * cellH;
      if (c > 0 && c < cols) px += (Math.random() - 0.5) * cellW * 0.65;
      if (r > 0 && r < rows) py += (Math.random() - 0.5) * cellH * 0.65;
      rowPts.push({ id: nextId++, x: px, y: py });
    }
    grid.push(rowPts);
  }

  const edgeCache = new Map();
  const rawPolygons = [];
  const blockSeams = [];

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
      const minD = Math.min(d1, d2);

      let cellPolys;
      if (minD < Math.min(width, height) * 0.26) {
        const center = {
          id: nextId++,
          x: midX + (Math.random() - 0.5) * cellW * 0.22,
          y: midY + (Math.random() - 0.5) * cellH * 0.22,
        };
        cellPolys = [
          buildPolygonFromCorners([tl, tr, center], edgeCache, width, height),
          buildPolygonFromCorners([tr, br, center], edgeCache, width, height),
          buildPolygonFromCorners([br, bl, center], edgeCache, width, height),
          buildPolygonFromCorners([bl, tl, center], edgeCache, width, height),
        ];
      } else if (Math.random() < 0.62) {
        // Keep ~62% of outer regions as split irregular wedges/triangles
        cellPolys = Math.random() < 0.5
          ? [
              buildPolygonFromCorners([tl, tr, br], edgeCache, width, height),
              buildPolygonFromCorners([tl, br, bl], edgeCache, width, height),
            ]
          : [
              buildPolygonFromCorners([tl, tr, bl], edgeCache, width, height),
              buildPolygonFromCorners([tr, br, bl], edgeCache, width, height),
            ];
      } else {
        // Big rugged 4-cornered ice chunks around outer edges
        cellPolys = [buildPolygonFromCorners([tl, tr, br, bl], edgeCache, width, height)];
      }

      for (const poly of cellPolys) {
        rawPolygons.push(poly);
        if (minD < Math.min(width, height) * 0.45) {
          blockSeams.push({
            poly,
            threshold: 0.35 + (minD / (Math.min(width, height) * 0.5)) * 0.52,
          });
        }
      }
    }
  }

  const maxW = Math.max(1, Math.floor(width));
  const maxH = Math.max(1, Math.floor(height));

  const shards = rawPolygons.map((poly) => {
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < poly.length; i++) {
      sumX += poly[i].x;
      sumY += poly[i].y;
    }
    const cx = sumX / poly.length;
    const cy = sumY / poly.length;

    const pts = poly.map((p) => ({ dx: p.x - cx, dy: p.y - cy }));
    let minDx = Infinity;
    let maxDx = -Infinity;
    let minDy = Infinity;
    let maxDy = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].dx < minDx) minDx = pts[i].dx;
      if (pts[i].dx > maxDx) maxDx = pts[i].dx;
      if (pts[i].dy < minDy) minDy = pts[i].dy;
      if (pts[i].dy > maxDy) maxDy = pts[i].dy;
    }

    const sx = Math.max(0, Math.min(maxW - 1, Math.floor(cx + minDx) - 2));
    const sy = Math.max(0, Math.min(maxH - 1, Math.floor(cy + minDy) - 2));
    const ex = Math.min(maxW, Math.ceil(cx + maxDx) + 2);
    const ey = Math.min(maxH, Math.ceil(cy + maxDy) + 2);

    const d0 = Math.hypot(cx - epicenters[0].x, cy - epicenters[0].y);
    const d1 = Math.hypot(cx - epicenters[1].x, cy - epicenters[1].y);
    const ep = d0 < d1 ? epicenters[0] : epicenters[1];
    const dist = Math.max(28, Math.min(d0, d1));

    const outAngle = Math.atan2(cy - ep.y, cx - ep.x);
    const impulse = Math.max(1.4, 8.8 - dist / 105) * (0.65 + Math.random() * 0.7);

    // 3D thick-ice slab extrusion thickness (15-26px)
    const thickness = 15 + Math.random() * 11;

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
      thickness,
      vx: Math.cos(outAngle) * impulse * 0.72 + (Math.random() - 0.5) * 2.2,
      vy: Math.sin(outAngle) * impulse * 0.48 - 0.8 + Math.random() * 2.2,
      rot: 0,
      vr: (Math.random() - 0.5) * 0.11,
      tumble: Math.random() * Math.PI * 2,
      tumbleSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.035 + Math.random() * 0.065),
      alpha: 0.98,
    };
  });

  // Rich spiderweb + thick cleavage fractures + conchoidal spall chips + crushed milky impact rosettes
  const cracks = [];
  const spalls = [];
  const crushedCores = [];

  epicenters.forEach((ep, epIdx) => {
    const rays = 8 + Math.floor(Math.random() * 4);
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
      const len = Math.min(width, height) * (0.28 + Math.random() * 0.44);
      generateThickCrack(
        ep.x,
        ep.y,
        a,
        len,
        5 + Math.floor(Math.random() * 3),
        epIdx === 0 ? Math.random() * 0.25 : 0.18 + Math.random() * 0.35,
        cracks,
        spalls,
        k % 2 === 0 ? 1 : -1
      );
    }

    // Concentric cross-link arcs bridging neighboring rays like real broken ice rings
    const ringCount = 2;
    for (let rIdx = 1; rIdx <= ringCount; rIdx++) {
      const ringR = (52 + rIdx * 62) * (Math.min(width, height) / 900 + 0.35);
      const arcs = 5 + rIdx * 2;
      for (let aIdx = 0; aIdx < arcs; aIdx++) {
        const aStart = (aIdx / arcs) * Math.PI * 2 + Math.random() * 0.3;
        const span = 0.38 + Math.random() * 0.32;
        const arcLen = ringR * span;
        generateThickCrack(
          ep.x + Math.cos(aStart) * ringR,
          ep.y + Math.sin(aStart) * ringR,
          aStart + Math.PI * 0.5,
          arcLen,
          3,
          0.32 + rIdx * 0.16,
          cracks,
          spalls,
          1
        );
      }
    }

    // Crushed milky ice core chips around epicenter
    const coreChips = [];
    for (let m = 0; m < 18; m++) {
      const ang = (m / 18) * Math.PI * 2 + Math.random() * 0.25;
      const rad = 4 + Math.random() * 24;
      coreChips.push({
        x1: ep.x + Math.cos(ang) * rad * 0.25,
        y1: ep.y + Math.sin(ang) * rad * 0.25,
        x2: ep.x + Math.cos(ang + 0.22) * rad,
        y2: ep.y + Math.sin(ang + 0.22) * rad,
        x3: ep.x + Math.cos(ang - 0.18) * (rad * 0.85),
        y3: ep.y + Math.sin(ang - 0.18) * (rad * 0.85),
      });
    }
    crushedCores.push({
      x: ep.x,
      y: ep.y,
      threshold: epIdx === 0 ? 0.02 : 0.22,
      chips: coreChips,
    });
  });

  return { shards, cracks, spalls, crushedCores, blockSeams, epicenters };
}

function drawThickCrackPath(ctx, cr, maxSeg) {
  // Build tapered oblique cleavage wall polygon representing thickness inside the frozen block
  const leftSide = [];
  const rightSide = [];
  for (let k = 0; k <= maxSeg; k++) {
    const p = cr.pts[k];
    leftSide.push({ x: p.x, y: p.y });
    rightSide.unshift({
      x: p.x + cr.depthDx * p.w,
      y: p.y + cr.depthDy * p.w,
    });
  }

  // 1. Oblique internal milky-white ice cleavage wall
  ctx.beginPath();
  ctx.moveTo(leftSide[0].x, leftSide[0].y);
  for (let k = 1; k < leftSide.length; k++) {
    ctx.lineTo(leftSide[k].x, leftSide[k].y);
  }
  for (let k = 0; k < rightSide.length; k++) {
    ctx.lineTo(rightSide[k].x, rightSide[k].y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(214, 244, 255, 0.44)';
  ctx.fill();

  // Subtle internal refraction striations inside the thick crack wall
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let k = 0; k < maxSeg; k++) {
    const p = cr.pts[k];
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + cr.depthDx * p.w * 0.9, p.y + cr.depthDy * p.w * 0.9);
  }
  ctx.stroke();

  // 2. Deep glacier dark fissure shadow along the bottom of the cleavage wall
  ctx.beginPath();
  ctx.moveTo(rightSide[rightSide.length - 1].x, rightSide[rightSide.length - 1].y);
  for (let k = rightSide.length - 2; k >= 0; k--) {
    ctx.lineTo(rightSide[k].x, rightSide[k].y);
  }
  ctx.strokeStyle = 'rgba(10, 48, 68, 0.72)';
  ctx.lineWidth = cr.rimWidth + 0.8;
  ctx.stroke();

  // 3. Sharp bright icy fracture ridge on the surface
  ctx.beginPath();
  ctx.moveTo(leftSide[0].x, leftSide[0].y);
  for (let k = 1; k < leftSide.length; k++) {
    ctx.lineTo(leftSide[k].x, leftSide[k].y);
  }
  ctx.strokeStyle = 'rgba(16, 68, 92, 0.68)';
  ctx.lineWidth = cr.rimWidth + 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(250, 254, 255, 0.96)';
  ctx.lineWidth = cr.rimWidth;
  ctx.stroke();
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
            audioEngine.playIceCrack(0.8);
          }
        }
      });

      if (currentPhase === 'frozen' && e && typeof e.clientX === 'number') {
        for (let k = 0; k < 4; k++) {
          generateThickCrack(
            e.clientX,
            e.clientY,
            Math.random() * Math.PI * 2,
            75 + Math.random() * 110,
            4,
            0,
            mesh.cracks,
            mesh.spalls,
            k % 2 === 0 ? 1 : -1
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

        // Pre-shatter heavy ice fracture crack/groan cues
        if (elapsed >= 1750 && crackStage < 1) {
          crackStage = 1;
          audioEngine.playIceCrack(0.6);
        } else if (elapsed >= 2250 && crackStage < 2) {
          crackStage = 2;
          audioEngine.playIceCrack(0.85);
        } else if (elapsed >= 2720 && crackStage < 3) {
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
          dust = Array.from({ length: 165 }, () => {
            const ep = mesh.epicenters[Math.floor(Math.random() * mesh.epicenters.length)];
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.6 + Math.random() * 11;
            return {
              x: Math.random() < 0.6 ? ep.x + (Math.random() - 0.5) * 300 : Math.random() * width,
              y: Math.random() < 0.6 ? ep.y + (Math.random() - 0.5) * 240 : Math.random() * height * 0.85,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 1.4,
              r: 1.2 + Math.random() * 3.2,
              isTeal: Math.random() < 0.35,
              alpha: 0.85 + Math.random() * 0.15,
            };
          });
        } else {
          ctx.save();
          if (elapsed > 2680) {
            const amp = ((elapsed - 2680) / 320) * 2.5;
            ctx.translate((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
          }

          // 1. Pre-rendered glacier-teal & ragged white hoarfrost slab
          ctx.save();
          ctx.globalAlpha = easedFrost;
          ctx.drawImage(iceTexture, 0, 0, width, height);
          ctx.restore();

          // 2. Progressive thick-ice cracks starting around 1.65s
          const crackProgress = elapsed < 1650 ? 0 : Math.min(1, (elapsed - 1650) / 1300);

          if (crackProgress > 0) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Deep polygon block cleavage seams right before breaking
            for (let i = 0; i < mesh.blockSeams.length; i++) {
              const seam = mesh.blockSeams[i];
              if (crackProgress >= seam.threshold) {
                const alpha = Math.min(0.65, (crackProgress - seam.threshold) * 2.2);
                const poly = seam.poly;
                ctx.beginPath();
                ctx.moveTo(poly[0].x, poly[0].y);
                for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k].x, poly[k].y);
                ctx.closePath();
                ctx.strokeStyle = `rgba(18, 72, 95, ${(alpha * 0.7).toFixed(2)})`;
                ctx.lineWidth = 3.0;
                ctx.stroke();
                ctx.strokeStyle = `rgba(242, 252, 255, ${(alpha * 0.88).toFixed(2)})`;
                ctx.lineWidth = 1.1;
                ctx.stroke();
              }
            }

            // Crushed milky ice core rosettes at impact centers
            for (let i = 0; i < mesh.crushedCores.length; i++) {
              const core = mesh.crushedCores[i];
              if (crackProgress >= core.threshold) {
                const cAlpha = Math.min(0.82, (crackProgress - core.threshold) * 2.8);
                ctx.fillStyle = `rgba(240, 251, 255, ${cAlpha.toFixed(2)})`;
                ctx.beginPath();
                for (const ch of core.chips) {
                  ctx.moveTo(ch.x1, ch.y1);
                  ctx.lineTo(ch.x2, ch.y2);
                  ctx.lineTo(ch.x3, ch.y3);
                  ctx.closePath();
                }
                ctx.fill();
              }
            }

            // Thick oblique cleavage fractures with internal depth walls
            for (let i = 0; i < mesh.cracks.length; i++) {
              const cr = mesh.cracks[i];
              if (crackProgress >= cr.threshold || cr.threshold === 0) {
                const localGrow = cr.threshold === 0
                  ? 1
                  : Math.min(1, (crackProgress - cr.threshold) * 3.4);
                const maxSeg = Math.max(1, Math.floor(localGrow * (cr.pts.length - 1)));
                drawThickCrackPath(ctx, cr, maxSeg);
              }
            }

            // Conchoidal wedge spall splinters along crack bends
            ctx.fillStyle = 'rgba(245, 252, 255, 0.65)';
            ctx.beginPath();
            for (let i = 0; i < mesh.spalls.length; i++) {
              const sp = mesh.spalls[i];
              if (crackProgress >= sp.threshold || sp.threshold === 0) {
                ctx.moveTo(sp.pts[0].x, sp.pts[0].y);
                ctx.lineTo(sp.pts[1].x, sp.pts[1].y);
                ctx.lineTo(sp.pts[2].x, sp.pts[2].y);
                ctx.closePath();
              }
            }
            ctx.fill();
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
          s.vy += 0.44 * dt;
          s.vx *= Math.pow(0.992, dt);
          s.rot += s.vr * dt;
          s.tumble += s.tumbleSpeed * dt;

          if (s.cy > height * 0.78 || shatterElapsed > 1050) {
            s.alpha = Math.max(0, s.alpha - 0.023 * dt);
          }

          if (s.alpha <= 0.01 || s.cy > height + 260) continue;
          anyVisible = true;

          const cosR = Math.cos(s.rot);
          const sinR = Math.sin(s.rot);
          const tiltY = 0.42 + Math.abs(Math.cos(s.tumble)) * 0.58;
          const glint = Math.pow(Math.max(0, Math.sin(s.tumble * 2)), 3);

          // Extruded 3D thickness depth vector in screen coordinates
          const sideSwing = Math.sin(s.tumble);
          const extLen = s.thickness * (0.58 + Math.abs(sideSwing) * 0.62);
          const extX = Math.sin(s.rot + 0.55) * extLen * 0.55;
          const extY = extLen * (0.68 + sideSwing * 0.25);

          // Compute transformed screen-space top & bottom polygon vertices
          const topPts = [];
          const botPts = [];
          for (let k = 0; k < s.pts.length; k++) {
            const p = s.pts[k];
            const rx = p.dx * cosR - p.dy * sinR;
            const ry = (p.dx * sinR + p.dy * cosR) * tiltY;
            const tx = s.cx + rx;
            const ty = s.cy + ry;
            topPts.push({ x: tx, y: ty });
            botPts.push({ x: tx + extX, y: ty + extY });
          }

          // 1. Render visible 3D extruded ice thickness walls (backface-culled)
          const n = topPts.length;
          for (let k = 0; k < n; k++) {
            const next = (k + 1) % n;
            const ex = topPts[next].x - topPts[k].x;
            const ey = topPts[next].y - topPts[k].y;
            // Outward normal for clockwise polygon in screen coords: (ey, -ex)
            const nx = ey;
            const ny = -ex;
            if (nx * extX + ny * extY <= 0) continue;

            const lightDot = (nx * -0.55 + ny * -0.83) / (Math.hypot(nx, ny) || 1);
            const lit = Math.max(0, lightDot);

            ctx.beginPath();
            ctx.moveTo(topPts[k].x, topPts[k].y);
            ctx.lineTo(topPts[next].x, topPts[next].y);
            ctx.lineTo(botPts[next].x, botPts[next].y);
            ctx.lineTo(botPts[k].x, botPts[k].y);
            ctx.closePath();

            // Solid translucent arctic glacier thickness wall gradient
            const rCol = Math.round(32 + lit * 165);
            const gCol = Math.round(108 + lit * 125);
            const bCol = Math.round(134 + lit * 110);
            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(0.88 * s.alpha).toFixed(3)})`;
            ctx.fill();

            // Internal fractured frost highlight ridge along vertical side wall
            ctx.strokeStyle = `rgba(220, 246, 255, ${((0.28 + lit * 0.45) * s.alpha).toFixed(3)})`;
            ctx.lineWidth = 1.05;
            ctx.stroke();
          }

          // 2. Render textured top ice surface cleanly aligned with the 3D side walls
          ctx.save();
          ctx.translate(s.cx, s.cy);
          ctx.scale(1, tiltY);
          ctx.rotate(s.rot);

          ctx.beginPath();
          ctx.moveTo(s.pts[0].dx, s.pts[0].dy);
          for (let k = 1; k < n; k++) {
            ctx.lineTo(s.pts[k].dx, s.pts[k].dy);
          }
          ctx.closePath();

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
            ctx.fillStyle = `rgba(255, 255, 255, ${(glint * 0.4).toFixed(3)})`;
            ctx.fillRect(s.destX, s.destY, s.sw, s.sh);
          }
          ctx.restore();

          // Jagged frosty rim bevel separating top slab from thick ice wall
          ctx.strokeStyle = `rgba(242, 252, 255, ${((0.82 + glint * 0.18) * s.alpha).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.restore();
        }

        // Batch render falling ice powder & fractured frost chips
        for (let i = dust.length - 1; i >= 0; i--) {
          const p = dust[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 0.14 * dt;
          p.alpha -= 0.017 * dt;
          if (p.alpha <= 0.02 || p.y > height + 30) {
            dust.splice(i, 1);
          }
        }
        if (dust.length > 0) {
          anyVisible = true;
          ctx.fillStyle = 'rgba(248, 253, 255, 0.88)';
          ctx.beginPath();
          for (let i = 0; i < dust.length; i++) {
            const p = dust[i];
            if (!p.isTeal) {
              ctx.moveTo(p.x + p.r, p.y);
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            }
          }
          ctx.fill();

          ctx.fillStyle = 'rgba(130, 202, 222, 0.76)';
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
