import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const THEME_COLORS = {
  default: {
    primary: new THREE.Color(0x00f3ff), // Cyan
    secondary: new THREE.Color(0xbd00ff), // Magenta
    ambient: new THREE.Color(0x050512),
    accent: new THREE.Color(0xffffff)
  },
  chronos: {
    primary: new THREE.Color(0x00f3ff),
    secondary: new THREE.Color(0x0066ff),
    ambient: new THREE.Color(0x040814),
    accent: new THREE.Color(0x80e5ff)
  },
  synapse: {
    primary: new THREE.Color(0xbd00ff),
    secondary: new THREE.Color(0xff007f),
    ambient: new THREE.Color(0x0f0414),
    accent: new THREE.Color(0xff80df)
  },
  liquid: {
    primary: new THREE.Color(0x00ffaa),
    secondary: new THREE.Color(0x0088ff),
    ambient: new THREE.Color(0x02140e),
    accent: new THREE.Color(0x80ffd4)
  },
  quantum: {
    primary: new THREE.Color(0xffaa00),
    secondary: new THREE.Color(0xff2200),
    ambient: new THREE.Color(0x140a02),
    accent: new THREE.Color(0xffd580)
  }
};

export default function VortexCanvas({ activeTheme = 'default', onCanvasClick, isFrozen = false }) {
  const mountRef = useRef(null);
  const themeRef = useRef(activeTheme);
  const frozenRef = useRef(isFrozen);
  const burstTriggerRef = useRef(false);

  useEffect(() => {
    if (frozenRef.current && !isFrozen) {
      burstTriggerRef.current = true;
    }
    frozenRef.current = isFrozen;
  }, [isFrozen]);

  useEffect(() => {
    themeRef.current = activeTheme;
  }, [activeTheme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050508, 0.0028);

    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 1000);
    camera.position.z = 180;

    const renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: true,
      alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x050508, 1);
    container.appendChild(renderer.domElement);

    // 2. Interactive Spiral Vortex Particles (12,000 particles)
    const particleCount = 12000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const initialPositions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const angles = new Float32Array(particleCount);
    const radii = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    const currentPalette = THEME_COLORS[themeRef.current] || THEME_COLORS.default;

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      // Logarithmic spiral distribution
      const spiralBranch = (i % 3) * ((Math.PI * 2) / 3);
      const r = Math.pow(Math.random(), 0.7) * 220 + 8;
      const angle = spiralBranch + r * 0.045 + (Math.random() - 0.5) * 0.75;
      const z = (Math.random() - 0.5) * 110 * (1 - r / 260);

      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;

      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      initialPositions[i3] = x;
      initialPositions[i3 + 1] = y;
      initialPositions[i3 + 2] = z;

      radii[i] = r;
      angles[i] = angle;
      speeds[i] = (0.004 + (1 / Math.max(12, r)) * 0.28) * (Math.random() > 0.08 ? 1 : -0.5);
      sizes[i] = Math.random() * 2.8 + 1.0;

      // Color interpolation along radius
      const mixRatio = Math.min(1, r / 190);
      const c = currentPalette.primary.clone().lerp(currentPalette.secondary, mixRatio);
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Custom circular particle texture
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.7)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const particleTexture = new THREE.CanvasTexture(canvas);

    const material = new THREE.PointsMaterial({
      size: 3.2,
      map: particleTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);

    // 3. Central Avant-Garde Wireframe Polyhedron (Active Theory Artifact)
    const artifactGeo = new THREE.IcosahedronGeometry(28, 2);
    const artifactMat = new THREE.MeshBasicMaterial({
      color: 0x00f3ff,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const artifactMesh = new THREE.Mesh(artifactGeo, artifactMat);
    scene.add(artifactMesh);

    // Inner glowing core
    const coreGeo = new THREE.OctahedronGeometry(13, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xbd00ff,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    artifactMesh.add(coreMesh);

    // Outer orbiting cyber rings
    const ringGeo = new THREE.TorusGeometry(48, 0.45, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f3ff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending
    });
    const ringMesh1 = new THREE.Mesh(ringGeo, ringMat);
    ringMesh1.rotation.x = Math.PI * 0.35;
    scene.add(ringMesh1);

    const ringMesh2 = new THREE.Mesh(ringGeo, ringMat);
    ringMesh2.rotation.y = Math.PI * 0.45;
    scene.add(ringMesh2);

    // 4. Mouse Tracking & Fluid Inertia
    const mouse = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0
    };

    const shockwaves = [];

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      mouse.targetX = normX;
      mouse.targetY = normY;

      mouse.vx = normX - mouse.prevX;
      mouse.vy = normY - mouse.prevY;
      mouse.prevX = normX;
      mouse.prevY = normY;
    };

    const handleClick = (e) => {
      const rect = container.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const clickY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      shockwaves.push({
        x: clickX * 120,
        y: clickY * 120,
        radius: 0,
        maxRadius: 180,
        strength: 28,
        speed: 4.8
      });

      if (onCanvasClick) onCanvasClick(e);
    };

    const handleResize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('click', handleClick);

    // 5. Animation Loop
    let animId = 0;
    let clock = new THREE.Clock();
    let elapsed = 0;
    let renderedFrozenFrame = false;

    const targetColor1 = new THREE.Color();
    const targetColor2 = new THREE.Color();

    const animate = () => {
      const delta = Math.min(0.05, clock.getDelta());

      if (burstTriggerRef.current) {
        burstTriggerRef.current = false;
        shockwaves.push({
          x: 0,
          y: 0,
          radius: 0,
          maxRadius: 210,
          strength: 34,
          speed: 5.5
        });
      }

      if (frozenRef.current && renderedFrozenFrame) {
        animId = requestAnimationFrame(animate);
        return;
      }

      if (!frozenRef.current) {
        elapsed += delta;
      } else {
        renderedFrozenFrame = true;
      }

      // Smooth mouse damping
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      // Parallax camera tilt
      camera.position.x = mouse.x * 24;
      camera.position.y = mouse.y * 18;
      camera.lookAt(0, 0, 0);

      // Rotate Artifact
      artifactMesh.rotation.x = elapsed * 0.22 + mouse.y * 0.45;
      artifactMesh.rotation.y = elapsed * 0.35 + mouse.x * 0.65;
      coreMesh.rotation.x = -elapsed * 0.55;
      coreMesh.rotation.z = elapsed * 0.42;

      ringMesh1.rotation.z = elapsed * 0.15;
      ringMesh2.rotation.z = -elapsed * 0.18;

      // Color Theme Transition
      const palette = THEME_COLORS[themeRef.current] || THEME_COLORS.default;
      targetColor1.copy(palette.primary);
      targetColor2.copy(palette.secondary);

      artifactMat.color.lerp(targetColor1, 0.05);
      coreMat.color.lerp(targetColor2, 0.05);
      ringMat.color.lerp(targetColor1, 0.04);

      // Update Shockwaves
      for (let s = shockwaves.length - 1; s >= 0; s--) {
        const sw = shockwaves[s];
        sw.radius += sw.speed;
        sw.strength *= 0.94;
        if (sw.radius > sw.maxRadius || sw.strength < 0.2) {
          shockwaves.splice(s, 1);
        }
      }

      // Update Particle Vortex Physics
      const posAttr = geometry.attributes.position;
      const colAttr = geometry.attributes.color;
      const pos = posAttr.array;
      const col = colAttr.array;

      const mouseWorldX = mouse.x * 120;
      const mouseWorldY = mouse.y * 120;
      const mouseActive = Math.abs(mouse.x) > 0.01 || Math.abs(mouse.y) > 0.01;

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        angles[i] += speeds[i] * (1 + Math.abs(mouse.vx * 12));

        const baseR = radii[i];
        let curX = Math.cos(angles[i]) * baseR;
        let curY = Math.sin(angles[i]) * baseR;
        let curZ = initialPositions[i3 + 2] + Math.sin(elapsed * 1.5 + baseR * 0.08) * 6;

        // Interaction with mouse cursor
        if (mouseActive) {
          const dx = mouseWorldX - curX;
          const dy = mouseWorldY - curY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 4200 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / 65) * 16;
            // Swirling fluid distortion around mouse
            curX -= (dy / dist) * force * 1.8;
            curY += (dx / dist) * force * 1.8;
            curZ += force * 0.8;
          }
        }

        // Apply Click Shockwaves
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s];
          const dx = curX - sw.x;
          const dy = curY - sw.y;
          const dist = Math.hypot(dx, dy);
          const diff = Math.abs(dist - sw.radius);
          if (diff < 18) {
            const push = (1 - diff / 18) * sw.strength;
            curX += (dx / (dist || 1)) * push;
            curY += (dy / (dist || 1)) * push;
            curZ += Math.sin(diff) * push * 0.7;
          }
        }

        pos[i3] = curX;
        pos[i3 + 1] = curY;
        pos[i3 + 2] = curZ;

        // Dynamic theme color blending
        const t = Math.min(1, baseR / 200);
        const rVal = targetColor1.r * (1 - t) + targetColor2.r * t;
        const gVal = targetColor1.g * (1 - t) + targetColor2.g * t;
        const bVal = targetColor1.b * (1 - t) + targetColor2.b * t;

        col[i3] += (rVal - col[i3]) * 0.04;
        col[i3 + 1] += (gVal - col[i3 + 1]) * 0.04;
        col[i3 + 2] += (bVal - col[i3 + 2]) * 0.04;
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('click', handleClick);

      geometry.dispose();
      material.dispose();
      particleTexture.dispose();
      artifactGeo.dispose();
      artifactMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();

      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full pointer-events-auto z-0 overflow-hidden"
      style={{ touchAction: 'none' }}
    />
  );
}
