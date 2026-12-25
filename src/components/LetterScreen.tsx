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
    audioManager.playPaperRustle();
    window.setTimeout(() => {
      setState('receiving');
      audioManager.playPaperRustle();
      window.setTimeout(() => {
        setState('sealing');
        audioManager.playWaxSealPress();
        audioManager.playIgnitionFlare();
        window.setTimeout(() => {
          setState('attaching');
          audioManager.playStringSlip();
          window.setTimeout(() => {
            setState('lifting');
            audioManager.playPaperRustle();
            audioManager.playAirLift();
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
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-6 py-8">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isAnimating}
          className="hairline-box px-3 py-1.5 font-mono-state text-[10px] text-[#BFC6D0] hover:text-[#E8E0D2] disabled:opacity-30 transition-colors"
        >
          ← Back
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]" />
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
          <div className="w-full max-w-md space-y-4 text-center">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl text-[#E9E2D7]">Upload a letter</h2>
            </div>
            {!imageUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-6 flex flex-col items-center justify-center gap-4 transition-opacity hover:opacity-90"
              >
                {/* Open, unsealed handmade envelope using actual envelope texture (no wax seal yet) */}
                <div className="relative w-56 h-36 overflow-hidden">
                  <img
                    src="/assets/envelope/envelope-handmade.png"
                    alt="Handmade envelope"
                    className="w-full h-auto object-cover object-top scale-110 select-none"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 52%, 50% 38%, 0 52%)' }}
                  />
                  <img
                    src="/assets/envelope/envelope-handmade.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-auto object-cover object-bottom select-none"
                    style={{ clipPath: 'polygon(0 38%, 50% 56%, 100% 38%, 100% 100%, 0 100%)' }}
                  />
                </div>
                <span className="hairline-box px-4 py-2 font-mono-state text-[10px] text-[#E9E2D7] hover:border-[#D2542A] transition-colors">
                  CHOOSE PHOTOGRAPHED LETTER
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
            {/* Folded Sky Lantern -> Note Inserted -> Burner Ignites -> Expands -> Floats Away */}
            <div
              className="relative flex flex-col items-center justify-center transition-transform duration-700 ease-out"
              style={{
                transform:
                  state === 'opening' || state === 'receiving' || state === 'sealing'
                    ? 'scaleX(0.8) scaleY(0.55)'
                    : 'scaleX(1) scaleY(1)',
                transformOrigin: 'bottom center',
              }}
            >
              <img
                src="/assets/lantern/sky-lantern.png"
                alt="Paper sky lantern"
                className="h-56 sm:h-64 w-auto object-contain select-none"
              />
              {/* Uploaded note slides in on opening, then is completely sealed/hidden inside the lantern */}
              {imageUrl && (state === 'opening' || state === 'receiving') && (
                <img
                  src={imageUrl}
                  alt="Uploaded handwritten letter"
                  className="pointer-events-none absolute top-16 w-20 h-16 object-cover rounded-sm transition-all duration-700"
                  style={{
                    transform:
                      state === 'opening'
                        ? 'translateY(-38px) scale(0.9)'
                        : 'translateY(12px) scale(0.6)',
                    opacity: state === 'opening' ? 1 : 0,
                  }}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom control rail */}
      <footer className="hairline-t pt-5 pb-2 flex items-center justify-center">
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
