import React, { useState, useEffect } from 'react';
import VortexCanvas from './components/VortexCanvas';
import CustomCursor from './components/CustomCursor';
import HeaderHUD from './components/HeaderHUD';
import HeroSection from './components/HeroSection';
import ProjectShowcase from './components/ProjectShowcase';
import TechArchitecture from './components/TechArchitecture';
import CaseStudyModal from './components/CaseStudyModal';
import FooterHUD from './components/FooterHUD';
import IceFreezeIntro from './components/IceFreezeIntro';
import { audioEngine } from './utils/audioEngine';

export default function App() {
  const [isAudioOn, setIsAudioOn] = useState(false);
  const [activeTheme, setActiveTheme] = useState('default');
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeSection, setActiveSection] = useState('hero');
  const [cursorHovered, setCursorHovered] = useState(false);
  const [cursorLabel, setCursorLabel] = useState('');
  const [showIceIntro, setShowIceIntro] = useState(true);
  const [isScreenFrozen, setIsScreenFrozen] = useState(true);

  useEffect(() => {
    if (isScreenFrozen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isScreenFrozen]);

  // Track active section on scroll
  useEffect(() => {
    const handleScroll = () => {
      const sections = ['hero', 'work', 'tech', 'contact'];
      const scrollY = window.scrollY + 200;

      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollY >= top && scrollY < top + height) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleToggleAudio = () => {
    const nextState = audioEngine.toggleSound();
    setIsAudioOn(nextState);
  };

  const handleNavigate = (sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleShockwaveTrigger = () => {
    // Shifts theme temporarily and creates pulse
    const themes = ['chronos', 'synapse', 'liquid', 'quantum'];
    const randomTheme = themes[Math.floor(Math.random() * themes.length)];
    setActiveTheme(randomTheme);
    setTimeout(() => {
      setActiveTheme('default');
    }, 2800);
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-white selection:bg-[#00f3ff] selection:text-black font-mono">
      {/* 0. Natural Ice Freeze & Shatter Intro Overlay */}
      {showIceIntro && (
        <IceFreezeIntro
          onShatterStart={() => setIsScreenFrozen(false)}
          onComplete={() => setShowIceIntro(false)}
        />
      )}

      {/* 1. Custom Interactive Cursor */}
      <CustomCursor isHovered={cursorHovered} hoverLabel={cursorLabel} />

      {/* 2. Fullscreen Interactive WebGL Particle Vortex */}
      <VortexCanvas
        activeTheme={activeTheme}
        isFrozen={isScreenFrozen}
        onCanvasClick={() => {
          audioEngine.playThud();
        }}
      />

      {/* 3. Scanline & Ambient Vignette Overlays */}
      <div className="fixed inset-0 pointer-events-none z-10 scanlines opacity-50" />
      <div className="fixed inset-0 pointer-events-none z-10 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,5,8,0.7)_80%,rgba(5,5,8,0.95)_100%)]" />

      {/* 4. Top Header HUD */}
      <HeaderHUD
        isAudioOn={isAudioOn}
        onToggleAudio={handleToggleAudio}
        onNavigate={handleNavigate}
        activeSection={activeSection}
      />

      {/* 5. Main Content Layers */}
      <main className="relative z-20">
        <HeroSection
          onExploreShowcase={() => handleNavigate('work')}
          onShockwaveTrigger={handleShockwaveTrigger}
        />

        <ProjectShowcase
          onSelectProject={(project) => {
            setSelectedProject(project);
            setActiveTheme(project.theme);
          }}
          onHoverThemeChange={(theme) => {
            setActiveTheme(theme);
          }}
        />

        <TechArchitecture />

        <FooterHUD />
      </main>

      {/* 6. Case Study Specification Modal */}
      {selectedProject && (
        <CaseStudyModal
          project={selectedProject}
          onClose={() => {
            setSelectedProject(null);
            setActiveTheme('default');
          }}
          onTriggerPulse={handleShockwaveTrigger}
        />
      )}
    </div>
  );
}
