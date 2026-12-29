import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceBalloonState } from '../machines/rantMachines';
import { LiveLoudnessManager } from '../audio/liveLoudnessManager';
import { computeBalloonTransform } from '../adapters/BalloonAdapter';
import { MOTION_CONFIG } from '../config/motionConfig';
import { audioManager } from '../audio/audioManager';

interface VoiceScreenProps {
  onComplete: () => void;
  onBack: () => void;
  devInflation?: number | null;
  devWind?: number;
  onStateChange?: (state: VoiceBalloonState) => void;
}

function formatTimecode(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function VoiceScreen({
  onComplete,
  onBack,
  devInflation = null,
  devWind = 0.15,
  onStateChange,
}: VoiceScreenProps) {
  const [state, setState] = useState<VoiceBalloonState>('idle');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [inflation, setInflation] = useState(0);
  const [liveRms, setLiveRms] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [detachProgress, setDetachProgress] = useState(0);
  const [floatProgress, setFloatProgress] = useState(0);
  const [timeSec, setTimeSec] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const loudnessRef = useRef<LiveLoudnessManager | null>(null);
  const rafRef = useRef<number | null>(null);
  const motionRafRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cylinderImgRef = useRef<HTMLImageElement | null>(null);
  const balloonKnotRef = useRef<HTMLDivElement | null>(null);
  const [tubePoints, setTubePoints] = useState<{
    sx: number;
    sy: number;
    ex: number;
    ey: number;
  } | null>(null);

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

  // Cleanup mic, gas-flow, audio ducking & all RAF loops on unmount
  useEffect(() => {
    return () => {
      loudnessRef.current?.stop();
      audioManager.stopGasFlow();
      audioManager.setMicLive(false);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (motionRafRef.current !== null) cancelAnimationFrame(motionRafRef.current);
    };
  }, []);

  // Timecode ticker while listening
  useEffect(() => {
    if (state !== 'listening') return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => prev + 250);
    }, 250);
    return () => window.clearInterval(interval);
  }, [state]);

  // Ambient time for subtle sway
  useEffect(() => {
    let start = performance.now();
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

  const handleArmAndListen = async () => {
    audioManager.unlock();
    audioManager.playRelayClick();
    setPermissionDenied(false);
    setState('armed');

    const manager = new LiveLoudnessManager();
    loudnessRef.current = manager;

    try {
      await manager.start({
        onCalibrating: () => {
          audioManager.setMicLive(true);
          setState('listening');
        },
        onLevel: (level, rawRms) => {
          setInflation(level);
          setLiveRms(Math.min(1, rawRms / 0.08));
          audioManager.setGasFlowIntensity(Math.min(1, rawRms / 0.08));
        },
        onPause: () => {
          setLiveRms(0);
          audioManager.setGasFlowIntensity(0);
          setState('paused');
        },
        onResume: () => {
          setState('listening');
        },
      });
    } catch {
      setLiveRms(0);
      audioManager.stopGasFlow();
      audioManager.setMicLive(false);
      setPermissionDenied(true);
      setState('idle');
    }
  };

  const handleRelease = () => {
    loudnessRef.current?.stop();
    setLiveRms(0);
    audioManager.stopGasFlow();
    audioManager.setMicLive(false);
    audioManager.playStringSlip();
    audioManager.playAirLift();
    setPermissionDenied(false);
    setState('stopped');

    if (reducedMotion) {
      setState('floating');
      window.setTimeout(() => {
        setState('empty');
        window.setTimeout(() => {
          onCompleteRef.current();
        }, MOTION_CONFIG.voice.emptyHoldMs);
      }, MOTION_CONFIG.reducedMotionFadeMs);
      return;
    }

    // 600ms damped wobble -> floating (7s) -> empty
    setState('detaching');
    const detachStart = performance.now();
    const detachTick = (now: number) => {
      const p = Math.min(1, (now - detachStart) / MOTION_CONFIG.voice.detachWobbleMs);
      setDetachProgress(p);
      if (p < 1) {
        motionRafRef.current = requestAnimationFrame(detachTick);
      } else {
        setState('floating');
        const floatStart = performance.now();
        const floatTick = (fn: number) => {
          const fp = Math.min(1, (fn - floatStart) / MOTION_CONFIG.voice.floatDurationMs);
          setFloatProgress(fp);
          if (fp < 1) {
            motionRafRef.current = requestAnimationFrame(floatTick);
          } else {
            motionRafRef.current = null;
            setState('empty');
          }
        };
        motionRafRef.current = requestAnimationFrame(floatTick);
      }
    };
    motionRafRef.current = requestAnimationFrame(detachTick);
  };

  const handleReset = () => {
    setInflation(0);
    setElapsedMs(0);
    setDetachProgress(0);
    setFloatProgress(0);
    setPermissionDenied(false);
    setState('idle');
  };

  const effectiveInflation = devInflation !== null ? devInflation : inflation;
  const clampedInflation = Math.max(0, Math.min(1, effectiveInflation));
  const transform = computeBalloonTransform({
    inflation: clampedInflation,
    isListening: state === 'listening',
    detachProgress,
    floatProgress,
    wind: devWind,
    time: timeSec,
  });

  const isDetachedOrFlying = state === 'detaching' || state === 'floating' || state === 'empty';
  const isFloatingOrEmpty = state === 'floating' || state === 'empty';

  // Continuous interpolation — no abrupt jumps at any inflation threshold
  const shapeFill = smoothstep(0, 0.55, clampedInflation);
  const fullFill = smoothstep(0.25, 1, clampedInflation);
  const flightShrink = 1 - floatProgress * 0.56;
  const balloonScaleX = (0.72 + 0.28 * shapeFill + 0.34 * fullFill) * flightShrink;
  const balloonScaleY = (0.75 + 0.25 * shapeFill + 0.34 * fullFill) * flightShrink;
  const restTiltDeg = 6 * (1 - smoothstep(0, 0.45, clampedInflation));

  // Generous overlapping cross-fade so both states blend smoothly without popping
  const deflatedOpacity = isDetachedOrFlying ? 0 : 1 - smoothstep(0.12, 0.44, clampedInflation);
  const inflatedOpacity = isDetachedOrFlying ? 1 : smoothstep(0.04, 0.34, clampedInflation);

  // Smoothly track the knot upward from deflated knot (17%) to inflated knot (34.5%, measured 33.2% + collar center)
  const knotBottomPct = 17 + smoothstep(0.04, 0.38, clampedInflation) * 17.5;

  // Dynamic nozzle anchor keeps the flexible tube connected throughout inflation
  const nozzleOffsetX = transform.translateX * 0.28;
  const nozzleEndX = 274 + nozzleOffsetX;
  const nozzleEndY = 178 - clampedInflation * 28 + transform.translateY * 0.12;

  // Measure actual DOM rects so the flexible rubber hose locks onto the brass nozzle tip & balloon knot
  const updateTube = useCallback(() => {
    const stage = stageRef.current;
    const cyl = cylinderImgRef.current;
    const knot = balloonKnotRef.current;
    if (!stage || !cyl || !knot) return;
    const sRect = stage.getBoundingClientRect();
    const cRect = cyl.getBoundingClientRect();
    const kRect = knot.getBoundingClientRect();
    if (sRect.width === 0 || cRect.width === 0) return;

    // Compute actual object-contain rendered rect inside cRect so resize/flex-shrink never drifts the anchor
    const natRatio = (cyl.naturalWidth || 864) / (cyl.naturalHeight || 1152);
    const boxRatio = cRect.width / cRect.height;
    const imgW = boxRatio > natRatio ? cRect.height * natRatio : cRect.width;
    const imgH = boxRatio > natRatio ? cRect.height : cRect.width / natRatio;
    const imgLeft = cRect.left - sRect.left + (cRect.width - imgW) / 2;
    const imgTop = cRect.top - sRect.top + (cRect.height - imgH) / 2;

    // Exact measured regulator outlet right after clipped cylinder collar in cylinder-chrome-rig.png (864x1152): x=64.0%, y=16.5%
    const sx = imgLeft + imgW * 0.64;
    const sy = imgTop + imgH * 0.165;
    // Balloon knot anchor dot center
    const ex = kRect.left - sRect.left + kRect.width * 0.5;
    const ey = kRect.top - sRect.top + kRect.height * 0.5;
    setTubePoints((prev) => {
      if (
        prev &&
        Math.abs(prev.sx - sx) < 0.5 &&
        Math.abs(prev.sy - sy) < 0.5 &&
        Math.abs(prev.ex - ex) < 0.5 &&
        Math.abs(prev.ey - ey) < 0.5
      ) {
        return prev;
      }
      return { sx, sy, ex, ey };
    });
  }, []);

  useEffect(() => {
    updateTube();
    const ro = new ResizeObserver(() => requestAnimationFrame(updateTube));
    if (stageRef.current) ro.observe(stageRef.current);
    if (cylinderImgRef.current) ro.observe(cylinderImgRef.current);
    window.addEventListener('resize', updateTube);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateTube);
    };
  }, [updateTube, clampedInflation, state, timeSec, transform.translateX, transform.translateY]);

  const tubeStartX = tubePoints?.sx ?? 128;
  const tubeStartY = tubePoints?.sy ?? 78;
  const tubeEndX = tubePoints?.ex ?? nozzleEndX;
  const tubeEndY = tubePoints?.ey ?? nozzleEndY;

  // Natural catenary gravity sag curve leaving the brass regulator outward-down (zero sharp kink)
  const spanX = tubeEndX - tubeStartX;
  const sag = Math.max(28, 72 - clampedInflation * 28);
  const hosePath = isDetachedOrFlying
    ? `M${tubeStartX} ${tubeStartY} Q${tubeStartX + 12} ${tubeStartY + 68}, ${tubeStartX + 20} ${tubeStartY + 132}`
    : `M${tubeStartX} ${tubeStartY} C${tubeStartX + Math.max(24, spanX * 0.24)} ${tubeStartY + sag * 1.15}, ${tubeEndX - Math.max(24, spanX * 0.34)} ${tubeEndY + sag * 0.95}, ${tubeEndX} ${tubeEndY}`;

  return (
    <div className="screen-shell relative flex min-h-dvh w-full flex-col justify-between">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={state === 'detaching' || state === 'floating'}
          className="btn-nav"
        >
          ← Back
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]" />
      </header>

      {/* Center: Heading + Reactive Waveform + Grounded Cylinder + Rubber Hose */}
      <main className="mt-auto mb-3 flex w-full flex-col items-center justify-end gap-3">
        {state === 'empty' ? (
          <p className="heading-screen mb-4 text-center text-[#E9E2D7]">
            Let go.
          </p>
        ) : (
          <div className="mb-2 flex flex-col items-center gap-3 text-center">
            <h2 className="heading-screen">
              {state === 'listening' || state === 'armed' || state === 'paused'
                ? 'Spill away...'
                : 'Ready to listen'}
            </h2>
            {/* Subtle centered voice waveform responding to live RMS */}
            <div
              aria-hidden="true"
              className="flex h-10 items-center justify-center gap-[3px]"
            >
              {Array.from({ length: 23 }).map((_, idx) => {
                const distFromCenter = Math.abs(idx - 11) / 11;
                const envelope = Math.max(0.18, 1 - distFromCenter * 0.85);
                const wave =
                  state === 'listening'
                    ? 0.25 +
                      0.75 *
                        Math.max(liveRms, 0.12) *
                        (0.6 + 0.4 * Math.abs(Math.sin(timeSec * 6.5 + idx * 0.65)))
                    : 0.18 + 0.06 * Math.abs(Math.sin(timeSec * 1.4 + idx * 0.4));
                const hPx = Math.max(4, Math.round(36 * envelope * wave));
                return (
                  <span
                    key={idx}
                    className="w-[2px] rounded-full bg-[#E9E2D7] transition-[height,opacity] duration-100"
                    style={{
                      height: `${hPx}px`,
                      opacity: state === 'listening' ? 0.55 + envelope * 0.35 : 0.28,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div ref={stageRef} className="relative flex w-full max-w-lg items-end justify-between px-1 pb-2">
            {/* Single procedural dark matte flexible rubber hose with realistic depth & catenary sag */}
            <svg
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full z-0 overflow-visible"
            >
              {/* Outer dark shadow casing for depth against the moonlit hills */}
              <path
                d={hosePath}
                stroke="#0E1013"
                strokeWidth="6.4"
                strokeOpacity={isDetachedOrFlying ? 0.6 : 0.9}
                strokeLinecap="round"
                className="transition-[d] duration-500 ease-out"
              />
              {/* Matte charcoal flexible rubber hose body */}
              <path
                d={hosePath}
                stroke="#2C2F33"
                strokeWidth="4.4"
                strokeOpacity={isDetachedOrFlying ? 0.72 : 0.98}
                strokeLinecap="round"
              />
              {/* Subtle rubber texture grain along the body */}
              <path
                d={hosePath}
                stroke="#494D52"
                strokeWidth="2.0"
                strokeOpacity="0.32"
                strokeDasharray="2 3"
                strokeLinecap="round"
              />
              {/* Soft upper rim specular highlight / subtle live gas-flow pulse */}
              <path
                d={hosePath}
                stroke={state === 'listening' ? '#C9BCA6' : '#8A8E94'}
                strokeWidth="0.9"
                strokeOpacity={isDetachedOrFlying ? 0.22 : state === 'listening' ? 0.65 : 0.4}
                strokeDasharray={state === 'listening' ? '6 9' : undefined}
                strokeLinecap="round"
                className={state === 'listening' ? 'animate-gas-flow' : undefined}
              />
              {/* Brass regulator collar nut */}
              <circle
                cx={tubeStartX}
                cy={tubeStartY}
                r="3.6"
                fill="#A98C5E"
                stroke="#231E15"
                strokeWidth="1"
              />
              {/* Compact dark rubber sleeve at balloon knot while attached */}
              {!isDetachedOrFlying && (
                <circle
                  cx={tubeEndX}
                  cy={tubeEndY}
                  r="2.8"
                  fill="#2B2E31"
                  stroke="#0F1114"
                  strokeWidth="0.9"
                />
              )}
            </svg>

            {/* Transparent PNG Chrome Helium Cylinder grounded in lower-left (old short baked hose clipped off cleanly) */}
            <div
              className="relative z-10 transition-opacity duration-500"
              style={{ opacity: isFloatingOrEmpty ? 0.92 : 1 }}
            >
              <img
                ref={cylinderImgRef}
                onLoad={updateTube}
                src="/assets/helium-cylinder/cylinder-chrome-rig.png"
                alt="Helium cylinder"
                className="h-56 sm:h-64 w-auto object-contain select-none"
                style={{ clipPath: 'inset(0% 35.5% 0% 0%)' }}
              />
            </div>

            {/* Transparent PNG Translucent Ember Balloon driven by live RMS (hidden once empty) */}
            <div
              className="relative z-10 mb-20 flex flex-col items-center transition-opacity duration-[1500ms]"
              style={{
                opacity: state === 'empty' || (reducedMotion && isFloatingOrEmpty) ? 0 : transform.opacity,
                transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0) rotate(${transform.rotateDeg + restTiltDeg}deg) scale(${balloonScaleX}, ${balloonScaleY})`,
                transformOrigin: 'bottom center',
                pointerEvents: 'none',
              }}
            >
              {/* Smooth overlapping cross-fade: deflated knot flipped downward to match inflated nozzle */}
              <div className="relative h-56 sm:h-60 w-44 flex items-end justify-center">
                {/* Invisible knot anchor measured by ResizeObserver / RAF so hose stays clamped to the knot at every inflation level */}
                <div
                  ref={balloonKnotRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 h-1 w-1 -translate-x-1/2"
                  style={{ bottom: `${knotBottomPct}%` }}
                />
                <img
                  src="/assets/balloon/balloon-deflated.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
                  style={{
                    opacity: deflatedOpacity,
                    transform: 'scaleY(-1) translateY(-10%)',
                    transformOrigin: 'center center',
                    transition: 'opacity 180ms ease-out',
                  }}
                />
                <img
                  src="/assets/balloon/balloon-ember-translucent.png"
                  alt="Voice balloon"
                  className="h-full w-full object-contain select-none"
                  style={{
                    opacity: inflatedOpacity,
                    transition: 'opacity 180ms ease-out',
                  }}
                />
              </div>
            </div>
        </div>

        {permissionDenied && state === 'idle' && (
          <p className="mt-2 max-w-sm text-center text-xs text-[#BFC6D0]">
            Microphone access was declined. You can enable it in your browser settings, or return and write instead.
          </p>
        )}
      </main>

      {/* Bottom control rail — circular mic / stop button with timer underneath (reference layout 2) */}
      <footer className="hairline-t pt-4 pb-1 flex flex-col items-center justify-center gap-2">
        {state === 'idle' && (
          <>
            <button
              type="button"
              onClick={handleArmAndListen}
              aria-label="Tap to speak"
              className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D2542A]/85 bg-[#101725]/85 text-[#E9E2D7] hover:border-[#D2542A] active:scale-[0.96] active:bg-[#D2542A]/15 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#D2542A] focus-visible:outline-offset-4 transition-all duration-150"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
            </button>
            <span className="font-mono-state text-[10px] text-[#BFC6D0]">
              Tap to speak
            </span>
          </>
        )}

        {(state === 'armed' || state === 'listening' || state === 'paused') && (
          <>
            <button
              type="button"
              onClick={handleRelease}
              aria-label="Release to stop"
              className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D2542A] bg-[#101725]/90 text-[#E9E2D7] hover:bg-[#D2542A]/15 active:scale-[0.96] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#D2542A] focus-visible:outline-offset-4 transition-all duration-150"
            >
              <span className="h-4.5 w-4.5 rounded-[3px] bg-[#E9E2D7]" aria-hidden="true" />
            </button>
            <span className="font-mono-state text-[12px] text-[#E9E2D7]">
              {formatTimecode(elapsedMs)}
            </span>
            <span className="font-mono-state text-[10px] text-[#8C8578]">
              Release to stop
            </span>
          </>
        )}

        {state === 'empty' && (
          <div className="flex w-full items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary flex-1 max-w-[148px]"
            >
              Again
            </button>
            <button
              type="button"
              onClick={() => onCompleteRef.current()}
              className="btn-primary flex-1 max-w-[148px]"
            >
              Continue
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
