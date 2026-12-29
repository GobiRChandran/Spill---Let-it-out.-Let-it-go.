import { EnvelopeFlightState } from '../machines/rantMachines';

interface OrigamiLanternProps {
  /** Existing Upload state machine phase */
  state: EnvelopeFlightState;
  /** 0..1 continuous unfolding progress during 'attaching' -> 'lifting' */
  unfoldProgress: number;
  /** 0..1 ignition heat/glow intensity */
  ignitionProgress: number;
  /** Reduced motion accessibility mode */
  reducedMotion?: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

function easeOutBackSoft(t: number, c1 = 0.38): number {
  const x = clamp01(t);
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

const LANTERN_SRC = '/assets/lantern/sky-lantern.png';

/**
 * Refined welded-hinge 3D origami unfolding built from ONE real photographic
 * handmade rice-paper sky lantern (`sky-lantern.png`):
 *
 *   base (78%–100%)
 *     └─ lower (54%–78%, hinged along y = 78%) [asymmetric left/right wing hinges]
 *          └─ upper (28%–54%, hinged along y = 54%) [asymmetric left/right wing hinges]
 *               └─ crown (0%–28%, hinged along y = 28%)
 *
 * Key refinements:
 *  - Compact, taut, narrow folded starting silhouette inspired by lantern-folded.png.
 *  - Softer concertina angles + wider perspective + 1.6% seam overlap eliminate the
 *    early horizontal/outer edge notch completely across all frames.
 *  - Asymmetric organic timings (left wing slightly leads right wing) mimic real
 *    paper opening in uneven rising warm air.
 *  - Exact zero-delta handoff at u = 1 / ig = 1 (scale 1, lift 0, sway 0, filter 1)
 *    for a seamless transition into cloud-layered flight.
 */
export function OrigamiLantern({
  state,
  unfoldProgress,
  ignitionProgress,
  reducedMotion = false,
}: OrigamiLanternProps) {
  const isFloating = state === 'floating' || state === 'empty';
  const u = reducedMotion ? (isFloating ? 1 : clamp01(unfoldProgress)) : clamp01(unfoldProgress);
  const ig = reducedMotion ? (isFloating ? 1 : clamp01(ignitionProgress)) : clamp01(ignitionProgress);

  // Staggered organic bottom-to-top accordion unfolding (no mechanical lockstep)
  const pBase = easeOutCubic(u / 0.34);
  const pLower = easeOutQuart((u - 0.08) / 0.42);
  const pUpper = easeOutCubic((u - 0.22) / 0.5);
  const pCrown = easeOutBackSoft((u - 0.42) / 0.52, 0.36);

  // Gentler relative hinge angles prevent perspective edge-pinching notches while
  // clearly articulating bottom-to-top concertina opening
  const rotBase = -22 * (1 - pBase);
  const rotLower = 36 * (1 - pLower);
  const rotUpper = -30 * (1 - pUpper);
  const rotCrown = 26 * (1 - pCrown);

  // Slightly asymmetric side-wing opening (left catches the updraft a beat earlier)
  // Both lower & upper share the same curve per side so y = 54% outer edge never notches.
  const leftWingDeg = 46 * (1 - easeOutBackSoft((u - 0.1) / 0.56, 0.28));
  const rightWingDeg = 46 * (1 - easeOutBackSoft((u - 0.13) / 0.56, 0.28));

  // Intentionally folded, narrow, compact starting packet -> full buoyant lantern
  const expandX = easeOutCubic(u);
  const expandY = easeOutQuart(u);
  const bodyScaleX = 0.56 + 0.44 * expandX;
  const bodyScaleY = 0.62 + 0.38 * expandY;

  // Real paper color temperature: cool unlit ivory-parchment -> rich glowing amber
  const sat = 0.2 + ig * 0.8;
  const bright = 1.07 - ig * 0.07;
  const cont = 0.92 + ig * 0.08;
  const paperFilter = (shade: number) =>
    `saturate(${sat.toFixed(3)}) brightness(${(bright * shade).toFixed(3)}) contrast(${cont.toFixed(3)})`;

  // Smoothly damped buoyant lift & gentle sway that settles to EXACT 0 at u = 1 / ig = 1
  const settleFade = 1 - easeOutCubic(Math.max(0, (u - 0.78) / 0.22));
  const heatLiftY = !reducedMotion && ig > 0.08 ? -Math.sin(ig * Math.PI) * 3.2 * settleFade : 0;
  const paperSwayDeg = !reducedMotion && ig > 0.12 ? Math.sin(u * Math.PI * 2) * 1.4 * settleFade : 0;

  const isFullyFlush = u >= 0.995;

  const renderSplitTier = (
    topPct: number,
    botClip: number,
    shade: number
  ) => (
    <>
      {/* Center rice-paper face (wider overlap prevents any seam flash during 3D rotation) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: `inset(${topPct}% 31.8% ${botClip}% 31.8%)` }}
      >
        <img
          src={LANTERN_SRC}
          alt=""
          className="h-full w-full object-contain select-none"
          style={{ filter: paperFilter(shade) }}
        />
      </div>

      {/* Left hinged accordion wing — pivots on shared vertical seam x = 33.4% */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transformOrigin: '33.4% 50%',
          transform: `rotateY(${-leftWingDeg}deg)`,
          clipPath: `inset(${topPct}% 65.8% ${botClip}% 0%)`,
        }}
      >
        <img
          src={LANTERN_SRC}
          alt=""
          className="h-full w-full object-contain select-none"
          style={{ filter: paperFilter(shade * 0.9) }}
        />
      </div>

      {/* Right hinged accordion wing — pivots on shared vertical seam x = 66.6% */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transformOrigin: '66.6% 50%',
          transform: `rotateY(${rightWingDeg}deg)`,
          clipPath: `inset(${topPct}% 0% ${botClip}% 65.8%)`,
        }}
      >
        <img
          src={LANTERN_SRC}
          alt=""
          className="h-full w-full object-contain select-none"
          style={{ filter: paperFilter(shade * 0.85) }}
        />
      </div>
    </>
  );

  return (
    <div
      className="relative flex h-64 w-60 items-center justify-center select-none sm:h-72 sm:w-64"
      style={{
        perspective: '1150px',
        transformStyle: 'preserve-3d',
      }}
      aria-label="Handmade origami paper sky lantern"
    >
      {/* Unified 3D lantern rig anchored near the bottom bamboo burner hoop */}
      <div
        className="relative h-60 w-60 sm:h-64 sm:w-64"
        style={{
          transformStyle: 'preserve-3d',
          transformOrigin: 'center 88%',
          transform: `translate3d(0, ${heatLiftY}px, 0) rotate(${paperSwayDeg}deg) scale(${bodyScaleX}, ${bodyScaleY})`,
        }}
      >
        {/* Soft warm atmospheric radiance rising around the lit lantern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-full"
          style={{
            opacity: ig * 0.44,
            background:
              'radial-gradient(ellipse 62% 58% at 50% 62%, rgba(255,192,98,0.5) 0%, rgba(210,84,42,0.18) 46%, rgba(210,84,42,0) 76%)',
          }}
        />

        {isFullyFlush ? (
          <img
            src={LANTERN_SRC}
            alt="Expanded glowing sky lantern"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
            style={{ filter: paperFilter(1) }}
          />
        ) : (
          /* WELDED PARENT-CHILD HINGE CHAIN — generous 1.6% seam overlap, zero edge notch */
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              transformStyle: 'preserve-3d',
              transformOrigin: '50% 92%',
              transform: `rotateX(${rotBase}deg)`,
            }}
          >
            {/* TIER 1: Base & bamboo burner hoop (77%–100%) */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{ clipPath: 'inset(76.4% 0% 0% 0%)' }}
            >
              <img
                src={LANTERN_SRC}
                alt=""
                className="h-full w-full object-contain select-none"
                style={{ filter: paperFilter(0.9 + 0.1 * Math.min(1, pBase)) }}
              />
            </div>

            {/* TIER 2: Lower body (53%–79%) — WELDED directly to Base at y = 78% */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                transformStyle: 'preserve-3d',
                transformOrigin: '50% 78%',
                transform: `rotateX(${rotLower}deg)`,
              }}
            >
              {renderSplitTier(52.4, 20.6, 0.84 + 0.16 * Math.min(1, pLower))}

              {/* TIER 3: Upper body (27%–55%) — WELDED directly to Lower at y = 54% */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  transformStyle: 'preserve-3d',
                  transformOrigin: '50% 54%',
                  transform: `rotateX(${rotUpper}deg)`,
                }}
              >
                {renderSplitTier(26.4, 44.6, 0.82 + 0.18 * Math.min(1, pUpper))}

                {/* TIER 4: Crown dome (0%–29%) — WELDED directly to Upper at y = 28% */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    transformStyle: 'preserve-3d',
                    transformOrigin: '50% 28%',
                    transform: `rotateX(${rotCrown}deg)`,
                    clipPath: 'inset(0% 0% 70.4% 0%)',
                  }}
                >
                  <img
                    src={LANTERN_SRC}
                    alt=""
                    className="h-full w-full object-contain select-none"
                    style={{ filter: paperFilter(0.78 + 0.22 * Math.min(1, pCrown)) }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
