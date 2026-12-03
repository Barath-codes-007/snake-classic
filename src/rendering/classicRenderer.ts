import { CLASSIC_CONFIG } from '../config/classicConfig';
import { DIRECTION_VECTORS, type Direction, type EngineSnapshot, type Vec2 } from '../engine/types';
import { Framebuffer } from './framebuffer';
import {
  BODY_BULGE,
  BODY_CORNER,
  BODY_STRAIGHT_H,
  BODY_STRAIGHT_V,
  BONUS_CRITTERS,
  FOOD_SPRITE,
  HEAD_CLOSED,
  HEAD_OPEN_MOUTH,
  HUD_CRITTER_ICON,
  TAIL_SPRITES,
  WALL_BRICK_SPRITE,
} from './sprites';

const PLAYFIELD_ORIGIN_X = 2; // 1px margin + 1px border
const PLAYFIELD_ORIGIN_Y = 10; // 9px HUD + 1px divider/border
const PLAYFIELD_W_PX = CLASSIC_CONFIG.gridCols * CLASSIC_CONFIG.cellSizePx; // 80
const PLAYFIELD_H_PX = CLASSIC_CONFIG.gridRows * CLASSIC_CONFIG.cellSizePx; // 36

function cellToPx(cell: Vec2): Vec2 {
  return {
    x: PLAYFIELD_ORIGIN_X + cell.x * CLASSIC_CONFIG.cellSizePx,
    y: PLAYFIELD_ORIGIN_Y + cell.y * CLASSIC_CONFIG.cellSizePx,
  };
}

function inferStepDir(from: Vec2, to: Vec2, cols: number, rows: number): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 1 || dx === -(cols - 1)) return 'RIGHT';
  if (dx === -1 || dx === cols - 1) return 'LEFT';
  if (dy === 1 || dy === -(rows - 1)) return 'DOWN';
  return 'UP';
}

function isHeadNearTarget(snapshot: EngineSnapshot): boolean {
  const head = snapshot.segments[0];
  if (!head) return false;
  const vec = DIRECTION_VECTORS[snapshot.currentDir];
  const next: Vec2 = {
    x: (head.x + vec.x + snapshot.gridCols) % snapshot.gridCols,
    y: (head.y + vec.y + snapshot.gridRows) % snapshot.gridRows,
  };
  if (snapshot.normalFood && next.x === snapshot.normalFood.x && next.y === snapshot.normalFood.y) {
    return true;
  }
  if (
    snapshot.bonus.active &&
    snapshot.bonus.cells.some((c) => c.x === next.x && c.y === next.y)
  ) {
    return true;
  }
  return false;
}

export function renderSnapshotToFramebuffer(snapshot: EngineSnapshot, fb: Framebuffer): void {
  fb.clear(0);

  if (snapshot.state === 'MENU') {
    renderSplashFrame(snapshot, fb);
    return;
  }

  // 1. Top HUD Bar (y = 0..8)
  const scoreStr = String(snapshot.score).padStart(4, '0');
  fb.drawText(2, 2, scoreStr, 1);

  if (snapshot.bonus.active) {
    fb.drawSprite(56, 2, HUD_CRITTER_ICON, 1);
    const timerStr = String(snapshot.bonus.ticksRemaining).padStart(2, '0');
    fb.drawText(63, 2, timerStr, 1);
  } else if (snapshot.mode === 'arcade' && snapshot.arcadeVariant === 'time_attack') {
    const secs = Math.ceil(snapshot.timeRemainingMs / 1000);
    const timerStr = `${String(secs).padStart(2, '0')}S`;
    fb.drawText(82 - fb.measureTextWidth(timerStr), 2, timerStr, 1);
  } else if (snapshot.mode === 'arcade' && snapshot.arcadeVariant === 'target_score') {
    const targetStr = `T:${snapshot.targetScore}`;
    fb.drawText(82 - fb.measureTextWidth(targetStr), 2, targetStr, 1);
  } else {
    const lvlStr = `L${snapshot.level}`;
    fb.drawText(82 - fb.measureTextWidth(lvlStr), 2, lvlStr, 1);
  }

  // Horizontal HUD divider
  fb.drawHLine(1, 9, PLAYFIELD_W_PX + 2, 1);

  // 2. Outer Playfield Border
  if (snapshot.solidOuterBorder) {
    fb.drawRectOutline(1, 9, PLAYFIELD_W_PX + 2, PLAYFIELD_H_PX + 2, 1);
  } else {
    // Subtle corner ticks indicating open wrap-around arena
    fb.setPixel(1, 10, 1);
    fb.setPixel(82, 10, 1);
    fb.setPixel(1, 46, 1);
    fb.setPixel(82, 46, 1);
    fb.drawHLine(1, 46, 3, 1);
    fb.drawHLine(80, 46, 3, 1);
  }

  // 3. Maze Walls
  for (const wall of snapshot.walls) {
    const px = cellToPx(wall);
    fb.drawSprite(px.x, px.y, WALL_BRICK_SPRITE, 1);
  }

  // 4. Regular Food
  if (snapshot.normalFood) {
    const px = cellToPx(snapshot.normalFood);
    fb.drawSprite(px.x, px.y, FOOD_SPRITE, 1);
  }

  // 5. Bonus Critter (blinks during final 6 ticks)
  if (snapshot.bonus.active && snapshot.bonus.cells.length > 0) {
    const shouldDraw =
      snapshot.bonus.ticksRemaining > 6 || snapshot.bonus.ticksRemaining % 2 === 1;
    if (shouldDraw) {
      const anchor = cellToPx(snapshot.bonus.cells[0]);
      if (snapshot.bonus.cells.length === 2) {
        const sprite = BONUS_CRITTERS[snapshot.bonus.critterIndex % BONUS_CRITTERS.length];
        fb.drawSprite(anchor.x, anchor.y, sprite, 1);
      } else {
        fb.drawSprite(anchor.x, anchor.y, BODY_BULGE, 1);
      }
    }
  }

  // 6. Snake Segments (hidden on off-phase of GAME_OVER_BLINK)
  if (snapshot.blinkVisible && snapshot.segments.length > 0) {
    const bulgeSet = new Set(snapshot.bulgeDistances);
    const len = snapshot.segments.length;

    for (let i = len - 1; i >= 0; i -= 1) {
      const seg = snapshot.segments[i];
      const px = cellToPx(seg);

      if (i === 0) {
        const sprite = isHeadNearTarget(snapshot)
          ? HEAD_OPEN_MOUTH[snapshot.currentDir]
          : HEAD_CLOSED[snapshot.currentDir];
        fb.drawSprite(px.x, px.y, sprite, 1);
      } else if (i === len - 1) {
        const prev = snapshot.segments[i - 1];
        const dirToPrev = inferStepDir(seg, prev, snapshot.gridCols, snapshot.gridRows);
        fb.drawSprite(px.x, px.y, TAIL_SPRITES[dirToPrev], 1);
      } else if (bulgeSet.has(i)) {
        fb.drawSprite(px.x, px.y, BODY_BULGE, 1);
      } else {
        const prev = snapshot.segments[i - 1];
        const next = snapshot.segments[i + 1];
        const dirFromNext = inferStepDir(next, seg, snapshot.gridCols, snapshot.gridRows);
        const dirToPrev = inferStepDir(seg, prev, snapshot.gridCols, snapshot.gridRows);
        if (dirFromNext === dirToPrev) {
          const sprite =
            dirToPrev === 'LEFT' || dirToPrev === 'RIGHT' ? BODY_STRAIGHT_H : BODY_STRAIGHT_V;
          fb.drawSprite(px.x, px.y, sprite, 1);
        } else {
          fb.drawSprite(px.x, px.y, BODY_CORNER, 1);
        }
      }
    }
  }

  // 7. Pause or Game Over LCD Banner
  if (snapshot.state === 'PAUSED') {
    drawCenteredBanner(fb, 'PAUSED');
  } else if (snapshot.state === 'GAME_OVER_SCREEN') {
    const title = snapshot.victory ? 'CLEARED!' : 'GAME OVER';
    drawTwoLineBanner(fb, title, `SCORE:${snapshot.score}`);
  }
}

function drawCenteredBanner(fb: Framebuffer, label: string): void {
  const w = fb.measureTextWidth(label) + 8;
  const h = 11;
  const x = Math.floor((fb.width - w) / 2);
  const y = 22;
  fb.fillRect(x, y, w, h, 0);
  fb.drawRectOutline(x, y, w, h, 1);
  fb.drawText(x + 4, y + 3, label, 1);
}

function drawTwoLineBanner(fb: Framebuffer, line1: string, line2: string): void {
  const w = Math.max(fb.measureTextWidth(line1), fb.measureTextWidth(line2)) + 10;
  const h = 19;
  const x = Math.floor((fb.width - w) / 2);
  const y = 18;
  fb.fillRect(x, y, w, h, 0);
  fb.drawRectOutline(x, y, w, h, 1);
  fb.drawText(x + Math.floor((w - fb.measureTextWidth(line1)) / 2), y + 3, line1, 1);
  fb.drawText(x + Math.floor((w - fb.measureTextWidth(line2)) / 2), y + 11, line2, 1);
}

function renderSplashFrame(snapshot: EngineSnapshot, fb: Framebuffer): void {
  fb.drawRectOutline(1, 1, 82, 46, 1);
  const title = 'SNAKE CLASSIC';
  fb.drawText(Math.floor((84 - fb.measureTextWidth(title)) / 2), 6, title, 1);
  fb.drawHLine(8, 13, 68, 1);

  // Decorative original coiled pixel snake on LCD title screen
  fb.drawSprite(22, 19, TAIL_SPRITES.RIGHT, 1);
  fb.drawSprite(26, 19, BODY_STRAIGHT_H, 1);
  fb.drawSprite(30, 19, BODY_BULGE, 1);
  fb.drawSprite(34, 19, BODY_STRAIGHT_H, 1);
  fb.drawSprite(38, 19, HEAD_OPEN_MOUTH.RIGHT, 1);
  fb.drawSprite(46, 19, FOOD_SPRITE, 1);
  fb.drawSprite(56, 19, BONUS_CRITTERS[0], 1);

  const sub = snapshot.mode === 'classic' ? `LV:${snapshot.level} ${snapshot.mazeName.slice(0, 6)}` : 'ARCADE MODE';
  fb.drawText(Math.floor((84 - fb.measureTextWidth(sub)) / 2), 30, sub, 1);
  const hi = `TOP:${snapshot.highScore}`;
  fb.drawText(Math.floor((84 - fb.measureTextWidth(hi)) / 2), 38, hi, 1);
}
