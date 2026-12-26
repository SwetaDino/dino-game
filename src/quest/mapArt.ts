import * as Phaser from 'phaser';
import { curve, drawCastle, marker, type G, type Point } from '../draw';
import { COLORS, FULL_WIDTH, HEIGHT, WIDTH } from '../theme';
import type { Theme } from './level';
import { isTour } from './tourArt';

export const LAND: Record<Theme, number> = {
  jungle: 0xa9d592, picnic: 0xd2df9f, beach: 0xfbe6ae, desert: 0xf0c178, ice: 0xeef8fd, volcano: 0x9a7672, disco: 0x7d6bbd, castle: 0xcfc4dd,
  japan: 0xc7e3ae, russia: 0xd6e894, germany: 0xb3dc98, italy: 0xe2dc92, australia: 0xe59a6c, usa: 0xf2c9a0, india: 0xf6b9b0,
};

// Where each land lies
export const PLACES: Record<Theme, Point> = {
  picnic: [400, 430], ice: [690, 418], russia: [975, 415], india: [1255, 420], japan: [1530, 440],
  jungle: [225, 640], germany: [590, 645], disco: [955, 640], volcano: [1320, 640], castle: [1655, 640],
  usa: [355, 860], beach: [650, 868], italy: [945, 872], desert: [1240, 870], australia: [1535, 858],
};
// Trees and other details are drawn around these points and then moved to their land
const DRAWN_AT: Partial<Record<Theme, Point>> = { jungle: [230, 810], picnic: [440, 500], beach: [690, 790], desert: [900, 480], ice: [1130, 800], volcano: [1330, 470], disco: [1525, 790], castle: [1690, 460] };
const SMALLER = 0.74;
const ISLAND = { x: 960, y: 670, width: 1860, height: 790 };
// The ground is painted at half size, that is sharp enough
const SHARPNESS = 2;

const PLANTS: [number, number, string][] = [
  [100, 650, 'tree'], [330, 690, 'tree'], [395, 900, 'tree'], [110, 800, 'tree'],
  [290, 505, 'plant-picnic'], [585, 385, 'plant-picnic'], [385, 400, 'plant-picnic'],
  [545, 900, 'plant-beach'], [845, 900, 'plant-beach'], [560, 720, 'palm'],
  [760, 600, 'plant-desert'], [1035, 420, 'plant-desert'], [1010, 640, 'plant-desert'],
  [985, 960, 'plant-ice'], [1275, 960, 'plant-ice'], [990, 780, 'plant-ice'], [1270, 790, 'plant-ice'],
  [1190, 400, 'plant-volcano'], [1465, 590, 'plant-volcano'], [1190, 600, 'plant-volcano'],
  [1395, 890, 'plant-disco'], [1655, 910, 'plant-disco'], [1385, 730, 'plant-disco'],
];

// Every level has its own land around it
export function drawMapLand(scene: Phaser.Scene): void {
  scene.add.rectangle(WIDTH / 2, HEIGHT / 2, FULL_WIDTH, HEIGHT, 0xbfe6f5).setDepth(-3);
  if (!scene.textures.exists('map-land')) paintLand(scene);
  scene.add.image(0, 0, 'map-land').setOrigin(0).setScale(SHARPNESS).setDepth(-2);
  drawDetails(scene.add.graphics().setDepth(-1));
  drawCastle(scene.add.graphics({ x: 1782 - 1090 * 0.125, y: 690 - 850 * 0.125 }).setScale(0.125).setDepth(0.69), true);
  for (const [px, py, key] of PLANTS) {
    const theme = key === 'tree' ? 'jungle' : key === 'palm' ? 'beach' : (key.slice(6) as Theme);
    const [[fromX, fromY], [toX, toY]] = [DRAWN_AT[theme]!, PLACES[theme]];
    const [x, y] = [toX + (px - fromX) * SMALLER, toY + (py - fromY) * SMALLER];
    // The pictures for the map are a quarter of the size of those in the levels
    scene.add.image(x, y, key === 'tree' ? key : `map-${key}`).setScale((key === 'tree' ? 0.4 : 0.8) * SMALLER).setDepth(y / 1000);
  }
  for (const [theme, [x, y]] of Object.entries(PLACES)) {
    if (!isTour(theme)) continue;
    // Less room in the upper row
    const [aside, scale] = y < 500 ? [100, 0.56] : [119, 0.68];
    scene.add.image(x - aside, y - 12, `map-plant-${theme}`).setScale(scale).setDepth(y / 1000);
    scene.add.image(x + aside, y - 6, `map-house-${theme}`).setScale(scale).setDepth(y / 1000);
  }
}

function paintLand(scene: Phaser.Scene): void {
  const places = Object.values(PLACES);
  const themes = Object.keys(PLACES) as Theme[];
  const [width, height] = [WIDTH / SHARPNESS, HEIGHT / SHARPNESS];
  const texture = scene.textures.createCanvas('map-land', width, height)!;
  const image = texture.context.createImageData(width, height);
  const colors = [...themes.map((theme) => LAND[theme]), 0xf6e6b8].map((color) => [color >> 16, (color >> 8) & 255, color & 255]);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      // Wavy coasts and borders
      const [x0, y0] = [px * SHARPNESS, py * SHARPNESS];
      const x = x0 + Math.sin(y0 / 37) * 15 + Math.sin(y0 / 13) * 5;
      const y = y0 + Math.sin(x0 / 43) * 13 + Math.sin(x0 / 17) * 4;
      const out = Math.hypot((x - ISLAND.x) / (ISLAND.width / 2), (y - ISLAND.y) / (ISLAND.height / 2));
      if (out > 1) continue;
      let [nearest, best, second] = [0, Infinity, Infinity];
      places.forEach((place, i) => {
        const distance = Math.hypot(x - place[0], y - place[1]);
        if (distance < best) [nearest, second, best] = [i, best, distance];
        else if (distance < second) second = distance;
      });
      const [r, green, b] = colors[out > 0.955 ? places.length : nearest];
      // A slightly darker line between two lands
      const shade = out <= 0.955 && second - best < 9 ? 0.86 : 1;
      image.data.set([r * shade, green * shade, b * shade, 255], (py * width + px) * 4);
    }
  }
  texture.context.putImageData(image, 0, 0);
  texture.refresh();
}

function drawDetails(g: G): void {
  const at = (theme: Theme, draw: () => void): void => {
    const [[fromX, fromY], [toX, toY]] = [DRAWN_AT[theme]!, PLACES[theme]];
    g.save();
    g.translateCanvas(toX, toY);
    g.scaleCanvas(SMALLER, SMALLER);
    g.translateCanvas(-fromX, -fromY);
    draw();
    g.restore();
  };
  at('picnic', () => {
    // A little Eiffel Tower and a picnic blanket
    for (const side of [-1, 1]) marker(g, curve([485 + side * 34, 455], [485 + side * 10, 400], [485 + side * 3, 325]), 9, 0x8d7c86);
    for (const [y, half] of [[420, 20], [385, 12]]) marker(g, [[485 - half, y], [485 + half, y]], 7, 0x8d7c86);
    for (let i = 0; i < 9; i++) g.fillStyle(i % 2 ? 0xa57fd9 : 0x8a63c4).fillCircle(500 + (i % 3) * 22, 500 + Math.floor(i / 3) * 15, 9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillStyle((i + j) % 2 ? 0xffffff : COLORS.hpSoft).fillRect(255 + i * 26 + j * 8, 560 + j * 20, 26, 20);
  });
  at('beach', () => {
    // Lagoon with waves, and a parasol
    g.fillStyle(0x8fd8ea).fillEllipse(690, 990, 270, 70);
    for (const x of [610, 690, 770]) marker(g, curve([x - 28, 992], [x, 976], [x + 28, 992]), 6, 0xffffff);
    marker(g, [[830, 690], [840, 775]], 8, COLORS.bunLine);
    for (let i = 0; i < 4; i++) {
      const [a, b] = [Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4];
      g.fillStyle(i % 2 ? 0xffffff : COLORS.battleTab).fillTriangle(830, 692, 830 + Math.cos(a) * 58, 706 + Math.sin(a) * 48, 830 + Math.cos(b) * 58, 706 + Math.sin(b) * 48);
    }
  });
  at('desert', () => {
    // Pyramid and dunes
    g.fillStyle(0xe0a95a).fillTriangle(690, 470, 820, 470, 755, 370).fillStyle(0xc98f44).fillTriangle(755, 370, 820, 470, 775, 470);
    for (const [x, y] of [[720, 520], [860, 640], [1060, 530], [930, 345]]) marker(g, curve([x - 45, y], [x, y - 26], [x + 45, y]), 7, 0xd9a457);
  });
  at('ice', () => {
    // Snowy mountains and a frozen lake
    for (const [x, y, s] of [[1050, 720, 1], [1210, 715, 0.8]]) {
      g.fillStyle(0x9cc3da).fillTriangle(x - 75 * s, y, x + 75 * s, y, x, y - 115 * s);
      g.fillStyle(0xffffff).fillTriangle(x - 30 * s, y - 69 * s, x + 30 * s, y - 69 * s, x, y - 115 * s);
    }
    g.fillStyle(0xbfe3f5).fillEllipse(1130, 1000, 190, 46);
    marker(g, [[1080, 998], [1125, 1006]], 5, 0xffffff);
  });
  at('volcano', () => {
    // Rivers of chili sauce
    for (const river of [curve([1190, 430], [1235, 500], [1170, 560]), curve([1430, 360], [1480, 450], [1440, 530]), curve([1300, 610], [1360, 640], [1410, 625])]) {
      marker(g, river, 24, 0xb8322d);
      marker(g, river, 12, 0xf28b3c);
    }
  });
  at('disco', () => {
    // Dance floor
    const lights = [0xff6ec7, 0x5fe3ff, 0xf7e23c, 0x9be36b];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.fillStyle(lights[(i + j * 2) % 4]).fillRoundedRect(1350 + i * 33, 942 + j * 25, 29, 21, 5);
    for (const [x, y, i] of [[1400, 830, 0], [1660, 700, 1], [1650, 800, 2], [1480, 660, 3], [1570, 655, 0]]) g.fillStyle(lights[i]).fillCircle(x, y, 9);
  });
  at('castle', () => {
    // Paving in front of the castle
    for (const [x, y] of [[1560, 480], [1600, 560], [1660, 625], [1590, 400], [1800, 500], [1560, 590]]) g.fillStyle(0xb3a5c9).fillRoundedRect(x, y, 34, 18, 6).fillRoundedRect(x + 20, y + 23, 30, 16, 6);
  });
}
