import { MOTION_CONFIG } from '../config/motionConfig';

export interface BurnParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  isEmber: boolean;
  rotation: number;
  vRot: number;
}

export interface BurnAdapter {
  readonly name: string;
  setSourceCanvas(source: HTMLCanvasElement): void;
  setProgress(progress: number): void;
  setWind(wind: number): void;
  step(dtMs: number): void;
  render(ctx: CanvasRenderingContext2D, width: number, height: number): void;
  dispose(): void;
}

/**
 * Deterministic 2D value noise for organic uneven flame front & char edge.
 */
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  return (
    0.55 * noise2(x, y) +
    0.30 * noise2(x * 2.1, y * 2.1) +
    0.15 * noise2(x * 4.3, y * 4.3)
  );
}

/**
 * Paperlab-inspired procedural fire & char-front adapter.
 * Consumes the user's real text/image canvas from the bottom-right corner
 * with a glowing char line, paper curl shading, and <= 280 ash/ember particles.
 */
export class PaperlabBurnAdapter implements BurnAdapter {
  public readonly name = 'PaperlabBurnAdapter';
  private source: HTMLCanvasElement | null = null;
  private workCanvas: HTMLCanvasElement | null = null;
  private workCtx: CanvasRenderingContext2D | null = null;
  private progress = 0; // 0..1
  private wind = 0.15; // -1..1
  private particles: BurnParticle[] = [];
  private time = 0;
  private maxParticles: number = MOTION_CONFIG.burn.maxParticles;

  public setSourceCanvas(source: HTMLCanvasElement): void {
    this.source = source;
    if (!this.workCanvas) {
      this.workCanvas = document.createElement('canvas');
      this.workCtx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    }
    // Run burn pixel pass at 0.5x scale for 4x faster 60fps performance
    this.workCanvas.width = Math.max(160, Math.floor(source.width * 0.5));
    this.workCanvas.height = Math.max(200, Math.floor(source.height * 0.5));
  }

  public setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(1, progress));
  }

  public setWind(wind: number): void {
    this.wind = Math.max(-1, Math.min(1, wind));
  }

  public setQualityScale(scale: number): void {
    this.maxParticles = Math.max(60, Math.floor(MOTION_CONFIG.burn.maxParticles * scale));
  }

  public step(dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;
    this.time += dt;

    // Update existing particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx += (this.wind * 18 + (Math.random() - 0.5) * 14) * dt;
      p.vy -= (p.isEmber ? 42 : 24) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
  }

  private spawnParticle(x: number, y: number, isEmber: boolean): void {
    if (this.particles.length >= this.maxParticles) return;
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 16 + this.wind * 10,
      vy: -12 - Math.random() * 28,
      size: isEmber ? 1.4 + Math.random() * 1.8 : 2.2 + Math.random() * 4.5,
      life: 0,
      maxLife: isEmber ? 0.9 + Math.random() * 1.1 : 1.6 + Math.random() * 1.8,
      isEmber,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.4,
    });
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);
    if (!this.source || !this.workCanvas || !this.workCtx) return;

    const w = this.workCanvas.width;
    const h = this.workCanvas.height;
    const wCtx = this.workCtx;

    // Copy original paper + user text scaled to workCanvas
    wCtx.clearRect(0, 0, w, h);
    wCtx.drawImage(this.source, 0, 0, w, h);

    const spawnCandidates: Array<{ x: number; y: number }> = [];

    if (this.progress > 0.001) {
      const imgData = wCtx.getImageData(0, 0, w, h);
      const data = imgData.data;

      // Burn origin: bottom-right corner (1.0, 1.0)
      // Max distance from bottom-right to top-left is sqrt(2) ~ 1.414
      const frontRadius = this.progress * 1.58;
      const charBand = 0.065;
      const emberBand = 0.022;

      for (let py = 0; py < h; py += 2) {
        const ny = py / h;
        for (let px = 0; px < w; px += 2) {
          const nx = px / w;
          const dx = 1.0 - nx;
          const dy = 1.0 - ny;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const n = fbm(nx * 5.5 + this.time * 0.12, ny * 5.5) * 0.18;
          const effectiveDist = dist - n;

          if (effectiveDist < frontRadius - charBand) {
            // Consumed into void/ash: clear 2x2 block
            for (let oy = 0; oy < 2 && py + oy < h; oy++) {
              for (let ox = 0; ox < 2 && px + ox < w; ox++) {
                const idx = ((py + oy) * w + (px + ox)) * 4;
                data[idx + 3] = 0;
              }
            }
          } else if (effectiveDist < frontRadius) {
            const t = (frontRadius - effectiveDist) / charBand; // 0 (paper) -> 1 (charred)
            const isEmberEdge = effectiveDist > frontRadius - charBand && effectiveDist < frontRadius - charBand + emberBand;

            if (isEmberEdge && Math.random() < 0.015) {
              spawnCandidates.push({ x: px, y: py });
            }

            for (let oy = 0; oy < 2 && py + oy < h; oy++) {
              for (let ox = 0; ox < 2 && px + ox < w; ox++) {
                const idx = ((py + oy) * w + (px + ox)) * 4;
                if (data[idx + 3] === 0) continue;
                if (isEmberEdge) {
                  // Glowing ember / sulfur edge
                  const glow = Math.sin(t * Math.PI);
                  data[idx] = Math.min(255, 210 + glow * 45);
                  data[idx + 1] = Math.min(255, 84 + glow * 94);
                  data[idx + 2] = 42;
                } else {
                  // Charred #1B1815 + curl darkening
                  const darken = 1 - t * 0.88;
                  data[idx] = Math.floor(data[idx] * darken + 27 * (1 - darken));
                  data[idx + 1] = Math.floor(data[idx + 1] * darken + 24 * (1 - darken));
                  data[idx + 2] = Math.floor(data[idx + 2] * darken + 21 * (1 - darken));
                }
              }
            }
          }
        }
      }

      wCtx.putImageData(imgData, 0, 0);

      // Spawn ash flakes and sparse embers
      for (let i = 0; i < Math.min(6, spawnCandidates.length); i++) {
        const c = spawnCandidates[Math.floor(Math.random() * spawnCandidates.length)];
        const sx = (c.x / w) * width;
        const sy = (c.y / h) * height;
        this.spawnParticle(sx, sy, Math.random() < 0.35);
      }
    }

    // Draw processed paper onto display canvas
    ctx.drawImage(this.workCanvas, 0, 0, width, height);

    // Draw flickering flame tongues along the active burn front
    if (this.progress > 0.02 && this.progress < 0.96 && spawnCandidates.length > 0) {
      const sampleCount = Math.min(18, spawnCandidates.length);
      for (let i = 0; i < sampleCount; i++) {
        const c = spawnCandidates[Math.floor((i / sampleCount) * spawnCandidates.length)];
        const fx = (c.x / w) * width;
        const fy = (c.y / h) * height;
        const flicker = 0.7 + 0.3 * Math.sin(this.time * 18 + i * 2.1);
        const flameH = (18 + (i % 3) * 10) * flicker;
        const grad = ctx.createRadialGradient(fx, fy - flameH * 0.25, 1, fx, fy - flameH * 0.4, flameH);
        grad.addColorStop(0, 'rgba(227, 178, 60, 0.9)'); // Sulfur #E3B23C
        grad.addColorStop(0.45, 'rgba(210, 84, 42, 0.65)'); // Ember #D2542A
        grad.addColorStop(1, 'rgba(210, 84, 42, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(fx, fy - flameH * 0.35, flameH * 0.38, flameH * 0.85, this.wind * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw particles (ash flakes & cooling embers)
    for (const p of this.particles) {
      const lifeRatio = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - lifeRatio);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.isEmber) {
        // Sparse cooling ember: #D2542A -> #4A443E
        const r = Math.floor(210 * (1 - lifeRatio) + 74 * lifeRatio);
        const g = Math.floor(84 * (1 - lifeRatio) + 68 * lifeRatio);
        const b = Math.floor(42 * (1 - lifeRatio) + 62 * lifeRatio);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Organic matte charred-paper ash wisp (irregular polygon, no glitter)
        const shade = Math.floor(38 + (p.size % 3) * 14); // #26221E .. #46403A
        ctx.fillStyle = `rgba(${shade + 4}, ${shade}, ${shade - 4}, ${alpha * 0.65})`;
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(-s * 0.6, -s * 0.2);
        ctx.lineTo(s * 0.1, -s * 0.45);
        ctx.lineTo(s * 0.65, -s * 0.05);
        ctx.lineTo(s * 0.3, s * 0.35);
        ctx.lineTo(-s * 0.4, s * 0.25);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    this.particles = [];
    this.source = null;
    this.workCanvas = null;
    this.workCtx = null;
  }
}
