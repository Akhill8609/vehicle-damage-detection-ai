import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Sparkles, Eye, SlidersHorizontal } from 'lucide-react';

interface GradCamCompareSliderProps {
  originalSrc: string;
  gradCamSrc: string;
  alt?: string;
  className?: string;
  initialPosition?: number;
  aspectRatio?: string;
}

export const GradCamCompareSlider: React.FC<GradCamCompareSliderProps> = ({
  originalSrc,
  gradCamSrc,
  alt = 'Damage Inspection Comparison',
  className = '',
  initialPosition = 50,
  aspectRatio = 'aspect-[16/10]',
}) => {
  const [sliderPosition, setSliderPosition] = useState(initialPosition);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(position);
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) return;
      handleMove(e.touches[0].clientX);
    },
    [isDragging, handleMove]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      handleMove(e.clientX);
    },
    [isDragging, handleMove]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove]);

  return (
    <div className={`flex flex-col space-y-3 ${className}`}>
      {/* Slider Viewport Container */}
      <div
        ref={containerRef}
        onMouseDown={(e) => {
          setIsDragging(true);
          handleMove(e.clientX);
        }}
        onTouchStart={(e) => {
          setIsDragging(true);
          handleMove(e.touches[0].clientX);
        }}
        className={`relative ${aspectRatio} w-full overflow-hidden rounded-2xl select-none cursor-ew-resize border border-white/[0.12] bg-[#050811] shadow-[0_20px_50px_rgba(0,0,0,0.7)] group`}
      >
        {/* Background Layer: Grad-CAM Heatmap */}
        <div className="absolute inset-0 w-full h-full">
          <img
            src={gradCamSrc}
            alt={`${alt} - Grad-CAM Explainability Heatmap`}
            className="w-full h-full object-cover select-none pointer-events-none"
            draggable={false}
          />
          {/* Label Pill Top-Right */}
          <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-amber-300 flex items-center space-x-1.5 shadow-lg select-none">
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Grad-CAM AI Heatmap</span>
          </div>
        </div>

        {/* Foreground Layer: Original Image Clipped */}
        <div
          className="absolute inset-0 w-full h-full overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
        >
          <img
            src={originalSrc}
            alt={`${alt} - Original Vehicle`}
            className="w-full h-full object-cover select-none pointer-events-none"
            draggable={false}
          />
          {/* Label Pill Top-Left */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-[#F5F5F7] flex items-center space-x-1.5 shadow-lg select-none">
            <Eye className="w-3 h-3 text-[#2997FF]" />
            <span>Original Vehicle</span>
          </div>
        </div>

        {/* Draggable Divider Line & Thumb */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#2997FF] via-white to-[#2997FF] z-20 pointer-events-none shadow-[0_0_12px_rgba(41,151,255,0.8)]"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#0A0F1D] border-2 border-[#2997FF] shadow-[0_0_20px_rgba(41,151,255,0.7)] flex items-center justify-center text-white">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#2997FF]" />
          </div>
        </div>
      </div>

      {/* Preset Switcher Controls */}
      <div className="flex items-center justify-between text-xs px-1 text-[#86868B]">
        <div className="flex items-center space-x-1.5 bg-white/[0.04] p-1 rounded-full border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setSliderPosition(100)}
            className={`px-3 py-1 rounded-full font-medium transition-all ${
              sliderPosition >= 90
                ? 'bg-[#2997FF] text-white shadow-sm'
                : 'text-[#86868B] hover:text-[#F5F5F7]'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            onClick={() => setSliderPosition(50)}
            className={`px-3 py-1 rounded-full font-medium transition-all ${
              sliderPosition > 30 && sliderPosition < 70
                ? 'bg-white/20 text-[#F5F5F7] shadow-sm'
                : 'text-[#86868B] hover:text-[#F5F5F7]'
            }`}
          >
            Split 50/50
          </button>
          <button
            type="button"
            onClick={() => setSliderPosition(0)}
            className={`px-3 py-1 rounded-full font-medium transition-all ${
              sliderPosition <= 10
                ? 'bg-amber-500/90 text-black font-semibold shadow-sm'
                : 'text-[#86868B] hover:text-[#F5F5F7]'
            }`}
          >
            Grad-CAM
          </button>
        </div>

        <span className="text-[11px] text-[#86868B]/80 hidden sm:inline">
          Drag slider or tap presets to audit visual explainability
        </span>
      </div>
    </div>
  );
};

export default GradCamCompareSlider;
