import React from 'react';
import { Cpu, Zap, Box, Compass, Sparkles, Terminal } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export default function TechArchitecture() {
  const pillars = [
    {
      icon: <Cpu className="w-5 h-5 text-[#00f3ff]" />,
      title: 'HYDRA STATE ENGINE',
      desc: 'Functional reactive state architecture replacing legacy heavy OOP models. Allows instantaneous frame updates with near-zero garbage collection overhead.',
      metric: '0.4ms Frame Budget',
    },
    {
      icon: <Zap className="w-5 h-5 text-[#bd00ff]" />,
      title: 'CUSTOM GLSL SHADERS',
      desc: 'Bespoke vertex and fragment pipelines with dynamic noise deformation, volumetric raymarching, and procedural chromatic dispersion.',
      metric: '18 Active Pipelines',
    },
    {
      icon: <Box className="w-5 h-5 text-emerald-400]" />,
      title: 'DRACO MESH COMPRESSION',
      desc: 'Sub-millimeter 3D asset compression reducing heavy high-poly meshes by up to 92% for instantaneous mobile loading.',
      metric: '92% Bandwidth Saved',
    },
    {
      icon: <Compass className="w-5 h-5 text-amber-400" />,
      title: 'SPATIAL BINAURAL SOUND',
      desc: 'Dynamic procedural soundscapes synthesized purely in-browser via the Web Audio API with zero external audio assets or load latency.',
      metric: 'Zero Asset Payload',
    },
  ];

  return (
    <section id="tech" className="relative py-24 px-4 sm:px-8 md:px-14 lg:px-20 z-10 select-none">
      <div className="max-w-6xl mx-auto">
        <div className="mb-12 pb-6 border-b border-white/10">
          <div className="text-[10px] font-mono tracking-widest text-[#00f3ff] uppercase mb-2">
            [ 03 // TECHNICAL BLUEPRINT ]
          </div>
          <h2 className="font-display font-black text-3xl sm:text-5xl text-white uppercase tracking-tight">
            ENGINEERING CAPABILITIES
          </h2>
        </div>

        {/* 4 Technical Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((p, idx) => (
            <div
              key={idx}
              onMouseEnter={() => audioEngine.playBlip(1800)}
              className="hud-panel p-6 rounded-xl border border-white/10 hover:border-[#00f3ff]/40 transition-all hover:shadow-[0_0_25px_rgba(0,243,255,0.1)] flex flex-col justify-between"
            >
              <div>
                <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 w-fit mb-4">
                  {p.icon}
                </div>
                <h3 className="font-mono font-bold text-sm text-white mb-2 tracking-wider">
                  {p.title}
                </h3>
                <p className="font-mono text-xs text-slate-400 leading-relaxed mb-6">
                  {p.desc}
                </p>
              </div>

              <div className="pt-3 border-t border-white/10 font-mono text-[10px] text-[#00f3ff] font-semibold">
                {p.metric}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
