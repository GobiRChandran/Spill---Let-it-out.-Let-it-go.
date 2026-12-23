import React from 'react';

export interface AssetProps {
  className?: string;
  style?: React.CSSProperties;
}

export function HeliumCylinder({ className = '' }: AssetProps) {
  return (
    <img
      src="/assets/helium-cylinder/cylinder-chrome-rig.jpg"
      alt="Helium cylinder with valve, pressure gauge, and tube"
      className={`object-contain select-none ${className}`}
    />
  );
}

export function BalloonVisual({ className = '', style }: AssetProps) {
  return (
    <img
      src="/assets/balloon/balloon-ember-translucent.jpg"
      alt="Translucent Ember latex balloon"
      className={`object-contain select-none ${className}`}
      style={style}
    />
  );
}

export function SpeakHero({
  inflation,
  detached,
  cylinderOpacity = 1,
  balloonStyle,
}: {
  inflation: number;
  detached: boolean;
  cylinderOpacity?: number;
  balloonStyle?: React.CSSProperties;
}) {
  return (
    <div className="relative flex w-full max-w-lg max-h-[54dvh] items-end justify-between px-2">
      <div className="relative transition-opacity duration-500" style={{ opacity: cylinderOpacity }}>
        <HeliumCylinder className="h-56 sm:h-64 md:h-72 w-auto asset-isolate" />
        <div
          className="absolute top-8 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-[#D2542A] transition-transform duration-300"
          style={{ transform: `scale(${0.7 + inflation * 0.6})` }}
        />
      </div>

      <div
        className="relative mb-16 md:mb-20 flex flex-col items-center transition-opacity duration-[1500ms]"
        style={balloonStyle}
      >
        <BalloonVisual
          className={`h-52 sm:h-56 md:h-64 w-auto asset-isolate ${detached ? 'opacity-95' : 'opacity-100'}`}
        />
      </div>
    </div>
  );
}

export function LetterVisual({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return (
    <div className={`h-full w-full p-6 sm:p-8 bg-[#E8E0D2] ${className}`}>
      {children}
    </div>
  );
}

export function LighterVisual({ className = '' }: AssetProps) {
  return (
    <img
      src="/assets/fire/vintage-lighter.jpg"
      alt=""
      aria-hidden="true"
      className={`object-contain select-none asset-isolate ${className}`}
    />
  );
}

export function BurningLetterVisual({ className = '' }: AssetProps) {
  return (
    <img
      src="/assets/letter/parchment-burning.jpg"
      alt="Burning parchment"
      className={`object-contain select-none asset-isolate ${className}`}
    />
  );
}

export function AshParticles({ active }: { active: boolean }) {
  if (!active) return null;
  return <div className="pointer-events-none absolute inset-0" aria-hidden="true" />;
}

export function UploadPreview({ src, className = '' }: { src: string; className?: string }) {
  return (
    <img
      src={src}
      alt="Uploaded handwritten letter"
      className={`max-h-full max-w-full object-contain ${className}`}
    />
  );
}

export function PaperLanternVisual({ className = '' }: AssetProps) {
  return (
    <img
      src="/assets/lantern/sky-lantern.jpg"
      alt="Glowing sky lantern"
      className={`object-contain select-none asset-isolate ${className}`}
    />
  );
}
