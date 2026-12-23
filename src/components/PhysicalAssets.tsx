/**
 * Upgraded Physical Assets for Rant V2 ("Ash & Silver")
 * High-detail, darkroom-lit physical objects with realistic scale and presence.
 */

interface HeliumCylinderRigProps {
  pressure?: number; // 0..1
  connected?: boolean;
  className?: string;
}

export function HeliumCylinderRig({
  pressure = 0.78,
  connected = true,
  className = '',
}: HeliumCylinderRigProps) {
  const needleAngle = -110 + pressure * 220;

  return (
    <svg
      viewBox="0 0 180 340"
      fill="none"
      className={className}
      aria-label="Helium cylinder with valve, pressure gauge, and tube"
    >
      <defs>
        <linearGradient id="cylBody" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2A1D18" />
          <stop offset="22%" stopColor="#A7AAA6" />
          <stop offset="42%" stopColor="#D2542A" stopOpacity="0.85" />
          <stop offset="72%" stopColor="#3B241C" />
          <stop offset="100%" stopColor="#141311" />
        </linearGradient>
        <linearGradient id="cylShoulder" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E8E0D2" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#262320" />
        </linearGradient>
      </defs>

      {/* Floor shadow */}
      <ellipse cx="56" cy="326" rx="34" ry="6" fill="#000000" fillOpacity="0.65" />

      {/* Tall, slim cylinder body */}
      <path
        d="M26 112 C26 88, 38 78, 56 78 C74 78, 86 88, 86 112 L86 318 C86 322, 82 325, 78 325 L34 325 C30 325, 26 322, 26 318 Z"
        fill="url(#cylBody)"
        stroke="#A7AAA6"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      {/* Shoulder highlight */}
      <path
        d="M32 108 C34 90, 43 83, 56 83"
        stroke="#E8E0D2"
        strokeOpacity="0.32"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Neck & Brass/Silver Valve */}
      <rect x="49" y="58" width="14" height="20" rx="2" fill="url(#cylShoulder)" stroke="#A7AAA6" strokeOpacity="0.3" />
      <rect x="40" y="50" width="32" height="8" rx="2" fill="#8C8578" />
      <rect x="52" y="42" width="8" height="8" fill="#A7AAA6" />
      {/* Valve handwheel */}
      <rect x="38" y="36" width="36" height="6" rx="3" fill="#D2542A" fillOpacity="0.88" />

      {/* Pressure Gauge */}
      <line x1="63" y1="64" x2="84" y2="64" stroke="#A7AAA6" strokeWidth="2" />
      <circle cx="98" cy="64" r="15" fill="#141311" stroke="#A7AAA6" strokeWidth="1.5" />
      <circle cx="98" cy="64" r="11" fill="#E8E0D2" fillOpacity="0.92" />
      {/* Gauge ticks */}
      <path d="M90 68 A9 9 0 1 1 106 68" stroke="#8C8578" strokeWidth="1" fill="none" />
      {/* Needle */}
      <g transform={`translate(98, 64) rotate(${needleAngle})`}>
        <line x1="0" y1="2" x2="0" y2="-8" stroke="#D2542A" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="0" cy="0" r="2" fill="#1B1815" />
      </g>

      {/* Curved inflation tube */}
      {connected && (
        <path
          d="M63 68 C95 72, 118 110, 126 155 C132 188, 152 192, 168 175"
          stroke="#A7AAA6"
          strokeWidth="2.5"
          strokeOpacity="0.72"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}

interface LatexBalloonProps {
  inflation?: number; // 0..1
  detached?: boolean;
  opacity?: number;
  className?: string;
}

export function LatexBalloon({
  inflation = 0.85,
  detached = false,
  opacity = 1,
  className = '',
}: LatexBalloonProps) {
  const scale = 0.42 + inflation * 0.65;

  return (
    <div
      className={`relative flex flex-col items-center ${className}`}
      style={{ opacity, transform: `scale(${scale})`, transformOrigin: 'bottom center' }}
    >
      <svg width="210" height="270" viewBox="0 0 210 270" fill="none" aria-label="Bone-white latex balloon">
        <defs>
          <radialGradient id="latexSphere" cx="34%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#F7F2E8" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#E8E0D2" stopOpacity="0.82" />
            <stop offset="78%" stopColor="#D2542A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#1A2F63" stopOpacity="0.35" />
          </radialGradient>
        </defs>
        {/* Balloon body */}
        <path
          d="M105 14 C156 14, 188 56, 188 108 C188 162, 142 204, 109 216 L101 216 C68 204, 22 162, 22 108 C22 56, 54 14, 105 14 Z"
          fill="url(#latexSphere)"
        />
        {/* Specular studio highlight */}
        <ellipse
          cx="68"
          cy="68"
          rx="16"
          ry="30"
          transform="rotate(-22 68 68)"
          fill="#FFFFFF"
          fillOpacity="0.28"
        />
        {/* Visible vertical latex seam */}
        <path
          d="M105 16 C112 72, 112 152, 105 215"
          stroke="#8C8578"
          strokeWidth="0.9"
          strokeOpacity="0.32"
        />
        {/* Tied knot */}
        <path d="M99 216 L111 216 L107 226 L103 226 Z" fill="#D2C8B6" />
        {/* Silver string */}
        {detached ? (
          <path
            d="M105 226 Q98 248, 108 268"
            stroke="#A7AAA6"
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
        ) : (
          <path
            d="M105 226 Q105 246, 105 266"
            stroke="#A7AAA6"
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />
        )}
      </svg>
    </div>
  );
}

interface PhysicalEnvelopeProps {
  stage: 'open' | 'paper-out' | 'uploaded' | 'paper-in' | 'sealed' | 'attached';
  className?: string;
}

export function PhysicalEnvelope({ stage, className = '' }: PhysicalEnvelopeProps) {
  const isOpen = stage === 'open' || stage === 'paper-out' || stage === 'uploaded';
  const showPaperOut = stage === 'paper-out' || stage === 'uploaded';
  const isSealed = stage === 'sealed' || stage === 'attached';

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {stage === 'attached' && (
        <div className="-mb-4">
          <LatexBalloon inflation={0.72} detached={false} className="scale-75" />
        </div>
      )}

      <div className="relative w-56 h-36 hairline-box bg-[#1A1815] shadow-[12px_18px_36px_rgba(0,0,0,0.75)] flex items-center justify-center">
        {/* Emerging / returning handwritten paper */}
        {(showPaperOut || stage === 'paper-in') && (
          <div
            className="absolute w-44 h-28 bg-[#E8E0D2] p-3 text-[#1B1815] shadow-md transition-transform duration-500"
            style={{
              transform:
                stage === 'paper-out' || stage === 'uploaded'
                  ? 'translateY(-36px)'
                  : 'translateY(6px) scale(0.94)',
            }}
          >
            <div className="h-1.5 w-24 bg-[#1B1815]/25 mb-2" />
            <div className="h-1.5 w-32 bg-[#1B1815]/20 mb-2" />
            <div className="h-1.5 w-20 bg-[#1B1815]/20" />
            {stage === 'uploaded' && (
              <span className="mt-3 block font-mono-state text-[8px] text-[#D2542A]">
                HANDWRITTEN_NOTE.JPG
              </span>
            )}
          </div>
        )}

        {/* Envelope flap */}
        <div
          className="absolute inset-x-0 top-0 h-16 border-b border-[#A7AAA6]/25 bg-[#24211D] origin-top transition-transform duration-500"
          style={{ transform: isOpen ? 'scaleY(-0.6)' : 'scaleY(1)' }}
        />

        {/* Terracotta / Ember Wax Seal */}
        {isSealed && (
          <div className="z-10 h-7 w-7 rounded-full bg-[#D2542A] border border-[#E3B23C]/35 shadow-[0_4px_12px_rgba(210,84,42,0.45)] flex items-center justify-center">
            <div className="h-3.5 w-3.5 rounded-full border border-[#0B0B0A]/25" />
          </div>
        )}
      </div>
    </div>
  );
}
