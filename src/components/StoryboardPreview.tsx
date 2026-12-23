import { HeliumCylinderRig, LatexBalloon, PhysicalEnvelope } from './PhysicalAssets';

interface StoryboardPreviewProps {
  onBack: () => void;
}

export function StoryboardPreview({ onBack }: StoryboardPreviewProps) {
  return (
    <div className="h-full w-full overflow-y-auto px-6 py-8 md:px-12 space-y-12">
      <header className="flex items-center justify-between hairline-b pb-4">
        <div>
          <span className="font-mono-state text-[10px] text-[#D2542A]">
            ASH &amp; SILVER · ITERATION 2 STORYBOARD
          </span>
          <h1 className="font-editorial text-3xl text-[#E8E0D2] mt-1">
            Physical Objects &amp; Animation States
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] hover:border-[#D2542A]"
        >
          ← BACK TO APP
        </button>
      </header>

      {/* 1. Speak: Cylinder + Balloon */}
      <section className="space-y-4">
        <h2 className="font-mono-state text-xs text-[#8C8578]">
          01 · SPEAK — HELIUM CYLINDER &amp; BALLOON SYSTEM
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { label: 'DEFLATED', inf: 0.05, det: false, op: 1, cyl: true },
            { label: 'INFLATING (40%)', inf: 0.4, det: false, op: 1, cyl: true },
            { label: 'FULL (100%)', inf: 1.0, det: false, op: 1, cyl: true },
            { label: 'DETACHED', inf: 1.0, det: true, op: 1, cyl: false },
            { label: 'FLOATING', inf: 0.75, det: true, op: 0.75, cyl: false },
            { label: 'DISAPPEARING', inf: 0.45, det: true, op: 0.25, cyl: false },
          ].map((s) => (
            <div key={s.label} className="hairline-box p-3 flex flex-col items-center justify-between h-56 bg-[#0B0B0A]">
              <div className="flex items-end justify-center gap-1 flex-1 w-full overflow-hidden">
                {s.cyl && <HeliumCylinderRig pressure={0.8 - s.inf * 0.3} className="h-32 w-auto shrink-0" />}
                <LatexBalloon inflation={s.inf} detached={s.det} opacity={s.op} className="scale-50 origin-bottom" />
              </div>
              <span className="font-mono-state text-[9px] text-[#8C8578] mt-2">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Write: Burning Letter */}
      <section className="space-y-4">
        <h2 className="font-mono-state text-xs text-[#8C8578]">
          02 · WRITE — BURNING LETTER SEQUENCE
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { label: 'READY', burn: 0 },
            { label: 'IGNITION', burn: 0.08 },
            { label: 'BURN (35%)', burn: 0.35 },
            { label: 'BURN (70%)', burn: 0.70 },
            { label: 'COLLAPSE & ASH', burn: 0.92 },
            { label: 'CLEAR', burn: 1.0 },
          ].map((s) => (
            <div key={s.label} className="hairline-box p-3 flex flex-col items-center justify-between h-48 bg-[#0B0B0A]">
              <div className="relative w-24 h-32 flex items-center justify-center">
                {s.burn < 1 ? (
                  <div
                    className="w-full h-full bg-[#E8E0D2] p-2 relative overflow-hidden"
                    style={{
                      clipPath: `polygon(0 0, 100% 0, 100% ${Math.max(0, 100 - s.burn * 100)}%, ${Math.max(0, 100 - s.burn * 110)}% 100%, 0 100%)`,
                    }}
                  >
                    <div className="h-1 w-14 bg-[#1B1815]/30 mb-1.5" />
                    <div className="h-1 w-16 bg-[#1B1815]/25 mb-1.5" />
                    <div className="h-1 w-10 bg-[#1B1815]/25" />
                    {s.burn > 0 && (
                      <div className="absolute bottom-0 right-0 h-5 w-5 rounded-full bg-[#D2542A] blur-[3px]" />
                    )}
                  </div>
                ) : (
                  <span className="font-mono-state text-[9px] text-[#8C8578]/50">EMPTY</span>
                )}
              </div>
              <span className="font-mono-state text-[9px] text-[#8C8578] mt-2">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Upload: Physical Envelope + Balloon */}
      <section className="space-y-4 pb-8">
        <h2 className="font-mono-state text-xs text-[#8C8578]">
          03 · UPLOAD — PHYSICAL ENVELOPE &amp; BALLOON FLIGHT
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
          {(
            [
              ['OPEN', 'open'],
              ['PAPER OUT', 'paper-out'],
              ['UPLOADED', 'uploaded'],
              ['PAPER IN', 'paper-in'],
              ['SEALED', 'sealed'],
              ['ATTACHED', 'attached'],
              ['FLYING AWAY', 'attached'],
            ] as const
          ).map(([label, stage], idx) => (
            <div key={label} className="hairline-box p-3 flex flex-col items-center justify-between h-56 bg-[#0B0B0A]">
              <div
                className="flex-1 flex items-center justify-center scale-[0.55]"
                style={idx === 6 ? { transform: 'translateY(-28px) scale(0.42)', opacity: 0.55 } : undefined}
              >
                <PhysicalEnvelope stage={stage} />
              </div>
              <span className="font-mono-state text-[9px] text-[#8C8578] mt-2">{label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
