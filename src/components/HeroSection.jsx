import React from 'react';
import { ArrowDownRight, Compass, Sparkles, Terminal } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export default function HeroSection({ onExploreShowcase, onShockwaveTrigger }) {
  return (
    <section id="hero" className="relative min-h-screen flex flex-col justify-center px-4 sm:px-8 md:px-14 lg:px-20 pt-24 pb-16 z-10 pointer-events-none select-none">
      <div className="max-w-6xl">
        {/* Top Tagline Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full hud-panel border border-[#00f3ff]/30 text-[#00f3ff] text-[10px] md:text-xs font-mono tracking-widest uppercase mb-6 pointer-events-auto">
          <Sparkles className="w-3.5 h-3.5 text-[#00f3ff] animate-spin-slow" />
          <span>ACTIVE THEORY BENCHMARK // CREATIVE PRODUCTION</span>
        </div>

        {/* Huge Avant-Garde Title */}
        <h1 className="font-display font-black text-4xl sm:text-6xl md:text-7xl lg:text-8xl tracking-tight leading-[1.02] text-white uppercase mb-6">
          DIGITAL <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#00f3ff] to-[#bd00ff] drop-shadow-[0_0_35px_rgba(0,243,255,0.35)]">
            EXPERIENCES
          </span>
          <br />
          AT THE EDGE.
        </h1>

        {/* Monospace Description */}
        <p className="max-w-2xl font-mono text-xs sm:text-sm text-slate-300/90 leading-relaxed mb-8 md:mb-10 pl-3 border-l-2 border-[#00f3ff]/60">
          We pioneer interactive web applications, real-time WebGL installations,
          and immersive multi-user 3D worlds. Designed with precision, fueled by
          computational shaders, and engineered to bend browser limitations.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pointer-events-auto mb-14">
          <button
            onClick={() => {
              audioEngine.playThud();
              onExploreShowcase();
            }}
            onMouseEnter={() => audioEngine.playBlip(1600)}
            className="group px-5 sm:px-7 py-3 rounded bg-[#00f3ff] hover:bg-[#38f6ff] text-black font-mono font-bold text-xs tracking-wider uppercase transition-all duration-200 shadow-[0_0_30px_rgba(0,243,255,0.4)] flex items-center gap-2.5"
          >
            <span>EXPLORE SHOWCASE</span>
            <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
          </button>

          <button
            onClick={() => {
              audioEngine.playWhoosh();
              onShockwaveTrigger();
            }}
            onMouseEnter={() => audioEngine.playBlip(1200)}
            className="px-5 sm:px-7 py-3 rounded hud-panel border border-white/20 hover:border-[#bd00ff]/60 text-white font-mono text-xs tracking-wider uppercase transition-all duration-200 hover:bg-[#bd00ff]/10 hover:shadow-[0_0_25px_rgba(189,0,255,0.25)] flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-[#bd00ff]" />
            <span>PULSE VORTEX</span>
          </button>
        </div>

        {/* Live Technical Specs HUD */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl pt-6 border-t border-white/10 font-mono text-[11px] text-slate-400">
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">ENGINE</div>
            <div className="text-white font-semibold">HYDRA WEBGL 2.0</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">PARTICLE GRID</div>
            <div className="text-[#00f3ff] font-semibold">12,000 DYNAMIC GPU</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">SOUND SYNTH</div>
            <div className="text-white font-semibold">WEB AUDIO SPATIAL</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">INTERACTION</div>
            <div className="text-emerald-400 font-semibold">FLUID INERTIA REACTIVE</div>
          </div>
        </div>
      </div>

      {/* Floating Bottom Navigation Cue */}
      <div className="absolute bottom-6 left-4 sm:left-8 md:left-14 flex items-center gap-3 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
        <span className="w-2 h-2 rounded-full bg-[#00f3ff] animate-ping" />
        <span>SCROLL OR DRAG TO EXPLORE EXPERIENCES</span>
      </div>
    </section>
  );
}
