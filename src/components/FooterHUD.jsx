import React from 'react';
import { ArrowUp, Terminal, Globe, Mail } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export default function FooterHUD() {
  const scrollToTop = () => {
    audioEngine.playBlip(1800);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="relative py-20 px-4 sm:px-8 md:px-14 lg:px-20 z-10 border-t border-white/10 select-none bg-[#050508]/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto">
        {/* Contact Banner */}
        <div className="p-8 sm:p-12 rounded-2xl hud-panel-glow border border-[#00f3ff]/30 mb-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <div className="text-[10px] font-mono tracking-widest text-[#00f3ff] uppercase mb-2">
              [ 04 // INITIATE TRANSMISSION ]
            </div>
            <h3 className="font-display font-black text-2xl sm:text-4xl text-white uppercase tracking-tight mb-2">
              BEND BROWSER BOUNDARIES
            </h3>
            <p className="font-mono text-xs sm:text-sm text-slate-300 max-w-xl">
              Partner with us to create state-of-the-art WebGL installations, spatial digital products,
              and experiential campaigns that captivate millions globally.
            </p>
          </div>

          <a
            href="mailto:contact@activetheory.net"
            onClick={() => audioEngine.playThud()}
            className="px-6 py-3.5 rounded bg-[#00f3ff] hover:bg-[#4df7ff] text-black font-mono font-bold text-xs uppercase tracking-wider transition-all shadow-[0_0_25px_rgba(0,243,255,0.4)] whitespace-nowrap flex items-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>START A PROJECT</span>
          </a>
        </div>

        {/* Studio Locations & Global Coordinates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 pb-12 border-b border-white/10 font-mono text-xs">
          <div>
            <div className="text-[10px] uppercase text-slate-500 mb-2 font-bold">
              STUDIO 01 // NORTH AMERICA
            </div>
            <div className="text-white font-medium mb-1">LOS ANGELES, CA</div>
            <div className="text-slate-400 text-[11px]">34.0522° N, 118.2437° W</div>
          </div>

          <div>
            <div className="text-[10px] uppercase text-slate-500 mb-2 font-bold">
              STUDIO 02 // EUROPE
            </div>
            <div className="text-white font-medium mb-1">AMSTERDAM, NETHERLANDS</div>
            <div className="text-slate-400 text-[11px]">52.3676° N, 4.9041° E</div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <div className="text-[10px] uppercase text-slate-500 mb-2 font-bold">
                DIRECT INQUIRIES
              </div>
              <div className="text-[#00f3ff] font-medium">contact@aethertheory.net</div>
            </div>
          </div>
        </div>

        {/* Bottom Credits & Back to Top */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-slate-400">
          <div className="flex items-center gap-2 text-[11px]">
            <span>© 2026 AETHER // ACTIVE THEORY INSPIRATION</span>
            <span className="text-white/20">•</span>
            <span className="text-[#00f3ff]">ENGINE HYDRA 3.4</span>
          </div>

          <button
            onClick={scrollToTop}
            className="group flex items-center gap-2 px-3 py-1.5 rounded border border-white/10 bg-white/5 hover:border-[#00f3ff]/40 text-slate-300 hover:text-white transition-all text-xs"
          >
            <span>BACK TO SUMMIT</span>
            <ArrowUp className="w-3.5 h-3.5 text-[#00f3ff] group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </footer>
  );
}
