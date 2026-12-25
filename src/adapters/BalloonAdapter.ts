/**
 * BalloonAdapter: abstraction over Rive / procedural latex balloon rendering.
 * Inputs: inflation (0..1), isListening, detach, float, wind.
 * Renders a powder-finished bone-white latex object with a visible seam
 * and warm translucency at the rim.
 */
export interface BalloonRenderState {
  inflation: number; // 0..1
  isListening: boolean;
  detachProgress: number; // 0..1 (600ms damped wobble)
  floatProgress: number; // 0..1 (6-8s rise, sway, shrink, fade)
  wind: number; // -1..1
  time: number; // seconds
}

export function computeBalloonTransform(state: BalloonRenderState) {
  const { inflation, detachProgress, floatProgress, wind, time } = state;

  // Base scale: deflated (0.48) -> full (1.0)
  const baseScale = 0.48 + inflation * 0.52;

  // Damped wobble during 600ms detach
  const wobble =
    detachProgress > 0 && detachProgress < 1
      ? Math.sin(detachProgress * Math.PI * 3) * (1 - detachProgress) * 4.5
      : 0;

  // Eased acceleration upward into the sky during float
  const riseEase = floatProgress * floatProgress * (3 - 2 * floatProgress);
  const translateY = -riseEase * 680;

  // Low-frequency lateral sway + wind
  const swayX =
    floatProgress > 0
      ? Math.sin(time * 0.9) * 18 * floatProgress + wind * 48 * floatProgress
      : Math.sin(time * 0.6) * 3 * inflation;

  // Shrink with distance & fade only in final 15% of flight
  const distanceScale = baseScale * (1 - floatProgress * 0.58);
  const opacity = floatProgress > 0.85 ? Math.max(0, 1 - (floatProgress - 0.85) / 0.15) : 1;

  return {
    scale: distanceScale,
    translateY,
    translateX: swayX,
    rotateDeg: wobble + wind * 6 * floatProgress,
    opacity,
  };
}
