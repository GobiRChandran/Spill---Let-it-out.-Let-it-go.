import { useEffect, useRef, useState } from 'react';
import { EnvelopeFlightState } from '../machines/rantMachines';
import { MOTION_CONFIG } from '../config/motionConfig';
import { audioManager } from '../audio/audioManager';

interface LetterScreenProps {
  onComplete: () => void;
  onBack: () => void;
  devWind?: number;
  onStateChange?: (state: EnvelopeFlightState) => void;
}

export function LetterScreen({
  onComplete,
  onBack,
  devWind = 0.15,
  onStateChange,
}: LetterScreenProps) {
  const [state, setState] = useState<EnvelopeFlightState>('closed');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [floatProgress, setFloatProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Revoke object URL on unmount or pagehide
  useEffect(() => {
    const cleanup = () => {
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
      }
    };
    window.addEventListener('pagehide', cleanup);
    return () => {
      window.removeEventListener('pagehide', cleanup);
      cleanup();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    imageUrlRef.current = url;
    setImageUrl(url);
    e.target.value = '';
  };

  const handleRemove = () => {
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }
    setImageUrl(null);
  };

  const handleSealAndRelease = () => {
    if (!imageUrl) return;
    audioManager.unlock();

    if (reducedMotion) {
      setState('opening');
      window.setTimeout(() => setState('sealing'), 400);
      window.setTimeout(() => setState('floating'), 800);
      window.setTimeout(() => {
        setState('empty');
        handleRemove();
        onCompleteRef.current();
      }, MOTION_CONFIG.reducedMotionFadeMs);
      return;
    }

    // Sequence: opening -> receiving -> sealing -> attaching -> lifting -> floating -> empty
    setState('opening');
    window.setTimeout(() => {
      setState('receiving');
      window.setTimeout(() => {
        setState('sealing');
        window.setTimeout(() => {
          setState('attaching');
          audioManager.playStringSlip();
          window.setTimeout(() => {
            setState('lifting');
            window.setTimeout(() => {
              setState('floating');
              const start = performance.now();
              const tick = (now: number) => {
                const p = Math.min(1, (now - start) / MOTION_CONFIG.envelope.floatDurationMs);
                setFloatProgress(p);
                if (p < 1) {
                  requestAnimationFrame(tick);
                } else {
                  setState('empty');
                  handleRemove();
                  onCompleteRef.current();
                }
              };
              requestAnimationFrame(tick);
            }, MOTION_CONFIG.envelope.liftMs);
          }, MOTION_CONFIG.envelope.attachMs);
        }, MOTION_CONFIG.envelope.sealMs);
      }, MOTION_CONFIG.envelope.receiveMs);
    }, MOTION_CONFIG.envelope.openMs);
  };

  const isAnimating = state !== 'closed';
  const riseY = -(floatProgress * floatProgress * (3 - 2 * floatProgress)) * 440;
  const swayX = Math.sin(floatProgress * Math.PI * 2.2) * 16 + devWind * 40 * floatProgress;
  const pendulumDeg = Math.sin(floatProgress * Math.PI * 3) * 4 * (1 - floatProgress * 0.5);
  const scale = 1 - floatProgress * 0.52;
  const opacity = floatProgress > 0.65 ? Math.max(0, 1 - (floatProgress - 0.65) / 0.35) : 1;

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 py-8 md:px-12">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isAnimating}
          className="font-mono-state text-[11px] text-[#8C8578] hover:text-[#E8E0D2] disabled:opacity-30 transition-colors"
        >
          ← BACK
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          {state}
        </span>
      </header>

      {/* Center: Upload frame or Envelope Flight */}
      <main className="my-auto flex w-full flex-col items-center justify-center py-6">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload handwritten letter"
        />

        {!isAnimating ? (
          <div className="w-full max-w-md space-y-4">
            {!imageUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[4/3] border border-dashed border-[#A7AAA6]/35 hover:border-[#E8E0D2]/60 flex flex-col items-center justify-center gap-3 p-6 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-[#D2542A]" />
                <span className="font-mono-state text-[11px] text-[#E8E0D2]">
                  CHOOSE PHOTOGRAPHED LETTER
                </span>
                <span className="text-xs text-[#8C8578]">
                  Stays in memory only. Never uploaded.
                </span>
              </button>
            ) : (
              <div className="space-y-3">
                <div className="relative w-full aspect-[4/3] hairline-box bg-[#141311] overflow-hidden flex items-center justify-center">
                  <img
                    src={imageUrl}
                    alt="Uploaded handwritten letter"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-mono-state text-[10px] text-[#8C8578] hover:text-[#E8E0D2]"
                  >
                    REPLACE
                  </button>
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="font-mono-state text-[10px] text-[#8C8578] hover:text-[#D2542A]"
                  >
                    REMOVE
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            className="relative flex flex-col items-center transition-opacity duration-[1500ms]"
            style={{
              opacity: reducedMotion && state === 'floating' ? 0 : opacity,
              transform: `translate3d(${swayX}px, ${riseY}px, 0) rotate(${pendulumDeg}deg) scale(${scale})`,
            }}
          >
            {/* Atmospheric cloud layer for 3D depth during flight */}
            {state === 'floating' && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-1/4 h-28 bg-gradient-to-b from-transparent via-[#101725]/65 to-transparent blur-xl z-20"
              />
            )}
            {/* Stage 1: Handmade Envelope (opening -> receiving -> sealing) */}
            {(state === 'opening' || state === 'receiving' || state === 'sealing') && (
              <div className="relative flex flex-col items-center justify-center">
                {imageUrl && state !== 'sealing' && (
                  <img
                    src={imageUrl}
                    alt="Uploaded handwritten letter"
                    className="w-40 h-28 object-cover shadow-md transition-transform duration-700 z-10"
                    style={{
                      transform: state === 'receiving' ? 'translateY(28px) scale(0.82)' : 'translateY(-16px)',
                    }}
                  />
                )}
                <img
                  src="/assets/envelope/envelope-handmade.jpg"
                  alt="Handmade envelope"
                  className="w-56 h-auto object-contain shadow-xl"
                />
              </div>
            )}

            {/* Stage 2: Transparent PNG Glowing Sky Lantern carrying the sealed envelope (attaching -> lifting -> floating) */}
            {(state === 'attaching' || state === 'lifting' || state === 'floating') && (
              <div className="relative flex flex-col items-center justify-center">
                <img
                  src="/assets/lantern/sky-lantern.png"
                  alt="Glowing sky lantern"
                  className="h-60 sm:h-64 w-auto object-contain select-none"
                />
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute top-16 w-20 h-16 object-cover opacity-55 rounded-sm"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom control rail */}
      <footer className="hairline-t pt-5 pb-2 bg-gradient-to-t from-[#0B0B0A] via-[#0B0B0A]/90 to-transparent flex items-center justify-between">
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          PRIVATE. NOTHING IS STORED.
        </span>
        {!isAnimating && (
          <button
            type="button"
            onClick={handleSealAndRelease}
            disabled={!imageUrl}
            className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] disabled:opacity-30 hover:border-[#D2542A] inline-flex items-center gap-2.5 transition-colors"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
            SEAL &amp; RELEASE
          </button>
        )}
      </footer>
    </div>
  );
}
