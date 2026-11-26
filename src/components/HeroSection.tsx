import React from 'react';
import {TesseractCanvas} from './TesseractCanvas';

export const HeroSection: React.FC = () => {
  return (
    <section
      dir="ltr"
      aria-label="Prompt Gallery Hero"
      className="hero-cosmic-stage mb-6 w-full overflow-hidden rounded-2xl"
    >
      {/* Subtle Cosmic Ambient Lighting Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[12%] top-1/2 h-[260px] w-[360px] -translate-y-1/2 rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(37, 99, 235, 0.08) 48%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] -top-16 h-[220px] w-[300px] rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(125, 211, 252, 0.16) 0%, rgba(59, 130, 246, 0.05) 50%, transparent 74%)',
        }}
      />

      {/* Two-Column Hero Grid: Left = 3D Tesseract, Right = Prompt Gallery Title */}
      <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-center gap-2 px-5 py-4 sm:grid-cols-12 sm:gap-6 sm:px-8 sm:py-5">
        {/* Left Column: Interactive 3D Marvel Tesseract */}
        <div className="relative flex items-center justify-center sm:col-span-5">
          <div className="relative h-[175px] w-full max-w-[230px] sm:h-[205px] sm:max-w-[250px]">
            <TesseractCanvas className="h-full w-full" />
          </div>
        </div>

        {/* Right Column: Futuristic Typography & Title */}
        <div className="flex flex-col items-center text-center sm:col-span-7 sm:items-start sm:text-left">
          <h1
            className="font-display-hero text-[clamp(1.75rem,3.4vw,2.65rem)] font-extrabold leading-[1.06] tracking-[-0.03em] text-transparent bg-clip-text"
            style={{
              backgroundImage:
                'linear-gradient(125deg, #ffffff 0%, #e0f2fe 46%, #7dd3fc 80%, #38bdf8 100%)',
              filter: 'drop-shadow(0 4px 18px rgba(56, 189, 248, 0.28))',
            }}
          >
            Prompt Gallery
          </h1>

          {/* Subtle Blue Lighting Accent Line */}
          <div
            aria-hidden="true"
            className="mt-2.5 h-[2px] w-16 rounded-full"
            style={{
              background:
                'linear-gradient(90deg, rgba(56, 189, 248, 0.95) 0%, rgba(125, 211, 252, 0.45) 60%, rgba(56, 189, 248, 0) 100%)',
              boxShadow: '0 0 14px rgba(56, 189, 248, 0.55)',
            }}
          />

          <p className="mt-2.5 max-w-sm text-xs font-normal tracking-[0.01em] text-sky-100/80 sm:text-sm">
            Your imagination, beautifully organized.
          </p>
        </div>
      </div>
    </section>
  );
};
