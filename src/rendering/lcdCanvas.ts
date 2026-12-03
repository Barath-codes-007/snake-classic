import { LCD_THEMES, type LcdThemeId } from '../config/arcadeConfig';
import { CLASSIC_CONFIG } from '../config/classicConfig';
import type { Framebuffer } from './framebuffer';

export interface LcdRenderOptions {
  readonly themeId: LcdThemeId;
  readonly showPixelGrid: boolean;
  readonly usePhysicalAspect: boolean;
}

/**
 * Projects the 84x48 1-bit Framebuffer onto an upscaled HTML5 Canvas with
 * pixel-perfect cell gaps, authentic PCD8544 aspect ratio, and subtle ghosting.
 */
export class LcdCanvasPresenter {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scaleX = 7; // 84 * 7 = 588 px logical width
  private readonly prevPixels: Float32Array;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = context;
    this.prevPixels = new Float32Array(
      CLASSIC_CONFIG.screenWidthPx * CLASSIC_CONFIG.screenHeightPx,
    );
  }

  render(fb: Framebuffer, options: LcdRenderOptions): void {
    const theme = LCD_THEMES[options.themeId] ?? LCD_THEMES.nokia_green;
    const aspectY = options.usePhysicalAspect ? CLASSIC_CONFIG.pixelAspectY : 1;
    const cellW = this.scaleX;
    const cellH = Math.round(this.scaleX * aspectY); // ~9 px tall vs 7 px wide

    const targetW = fb.width * cellW;
    const targetH = fb.height * cellH;
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.canvas.style.aspectRatio = `${targetW} / ${targetH}`;
      this.canvas.style.setProperty('--lcd-aspect-ratio', (targetW / targetH).toFixed(6));
    }

    this.ctx.fillStyle = theme.bgColor;
    this.ctx.fillRect(0, 0, targetW, targetH);

    const gap = options.showPixelGrid ? 1 : 0;
    const drawW = cellW - gap;
    const drawH = cellH - gap;

    // Subtle unlit pixel matrix shadow when grid is enabled
    if (options.showPixelGrid) {
      this.ctx.fillStyle = theme.ghostColor;
      for (let y = 0; y < fb.height; y += 1) {
        const py = y * cellH;
        for (let x = 0; x < fb.width; x += 1) {
          this.ctx.fillRect(x * cellW, py, drawW, drawH);
        }
      }
    }

    // Active pixels + subtle LCD ghost persistence
    for (let y = 0; y < fb.height; y += 1) {
      const py = y * cellH;
      for (let x = 0; x < fb.width; x += 1) {
        const idx = y * fb.width + x;
        const on = fb.pixels[idx] === 1 ? 1 : 0;
        const nextIntensity = on === 1 ? 1 : this.prevPixels[idx] * 0.28;
        this.prevPixels[idx] = nextIntensity < 0.04 ? 0 : nextIntensity;

        if (on === 1) {
          this.ctx.fillStyle = theme.fgColor;
          this.ctx.fillRect(x * cellW, py, drawW, drawH);
        } else if (this.prevPixels[idx] > 0.05) {
          this.ctx.save();
          this.ctx.globalAlpha = this.prevPixels[idx] * 0.45;
          this.ctx.fillStyle = theme.fgColor;
          this.ctx.fillRect(x * cellW, py, drawW, drawH);
          this.ctx.restore();
        }
      }
    }
  }
}
