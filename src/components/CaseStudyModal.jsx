import React, { useEffect } from 'react';
import { X, Award, ExternalLink, Activity, Terminal, Sparkles } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export default function CaseStudyModal({ project, onClose, onTriggerPulse }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        audioEngine.playBlip(900);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!project) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 select-none">
      {/* Backdrop */}
      <div
        onClick={() => {
          audioEngine.playBlip(900);
          onClose();
        }}
        className="absolute inset-0 bg-black/80 backdrop-blur-xl transition-opacity animate-fade-in"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto hud-panel-glow rounded-2xl p-6 sm:p-10 border border-[#00f3ff]/40 z-10 text-white shadow-2xl">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/10 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#00f3ff] mb-1">
              <span>CASE SPECIFICATION // {project.number}</span>
              <span className="text-white/20">|</span>
              <span>{project.year}</span>
            </div>
            <h2 className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight uppercase">
              {project.title}
            </h2>
            <div className="font-mono text-xs sm:text-sm text-slate-300">
              {project.subtitle}
            </div>
          </div>

          <button
            onClick={() => {
              audioEngine.playBlip(900);
              onClose();
            }}
            className="p-2 rounded-lg border border-white/10 bg-white/5 text-slate-400 hover:text-white hover:border-[#00f3ff]/40 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Awards Banner */}
        <div className="flex flex-wrap items-center gap-3 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 font-mono text-xs mb-8">
          <Award className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <span className="font-bold">HONORS & RECOGNITION:</span>
          {project.awards.map((a, i) => (
            <span key={i} className="px-2 py-0.5 rounded bg-black/40 border border-amber-500/30 text-[10px]">
              {a}
            </span>
          ))}
        </div>

        {/* Narrative & Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div className="md:col-span-2 space-y-4 font-mono text-xs sm:text-sm text-slate-300 leading-relaxed">
            <h4 className="text-[11px] font-bold text-white uppercase tracking-wider text-[#00f3ff]">
              [ CONCEPT & OBJECTIVE ]
            </h4>
            <p>{project.description}</p>
            <p>
              Engineered using the proprietary Hydra functional state framework, the experience integrates
              real-time GLSL displacement shaders with zero-allocation garbage collection, guaranteeing
              fluid 60–120 FPS performance across mobile devices and high-resolution desktop displays.
            </p>
          </div>

          {/* Technical Telemetry */}
          <div className="hud-panel p-5 rounded-xl border border-white/10 space-y-4 font-mono text-xs">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#00f3ff]" />
              <span>LIVE TELEMETRY</span>
            </div>
            {Object.entries(project.metrics).map(([k, v]) => (
              <div key={k} className="flex justify-between items-center py-1.5 border-b border-white/5">
                <span className="text-slate-400 uppercase text-[10px]">{k}:</span>
                <span className="text-[#00f3ff] font-bold">{v}</span>
              </div>
            ))}
            <div className="flex justify-between items-center py-1.5">
              <span className="text-slate-400 uppercase text-[10px]">CLIENT:</span>
              <span className="text-white font-medium">{project.client}</span>
            </div>
          </div>
        </div>

        {/* Technology Stack Tags */}
        <div className="mb-8">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2.5">
            [ APPLIED COMPUTATIONAL STACK ]
          </div>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded bg-[#00f3ff]/10 border border-[#00f3ff]/30 text-xs font-mono text-[#00f3ff]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => {
              audioEngine.playWhoosh();
              if (onTriggerPulse) onTriggerPulse();
            }}
            className="px-5 py-2.5 rounded bg-[#00f3ff]/20 hover:bg-[#00f3ff]/30 text-[#00f3ff] border border-[#00f3ff]/40 font-mono text-xs uppercase tracking-wider transition-all flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>PULSE VORTEX CORE</span>
          </button>

          <button
            onClick={() => {
              audioEngine.playBlip(900);
              onClose();
            }}
            className="px-6 py-2.5 rounded bg-white hover:bg-slate-200 text-black font-mono font-bold text-xs uppercase tracking-wider transition-colors"
          >
            CLOSE SPEC [ESC]
          </button>
        </div>
      </div>
    </div>
  );
}
