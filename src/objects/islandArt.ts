import * as Phaser from 'phaser';
import {
  curve, drawBeret, drawBerries, drawBone, drawBush, drawChest, drawEgg, drawFrenchdogBody, drawGlasses, drawKnightBody, drawMeal, drawMoustache, drawPuddle, drawSausageBody, drawSausageFace, marker, type G,
} from '../draw';
import { isLand, MAP, PATH, shore, treePlaces } from '../islandMap';
import { COLORS } from '../theme';

// Not more than 4096 pixels wide, so it fits into the memory of every phone
const GROUND_SCALE = 1;

// Draws something once into a picture. Many copies of a picture are much faster than many drawings.
function bake(scene: Phaser.Scene, key: string, width: number, height: number, scale: number, draw: (g: G) => void): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({}, false);
  g.translateCanvas(width / 2, height / 2);
  g.scaleCanvas(scale, scale);
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

export function prepareIslandArt(scene: Phaser.Scene): void {
  bakeGround(scene);
  prepareFigures(scene);
}

// Sausages and plants, used on the island and in the 3D jungle
export function prepareFigures(scene: Phaser.Scene): void {
  for (const mood of ['angry', 'laugh', 'defeated'] as const) {
    bake(scene, `knight-${mood}`, 440, 480, 1, (g) => {
      drawKnightBody(g);
      const face = scene.make.graphics({}, false);
      drawSausageFace(face, mood);
      g.translateCanvas(0, 22);
      g.commandBuffer.push(...face.commandBuffer);
      face.destroy();
    });
    for (const beret of [true, false]) bake(scene, `frenchdog${beret ? '' : '-bald'}-${mood}`, 440, 480, 1, (g) => {
      drawFrenchdogBody(g, beret);
      const face = scene.make.graphics({}, false);
      drawSausageFace(face, mood);
      drawMoustache(face);
      g.translateCanvas(2, -62);
      g.commandBuffer.push(...face.commandBuffer);
      face.destroy();
    });
    bake(scene, `sausage-${mood}`, 310, 405, 1, (g) => {
      drawSausageBody(g);
      const face = scene.make.graphics({}, false);
      drawSausageFace(face, mood);
      // The face clears its drawing first, so it is copied over
      g.commandBuffer.push(...face.commandBuffer);
      face.destroy();
    });
  }
  bake(scene, 'knight', 440, 480, 1, (g) => {
    drawKnightBody(g);
    const face = scene.make.graphics({}, false);
    drawSausageFace(face, 'angry');
    g.translateCanvas(0, 22);
    g.commandBuffer.push(...face.commandBuffer);
    face.destroy();
  });
  for (const [key, draw] of Object.entries({ f: drawBerries, F: drawMeal, r: drawBone, T: drawChest, E: drawEgg })) {
    bake(scene, `item-${key}`, 180, 180, 1, draw);
  }
  bake(scene, 'bush', 300, 240, 1, drawBush);
  bake(scene, 'puddle', 420, 110, 1, drawPuddle);
  bake(scene, 'beret', 200, 120, 1, (g) => drawBeret(g, 0, 15));
  bake(scene, 'dancer', 310, 405, 1, (g) => {
    drawSausageBody(g);
    drawGlasses(g);
    marker(g, curve([-26, -4], [0, 22], [26, -8]), 9, COLORS.sausage);
  });
  bakeTree(scene, 'tree-big', 2);
  bake(scene, 'tuft', 120, 90, 3, (g) => {
    for (const lean of [-13, 0, 13]) marker(g, [[lean / 3, 12], [lean, -9 + Math.abs(lean) / 2]], 6, 0x9ccc86);
  });
  FLOWERS.forEach((color, i) => bake(scene, `flower-${i}`, 100, 150, 3, (g) => {
    marker(g, [[0, 22], [0, -8]], 4, COLORS.grass);
    g.fillStyle(color);
    for (let petal = 0; petal < 5; petal++) g.fillCircle(Math.cos(petal * 1.257) * 8, -10 + Math.sin(petal * 1.257) * 8, 6);
    g.fillStyle(COLORS.bun).fillCircle(0, -10, 5);
  }));
}

const FLOWERS = [0xf28b82, 0xffffff, 0xf7c81e, 0xdcbce8];

export function bakeTree(scene: Phaser.Scene, key = 'tree', sharpness = 1): void {
  bake(scene, key, 300 * sharpness, 380 * sharpness, sharpness, (g) => {
    marker(g, curve([6, 40], [-10, 110], [0, 172]), 38, COLORS.trunk);
    g.fillStyle(COLORS.grass);
    const crown = [[-68, -20, 66], [66, -24, 68], [0, -92, 82], [0, 4, 74]];
    for (const [x, y, r] of crown) g.fillCircle(x, y, r);
    g.fillStyle(COLORS.leafDark);
    for (const [x, y, r] of crown) g.fillCircle(x, y, r - 8);
    g.fillStyle(COLORS.leaf);
    for (const [x, y, r] of [[-56, -46, 26], [18, -116, 38], [58, -44, 24]]) g.fillCircle(x, y, r);
  });
}

export interface Plant { image: Phaser.GameObjects.Image; x: number; y: number; size: number; farthest: number }

export function addPlants(scene: Phaser.Scene): { trees: Plant[]; small: Plant[] } {
  const trees = treePlaces().map(({ x, y, size }) => ({
    image: scene.add.image(0, 0, 'tree-big').setOrigin(0.5, 0.95), x, y, size: size / 2, farthest: 6000,
  }));
  const random = new Phaser.Math.RandomDataGenerator(['dino-ground']);
  const onPath = (x: number, y: number): boolean => PATH.some(([px, py]) => Math.hypot(px - x, py - y) < 85);
  const small: Plant[] = [];
  for (let i = 0; i < 700; i++) {
    const [x, y] = [random.between(200, 3800), random.between(200, 2300)];
    // Keep the beach free
    if (!isLand(2000 + (x - 2000) * 1.08, 1220 + (y - 1220) * 1.08) || onPath(x, y)) continue;
    const key = i % 4 === 0 ? `flower-${random.between(0, FLOWERS.length - 1)}` : 'tuft';
    small.push({ image: scene.add.image(0, 0, key).setOrigin(0.5, 0.92), x, y, size: 0.3, farthest: 1700 });
  }
  return { trees, small };
}

function bakeGround(scene: Phaser.Scene): void {
  if (!scene.textures.exists('ground')) {
    const texture = scene.textures.createCanvas('ground', MAP.width * GROUND_SCALE, MAP.height * GROUND_SCALE);
    if (!texture) return;
    const ctx = texture.getContext();
    ctx.scale(GROUND_SCALE, GROUND_SCALE);
    paintGround(ctx);
    texture.refresh();
  }
}

function paintGround(ctx: CanvasRenderingContext2D): void {
  const random = new Phaser.Math.RandomDataGenerator(['dino-ground']);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#bfe3f2';
  ctx.fillRect(0, 0, MAP.width, MAP.height);

  // Little waves on the sea
  ctx.strokeStyle = '#97cfe6';
  ctx.lineWidth = 7;
  for (let i = 0; i < 90; i++) {
    const [x, y] = [random.between(0, MAP.width), random.between(0, MAP.height)];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 18, y - 20, x + 36, y);
    ctx.quadraticCurveTo(x + 54, y - 20, x + 72, y);
    ctx.stroke();
  }

  const outline = (share: number): void => {
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const { x, y } = shore((i / 200) * Math.PI * 2, share);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  outline(1.06);
  ctx.fillStyle = '#d9f0f8';
  ctx.fill();
  outline(1);
  ctx.fillStyle = '#f6e6b8';
  ctx.fill();
  ctx.strokeStyle = '#e0c583';
  ctx.lineWidth = 8;
  ctx.stroke();
  outline(0.93);
  ctx.fillStyle = '#dff0d2';
  ctx.fill();
  ctx.strokeStyle = '#5fa85a';
  ctx.stroke();

  const path = (): void => {
    ctx.beginPath();
    for (const [x, y] of PATH) ctx.lineTo(x, y);
  };
  path();
  ctx.strokeStyle = '#e0c583';
  ctx.lineWidth = 112;
  ctx.stroke();
  path();
  ctx.strokeStyle = '#f6e6b8';
  ctx.lineWidth = 98;
  ctx.stroke();

  // Footprints of the sausage king on the way to the castle
  ctx.fillStyle = '#d3b06c';
  let left = true;
  for (let i = 1; i < PATH.length - 1; i++) {
    const [x, y] = PATH[i];
    const angle = Math.atan2(PATH[i + 1][1] - PATH[i - 1][1], PATH[i + 1][0] - PATH[i - 1][0]);
    const side = left ? 17 : -17;
    left = !left;
    ctx.beginPath();
    ctx.ellipse(x - Math.sin(angle) * side, y + Math.cos(angle) * side, 13, 7, angle, 0, Math.PI * 2);
    ctx.fill();
  }
}
