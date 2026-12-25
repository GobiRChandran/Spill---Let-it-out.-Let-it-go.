import { useEffect, useRef, useState, useCallback } from 'react';
import { BurningLetterState } from '../machines/rantMachines';
import { PaperlabBurnAdapter } from '../adapters/BurnAdapter';
import { MOTION_CONFIG } from '../config/motionConfig';
import { audioManager } from '../audio/audioManager';

interface WriteScreenProps {
  onComplete: () => void;
  onBack: () => void;
  devBurnProgress?: number | null;
  devWind?: number;
  onStateChange?: (state: BurningLetterState) => void;
}

export function WriteScreen({
  onComplete,
  onBack,
  devBurnProgress = null,
  devWind = 0.15,
  onStateChange,
}: WriteScreenProps) {
  const [text, setText] = useState('');
  const [state, setState] = useState<BurningLetterState>('blank');
  const [burnProgress, setBurnProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parchmentImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/letter/parchment-cotton.jpg';
    img.onload = () => {
      parchmentImgRef.current = img;
    };
  }, []);
  const adapterRef = useRef<PaperlabBurnAdapter | null>(null);
  const rafRef = useRef<number | null>(null);
  const stateRef = useRef<BurningLetterState>(state);
  stateRef.current = state;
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

  // Build offscreen source canvas containing the actual heavy cotton paper + user's text
  const buildSourceCanvas = useCallback((content: string, width: number, height: number) => {
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    if (parchmentImgRef.current) {
      const img = parchmentImgRef.current;
      // Match the 150% center-crop used in composing so both states share the exact same borderless paper
      ctx.drawImage(
        img,
        img.width * 0.165,
        img.height * 0.165,
        img.width * 0.67,
        img.height * 0.67,
        0,
        0,
        width,
        height
      );
    } else {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#EFE8DC');
      grad.addColorStop(0.45, '#E8E0D2');
      grad.addColorStop(1, '#DCD3C3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle cotton fibre rules
    ctx.strokeStyle = 'rgba(140, 133, 120, 0.14)';
    ctx.lineWidth = 1;
    const lineHeight = 30;
    for (let y = 52; y < height - 28; y += lineHeight) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(width - 28, y);
      ctx.stroke();
    }

    // Render user's actual text in restrained serif
    ctx.fillStyle = '#1B1815';
    ctx.font = '18px "Newsreader", Georgia, serif';
    ctx.textBaseline = 'bottom';

    const maxWidth = width - 64;
    const paragraphs = content.split('\n');
    let cursorY = 50;

    for (const para of paragraphs) {
      const words = para.split(' ');
      let line = '';
      for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;
        if (ctx.measureText(testLine).width > maxWidth && line) {
          ctx.fillText(line, 32, cursorY);
          line = word;
          cursorY += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 32, cursorY);
      cursorY += lineHeight;
      if (cursorY > height - 24) break;
    }

    return off;
  }, []);

  // Handle text input
  const handleTextChange = (val: string) => {
    setText(val);
    if (state === 'blank' && val.trim().length > 0) {
      setState('composing');
    } else if (state === 'composing' && val.trim().length === 0) {
      setState('blank');
    }
  };

  // Pressing Release triggers ignition automatically (no second confirmation)
  const handleLetItGoClick = () => {
    if (!text.trim()) return;
    audioManager.unlock();
    audioManager.playMatchStrike();
    setState('igniting');
  };

  // Drive burn lifecycle + PaperlabBurnAdapter
  useEffect(() => {
    const isBurningPhase =
      state === 'igniting' ||
      state === 'burning' ||
      state === 'collapsing' ||
      state === 'ash';

    if (!isBurningPhase) return;

    if (reducedMotion) {
      // Reduced motion: 1.5s fade while keeping the same state flow
      const t1 = window.setTimeout(() => setState('burning'), 200);
      const t2 = window.setTimeout(() => setState('collapsing'), 700);
      const t3 = window.setTimeout(() => setState('ash'), 1100);
      const t4 = window.setTimeout(() => {
        setState('empty');
        setText('');
        onComplete();
      }, MOTION_CONFIG.reducedMotionFadeMs);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        window.clearTimeout(t4);
      };
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(360, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const adapter = new PaperlabBurnAdapter();
    adapterRef.current = adapter;
    const source = buildSourceCanvas(text, w, h);
    adapter.setSourceCanvas(source);
    adapter.setWind(devWind);

    let startTime = performance.now();
    let lastTime = startTime;
    let slowFrameAccumMs = 0;
    let ignitionPlayed = false;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const dt = now - lastTime;
      lastTime = now;

      // Auto-reduce quality if frame time exceeds 20ms for 2s
      if (dt > MOTION_CONFIG.perf.frameBudgetMs) {
        slowFrameAccumMs += dt;
        if (slowFrameAccumMs > MOTION_CONFIG.perf.degradeAfterMs) {
          adapter.setQualityScale(0.5);
        }
      } else {
        slowFrameAccumMs = Math.max(0, slowFrameAccumMs - dt * 0.5);
      }

      const elapsed = now - startTime;
      const igniteMs = MOTION_CONFIG.burn.igniteFlareMs;
      const burnMs = MOTION_CONFIG.burn.burnDurationMs;
      const collapseMs = MOTION_CONFIG.burn.collapseMs;
      const ashMs = MOTION_CONFIG.burn.ashSettleMs;

      let progress = 0;

      if (devBurnProgress !== null) {
        progress = devBurnProgress;
      } else if (elapsed < igniteMs) {
        if (stateRef.current !== 'igniting') setState('igniting');
        progress = (elapsed / igniteMs) * 0.04;
      } else if (elapsed < igniteMs + burnMs) {
        if (stateRef.current !== 'burning') {
          setState('burning');
          if (!ignitionPlayed) {
            ignitionPlayed = true;
            audioManager.playIgnitionFlare();
          }
        }
        const t = (elapsed - igniteMs) / burnMs;
        progress = 0.04 + t * 0.86;
        // Crackle gain follows flame-front length (peaks in middle)
        audioManager.setCrackleIntensity(Math.sin(t * Math.PI));
      } else if (elapsed < igniteMs + burnMs + collapseMs) {
        if (stateRef.current !== 'collapsing') setState('collapsing');
        const t = (elapsed - igniteMs - burnMs) / collapseMs;
        progress = 0.90 + t * 0.10;
        audioManager.setCrackleIntensity(0.2 * (1 - t));
      } else if (elapsed < igniteMs + burnMs + collapseMs + ashMs) {
        if (stateRef.current !== 'ash') {
          setState('ash');
          audioManager.playAshDrift();
        }
        progress = 1;
        audioManager.setCrackleIntensity(0);
      } else {
        setState('empty');
        audioManager.setCrackleIntensity(0);
        setText(''); // Clear memory at the end
        onCompleteRef.current();
        return;
      }

      setBurnProgress(progress);
      adapter.setProgress(progress);
      adapter.setWind(devWind);
      adapter.step(dt);
      adapter.render(ctx, w, h);

      // Draw match strike flare at bottom-right during igniting
      if (stateRef.current === 'igniting') {
        const flareT = Math.min(1, elapsed / igniteMs);
        const flareAlpha = Math.sin(flareT * Math.PI);
        const fx = w - 22;
        const fy = h - 22;
        const rad = 28 + flareT * 24;
        const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, rad);
        g.addColorStop(0, `rgba(227, 178, 60, ${0.95 * flareAlpha})`); // Sulfur #E3B23C
        g.addColorStop(0.45, `rgba(210, 84, 42, ${0.75 * flareAlpha})`); // Ember #D2542A
        g.addColorStop(1, 'rgba(210, 84, 42, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      audioManager.setCrackleIntensity(0);
      adapter.dispose();
      adapterRef.current = null;
    };
  }, [state === 'igniting' || state === 'burning' || state === 'collapsing' || state === 'ash', reducedMotion, text, devBurnProgress, devWind, buildSourceCanvas]);

  const isLocked =
    state === 'igniting' ||
    state === 'burning' ||
    state === 'collapsing' ||
    state === 'ash' ||
    state === 'empty';

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between px-6 py-8">
      {/* Top bar */}
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={isLocked}
          className="hairline-box px-3 py-1.5 font-mono-state text-[10px] text-[#BFC6D0] hover:text-[#E8E0D2] disabled:opacity-30 transition-colors"
        >
          ← Back
        </button>
        <span className="font-mono-state text-[10px] text-[#8C8578]" />
      </header>

      {/* Center: Proportionate cotton paper */}
      <main className="my-auto flex w-full flex-col items-center justify-center py-4 gap-3">
        <h2 className="font-editorial text-2xl text-[#E9E2D7]">Write</h2>
        <div
          className="relative w-full max-w-xs aspect-[4/5] max-h-[48dvh] transition-opacity duration-[1500ms]"
          style={{
            opacity: reducedMotion && isLocked ? 0 : 1,
            boxShadow: 'none',
          }}
        >
          {!isLocked ? (
            <div
              className="h-full w-full p-6 sm:p-8 bg-[#E8E0D2] bg-center"
              style={{
                backgroundImage: 'url("/assets/letter/parchment-cotton.jpg")',
                backgroundSize: '150% 150%',
              }}
            >
              <textarea
                id="rant-letter-input"
                name="rant-letter"
                maxLength={750}
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Write what you need to let go..."
                aria-label="Your letter"
                className="font-letter h-full w-full resize-none bg-transparent text-[18px] leading-[30px] text-[#1B1815] selection:text-[#1B1815] placeholder:text-[#8C8578]/70 focus:outline-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent, transparent 29px, rgba(140, 133, 120, 0.16) 29px, rgba(140, 133, 120, 0.16) 30px)',
                }}
              />
            </div>
          ) : (
            <div className="relative h-full w-full">
              <canvas
                ref={canvasRef}
                className="h-full w-full block"
                aria-label="Burning letter"
              />
              {(state === 'igniting' || state === 'burning') && (
                <div className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 flex flex-col items-center">
                  {/* Only the flame flickers; the lighter body stays still */}
                  <div
                    aria-hidden="true"
                    className="-mb-3 h-5 w-3 rounded-full bg-[#E3B23C] opacity-90 blur-[1px] animate-lighter-flicker"
                  />
                  <img
                    src="/assets/fire/vintage-lighter.png"
                    alt=""
                    aria-hidden="true"
                    className="h-24 w-auto object-contain opacity-95"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Bottom control rail */}
      <footer className="hairline-t pt-5 pb-2 flex items-center justify-center">
        {isLocked && (
          <span className="font-mono-state text-[10px] text-[#8C8578]">
            {Math.round(burnProgress * 100)}%
          </span>
        )}
        {!isLocked && (
          <button
            type="button"
            onClick={handleLetItGoClick}
            disabled={!text.trim()}
            className="hairline-box px-4 py-2 font-mono-state text-[11px] text-[#E8E0D2] disabled:opacity-30 hover:border-[#D2542A] inline-flex items-center gap-2.5 transition-colors"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D2542A]" />
            LET IT GO
          </button>
        )}
      </footer>
    </div>
  );
}
