import React, { useState } from 'react';
import { ExternalLink, Layers, Award, Terminal, ArrowUpRight } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export const PROJECTS_DATA = [
  {
    id: 'chronos',
    number: '01',
    title: 'PROJECT CHRONOS',
    subtitle: 'Temporal Simulation & Generative Mesh Architecture',
    client: 'NEXUS SPATIAL LABS',
    year: '2026',
    category: 'webgl',
    theme: 'chronos',
    awards: ['FWA OF THE MONTH', 'AWWWARDS SITE OF THE DAY'],
    tags: ['WebGL 2.0', 'GLSL Displacement', 'Hydra Framework', 'Draco Mesh'],
    description:
      'An interactive temporal journey mapping quantum particles across non-linear timelines. Utilizes custom vertex shaders and real-time volumetric light scattering running at 120 FPS on modern displays.',
    metrics: { fps: '120 FPS', particles: '45,000', shaders: '18 GLSL' },
  },
  {
    id: 'synapse',
    number: '02',
    title: 'SYNAPSE NEBULA',
    subtitle: 'Neural Generative Sound & Volumetric Particle Cloud',
    client: 'NEURO HARMONICS',
    year: '2025',
    category: 'ai',
    theme: 'synapse',
    awards: ['CANNES LIONS BRONZE', 'WEBBY EXPERIMENTAL NOMINEE'],
    tags: ['Generative Audio', 'Spatial Audio API', 'Compute Shaders', 'Three.js'],
    description:
      'A multi-user neural web experience that translates user keystrokes and cursor velocities into generative synth frequencies and dynamic magenta plasma filament discharges.',
    metrics: { latency: '8ms Audio', users: 'Multi-User Live', particles: '30,000' },
  },
  {
    id: 'liquid',
    number: '03',
    title: 'KINETIC LIQUIDITY',
    subtitle: 'Real-Time Navier-Stokes Fluid Dynamics Engine',
    client: 'VORTEX FLUID LABS',
    year: '2026',
    category: 'webgl',
    theme: 'liquid',
    awards: ['FWA OF THE DAY', 'CSSDA SPECIAL KUDOS'],
    tags: ['WebGPU Ready', 'Fluid Grid', 'Viscosity Shaders', 'Post-Processing'],
    description:
      'A digital physical simulation exploring liquid inertia, vorticity confinement, and chromatic dispersion. Visitors manipulate virtual electromagnetic fluids in real time.',
    metrics: { grid: '512x512 Sim', compute: 'GPU Accelerated', fps: '60 FPS' },
  },
  {
    id: 'quantum',
    number: '04',
    title: 'QUANTUM ECHOES',
    subtitle: 'Cybernetic Architecture & Spatial Audio Experience',
    client: 'AVANT STRUCTURES',
    year: '2025',
    category: 'xr',
    theme: 'quantum',
    awards: ['AWWWARDS DEVELOPER AWARD', 'FWA OF THE DAY'],
    tags: ['Spatial XR', 'Binaural Audio', 'Raymarching', 'Interactive 3D'],
    description:
      'An architectural portfolio re-imagined as an infinite Brutalist cyber-cathedral floating in deep space, reactive to ambient acoustics and cursor resonance.',
    metrics: { geometry: 'Procedural', audio: 'Ambisonic B-Format', drawCalls: '24' },
  },
];

export default function ProjectShowcase({ onSelectProject, onHoverThemeChange }) {
  const [activeFilter, setActiveFilter] = useState('all');

  const filteredProjects = PROJECTS_DATA.filter((p) => {
    if (activeFilter === 'all') return true;
    return p.category === activeFilter;
  });

  return (
    <section id="work" className="relative py-24 px-4 sm:px-8 md:px-14 lg:px-20 z-10 select-none">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-white/10">
          <div>
            <div className="text-[10px] font-mono tracking-widest text-[#00f3ff] uppercase mb-2">
              [ 02 // SELECTED EXPERIENCES ]
            </div>
            <h2 className="font-display font-black text-3xl sm:text-5xl text-white uppercase tracking-tight">
              PORTFOLIO SHOWCASE
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {[
              { id: 'all', label: 'ALL WORK' },
              { id: 'webgl', label: 'WEBGL 3D' },
              { id: 'ai', label: 'GEN-AI & AUDIO' },
              { id: 'xr', label: 'SPATIAL XR' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  audioEngine.playBlip(1400);
                  setActiveFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded transition-all ${
                  activeFilter === tab.id
                    ? 'bg-white text-black font-bold shadow-[0_0_15px_rgba(255,255,255,0.4)]'
                    : 'text-slate-400 hover:text-white bg-white/5 border border-white/10 hover:border-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Project Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              onClick={() => {
                audioEngine.playThud();
                onSelectProject(project);
              }}
              onMouseEnter={() => {
                audioEngine.playBlip(1600);
                if (onHoverThemeChange) onHoverThemeChange(project.theme);
              }}
              onMouseLeave={() => {
                if (onHoverThemeChange) onHoverThemeChange('default');
              }}
              className="group relative rounded-xl hud-panel p-6 sm:p-8 cursor-pointer transition-all duration-300 hover:border-[#00f3ff]/50 hover:shadow-[0_0_35px_rgba(0,243,255,0.15)] flex flex-col justify-between overflow-hidden"
            >
              {/* Subtle Ambient Hover Glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#00f3ff]/5 via-transparent to-[#bd00ff]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

              <div>
                {/* Top Meta: Number + Year + Awards */}
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="text-[#00f3ff] font-bold text-xs">{project.number}</span>
                    <span className="text-white/20">/</span>
                    <span>{project.year}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-amber-400/90 text-[10px]">
                    <Award className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{project.awards[0]}</span>
                  </div>
                </div>

                {/* Project Title */}
                <h3 className="font-display font-black text-2xl sm:text-3xl text-white uppercase tracking-tight group-hover:text-[#00f3ff] transition-colors mb-2">
                  {project.title}
                </h3>
                <div className="text-xs font-mono text-slate-400 mb-4">
                  {project.subtitle}
                </div>

                {/* Description Excerpt */}
                <p className="text-xs font-mono text-slate-300/80 leading-relaxed line-clamp-3 mb-6">
                  {project.description}
                </p>
              </div>

              <div>
                {/* Tech Stack Pills */}
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Bottom Action Footer */}
                <div className="pt-4 border-t border-white/10 flex items-center justify-between font-mono text-xs text-slate-400 group-hover:text-white transition-colors">
                  <span className="text-[10px] uppercase text-[#00f3ff]">
                    CLIENT // {project.client}
                  </span>
                  <div className="flex items-center gap-1 text-[#00f3ff] font-semibold text-xs group-hover:translate-x-1 transition-transform">
                    <span>INSPECT SPEC</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
