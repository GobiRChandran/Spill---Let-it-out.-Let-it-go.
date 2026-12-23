/**
 * Central timing & motion configuration for Rant V2 ("Ash & Silver").
 * Weighted, slow, and physical. Nothing bounces.
 * Transitions are cuts or slow dissolves.
 */
export const MOTION_CONFIG = {
  // Global dissolve / cut timings (ms)
  dissolveMs: 420,
  reducedMotionFadeMs: 1500,

  // Voice Balloon (Experience A)
  voice: {
    noiseFloorCalibrationMs: 500,
    attackMs: 400,
    releaseMs: 1200,
    maxRelaxationRatio: 0.03, // never shrinks below session peak except up to 3%
    pauseSilenceMs: 1500,
    detachWobbleMs: 600,
    floatDurationMs: 7000, // 6-8s fade
    emptyHoldMs: 4000,
  },

  // Burning Letter (Experience B)
  burn: {
    igniteFlareMs: 700,
    burnDurationMs: 7500, // 6-9s uneven flame front
    collapseMs: 1200,
    ashSettleMs: 1800,
    maxParticles: 280, // <= 300 particles for 60fps
  },

  // Envelope Flight (Experience C)
  envelope: {
    openMs: 650,
    receiveMs: 750,
    sealMs: 700,
    attachMs: 600,
    liftMs: 900,
    floatDurationMs: 7000,
  },

  // Performance guard
  perf: {
    frameBudgetMs: 20,
    degradeAfterMs: 2000,
  },
} as const;
