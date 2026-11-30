import React, { useEffect, useState, useRef } from 'react';

export default function CustomCursor({ isHovered = false, hoverLabel = '' }) {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const trailPos = useRef({ x: -100, y: -100 });
  const [renderTrail, setRenderTrail] = useState({ x: -100, y: -100 });

  useEffect(() => {
    let animId = 0;

    const handleMouseMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
      if (!visible) setVisible(true);
    };

    const handleMouseLeave = () => {
      setVisible(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    const updateTrail = () => {
      trailPos.current.x += (pos.x - trailPos.current.x) * 0.18;
      trailPos.current.y += (pos.y - trailPos.current.y) * 0.18;
      setRenderTrail({ x: trailPos.current.x, y: trailPos.current.y });
      animId = requestAnimationFrame(updateTrail);
    };

    animId = requestAnimationFrame(updateTrail);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [pos.x, pos.y, visible]);

  if (!visible) return null;

  return (
    <div className="hidden lg:block pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Trailing Outer Ring */}
      <div
        className={`fixed rounded-full transition-transform duration-200 ease-out border ${
          isHovered
            ? 'w-16 h-16 border-[#00f3ff] bg-[#00f3ff]/10 scale-125 shadow-[0_0_20px_rgba(0,243,255,0.4)]'
            : 'w-8 h-8 border-white/40 bg-white/5'
        }`}
        style={{
          transform: `translate3d(${renderTrail.x - (isHovered ? 32 : 16)}px, ${
            renderTrail.y - (isHovered ? 32 : 16)
          }px, 0)`,
        }}
      >
        {isHovered && hoverLabel && (
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-mono tracking-widest uppercase text-[#00f3ff] bg-black/80 px-1.5 py-0.5 rounded border border-[#00f3ff]/30">
            {hoverLabel}
          </span>
        )}
      </div>

      {/* Sharp Center Dot */}
      <div
        className="fixed w-1.5 h-1.5 rounded-full bg-[#00f3ff] shadow-[0_0_10px_#00f3ff]"
        style={{
          transform: `translate3d(${pos.x - 3}px, ${pos.y - 3}px, 0)`,
        }}
      />
    </div>
  );
}
