import { createPenjinak, stepPenjinak, drawPenjinak } from './penjinak.js';

const TILE = 16;
const COLUMNS = 48;
const ROWS = 32;
const WIDTH = 240;
const HEIGHT = 160;
const SPAWN = [23, 14];
const STAIRS = { x: 24, y: 16 };
const SIGNPOST = { x: 22, y: 14, type: 'signpost' };

export const encounterNames = Object.freeze(['Trainer', 'Slime Lumut', 'Slime Embun', 'Slime Senja']);

const encounters = [
  { x: 26, y: 14, sprite: 'trainer' },
  { x: 11, y: 11, sprite: 'moss-monster' },
  { x: 38, y: 18, sprite: 'moss-monster', filter: 'hue-rotate(95deg)' },
  { x: 10, y: 24, sprite: 'moss-monster', filter: 'hue-rotate(295deg)' },
];

const terrain = Array.from({ length: ROWS }, () => Array(COLUMNS).fill('lawn'));
const scenery = [SIGNPOST];

function paint(kind, left, top, right, bottom) {
  for (let y = top; y <= bottom; y++) terrain[y].fill(kind, left, right + 1);
}

function at(x, y) {
  return terrain[y]?.[x] ?? 'edge';
}

// Clearings and paths link the tower, west grove, flower meadow and pond.
paint('tall', 6, 8, 15, 14);
paint('tall', 4, 11, 8, 15);
paint('tall', 31, 19, 44, 26);
paint('tall', 34, 17, 44, 24);
paint('tall', 32, 25, 40, 28);
paint('flowers', 6, 22, 16, 26);
paint('flowers', 8, 27, 13, 28);
paint('flowers', 28, 10, 31, 13);
paint('flowers', 32, 6, 38, 8);

paint('path', 9, 12, 10, 23);
paint('path', 9, 15, 20, 16);
paint('path', 14, 9, 15, 16);
paint('path', 14, 8, 21, 9);
paint('path', 8, 23, 11, 25);
paint('path', 10, 24, 24, 25);
paint('path', 23, 16, 24, 30);
paint('path', 27, 15, 40, 16);
paint('path', 32, 9, 33, 16);
paint('path', 32, 9, 40, 10);
paint('path', 39, 10, 40, 18);
paint('path', 37, 17, 40, 18);
paint('path', 29, 16, 30, 25);
paint('path', 23, 24, 31, 25);
paint('path', 30, 25, 33, 26);

paint('stone', 19, 12, 28, 17);
paint('stone', 20, 11, 27, 18);
paint('tower', 21, 8, 26, 12);
scenery.push({ x: 23, y: 12, type: 'tower' });

const pondBanks = [[37, 41], [35, 43], [34, 44], [34, 44], [34, 43], [35, 43], [36, 42], [38, 40]];
pondBanks.forEach(([left, right], row) => paint('water', left, 20 + row, right, 20 + row));

function tree(x, y) {
  paint('tree', x, y, x, y);
  scenery.push({ x, y, type: 'tree' });
}

// A continuous treeline frames the map, with a few trunks set into the clearing.
for (let x = 1; x < COLUMNS - 1; x++) {
  tree(x, 1);
  if (x % 3 === 1) tree(x, 2);
  if (x < 22 || x > 25) tree(x, ROWS - 1);
}
tree(46, 2);
for (let y = 3; y < ROWS - 1; y++) {
  tree(1, y);
  tree(46, y);
  if (y % 4 === 0) tree(2, y);
  if (y % 4 === 2) tree(45, y);
}
for (const [x, y] of [
  [5, 5], [6, 6], [8, 5], [10, 6], [12, 5], [16, 5], [17, 6], [19, 5],
  [23, 4], [25, 5], [27, 4], [29, 6], [30, 5], [34, 4], [36, 5], [40, 5], [42, 7],
  [5, 9], [6, 11], [5, 14], [8, 11], [10, 9], [12, 8], [13, 12], [17, 11],
  [6, 17], [8, 18], [12, 18], [14, 19], [17, 19], [18, 21], [21, 21], [26, 22],
  [4, 21], [5, 23], [4, 26], [6, 28], [8, 29], [13, 29], [16, 28], [18, 27],
  [20, 29], [27, 28], [29, 29], [31, 28], [33, 29], [41, 29], [44, 29],
  [29, 9], [31, 11], [35, 12], [37, 13], [42, 12], [43, 14], [42, 17], [44, 18],
  [35, 17], [32, 20], [32, 23], [33, 27], [44, 27],
]) tree(x, y);

for (const [x, y] of [[20, 13], [27, 13], [19, 17], [28, 17], [22, 21], [25, 21]]) {
  scenery.push({ x, y, type: 'lantern' });
}

for (const [id, encounter] of encounters.entries()) {
  scenery.push({ ...encounter, type: 'actor', id });
}

function canEnter(x, y) {
  return x > 0 && x < COLUMNS - 1 && y > 0 && y < ROWS - 1 &&
    !['tower', 'tree', 'water'].includes(at(x, y)) &&
    (x !== SIGNPOST.x || y !== SIGNPOST.y) &&
    !encounters.some(npc => npc.x === x && npc.y === y);
}

const grassColors = ['#171327', '#181328', '#181328', '#171327'];
const pathColors = ['#232a3f', '#242b41', '#22293d', '#232a3f'];
const stoneColors = ['#2c2a38', '#2e2b3a', '#2b2937', '#2f2c3c'];

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawGround(ctx, tx, ty, time) {
  const kind = at(tx, ty);
  const x = tx * TILE;
  const y = ty * TILE;
  const seed = (Math.imul(tx + 1, 73856093) ^ Math.imul(ty + 1, 19349663)) >>> 0;
  const variant = seed % 4;
  const fleckX = x + 3 + ((seed >>> 5) % 8);
  const fleckY = y + 3 + ((seed >>> 12) % 9);

  if (tx === STAIRS.x && ty === STAIRS.y) {
    // Cool stone steps descend between brass-capped rails into the dark opening.
    rect(ctx, '#2f2f4f', x, y, 16, 16);
    rect(ctx, '#1b1b2e', x + 2, y + 1, 12, 13);
    for (let step = 0; step < 4; step++) {
      const inset = 4 - Math.floor(step / 2);
      rect(ctx, ['#333354', '#434370', '#585892', '#7b7bb0'][step],
        x + inset, y + 3 + step * 3, 16 - inset * 2, 2);
    }
    for (const side of [0, 14]) {
      rect(ctx, '#3b3b62', x + side, y + 1, 2, 14);
      rect(ctx, '#fcee0a', x + side, y + 1, 2, 2);
    }
    return;
  }

  if (kind === 'water') {
    rect(ctx, '#420c42', x, y, 16, 16);
    if (at(tx, ty - 1) !== 'water') {
      rect(ctx, '#290729', x, y, 16, 2);
      rect(ctx, '#0e816d', x, y + 2, 16, 2);
    }
    if (at(tx, ty + 1) !== 'water') {
      rect(ctx, '#0e816d', x, y + 11, 16, 3);
      rect(ctx, '#350935', x, y + 14, 16, 2);
    }
    if (at(tx - 1, ty) !== 'water') {
      rect(ctx, '#350935', x, y, 2, 16);
      rect(ctx, '#0e816d', x + 2, y + 2, 2, 12);
    }
    if (at(tx + 1, ty) !== 'water') {
      rect(ctx, '#350935', x + 14, y, 2, 16);
      rect(ctx, '#0e816d', x + 12, y + 2, 2, 12);
    }
    const phase = Math.floor(time / 230) + variant;
    const waveX = x + 4 + (phase % 4);
    const waveY = y + 5 + ((seed >>> 8) % 5);
    rect(ctx, '#380a38', x + 5, y + 11, 6, 1);
    if (variant !== 0) rect(ctx, '#00e5ff', waveX, waveY, phase % 2 ? 4 : 3, 1);
    if (seed % 13 === 0) {
      rect(ctx, '#2a072a', x + 6, y + 5, 5, 4);
      rect(ctx, '#530f53', x + 7, y + 5, 3, 2);
      rect(ctx, '#ff2bd6', x + 8, y + 4, 2, 1);
    }
    return;
  }

  if (kind === 'path') {
    rect(ctx, pathColors[variant], x, y, 16, 16);
    const hasPaving = (col, row) => ['path', 'stone', 'tower'].includes(at(col, row));
    if (!hasPaving(tx, ty - 1)) rect(ctx, '#00e5ff', x, y, 16, 2);
    if (!hasPaving(tx, ty + 1)) rect(ctx, '#6a1a80', x, y + 14, 16, 2);
    if (!hasPaving(tx - 1, ty)) rect(ctx, '#00e5ff', x, y, 2, 16);
    if (!hasPaving(tx + 1, ty)) rect(ctx, '#202638', x + 14, y, 2, 16);
    rect(ctx, variant % 2 ? '#6a1a80' : '#00e5ff', fleckX, fleckY, 2, 1);
    return;
  }

  if (kind === 'stone' || kind === 'tower') {
    rect(ctx, '#21202b', x, y, 16, 16);
    const isPlaza = (col, row) => ['stone', 'tower'].includes(at(col, row));
    if (!isPlaza(tx, ty - 1)) rect(ctx, '#00e5ff', x, y, 16, 2);
    if (!isPlaza(tx, ty + 1)) rect(ctx, '#19171f', x, y + 14, 16, 2);
    if (!isPlaza(tx - 1, ty)) rect(ctx, '#00e5ff', x, y, 2, 16);
    if (!isPlaza(tx + 1, ty)) rect(ctx, '#1a1821', x + 14, y, 2, 16);
    rect(ctx, stoneColors[variant], x + 2, y + 2, 12, 12);
    rect(ctx, '#00e5ff', x + 2, y + 2, 12, 1);
    rect(ctx, '#272431', x + 3, y + 13, 11, 1);
    if (ty === 16 && (tx === 23 || tx === 24)) {
      rect(ctx, '#00e5ff', x + (tx === 23 ? 10 : 2), y + 4, 4, 8);
    }
    return;
  }

  const dense = kind === 'tall';
  rect(ctx, dense ? '#171225' : grassColors[variant], x, y, 16, 16);
  if (dense || variant > 0) {
    const sway = (Math.floor(time / 200) + variant) % 4 === 0 ? 1 : 0;
    rect(ctx, '#151022', fleckX, fleckY, 3, 3);
    rect(ctx, '#1c172f', fleckX + (dense ? sway : 0), fleckY - 1, 1, 2);
    if (dense) {
      rect(ctx, '#150f20', x + 3, y + 12, 5, 2);
      rect(ctx, '#0f808a', x + 3 + sway, y + 9, 1, 3);
      rect(ctx, '#1a152c', x + 6 + sway, y + 10, 1, 2);
    }
  }
  if (kind === 'flowers' && variant !== 0) {
    const petals = ['#fcee0a', '#fcee0a', '#ff2bd6', '#00e5ff'];
    rect(ctx, '#09534d', fleckX + 1, fleckY + 1, 1, 3);
    rect(ctx, petals[variant], fleckX, fleckY - 1, 3, 3);
    rect(ctx, '#ff2bd6', fleckX + 1, fleckY, 1, 1);
    if (variant === 3) rect(ctx, '#fcee0a', x + 12, y + 4, 2, 2);
  }
}

function drawTree(ctx, x, y, lighter) {
  rect(ctx, '#066b5a', x - 3, y + 9, 22, 5);
  rect(ctx, '#15151f', x + 5, y + 2, 6, 11);
  rect(ctx, '#232232', x + 6, y + 5, 2, 7);
  rect(ctx, '#033029', x - 1, y - 8, 18, 14);
  rect(ctx, '#033029', x + 3, y - 13, 10, 21);
  rect(ctx, '#033029', x - 4, y - 3, 24, 7);
  rect(ctx, '#044a3e', x - 3, y - 4, 22, 7);
  rect(ctx, '#044a3e', x + 1, y - 10, 15, 15);
  rect(ctx, '#044a3e', x + 5, y - 12, 7, 15);
  const leaves = lighter ? '#077f6b' : '#066e5c';
  rect(ctx, leaves, x - 1, y - 6, 15, 6);
  rect(ctx, leaves, x + 3, y - 10, 9, 12);
  rect(ctx, '#08957d', x + 3, y - 8, 6, 2);
  rect(ctx, '#08957d', x + 1, y - 5, 3, 2);
  rect(ctx, '#089d84', x + 10, y - 4, 2, 1);
  rect(ctx, '#056252', x + 15, y - 1, 3, 2);
}

function drawTower(ctx) {
  const x = 21 * TILE;
  const y = 8 * TILE;
  const put = (color, dx, dy, w, h) => rect(ctx, color, x + dx, y + dy, w, h);
  put('#3d3563', -6, 70, 108, 10);
  put('#2b2545', 2, 15, 92, 62);
  put('#494077', 5, 17, 86, 55);
  put('#584d8f', 11, 17, 56, 53);
  put('#433a6c', 69, 17, 21, 54);
  for (let row = 26; row < 69; row += 8) {
    put('#504682', 8, row, 79, 1);
    for (let col = row % 16 ? 13 : 21; col < 90; col += 15) {
      put('#504682', col, row - 6, 1, 6);
    }
  }
  for (const side of [0, 77]) {
    put('#2e294c', side, 12, 19, 63);
    put('#4e447f', side + 2, 17, 15, 54);
    put('#5f539b', side + 2, 17, 4, 54);
    put('#342e55', side + 6, 38, 7, 13);
    put('#4c427b', side + 7, 39, 2, 9);
    put('#2e294c', side - 2, 12, 23, 8);
    put('#5c5196', side - 2, 11, 23, 3);
  }
  put('#2e284b', 16, 13, 64, 12);
  put('#37305a', 20, 9, 56, 10);
  put('#3e3665', 25, 5, 46, 9);
  put('#453d71', 31, 1, 34, 7);
  put('#4f4681', 38, 0, 20, 4);
  put('#4d437d', 20, 18, 56, 2);
  put('#352e56', 16, 23, 64, 4);
  put('#312b50', 38, 44, 20, 31);
  put('#312b50', 42, 41, 12, 6);
  put('#ff2bd6', 40, 46, 16, 27);
  put('#ff2bd6', 43, 43, 10, 6);
  put('#241c35', 43, 49, 10, 24);
  put('#312647', 44, 50, 4, 22);
  put('#ff2bd6', 49, 62, 2, 2);
  put('#ff2bd6', 35, 74, 26, 2);
  put('#4e447f', 33, 77, 30, 2);
  put('#332d53', 44, 29, 8, 9);
  put('#00e5ff', 46, 30, 4, 6);
}

function drawLantern(ctx, x, y) {
  rect(ctx, '#2e2c48', x + 4, y + 11, 9, 3);
  rect(ctx, '#323050', x + 5, y + 10, 7, 3);
  rect(ctx, '#25233b', x + 7, y + 3, 3, 8);
  rect(ctx, '#242239', x + 5, y, 7, 6);
  rect(ctx, '#00e5ff', x + 6, y + 1, 5, 4);
  rect(ctx, '#00e5ff', x + 7, y + 1, 2, 3);
  rect(ctx, '#222136', x + 6, y - 2, 5, 2);
}

function drawSignpost(ctx, x, y, image) {
  if (image?.complete && image.naturalWidth) {
    ctx.drawImage(image, x - 8, y - 4);
  } else {
    rect(ctx, '#644433', x + 6, y + 6, 5, 9);
    rect(ctx, '#395b61', x - 7, y - 2, 30, 10);
  }
}

function drawActor(ctx, actor, image, time) {
  const x = actor.x * TILE;
  const y = actor.y * TILE;
  const slime = actor.sprite === 'moss-monster';
  const bob = slime && (Math.floor(time / 220) + actor.id) % 5 === 0 ? 1 : 0;
  rect(ctx, '#32584455', x + 3, y + 12, 10, 3);
  if (image?.complete && image.naturalWidth) {
    ctx.filter = actor.filter ?? 'none';
    ctx.drawImage(image, x, y - bob, TILE, TILE);
    ctx.filter = 'none';
    return;
  }
  // Show a silhouette while the sprite is loading.
  rect(ctx, '#354e4e', x + 4, y + (slime ? 8 : 4) - bob, 8, slime ? 5 : 9);
  rect(ctx, ['#c37953', '#94b65f', '#72b8c6', '#c59869'][actor.id] ?? '#d9a965',
    x + 5, y + (slime ? 7 : 3) - bob, 6, 5);
}

function cameraOffset(tile, anchor, viewport, mapTiles) {
  return Math.min(Math.max(tile * TILE + TILE / 2 - anchor, 0), mapTiles * TILE - viewport);
}

export class Courtyard {
  constructor(canvas) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.player = { x: SPAWN[0], y: SPAWN[1], sprite: 'penjinak', actor: createPenjinak() };
    this.sprites = {};
    if (typeof Image !== 'undefined') {
      for (const name of ['trainer', 'moss-monster', 'polban-sign']) {
        const image = new Image();
        image.src = new URL(`./sprites/${name}.png`, import.meta.url).href;
        this.sprites[name] = image;
      }
    }
  }

  // Move by whole tiles, stopping at the first obstacle. Diagonals need both side tiles clear.
  move(dx, dy) {
    if (!Number.isSafeInteger(dx) || !Number.isSafeInteger(dy)) return false;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const startX = this.player.x;
    const startY = this.player.y;
    for (let step = 1; step <= steps; step++) {
      const x = startX + Math.sign(dx) * Math.round(step * Math.abs(dx) / steps);
      const y = startY + Math.sign(dy) * Math.round(step * Math.abs(dy) / steps);
      const prevX = this.player.x;
      const prevY = this.player.y;
      if (!canEnter(x, y) || (x !== prevX && y !== prevY &&
          (!canEnter(x, prevY) || !canEnter(prevX, y)))) break;
      this.player.x = x;
      this.player.y = y;
    }
    const moved = this.player.x !== startX || this.player.y !== startY;
    stepPenjinak(this.player.actor, dx, dy, moved);
    return moved;
  }

  nearStairs() {
    return Math.abs(this.player.x - STAIRS.x) + Math.abs(this.player.y - STAIRS.y) <= 1;
  }

  nearSignpost() {
    const { x, y } = this.player;
    return Math.abs(SIGNPOST.x - x) + Math.abs(SIGNPOST.y - y) === 1;
  }

  nearby() {
    const { x, y } = this.player;
    const id = encounters.findIndex(npc => Math.abs(npc.x - x) + Math.abs(npc.y - y) === 1);
    return id === -1 ? null : id;
  }

  // Player coordinates use tiles. Camera coordinates are pixels in the map.
  state() {
    const { x, y } = this.player;
    return {
      x, y,
      cameraX: cameraOffset(x, WIDTH / 2, WIDTH, COLUMNS),
      cameraY: cameraOffset(y, 112, HEIGHT, ROWS),
    };
  }

  draw(timeMs = 0) {
    const ctx = this.ctx;
    const { cameraX, cameraY } = this.state();
    const time = Number.isFinite(timeMs) ? Math.max(0, timeMs) : 0;
    ctx.save();
    ctx.translate(-cameraX, -cameraY);
    const right = cameraX + WIDTH;
    const bottom = cameraY + HEIGHT;
    for (let y = Math.floor(cameraY / TILE); y < Math.ceil(bottom / TILE); y++) {
      for (let x = Math.floor(cameraX / TILE); x < Math.ceil(right / TILE); x++) {
        drawGround(ctx, x, y, time);
      }
    }

    // Sort at the feet so walking north of a tree hides the player behind its crown.
    const visible = scenery.filter(prop => prop.type === 'tower' || (
      prop.x * TILE >= cameraX - 24 && prop.x * TILE < right + 8 &&
      prop.y * TILE >= cameraY - 16 && prop.y * TILE < bottom + 16
    ));
    visible.push({ ...this.player, type: 'player' });
    visible.sort((a, b) => a.y - b.y);
    for (const prop of visible) {
      const x = prop.x * TILE;
      const y = prop.y * TILE;
      switch (prop.type) {
        case 'tree': drawTree(ctx, x, y, (prop.x + prop.y) % 3 === 0); break;
        case 'tower': drawTower(ctx); break;
        case 'lantern': drawLantern(ctx, x, y); break;
        case 'signpost': drawSignpost(ctx, x, y, this.sprites['polban-sign']); break;
        case 'player': drawPenjinak(ctx, prop.actor, x + TILE / 2, y + TILE - 2, time); break;
        case 'actor': drawActor(ctx, prop, this.sprites[prop.sprite], time); break;
      }
    }
    ctx.restore();
  }
}
