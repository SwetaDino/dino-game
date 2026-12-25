import * as Phaser from 'phaser';
import { curve, drawKnightBody, drawSausageBody, drawSausageFace, marker, type G } from '../draw';
import { isLand, MAP, PATH, shore, treePlaces } from '../islandMap';
import { COLORS } from '../theme';

// The ground picture is a bit smaller than the island, so it fits into the memory of every phone
const GROUND_SCALE = 0.75;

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
  for (const mood of ['angry', 'laugh'] as const) {
    bake(scene, `sausage-${mood}`, 130, 170, 0.42, (g) => {
      drawSausageBody(g);
      const face = scene.make.graphics({}, false);
      drawSausageFace(face, mood);
      // The face clears its drawing first, so it is copied over
      g.commandBuffer.push(...face.commandBuffer);
      face.destroy();
    });
  }
  bake(scene, 'knight', 220, 240, 0.5, (g) => {
    drawKnightBody(g);
    const face = scene.make.graphics({}, false);
    drawSausageFace(face, 'angry');
    g.translateCanvas(0, 22);
    g.commandBuffer.push(...face.commandBuffer);
    face.destroy();
  });
  bakeTree(scene);
}

export function bakeTree(scene: Phaser.Scene): void {
  bake(scene, 'tree', 300, 380, 1, (g) => {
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

export function addTrees(scene: Phaser.Scene): Phaser.GameObjects.Image[] {
  return treePlaces().map(({ x, y, size }) => scene.add.image(x, y, 'tree').setOrigin(0.5, 0.95).setScale(size).setDepth(y / 1000));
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
  scene.add.image(0, 0, 'ground').setOrigin(0).setScale(1 / GROUND_SCALE).setDepth(-1);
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

  const onPath = (x: number, y: number): boolean => PATH.some(([px, py]) => Math.hypot(px - x, py - y) < 85);
  for (let i = 0; i < 420; i++) {
    const [x, y] = [random.between(200, 3800), random.between(200, 2300)];
    // Keep the beach free
    if (!isLand(2000 + (x - 2000) * 1.08, 1220 + (y - 1220) * 1.08) || onPath(x, y)) continue;
    if (i % 4 === 0) {
      ctx.fillStyle = random.pick(['#f28b82', '#ffffff', '#f7c81e', '#dcbce8']);
      for (let petal = 0; petal < 5; petal++) {
        const angle = (petal / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * 9, y + Math.sin(angle) * 9, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e9b56b';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#9ccc86';
      ctx.lineWidth = 6;
      for (const lean of [-13, 0, 13]) {
        ctx.beginPath();
        ctx.moveTo(x + lean / 3, y);
        ctx.lineTo(x + lean, y - 21 + Math.abs(lean) / 2);
        ctx.stroke();
      }
    }
  }
}
