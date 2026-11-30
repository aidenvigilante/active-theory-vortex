import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Maximize2, Minimize2, Radio, Menu, X } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

export default function HeaderHUD({ isAudioOn, onToggleAudio, onNavigate, activeSection }) {
  const [timeStr, setTimeStr] = useState('');
  const [fps, setFps] = useState(60);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const visualizerCanvasRef = useRef(null);

  // Real-time Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const laTime = now.toLocaleTimeString('en-US', {
        timeZone: 'America/Los_Angeles',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setTimeStr(`${laTime} LA`);
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Real-time FPS calculation
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animId = 0;

    const measureFps = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setFps(Math.round((frameCount * 1000) / (now - lastTime)));
        frameCount = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(measureFps);
    };

    animId = requestAnimationFrame(measureFps);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Mini Audio Frequency Visualizer Canvas
  useEffect(() => {
    let animId = 0;
    const canvas = visualizerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      const freq = audioEngine.getFrequencyData();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = 3;
      const gap = 2;
      for (let i = 0; i < freq.length; i++) {
        const val = isAudioOn ? Math.max(0.12, freq[i]) : 0.08;
        const h = val * canvas.height;
        const x = i * (barWidth + gap);
        const y = canvas.height - h;

        ctx.fillStyle = isAudioOn ? '#00f3ff' : 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(x, y, barWidth, h);
      }
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [isAudioOn]);

  const toggleFullscreen = () => {
    audioEngine.playBlip(1400);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const navItems = [
    { id: 'hero', label: '01 // OVERVIEW' },
    { id: 'work', label: '02 // SHOWCASE' },
    { id: 'tech', label: '03 // ARCHITECTURE' },
    { id: 'contact', label: '04 // INITIATE' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-4 md:px-8 py-3.5 flex items-center justify-between hud-panel border-b border-white/10 select-none">
      {/* Brand & Studio Coordinates */}
      <div className="flex items-center gap-4 md:gap-6">
        <button
          onClick={() => {
            audioEngine.playThud();
            onNavigate('hero');
          }}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="relative w-7 h-7 rounded border border-[#00f3ff]/40 bg-[#00f3ff]/10 flex items-center justify-center font-mono font-bold text-xs text-[#00f3ff] shadow-[0_0_12px_rgba(0,243,255,0.25)] group-hover:border-[#00f3ff] transition-all">
            AT
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#00f3ff] animate-ping" />
          </div>
          <div>
            <div className="font-display font-bold text-sm tracking-widest text-white group-hover:text-[#00f3ff] transition-colors">
              AETHER<span className="text-[#00f3ff]"> // </span>LABS
            </div>
            <div className="text-[9px] font-mono tracking-wider text-slate-400">
              EXP. WEBGL ARCHITECTURE
            </div>
          </div>
        </button>

        {/* Studio Status Pill (Desktop) */}
        <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>HYDRA ENGINE: ONLINE</span>
          <span className="text-white/20">|</span>
          <span className="text-[#00f3ff]">{fps} FPS</span>
        </div>
      </div>

      {/* Center Nav Links (Desktop) */}
      <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                audioEngine.playBlip(1100);
                onNavigate(item.id);
              }}
              onMouseEnter={() => audioEngine.playBlip(1800)}
              className={`px-3 py-1.5 rounded text-xs font-mono tracking-wider transition-all ${
                isActive
                  ? 'text-[#00f3ff] bg-[#00f3ff]/10 border border-[#00f3ff]/40 shadow-[0_0_15px_rgba(0,243,255,0.15)] font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Right Controls: Audio + Clock + Fullscreen */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Real-time Location Clock */}
        <div className="hidden sm:block text-right font-mono text-[11px] text-slate-400 pr-2 border-r border-white/10">
          <div className="text-white font-medium">{timeStr || '12:00:00 LA'}</div>
          <div className="text-[9px] text-[#00f3ff]/80">34.05°N, 118.24°W</div>
        </div>

        {/* Audio Toggle & Frequency Visualizer */}
        <button
          onClick={() => {
            onToggleAudio();
          }}
          title={isAudioOn ? "Mute Generative Audio" : "Enable Spatial Audio"}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded border text-xs font-mono transition-all ${
            isAudioOn
              ? 'border-[#00f3ff]/50 bg-[#00f3ff]/15 text-[#00f3ff] shadow-[0_0_15px_rgba(0,243,255,0.2)]'
              : 'border-white/10 bg-white/5 text-slate-400 hover:text-white hover:border-white/20'
          }`}
        >
          {isAudioOn ? (
            <Volume2 className="w-3.5 h-3.5 text-[#00f3ff] animate-pulse" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-500" />
          )}
          <span className="hidden lg:inline text-[10px] tracking-wider font-semibold">
            {isAudioOn ? 'AUDIO [LIVE]' : 'AUDIO [OFF]'}
          </span>
          <canvas
            ref={visualizerCanvasRef}
            width={38}
            height={14}
            className="w-[38px] h-[14px] opacity-80"
          />
        </button>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          title="Toggle Fullscreen"
          className="p-1.5 rounded border border-white/10 bg-white/5 text-slate-400 hover:text-white hover:border-white/20 transition-colors"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => {
            audioEngine.playBlip(1200);
            setMobileMenuOpen(!mobileMenuOpen);
          }}
          className="md:hidden p-1.5 rounded border border-white/10 bg-white/5 text-slate-300"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed top-[57px] left-0 right-0 bg-[#0a0b12]/95 backdrop-blur-2xl border-b border-white/10 p-4 space-y-2 z-50">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                audioEngine.playThud();
                onNavigate(item.id);
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded font-mono text-xs text-slate-300 hover:text-[#00f3ff] hover:bg-white/5 border border-transparent hover:border-[#00f3ff]/20 transition-all"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>ENGINE: HYDRA 3.4</span>
            <span className="text-[#00f3ff]">{timeStr}</span>
          </div>
        </div>
      )}
    </header>
  );
}
