import { useEffect, useRef, useState } from 'react';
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
  const [elapsedMs, setElapsedMs] = useState(0);
  const [detachProgress, setDetachProgress] = useState(0);
  const [floatProgress, setFloatProgress] = useState(0);
  const [timeSec, setTimeSec] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const loudnessRef = useRef<LiveLoudnessManager | null>(null);
  const rafRef = useRef<number | null>(null);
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

  // Cleanup mic on unmount
  useEffect(() => {
    return () => {
      loudnessRef.current?.stop();
      audioManager.setMicLive(false);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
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
        onLevel: (level) => {
          setInflation(level);
        },
        onPause: () => {
          setState('paused');
        },
        onResume: () => {
          setState('listening');
        },
      });
    } catch {
      audioManager.setMicLive(false);
      setPermissionDenied(true);
      setState('idle');
    }
  };

  const handleRelease = () => {
    loudnessRef.current?.stop();
    audioManager.setMicLive(false);
    audioManager.playStringSlip();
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

    // 600ms damped wobble -> floating (7s) -> empty (4s)
    setState('detaching');
    const detachStart = performance.now();
    const detachTick = (now: number) => {
      const p = Math.min(1, (now - detachStart) / MOTION_CONFIG.voice.detachWobbleMs);
      setDetachProgress(p);
      if (p < 1) {
        requestAnimationFrame(detachTick);
      } else {
        setState('floating');
        const floatStart = performance.now();
        const floatTick = (fn: number) => {
          const fp = Math.min(1, (fn - floatStart) / MOTION_CONFIG.voice.floatDurationMs);
          setFloatProgress(fp);
          if (fp < 1) {
            requestAnimationFrame(floatTick);
          } else {
            setState('empty');
          }
        };
        requestAnimationFrame(floatTick);
      }
    };
    requestAnimationFrame(detachTick);
  };

  const handleReset = () => {
    setInflation(0);
    setElapsedMs(0);
    setDetachProgress(0);
    setFloatProgress(0);
    setState('idle');
  };

  const effectiveInflation = devInflation !== null ? devInflation : inflation;
  const transform = computeBalloonTransform({
    inflation: effectiveInflation,
    isListening: state === 'listening',
    detachProgress,
    floatProgress,
    wind: devWind,
    time: timeSec,
  });

  const isFloatingOrEmpty = state === 'floating' || state === 'empty';

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 py-8 md:px-12">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={state === 'detaching' || state === 'floating'}
          className="font-mono-state text-[11px] text-[#8C8578] hover:text-[#E8E0D2] disabled:opacity-30 transition-colors"
        >
          ← BACK
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          {formatTimecode(elapsedMs)} · {state}
        </span>
      </header>

      {/* Center: Powder-finished bone-white latex balloon */}
      <main className="my-auto flex w-full flex-col items-center justify-center">
        {state === 'empty' ? (
          <div className="text-center space-y-6">
            <p className="font-editorial text-2xl text-[#8C8578]">
              Let go.
            </p>
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={handleReset}
                className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] hover:border-[#D2542A]"
              >
                AGAIN
              </button>
              <button
                type="button"
                onClick={() => onCompleteRef.current()}
                className="font-mono-state text-[11px] text-[#8C8578] hover:text-[#E8E0D2]"
              >
                CONTINUE
              </button>
            </div>
          </div>
        ) : (
          <div className="relative flex w-full max-w-lg items-end justify-between px-2">
            {/* Dynamic flexible tube connecting cylinder outlet to balloon nozzle */}
            <svg
              viewBox="0 0 360 260"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full z-10"
            >
              <path
                d={
                  isFloatingOrEmpty || state === 'detaching'
                    ? 'M96 118 Q135 210, 155 248'
                    : `M96 118 C145 ${175 - effectiveInflation * 20}, 215 ${225 - effectiveInflation * 15}, ${276 + transform.translateX * 0.25} ${168 - effectiveInflation * 24}`
                }
                stroke="#A7AAA6"
                strokeWidth="2.4"
                strokeOpacity={isFloatingOrEmpty ? 0.45 : 0.85}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>

            {/* Transparent PNG Chrome Helium Cylinder in lower-left */}
            <div
              className="relative transition-opacity duration-500"
              style={{ opacity: isFloatingOrEmpty ? 0.85 : 1 }}
            >
              <img
                src="/assets/helium-cylinder/cylinder-chrome-rig.png"
                alt="Helium cylinder"
                className="h-56 sm:h-64 w-auto object-contain select-none"
              />
            </div>

            {/* Transparent PNG Translucent Ember Balloon driven by live RMS */}
            <div
              className="relative mb-16 flex flex-col items-center transition-opacity duration-[1500ms]"
              style={{
                opacity: reducedMotion && isFloatingOrEmpty ? 0 : transform.opacity,
                transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0) rotate(${transform.rotateDeg}deg) scale(${0.45 + effectiveInflation * 0.65})`,
                transformOrigin: 'bottom center',
              }}
            >
              <img
                src="/assets/balloon/balloon-ember-translucent.png"
                alt="Voice balloon"
                className="h-52 sm:h-56 w-auto object-contain select-none"
              />
            </div>
          </div>
        )}

        {permissionDenied && (
          <p className="mt-6 max-w-sm text-center text-xs text-[#8C8578]">
            Microphone access was declined. You can enable it in your browser settings, or return and write instead.
          </p>
        )}
      </main>

      {/* Bottom control rail */}
      <footer className="hairline-t pt-5 pb-2 bg-gradient-to-t from-[#0B0B0A] via-[#0B0B0A]/90 to-transparent flex items-center justify-between">
        <span className="font-mono-state text-[10px] text-[#8C8578]">
          {state === 'idle'
            ? 'LIVE LOUDNESS ONLY. NOTHING IS RECORDED.'
            : state === 'listening'
            ? 'LISTENING...'
            : state === 'paused'
            ? 'PAUSED'
            : 'PRIVATE. NOTHING IS STORED.'}
        </span>

        {state === 'idle' && (
          <button
            type="button"
            onClick={handleArmAndListen}
            className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] hover:border-[#D2542A] inline-flex items-center gap-2.5"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
            HOLD TO SPEAK
          </button>
        )}

        {(state === 'armed' || state === 'listening' || state === 'paused') && (
          <button
            type="button"
            onClick={handleRelease}
            className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] hover:border-[#D2542A] inline-flex items-center gap-2.5"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
            RELEASE
          </button>
        )}
      </footer>
    </div>
  );
}
