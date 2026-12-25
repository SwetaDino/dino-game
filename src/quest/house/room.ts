import * as T from 'three';
import { group, Shapes } from './shapes';
import type { Furniture } from '../progress';

const wood = 0xb87149, honey = 0xe9a46e, cream = 0xfff3d9;
const bright = [0xff6370, 0xffbf39, 0x43cdbc, 0x6190e6, 0xce7dcf];
export const stations: Record<Furniture, [number, number]> = {
  bed: [-7.25, 1.65], ball: [-2.4, 2.45], trampoline: [2.4, 1.55], pool: [7.05, 2.3],
};

function plant(p: T.Group, a: Shapes, x: number, y: number, z: number, size: number) {
  const pot = group(p, x, y, z);
  pot.scale.setScalar(size);
  a.disc(pot, 0xf17851, 0, 0.43, 0, 0.51, 0.86);
  a.disc(pot, 0xffaf79, 0, 0.8, 0, 0.59, 0.22);
  for (let i = 0; i < 8; i++) {
    const stem = group(pot, 0, 0.83, 0);
    stem.rotation.y = i * 2.4;
    const leaf = a.oval(stem, [0x499863, 0x83c854, 0x25a781][i % 3], 0.33, 0.58, 0, 0.24, 0.94, 0.29);
    leaf.rotation.z = -(0.2 + i * 0.105);
  }
}

export function buildRoom(p: T.Group, a: Shapes) {
  a.box(p, wood, 0, -0.37, 0, 21.6, 0.64, 10.96, 0.21);
  for (let i = 0; i < 12; i++) {
    const z = i * 0.9 - 4.95;
    const split = (i * 3.7 % 13) - 6.5;
    for (const [l, r] of [[-10.7, split], [split, 10.7]]) {
      a.box(p, [0xf8c591, 0xf2ba82, 0xffcf99][i % 3], (l + r) / 2, -0.06, z, r - l - 0.018, 0.12, 0.893, 0.027);
    }
  }
  a.box(p, 0x97d9ce, 0, 2.6, -5.35, 21.6, 5.2, 0.32);
  a.box(p, wood, 0, 5.19, -5.35, 21.8, 0.27, 0.51, 0.09);
  a.box(p, cream, 0, 0.26, -5.09, 21, 0.52, 0.2);
  for (const s of [-1, 1]) {
    const side = group(p, s * 10.55, 0, 0);
    a.box(side, 0x75bfb5, 0, 2.55, -1.87, 0.37, 5.1, 6.9);
    a.box(side, wood, 0, 5.19, -1.87, 0.57, 0.27, 7.24, 0.08);
    for (const z of [-5.17, 1.58]) a.box(side, honey, 0, 2.6, z, 0.56, 5.28, 0.52, 0.09);
    a.box(side, 0x75bfb5, 0, 0.43, 3.5, 0.38, 0.86, 3.75);
    a.box(side, honey, 0, 0.9, 3.5, 0.53, 0.18, 3.8, 0.06);
    plant(p, a, s * 9.16, 0, -3.76, 1.35);
    const window = group(p, s * 5.78, 2.75, -5.08);
    a.box(window, wood, 0, 0, 0, 4.75, 3.53, 0.25, 0.1);
    a.box(window, 0x90dafe, 0, 0, 0.14, 4.39, 3.19, 0.11);
    for (const k of [-1, 1]) {
      a.oval(window, k === s ? 0x92cd68 : 0x67bd79, k, -1.21, 0.2, 1.18, 0.58, 0.06);
      for (let j = 0; j < 3; j++) a.oval(window, 0xffffff, k + (j - 1) * 0.31, k * 0.34 + 0.41, 0.22, 0.37, j === 1 ? 0.3 : 0.17, 0.05);
      for (let j = 0; j < 3; j++) a.oval(window, j === 1 ? 0xff8069 : 0xff9972, k * (1.89 + j * 0.22), 0.12, 0.4, 0.22, 1.77, 0.21).rotation.z = k * 0.12;
    }
    a.box(window, cream, 0, 0, 0.27, 0.14, 3.23, 0.14);
    a.box(window, cream, 0, 0.1, 0.28, 4.41, 0.12, 0.14);
    a.box(window, cream, 0, -1.73, 0.18, 5.1, 0.23, 0.78, 0.08);
    a.box(window, wood, 0, 1.82, 0.25, 5.25, 0.13, 0.16);
  }
  // The shelves between the windows hold a collection of books and spotted eggs.
  a.box(p, honey, 0, 1.32, -4.85, 5.45, 0.2, 0.81, 0.065);
  plant(p, a, 2.02, 1.42, -4.8, 0.65);
  for (let i = 0; i < 6; i++) {
    const h = 0.6 + (i % 3) * 0.15;
    a.box(p, bright[i % 5], -2.29 + i * 0.27, 1.42 + h / 2, -4.8, 0.245, h, 0.52, 0.035);
  }
  for (const x of [-0.28, 0.59]) {
    a.oval(p, cream, x, 1.91, -4.78, 0.37, 0.5, 0.37);
    for (const s of [-1, 1]) a.oval(p, 0x47b479, x + s * 0.13, 1.96 + s * 0.13, -4.46, 0.092, 0.11, 0.05);
  }
  const clock = group(p, 0, 3.69, -4.94);
  clock.rotation.x = Math.PI / 2;
  a.disc(clock, 0xf47859, 0, 0, 0, 0.93, 0.31);
  a.disc(clock, cream, 0, 0.17, 0, 0.78, 0.08);
  for (let i = 0; i < 12; i++) a.disc(clock, wood, 0.64 * Math.cos(i * Math.PI / 6), 0.23, 0.64 * Math.sin(i * Math.PI / 6), 0.04, 0.05);
  a.box(clock, 0x543751, 0, 0.26, -0.24, 0.09, 0.07, 0.54);
  a.box(clock, 0x543751, 0.15, 0.26, 0.1, 0.44, 0.08, 0.1).rotation.y = -0.54;
  for (let i = 0; i <= 20; i++) {
    const x = i - 10;
    const y = 4.95 - 0.64 * Math.sin((i % 10) * Math.PI / 10);
    a.oval(p, bright[i % 5], x, y, -3.98, 0.145, 0.195, 0.145);
    if (i < 20) a.box(p, wood, x + 0.5, y + 0.17, -3.98, 1.05, 0.042, 0.045).rotation.z = -0.2 * Math.cos((i + 0.5) * Math.PI / 10);
  }
  // A large oval rug for the dinosaurs waiting for their turn.
  for (const [i, color] of [0xe37965, 0xffdb9c, 0xea8b6a].entries()) {
    a.disc(p, color, 0, 0.02 + i * 0.014, -2.12, 1, 0.04).scale.set(8.9 - i * 0.24, 0.04, 1.91 - i * 0.15);
  }
}

export function buildStation(p: T.Group, a: Shapes, item: Furniture) {
  const [x, z] = stations[item];
  const base = group(p, x, 0, z);
  if (item === 'bed') {
    base.rotation.y = -0.19;
    for (const side of [-1, 1]) {
      for (const edge of [-1, 1]) a.box(base, wood, side * 1.79, 0.55, edge * 1.04, 0.22, 1.1, 0.22, 0.07);
      a.box(base, honey, side * 1.82, 0.86, 0, 0.2, side < 0 ? 1.49 : 0.7, 2.35, 0.1);
    }
    a.box(base, wood, 0, 0.47, 0, 3.72, 0.34, 2.33, 0.1);
    a.box(base, cream, 0, 0.8, 0, 3.52, 0.43, 2.25, 0.18);
    a.box(base, 0xffb6b9, -1.11, 1.08, 0, 1.1, 0.39, 1.96, 0.19);
    a.box(base, 0xf26677, 0.59, 0.99, 0, 2.14, 0.47, 2.41, 0.2);
    a.box(base, 0xffc7ba, -0.37, 1.04, 0, 0.39, 0.54, 2.48, 0.13);
    for (const x of [0.15, 0.7, 1.25]) for (const z of [-0.69, 0, 0.69]) a.disc(base, cream, x, 1.23, z, 0.108, 0.02);
  } else if (item === 'ball') {
    a.disc(base, 0xffbb39, 0, 0.045, 0, 1.94, 0.08);
    a.ring(base, cream, 0.08, 1.68, 0.042);
    const ball = group(base, -0.91, 0.68, 0.39);
    a.oval(ball, 0x347bd5, 0, 0, 0, 0.61, 0.61, 0.61);
    for (const turn of [0, Math.PI / 2]) a.ring(ball, 0xffdb59, 0, 0.515, 0.119).rotation.x = turn;
    for (const side of [-1, 1]) a.oval(ball, cream, side * 0.6, 0, 0, 0.062, 0.21, 0.21);
    ball.name = 'ball';
  } else if (item === 'trampoline') {
    for (let i = 0; i < 8; i++) {
      const x = Math.cos(i * Math.PI / 4) * 1.51, z = Math.sin(i * Math.PI / 4) * 1.51;
      a.disc(base, 0x385372, x, 0.38, z, 0.087, 0.74);
      a.disc(base, 0xffa731, x, 0.09, z, 0.14, 0.18);
    }
    a.disc(base, 0x35466b, 0, 0.73, 0, 1.74, 0.13);
    a.ring(base, 0x36cb99, 0.76, 1.73, 0.21);
    a.ring(base, 0xffd261, 0.8, 1.23, 0.035);
  } else {
    a.disc(base, 0x409de2, 0, 0.48, 0, 1.84, 0.94);
    for (const [i, c] of [0x348bce, 0x4bdbe0, 0xffeb9a].entries()) a.ring(base, c, 0.23 + i * 0.39, 1.8, 0.225);
    a.disc(base, 0x56cdea, 0, 0.92, 0, 1.72, 0.06);
    for (let i = 0; i < 13; i++) a.oval(base, 0xb6f8ff, Math.cos(i * 2.4) * 1.32, 0.95, Math.sin(i * 2.4) * 1.32, 0.14, 0.038, 0.07);
  }
  return base;
}
