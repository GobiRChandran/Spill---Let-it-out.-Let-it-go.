import { useEffect, useRef, useState } from 'react';

type PreviewMode = 'speak' | 'upload';

const SPEAK_STATES = [
  '1. Idle',
  '2. Beginning inflation',
  '3. Partial inflation',
  '4. Full inflation',
  '5. Maximum inflation',
  '6. Settling',
  '7. Detachment',
  '8. Floating',
  '9. Distant',
  '10. Disappearing',
] as const;

const UPLOAD_STATES = [
  '1. Closed envelope',
  '2. Envelope opening',
  '3. Paper emerging',
  '4. Handwritten image',
  '5. Paper sliding in',
  '6. Envelope closing',
  '7. Ember wax seal',
  '8. Balloon attaching',
  '9. Balloon lifting',
  '10. Flying together',
  '11. Distant',
  '12. Disappeared',
] as const;

interface HighFidelityPreviewProps {
  onExit: () => void;
}

export function HighFidelityPreview({ onExit }: HighFidelityPreviewProps) {
  const [mode, setMode] = useState<PreviewMode>('speak');
  const [speakIdx, setSpeakIdx] = useState(0);
  const [uploadIdx, setUploadIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [manualInflation, setManualInflation] = useState<number | null>(null);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [timeSec, setTimeSec] = useState(0);

  const rafRef = useRef<number | null>(null);

  // Ambient RAF for organic sway & pendulum
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      if (!document.hidden) {
        setTimeSec((now - start) / 1000);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Auto-play sequence
  useEffect(() => {
    if (!isPlaying) return;
    const maxIdx = mode === 'speak' ? SPEAK_STATES.length - 1 : UPLOAD_STATES.length - 1;
    const interval = window.setInterval(() => {
      if (mode === 'speak') {
        setSpeakIdx((prev) => {
          if (prev >= maxIdx) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      } else {
        setUploadIdx((prev) => {
          if (prev >= maxIdx) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
    }, Math.round(950 / speed));

    return () => window.clearInterval(interval);
  }, [isPlaying, mode, speed]);

  const handleReset = () => {
    setIsPlaying(false);
    setManualInflation(null);
    if (mode === 'speak') setSpeakIdx(0);
    else setUploadIdx(0);
  };

  // Compute Speak visual parameters
  const speakInflationMap = [0.04, 0.22, 0.52, 0.82, 1.0, 0.96, 0.96, 0.88, 0.58, 0.35];
  const inflation = manualInflation !== null ? manualInflation : speakInflationMap[speakIdx];
  const isDetached = speakIdx >= 6;
  const speakRiseY = speakIdx === 7 ? -90 : speakIdx === 8 ? -210 : speakIdx === 9 ? -340 : 0;
  const speakOpacity = speakIdx === 9 ? 0.12 : speakIdx === 8 ? 0.68 : 1;
  const speakSwayX = speakIdx >= 7 ? Math.sin(timeSec * 1.1) * 14 : Math.sin(timeSec * 0.7) * 2;
  const speakWobble = speakIdx === 5 || speakIdx === 6 ? Math.sin(timeSec * 5) * 2.5 : 0;

  // Compute Upload visual parameters
  const envOpen = uploadIdx >= 1 && uploadIdx <= 4;
  const paperOut = uploadIdx === 2 || uploadIdx === 3;
  const paperIn = uploadIdx === 4;
  const sealed = uploadIdx >= 6;
  const balloonAttached = uploadIdx >= 7;
  const uploadRiseY = uploadIdx === 8 ? -70 : uploadIdx === 9 ? -170 : uploadIdx === 10 ? -290 : uploadIdx === 11 ? -420 : 0;
  const uploadScale = uploadIdx === 10 ? 0.62 : uploadIdx === 11 ? 0.35 : 1;
  const uploadOpacity = uploadIdx === 11 ? 0 : uploadIdx === 10 ? 0.65 : 1;
  const uploadSwayX = uploadIdx >= 8 ? Math.sin(timeSec * 0.95) * 14 : 0;
  const uploadPendulum = uploadIdx >= 8 ? Math.sin(timeSec * 1.4) * 3.5 : 0;

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 py-8 md:px-12 overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between z-20">
        <button
          type="button"
          onClick={onExit}
          className="font-mono-state text-[11px] text-[#8C8578] hover:text-[#E8E0D2]"
        >
          ← EXIT PREVIEW
        </button>
        <span className="font-mono-state text-[10px] text-[#D2542A]">
          {mode === 'speak' ? SPEAK_STATES[speakIdx] : UPLOAD_STATES[uploadIdx]}
        </span>
      </header>

      {/* Main Stage */}
      <main className="relative my-auto flex w-full flex-1 items-center justify-center">
        {mode === 'speak' ? (
          <div className="relative w-full max-w-lg h-[440px] flex items-end justify-between px-4">
            {/* Long U-curved flexible pipe from cylinder to balloon neck */}
            <svg
              viewBox="0 0 360 260"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full z-10"
            >
              <path
                d={
                  isDetached
                    ? 'M118 148 Q145 215, 165 245'
                    : `M118 148 C150 235, 235 235, ${268 + speakSwayX * 0.25} ${165 - inflation * 22}`
                }
                stroke="#A7AAA6"
                strokeWidth="2.6"
                strokeOpacity={isDetached ? 0.45 : 0.88}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>

            {/* PNG Chrome Helium Cylinder anchored bottom-left */}
            <div
              className="transition-opacity duration-700"
              style={{ opacity: isDetached ? 0.22 : 1 }}
            >
              <img
                src="/assets/helium-cylinder/cylinder-chrome-rig.png"
                alt="Helium cylinder"
                className="h-64 md:h-72 w-auto object-contain select-none"
              />
            </div>

            {/* PNG Translucent Ember Balloon occupying upper-right visual space */}
            <div
              className="mb-20 md:mb-24 transition-all duration-700 ease-out"
              style={{
                opacity: speakOpacity,
                transform: `translate3d(${speakSwayX}px, ${speakRiseY}px, 0) rotate(${speakWobble}deg) scale(${0.45 + inflation * 0.65})`,
                transformOrigin: 'bottom center',
              }}
            >
              <img
                src="/assets/balloon/balloon-ember-translucent.png"
                alt="Translucent Ember balloon"
                className="h-56 md:h-64 w-auto object-contain select-none"
              />
            </div>
          </div>
        ) : (
          <div
            className="relative flex flex-col items-center transition-all duration-700 ease-out"
            style={{
              opacity: uploadOpacity,
              transform: `translate3d(${uploadSwayX}px, ${uploadRiseY}px, 0) rotate(${uploadPendulum}deg) scale(${uploadScale})`,
            }}
          >
            {/* PNG Translucent Ember Balloon + Visible String */}
            {balloonAttached && (
              <div className="-mb-3 flex flex-col items-center">
                <img
                  src="/assets/balloon/balloon-ember-translucent.png"
                  alt="Balloon"
                  className="h-36 w-auto object-contain select-none"
                />
              </div>
            )}

            {/* Physical Envelope */}
            <div className="relative w-64 h-40 hairline-box bg-[#1A1815] shadow-[16px_22px_44px_rgba(0,0,0,0.8)] flex items-center justify-center">
              {(paperOut || paperIn) && (
                <div
                  className="absolute w-48 h-32 bg-[#E8E0D2] p-3 text-[#1B1815] shadow-md transition-transform duration-700"
                  style={{
                    transform: paperOut ? 'translateY(-44px)' : 'translateY(8px) scale(0.92)',
                  }}
                >
                  <p className="font-letter text-xs italic text-[#1B1815]/80">
                    &ldquo;I don&apos;t need to carry this anymore.&rdquo;
                  </p>
                  <span className="mt-3 block font-mono-state text-[8px] text-[#D2542A]">
                    SAMPLE PREVIEW
                  </span>
                </div>
              )}

              {/* Flap */}
              <div
                className="absolute inset-x-0 top-0 h-16 border-b border-[#A7AAA6]/25 bg-[#24211D] origin-top transition-transform duration-500"
                style={{ transform: envOpen ? 'scaleY(-0.55)' : 'scaleY(1)' }}
              />

              {/* Ember Wax Seal */}
              {sealed && (
                <div className="z-10 h-7 w-7 rounded-full bg-[#D2542A] border border-[#E3B23C]/40 shadow-[0_4px_12px_rgba(210,84,42,0.45)] flex items-center justify-center">
                  <div className="h-3.5 w-3.5 rounded-full border border-[#0B0B0A]/25" />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Minimal bottom control rail */}
      <footer className="hairline-t pt-4 flex items-center justify-between z-20">
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          HIGH-FIDELITY PROTOTYPE · ASH &amp; SILVER
        </span>
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className="font-mono-state text-[10px] text-[#E8E0D2] hover:text-[#D2542A]"
        >
          {controlsOpen ? 'HIDE CONTROLS' : 'SHOW CONTROLS'}
        </button>
      </footer>

      {/* Discreet Dev-Only Preview Control Panel */}
      {controlsOpen && (
        <aside className="fixed bottom-16 right-4 z-50 w-72 hairline-box bg-[#0B0B0A]/95 p-3.5 space-y-3 text-xs shadow-2xl">
          <div className="flex gap-2">
            {(['speak', 'upload'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMode(m);
                }}
                className={`flex-1 py-1.5 font-mono-state text-[10px] hairline-box ${
                  mode === m ? 'border-[#D2542A] text-[#E8E0D2]' : 'text-[#8C8578]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="flex-1 py-1.5 font-mono-state text-[10px] hairline-box text-[#E8E0D2] hover:border-[#D2542A]"
            >
              {isPlaying ? 'PAUSE' : 'PLAY SEQUENCE'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 font-mono-state text-[10px] hairline-box text-[#8C8578] hover:text-[#E8E0D2]"
            >
              RESET
            </button>
          </div>

          <div>
            <div className="flex justify-between font-mono-state text-[9px] text-[#8C8578] mb-1">
              <span>STATE</span>
              <span>
                {mode === 'speak' ? `${speakIdx + 1}/${SPEAK_STATES.length}` : `${uploadIdx + 1}/${UPLOAD_STATES.length}`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={mode === 'speak' ? SPEAK_STATES.length - 1 : UPLOAD_STATES.length - 1}
              value={mode === 'speak' ? speakIdx : uploadIdx}
              onChange={(e) => {
                setIsPlaying(false);
                const v = parseInt(e.target.value, 10);
                if (mode === 'speak') setSpeakIdx(v);
                else setUploadIdx(v);
              }}
              className="w-full accent-[#D2542A]"
            />
          </div>

          {mode === 'speak' && (
            <div>
              <div className="flex justify-between font-mono-state text-[9px] text-[#8C8578] mb-1">
                <span>SIMULATED LOUDNESS / INFLATION</span>
                <span>{Math.round(inflation * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={inflation}
                onChange={(e) => setManualInflation(parseFloat(e.target.value))}
                className="w-full accent-[#E3B23C]"
              />
            </div>
          )}

          <div className="flex items-center justify-between font-mono-state text-[9px] text-[#8C8578]">
            <span>SPEED</span>
            <div className="flex gap-1.5">
              {[0.5, 1, 1.5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-0.5 hairline-box ${speed === s ? 'border-[#D2542A] text-[#E8E0D2]' : ''}`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
