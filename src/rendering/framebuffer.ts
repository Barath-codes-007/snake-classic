/**
 * Pure 1-bit monochrome framebuffer matching the 84x48 Nokia 3310 PCD8544 LCD.
 */
const FONT_3X5: Record<string, readonly number[]> = {
  '0': [0b111, 0b101, 0b101, 0b101, 0b111],
  '1': [0b010, 0b110, 0b010, 0b010, 0b111],
  '2': [0b111, 0b001, 0b111, 0b100, 0b111],
  '3': [0b111, 0b001, 0b111, 0b001, 0b111],
  '4': [0b101, 0b101, 0b111, 0b001, 0b001],
  '5': [0b111, 0b100, 0b111, 0b001, 0b111],
  '6': [0b111, 0b100, 0b111, 0b101, 0b111],
  '7': [0b111, 0b001, 0b001, 0b010, 0b010],
  '8': [0b111, 0b101, 0b111, 0b101, 0b111],
  '9': [0b111, 0b101, 0b111, 0b001, 0b111],
  A: [0b010, 0b101, 0b111, 0b101, 0b101],
  B: [0b110, 0b101, 0b110, 0b101, 0b110],
  C: [0b111, 0b100, 0b100, 0b100, 0b111],
  D: [0b110, 0b101, 0b101, 0b101, 0b110],
  E: [0b111, 0b100, 0b110, 0b100, 0b111],
  F: [0b111, 0b100, 0b110, 0b100, 0b100],
  G: [0b111, 0b100, 0b101, 0b101, 0b111],
  H: [0b101, 0b101, 0b111, 0b101, 0b101],
  I: [0b111, 0b010, 0b010, 0b010, 0b111],
  J: [0b001, 0b001, 0b001, 0b101, 0b111],
  K: [0b101, 0b101, 0b110, 0b101, 0b101],
  L: [0b100, 0b100, 0b100, 0b100, 0b111],
  M: [0b101, 0b111, 0b111, 0b101, 0b101],
  N: [0b111, 0b101, 0b101, 0b101, 0b101],
  O: [0b111, 0b101, 0b101, 0b101, 0b111],
  P: [0b111, 0b101, 0b111, 0b100, 0b100],
  Q: [0b111, 0b101, 0b101, 0b111, 0b001],
  R: [0b111, 0b101, 0b110, 0b101, 0b101],
  S: [0b111, 0b100, 0b111, 0b001, 0b111],
  T: [0b111, 0b010, 0b010, 0b010, 0b010],
  U: [0b101, 0b101, 0b101, 0b101, 0b111],
  V: [0b101, 0b101, 0b101, 0b101, 0b010],
  W: [0b101, 0b101, 0b111, 0b111, 0b101],
  X: [0b101, 0b101, 0b010, 0b101, 0b101],
  Y: [0b101, 0b101, 0b010, 0b010, 0b010],
  Z: [0b111, 0b001, 0b010, 0b100, 0b111],
  ':': [0b000, 0b010, 0b000, 0b010, 0b000],
  '-': [0b000, 0b000, 0b111, 0b000, 0b000],
  '!': [0b010, 0b010, 0b010, 0b000, 0b010],
  '/': [0b001, 0b001, 0b010, 0b100, 0b100],
  ' ': [0b000, 0b000, 0b000, 0b000, 0b000],
};

export class Framebuffer {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;

  constructor(width = 84, height = 48) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
  }

  clear(value: 0 | 1 = 0): void {
    this.pixels.fill(value);
  }

  setPixel(x: number, y: number, value: 0 | 1 = 1): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return;
    }
    this.pixels[y * this.width + x] = value;
  }

  getPixel(x: number, y: number): number {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return 0;
    }
    return this.pixels[y * this.width + x];
  }

  fillRect(x: number, y: number, w: number, h: number, value: 0 | 1 = 1): void {
    for (let dy = 0; dy < h; dy += 1) {
      for (let dx = 0; dx < w; dx += 1) {
        this.setPixel(x + dx, y + dy, value);
      }
    }
  }

  drawRectOutline(x: number, y: number, w: number, h: number, value: 0 | 1 = 1): void {
    for (let dx = 0; dx < w; dx += 1) {
      this.setPixel(x + dx, y, value);
      this.setPixel(x + dx, y + h - 1, value);
    }
    for (let dy = 0; dy < h; dy += 1) {
      this.setPixel(x, y + dy, value);
      this.setPixel(x + w - 1, y + dy, value);
    }
  }

  drawHLine(x: number, y: number, length: number, value: 0 | 1 = 1): void {
    for (let dx = 0; dx < length; dx += 1) {
      this.setPixel(x + dx, y, value);
    }
  }

  /**
   * Draws a 1-bit sprite defined as an array of row strings ('#' = on, '.' = transparent).
   */
  drawSprite(x: number, y: number, rows: readonly string[], value: 0 | 1 = 1): void {
    for (let dy = 0; dy < rows.length; dy += 1) {
      const row = rows[dy];
      for (let dx = 0; dx < row.length; dx += 1) {
        if (row[dx] === '#') {
          this.setPixel(x + dx, y + dy, value);
        }
      }
    }
  }

  drawText(x: number, y: number, text: string, value: 0 | 1 = 1): void {
    const upper = text.toUpperCase();
    let cursorX = x;
    for (let i = 0; i < upper.length; i += 1) {
      const glyph = FONT_3X5[upper[i]] ?? FONT_3X5[' '];
      for (let row = 0; row < 5; row += 1) {
        const bits = glyph[row];
        for (let col = 0; col < 3; col += 1) {
          if ((bits & (1 << (2 - col))) !== 0) {
            this.setPixel(cursorX + col, y + row, value);
          }
        }
      }
      cursorX += 4;
    }
  }

  measureTextWidth(text: string): number {
    if (text.length === 0) {
      return 0;
    }
    return text.length * 4 - 1;
  }
}
