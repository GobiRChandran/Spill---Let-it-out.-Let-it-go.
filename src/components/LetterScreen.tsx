import { useEffect, useRef, useState } from 'react';
import { EnvelopeFlightState } from '../machines/rantMachines';
import { MOTION_CONFIG } from '../config/motionConfig';
import { audioManager } from '../audio/audioManager';
import { OrigamiLantern } from './OrigamiLantern';

interface LetterScreenProps {
  onComplete: () => void;
  onBack: () => void;
  devWind?: number;
  onStateChange?: (state: EnvelopeFlightState) => void;
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function LetterScreen({
  onComplete,
  onBack,
  devWind = 0.15,
  onStateChange,
}: LetterScreenProps) {
  const [state, setState] = useState<EnvelopeFlightState>('closed');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [noteInsertProgress, setNoteInsertProgress] = useState(0);
  const [unfoldProgress, setUnfoldProgress] = useState(0);
  const [ignitionProgress, setIgnitionProgress] = useState(0);
  const [floatProgress, setFloatProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const isReleasingRef = useRef(false);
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

  const clearScheduled = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // Cleanup object URL, timers, crackle audio, and RAF on unmount or pagehide
  useEffect(() => {
    const cleanup = () => {
      clearScheduled();
      audioManager.setCrackleIntensity(0);
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
      }
      isReleasingRef.current = false;
    };
    window.addEventListener('pagehide', cleanup);
    return () => {
      window.removeEventListener('pagehide', cleanup);
      cleanup();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setFileError('Please choose a JPG, PNG, WebP, GIF, or HEIC image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('Image is too large. Please choose a file under 10 MB.');
      return;
    }

    setFileError(null);
    setNoteInsertProgress(0);
    setFloatProgress(0);
    setUnfoldProgress(0);
    setIgnitionProgress(0);
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    imageUrlRef.current = url;
    setImageUrl(url);
    audioManager.unlock();
    audioManager.playPaperRustle();
  };

  const handleRemove = () => {
    setFileError(null);
    setNoteInsertProgress(0);
    setFloatProgress(0);
    setUnfoldProgress(0);
    setIgnitionProgress(0);
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }
    setImageUrl(null);
  };

  const handleLightAndRelease = () => {
    if (!imageUrl || isReleasingRef.current) return;
    isReleasingRef.current = true;
    clearScheduled();
    setFileError(null);
    setNoteInsertProgress(0);
    setFloatProgress(0);
    setUnfoldProgress(0);
    setIgnitionProgress(0);
    audioManager.unlock();

    if (reducedMotion) {
      setState('receiving');
      setNoteInsertProgress(1);
      schedule(() => {
        setUnfoldProgress(1);
        setIgnitionProgress(1);
        setState('floating');
      }, 600);
      schedule(() => {
        setState('empty');
        handleRemove();
        isReleasingRef.current = false;
        onCompleteRef.current();
      }, MOTION_CONFIG.reducedMotionFadeMs);
      return;
    }

    // Pure paper-lantern-only sequence (NO envelope, NO wax seal):
    // 1. receiving (0..1550ms): uploaded handwritten note slides into the compact folded paper lantern
    // 2. attaching (1550..2450ms): warm burner ignition builds underneath the folded lantern
    // 3. lifting   (2450..5050ms): 4-stage real paper lantern unfolds, expands & holds briefly lit
    // 4. floating  (5050..12050ms): same glowing lantern rises through the 3 seamless cloud layers
    // 5. empty: cleanup object URL & transition to Check-in
    setState('receiving');
    audioManager.playPaperRustle();

    const insertMs = 1550;
    const insertStart = performance.now();
    const tickInsert = (now: number) => {
      if (document.hidden) {
        rafRef.current = requestAnimationFrame(tickInsert);
        return;
      }
      const p = Math.min(1, (now - insertStart) / insertMs);
      setNoteInsertProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tickInsert);
      } else {
        // Stage 2: Ignition from underneath the folded lantern
        setState('attaching');
        audioManager.playIgnitionFlare();
        audioManager.setCrackleIntensity(0.28);

        const igniteMs = 900;
        const igniteStart = performance.now();
        const tickIgnite = (nowIgnite: number) => {
          if (document.hidden) {
            rafRef.current = requestAnimationFrame(tickIgnite);
            return;
          }
          const ip = Math.min(1, (nowIgnite - igniteStart) / igniteMs);
          setIgnitionProgress(ip * 0.45);
          setUnfoldProgress(ip * 0.08);
          if (ip < 1) {
            rafRef.current = requestAnimationFrame(tickIgnite);
          } else {
            // Stage 3: Paper panels unfold & expand (2050ms) + brief expanded hold (550ms)
            setState('lifting');
            audioManager.playAirLift();
            audioManager.setCrackleIntensity(0.42);

            const unfoldMs = 2050;
            const holdMs = 550;
            const liftTotalMs = unfoldMs + holdMs;
            const liftStart = performance.now();
            const tickLift = (nowLift: number) => {
              if (document.hidden) {
                rafRef.current = requestAnimationFrame(tickLift);
                return;
              }
              const elapsed = nowLift - liftStart;
              const lp = Math.min(1, elapsed / liftTotalMs);

              const up = Math.min(1, elapsed / unfoldMs);
              setUnfoldProgress(0.08 + up * 0.92);
              setIgnitionProgress(0.45 + up * 0.55);

              if (lp < 1) {
                rafRef.current = requestAnimationFrame(tickLift);
              } else {
                // Stage 4: Continuous ascent through the 3 cloud layers
                setUnfoldProgress(1);
                setIgnitionProgress(1);
                setState('floating');
                audioManager.setCrackleIntensity(0.22);
                const floatStart = performance.now();
                const tickFloat = (nowFloat: number) => {
                  if (document.hidden) {
                    rafRef.current = requestAnimationFrame(tickFloat);
                    return;
                  }
                  const fp = Math.min(1, (nowFloat - floatStart) / MOTION_CONFIG.envelope.floatDurationMs);
                  setFloatProgress(fp);
                  if (fp > 0.65) {
                    audioManager.setCrackleIntensity(Math.max(0, 0.22 * (1 - (fp - 0.65) / 0.35)));
                  }
                  if (fp < 1) {
                    rafRef.current = requestAnimationFrame(tickFloat);
                  } else {
                    audioManager.setCrackleIntensity(0);
                    setState('empty');
                    handleRemove();
                    isReleasingRef.current = false;
                    onCompleteRef.current();
                  }
                };
                rafRef.current = requestAnimationFrame(tickFloat);
              }
            };
            rafRef.current = requestAnimationFrame(tickLift);
          }
        };
        rafRef.current = requestAnimationFrame(tickIgnite);
      }
    };
    rafRef.current = requestAnimationFrame(tickInsert);
  };

  const isAnimating = state !== 'closed';
  const isInsertingNote = state === 'receiving';
  const isIgnitingBase = state === 'attaching';

  // Floating physics (eased rise, gentle lateral sway, damped pendulum)
  const easedRise = floatProgress * floatProgress * (3 - 2 * floatProgress);
  const riseY = -easedRise * 440;
  const swayX = Math.sin(floatProgress * Math.PI * 2.2) * 16 + devWind * 36 * floatProgress;
  const pendulumDeg = Math.sin(floatProgress * Math.PI * 3) * 3.8 * (1 - floatProgress * 0.45);
  const floatScale = 1 - floatProgress * 0.54;
  const floatOpacity = floatProgress > 0.65 ? Math.max(0, 1 - (floatProgress - 0.65) / 0.35) : 1;

  // Uploaded note genuinely slides down behind the upper edge of the folded paper lantern
  const slideEased = easeInOutCubic(noteInsertProgress);
  const noteTranslateY = -92 + slideEased * 108; // starts clearly above top opening, settles deep inside
  const noteScale = 0.92 - slideEased * 0.34;
  const noteRotate = -2.2 * (1 - slideEased);
  const noteOpacity =
    noteInsertProgress < 0.58
      ? 1
      : Math.max(0, 1 - (noteInsertProgress - 0.58) / 0.34);

  // Subtle warm ignition glow rising from underneath the bamboo burner hoop during Stage 2
  const baseIgnitionGlow = isIgnitingBase
    ? Math.min(1, ignitionProgress / 0.45) * 0.85
    : state === 'lifting'
      ? 0.45 * (1 - unfoldProgress)
      : 0;

  return (
    <div className="screen-shell relative flex min-h-dvh w-full flex-col justify-between">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isAnimating}
          className="btn-nav"
        >
          ← Back
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]" />
      </header>

      {/* Center: Compact Folded Paper Lantern / Image Preview / Paper-Lantern-Only Sequence */}
      <main className="my-auto flex w-full flex-col items-center justify-center py-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload handwritten letter"
        />

        {!isAnimating ? (
          <div className="w-full max-w-md space-y-5 text-center">
            <h2 className="heading-screen">Upload a letter</h2>

            {!imageUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group w-full py-4 flex flex-col items-center justify-center gap-5 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#D2542A] focus-visible:outline-offset-4 rounded"
              >
                {/* Initial state: compact folded paper lantern (NO envelope) */}
                <div className="relative flex h-56 w-56 items-center justify-center transition-transform duration-300 ease-out group-hover:-translate-y-1 group-active:scale-[0.985]">
                  <img
                    src="/assets/lantern/lantern-folded.png"
                    alt="Compact folded paper lantern"
                    className="h-full w-full object-contain select-none"
                  />
                </div>
                <span className="btn-secondary px-5">
                  Choose photographed letter
                </span>
              </button>
            ) : (
              <div className="space-y-4">
                <div className="relative mx-auto flex max-h-[44dvh] w-full max-w-sm items-center justify-center overflow-hidden rounded-[4px] border border-[#A7AAA6]/20 bg-[#0B0B0A]/45 p-2">
                  <img
                    src={imageUrl}
                    alt="Uploaded handwritten letter"
                    className="max-h-[40dvh] w-auto max-w-full rounded-[2px] object-contain"
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-nav flex-1 max-w-[140px]"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="btn-nav flex-1 max-w-[140px] hover:border-[#D2542A]"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {fileError && (
              <p role="alert" className="mx-auto max-w-xs text-xs text-[#D2542A]">
                {fileError}
              </p>
            )}
          </div>
        ) : (
          <div
            className="relative flex flex-col items-center transition-opacity duration-[1200ms]"
            style={{
              opacity: reducedMotion && state === 'floating' ? 0 : floatOpacity,
              transform: `translate3d(${swayX}px, ${riseY}px, 0) rotate(${pendulumDeg}deg) scale(${floatScale})`,
            }}
          >
            <div className="relative flex h-64 w-60 items-center justify-center sm:h-72 sm:w-64">
              {/* Warm amber ignition flare underneath the bottom wire ring */}
              {baseIgnitionGlow > 0.01 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 left-1/2 h-24 w-28 -translate-x-1/2 rounded-full"
                  style={{
                    opacity: baseIgnitionGlow,
                    background:
                      'radial-gradient(ellipse 64% 58% at 50% 62%, rgba(255,232,162,0.92) 0%, rgba(238,136,48,0.52) 44%, rgba(210,84,42,0) 78%)',
                  }}
                />
              )}

              {isInsertingNote ? (
                /* Stage 1: Uploaded handwritten note slides directly INTO the compact folded paper lantern */
                <div className="relative h-60 w-56 sm:h-64 sm:w-60" style={{ transformOrigin: 'center 88%' }}>
                  {/* Back layer of compact folded lantern */}
                  <img
                    src="/assets/lantern/lantern-folded.png"
                    alt="Compact folded paper lantern"
                    className="pointer-events-none absolute inset-0 z-0 h-full w-full object-contain select-none"
                    style={{
                      transformOrigin: 'center 88%',
                      transform: 'scale(0.84)',
                    }}
                  />

                  {/* Uploaded handwritten note descending behind the front paper wall */}
                  {imageUrl && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 bottom-[14%] z-10 flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src={imageUrl}
                        alt=""
                        className="h-24 w-[72px] rounded-[2px] border border-[#E8E0D2]/30 object-cover"
                        style={{
                          opacity: noteOpacity,
                          transform: `translate3d(-2%, ${noteTranslateY}%, 0) rotate(${noteRotate}deg) scale(${noteScale})`,
                        }}
                      />
                    </div>
                  )}

                  {/* Front lower paper wall sliced from SAME lantern-folded.png so note genuinely disappears INSIDE */}
                  <img
                    src="/assets/lantern/lantern-folded.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full object-contain select-none"
                    style={{
                      transformOrigin: 'center 88%',
                      transform: 'scale(0.84)',
                      clipPath: 'inset(21% 0% 0% 0%)',
                    }}
                  />
                </div>
              ) : (
                /* Stages 2–4: Continuous 4-stage real paper lantern ignition, unfolding, hold & ascent */
                <OrigamiLantern
                  state={state}
                  unfoldProgress={unfoldProgress}
                  ignitionProgress={ignitionProgress}
                  reducedMotion={reducedMotion}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom control rail */}
      <footer className="hairline-t pt-5 pb-1 flex items-center justify-center">
        {!isAnimating && (
          <button
            type="button"
            onClick={handleLightAndRelease}
            disabled={!imageUrl}
            className="btn-primary"
          >
            Light &amp; Release
          </button>
        )}
      </footer>
    </div>
  );
}
