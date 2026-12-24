import { useState } from 'react';

/**
 * Phase 2 Remediation Preview (?layers=1)
 * Demonstrates separated animation layers for Speak, Write, Upload (Envelope -> Lantern),
 * and 2.5D foreground cloud occlusion without modifying production screens.
 */
export function LayeredObjectsPreview({ onBack }: { onBack: () => void }) {
  const [speakInflation, setSpeakInflation] = useState(0.55);
  const [speakDetached, setSpeakDetached] = useState(false);
  const [uploadStage, setUploadStage] = useState<
    'open-env' | 'paper-in' | 'sealed' | 'in-lantern' | 'closed-lit' | 'cloud-flight'
  >('in-lantern');
  const [writeBurn, setWriteBurn] = useState(0.35);

  const needleDeg = -110 + speakInflation * 220;

  return (
    <div className="min-h-dvh w-full overflow-y-auto px-5 py-6 space-y-8 text-[#E9E2D7]">
      <header className="flex items-center justify-between hairline-b pb-3">
        <div>
          <span className="font-mono-state text-[10px] text-[#D2542A]">
            PHASE 2 REMEDIATION · SEPARATED LAYERS
          </span>
          <h1 className="font-editorial text-2xl mt-0.5">Object &amp; Layer Previews</h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="hairline-box px-3 py-1.5 font-mono-state text-[10px] text-[#BFC6D0]"
        >
          ← BACK
        </button>
      </header>

      {/* 1. Speak: Cylinder + Gauge Needle + Flexible Tube + Balloon */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-mono-state text-[11px] text-[#BFC6D0]">
            01 · SPEAK (CYLINDER + GAUGE NEEDLE + FLEXIBLE TUBE)
          </h2>
          <button
            type="button"
            onClick={() => setSpeakDetached((d) => !d)}
            className="hairline-box px-2.5 py-1 font-mono-state text-[9px] text-[#E9E2D7]"
          >
            {speakDetached ? 'ATTACH' : 'DETACH'}
          </button>
        </div>

        <div className="relative h-64 hairline-box bg-[#08090D]/80 flex items-end justify-between px-4 pb-3 overflow-hidden">
          {/* Dynamic lengthy flexible tube */}
          <svg viewBox="0 0 360 220" fill="none" className="pointer-events-none absolute inset-0 h-full w-full z-20">
            <path
              d={
                speakDetached
                  ? 'M112 128 Q135 195, 152 215'
                  : `M112 128 C135 218, 240 218, 274 ${132 - speakInflation * 24}`
              }
              stroke="#A7AAA6"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>

          {/* Cylinder + animated gauge needle */}
          <div className="relative">
            <img
              src="/assets/helium-cylinder/cylinder-chrome-rig.png"
              alt="Cylinder"
              className="h-44 w-auto object-contain"
            />
            <svg width="24" height="24" viewBox="0 0 24 24" className="absolute top-6 left-11">
              <circle cx="12" cy="12" r="9" fill="#E9E2D7" stroke="#A7AAA6" strokeWidth="1.5" />
              <g transform={`translate(12,12) rotate(${needleDeg})`}>
                <line x1="0" y1="2" x2="0" y2="-6" stroke="#D2542A" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          {/* Balloon */}
          <img
            src="/assets/balloon/balloon-ember-translucent.png"
            alt="Balloon"
            className="h-40 w-auto object-contain mb-8 transition-transform duration-300"
            style={{
              transform: `translateY(${speakDetached ? -48 : 0}px) scale(${0.5 + speakInflation * 0.55})`,
              transformOrigin: 'bottom center',
            }}
          />
        </div>

        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={speakInflation}
          onChange={(e) => setSpeakInflation(parseFloat(e.target.value))}
          className="w-full accent-[#D2542A]"
        />
      </section>

      {/* 2. Upload: Separated Envelope -> Lantern + 2.5D Cloud Occlusion */}
      <section className="space-y-3 pb-8">
        <h2 className="font-mono-state text-[11px] text-[#BFC6D0]">
          02 · UPLOAD (ENVELOPE → LANTERN → 2.5D CLOUD FLIGHT)
        </h2>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['open-env', '1. Open Env'],
              ['paper-in', '2. Paper In'],
              ['sealed', '3. Sealed'],
              ['in-lantern', '4. In Lantern'],
              ['closed-lit', '5. Closed & Lit'],
              ['cloud-flight', '6. Cloud Flight'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setUploadStage(id)}
              className={`px-2 py-1 font-mono-state text-[9px] hairline-box ${
                uploadStage === id ? 'border-[#D2542A] text-[#E9E2D7]' : 'text-[#8C8578]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative h-64 hairline-box bg-[#08090D]/80 flex items-center justify-center overflow-hidden">
          {/* 3-Layer 2.5D Cloud Depth (distant, midground, foreground occlusion) */}
          {uploadStage === 'cloud-flight' && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-6 h-12 bg-gradient-to-b from-transparent via-[#101725]/45 to-transparent blur-lg z-0" />
              <div className="pointer-events-none absolute inset-x-0 top-16 h-16 bg-gradient-to-b from-transparent via-[#101725]/65 to-transparent blur-md z-10" />
              <div className="pointer-events-none absolute inset-x-0 top-10 h-20 bg-gradient-to-b from-transparent via-[#101725]/85 to-transparent blur-md z-20" />
            </>
          )}

          {/* Lantern shell (stages 4-6) */}
          {(uploadStage === 'in-lantern' || uploadStage === 'closed-lit' || uploadStage === 'cloud-flight') && (
            <div
              className="relative flex items-center justify-center transition-transform duration-700"
              style={{
                transform: uploadStage === 'cloud-flight' ? 'translateY(-32px) scale(0.72)' : 'scale(1)',
              }}
            >
              <img
                src="/assets/lantern/sky-lantern.png"
                alt="Lantern outer shell"
                className="h-52 w-auto object-contain"
              />
              {/* Sealed envelope visibly inside the translucent lantern */}
              <div className="absolute bottom-14 w-16 h-11 bg-[#E9E2D7]/90 border border-[#A7AAA6] flex items-center justify-center shadow">
                <div className="h-3 w-3 rounded-full bg-[#D2542A]" />
              </div>
            </div>
          )}

          {/* Separated Envelope (stages 1-3) */}
          {(uploadStage === 'open-env' || uploadStage === 'paper-in' || uploadStage === 'sealed') && (
            <div className="relative w-48 h-32 hairline-box bg-[#1A1815] flex items-center justify-center">
              {uploadStage !== 'sealed' && (
                <div
                  className="absolute w-36 h-24 bg-[#E9E2D7] p-2 text-[9px] text-[#1B1815] transition-transform duration-500"
                  style={{
                    transform: uploadStage === 'open-env' ? 'translateY(-28px)' : 'translateY(6px) scale(0.92)',
                  }}
                >
                  Handwritten Note
                </div>
              )}
              <div
                className="absolute inset-x-0 top-0 h-14 bg-[#24211D] border-b border-[#A7AAA6]/30 origin-top transition-transform duration-500"
                style={{ transform: uploadStage === 'sealed' ? 'scaleY(1)' : 'scaleY(-0.55)' }}
              />
              {uploadStage === 'sealed' && (
                <div className="z-10 h-6 w-6 rounded-full bg-[#D2542A] border border-[#E3B23C]/40" />
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. Write: Parchment + User Text + Lighter Below + Organic Burn */}
      <section className="space-y-3 pb-10">
        <div className="flex items-center justify-between">
          <h2 className="font-mono-state text-[11px] text-[#BFC6D0]">
            03 · WRITE (PARCHMENT + LIGHTER BELOW + ORGANIC BURN)
          </h2>
          <span className="font-mono-state text-[10px] text-[#D2542A]">
            {Math.round(writeBurn * 100)}%
          </span>
        </div>

        <div className="relative h-64 hairline-box bg-[#08090D]/80 flex items-center justify-center overflow-hidden">
          <div
            className="relative w-36 h-44 p-3 text-[#1B1815] overflow-hidden bg-cover bg-center"
            style={{ backgroundImage: 'url("/assets/letter/parchment-cotton.jpg")' }}
          >
            <p className="font-letter text-[11px] leading-snug">
              I don&apos;t need to carry this anymore.
            </p>
            {/* Organic upward char & ember edge */}
            {writeBurn > 0 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#08090D] border-t-4 border-[#D2542A] transition-all duration-200"
                style={{ height: `${writeBurn * 100}%` }}
              />
            )}
          </div>
          {writeBurn < 0.15 && (
            <img
              src="/assets/fire/vintage-lighter.png"
              alt="Lighter below paper"
              className="absolute bottom-1 right-16 h-16 w-auto object-contain"
            />
          )}
        </div>

        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={writeBurn}
          onChange={(e) => setWriteBurn(parseFloat(e.target.value))}
          className="w-full accent-[#D2542A]"
        />
      </section>
    </div>
  );
}
