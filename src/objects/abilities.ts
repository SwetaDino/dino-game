import * as Phaser from 'phaser';
import { curve, marker, type Point } from '../draw';
import { COLORS, WIDTH } from '../theme';
import type { Dino } from './Dino';
import type { Sausage } from './Sausage';

export interface AbilityContext {
  scene: Phaser.Scene;
  dino: Dino;
  // Everything that stood on the field when the ability started
  targets: Sausage[];
  hit: (target: Sausage) => void;
  // Called by the roar: double damage for a while
  enrage: () => void;
  done: () => void;
}

const strongest = (targets: Sausage[]): Sausage => targets.reduce((a, b) => (b.hp > a.hp ? b : a));

function shockRing(scene: Phaser.Scene, x: number, y: number, color: number, squash: number): void {
  const ring = scene.add.graphics({ x, y }).setDepth(4);
  ring.lineStyle(14, color).strokeEllipse(0, 0, 200, 200 * squash);
  scene.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 700, onComplete: () => ring.destroy() });
}

// Flies over the whole field and hits everyone on the way
function flight({ scene, dino, targets, hit, done }: AbilityContext): void {
  const waiting = new Set(targets);
  Object.assign(dino.pose, { flap: 1, lean: 0.4 });
  scene.tweens.chain({
    targets: dino,
    tweens: [
      { x: dino.home.x + 60, y: dino.home.y - 260, duration: 350, ease: 'Sine.Out' },
      {
        x: WIDTH + 350,
        y: dino.home.y - 150,
        duration: 1000,
        onUpdate: () => {
          for (const target of waiting) {
            if (dino.x < target.x - 100) continue;
            waiting.delete(target);
            hit(target);
          }
        },
        onComplete: () => {
          dino.x = -300;
          dino.runHome(done);
        },
      },
    ],
  });
}

// Many quick bites into one sausage
function combo({ scene, dino, targets, hit, done }: AbilityContext, bites: number): void {
  const target = strongest(targets);
  scene.tweens.add({
    targets: dino,
    ...target.biteSpot(dino),
    duration: 160,
    onComplete: () => {
      scene.tweens.add({
        targets: dino.pose,
        jaw: 1,
        lean: 1,
        duration: 75,
        yoyo: true,
        repeat: bites - 1,
        onYoyo: () => hit(target),
        onComplete: () => dino.runHome(done),
      });
    },
  });
}

// One huge jump with the sickle claw
function slash({ scene, dino, targets, hit, done }: AbilityContext): void {
  const target = strongest(targets);
  scene.tweens.add({ targets: dino.pose, hop: 3, jaw: 1, duration: 260, yoyo: true, ease: 'Sine.Out' });
  scene.tweens.add({
    targets: dino,
    ...target.biteSpot(dino),
    duration: 520,
    onComplete: () => {
      const claws = scene.add.graphics({ x: target.x, y: target.y }).setScale(target.scale).setDepth(17);
      for (const x of [-60, 0, 60]) marker(claws, curve([x + 60, -130], [x + 30, 20], [x - 50, 120]), 16, COLORS.sail);
      scene.tweens.add({ targets: claws, alpha: 0, delay: 200, duration: 400, onComplete: () => claws.destroy() });
      scene.cameras.main.shake(200, 0.008);
      hit(target);
      scene.time.delayedCall(250, () => dino.runHome(done));
    },
  });
}

// Jumps up and down until the ground shakes
function stomp({ scene, dino, targets, hit, done }: AbilityContext, times: number): void {
  const jump = (left: number): void => {
    scene.tweens.add({
      targets: dino.pose,
      hop: times === 1 ? 4 : 2,
      jaw: 1,
      duration: times === 1 ? 380 : 210,
      yoyo: true,
      ease: 'Sine.Out',
      onComplete: () => {
        scene.cameras.main.shake(300, times === 1 ? 0.02 : 0.01);
        shockRing(scene, dino.x, dino.y + 170, COLORS.grass, 0.25);
        targets.forEach(hit);
        if (left > 1) jump(left - 1);
        else scene.time.delayedCall(250, () => dino.runHome(done));
      },
    });
  };
  jump(times);
}

// A big wave rolls over the field
function wave({ scene, dino, targets, hit, done }: AbilityContext): void {
  const waiting = new Set(targets);
  scene.tweens.add({ targets: dino.pose, look: 1, jaw: 1, duration: 250, hold: 900, yoyo: true });
  const water = scene.add.graphics({ x: dino.x + 150, y: dino.y + 170 }).setDepth(8).setAlpha(0.85);
  const crest: Point[] = [...curve([-260, 0], [-40, -60], [30, -300]), ...curve([30, -300], [130, -330], [150, -230]), ...curve([150, -230], [60, -250], [110, 0])];
  water.fillStyle(COLORS.battleTab).fillPoints(crest.map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
  marker(water, crest, 12, COLORS.sail);
  marker(water, curve([-120, -20], [10, -60], [60, -200]), 10, 0xffffff);
  scene.tweens.add({
    targets: water,
    x: WIDTH + 300,
    duration: 1300,
    delay: 200,
    onUpdate: () => {
      for (const target of waiting) {
        if (water.x < target.x - 40) continue;
        waiting.delete(target);
        hit(target);
      }
    },
    onComplete: () => {
      water.destroy();
      dino.runHome(done);
    },
  });
}

// So loud that everybody shakes. Afterwards all hits count double for a while.
function roar({ scene, dino, targets, hit, enrage, done }: AbilityContext): void {
  scene.tweens.add({ targets: dino.pose, look: 1.6, jaw: 1.3, duration: 250, hold: 1000, yoyo: true });
  scene.cameras.main.shake(1100, 0.012);
  for (let i = 0; i < 4; i++) {
    scene.time.delayedCall(200 + i * 200, () => shockRing(scene, dino.x + 220, dino.y - 130, COLORS.tyrannosaurus, 1));
  }
  scene.time.delayedCall(700, () => {
    targets.forEach(hit);
    enrage();
  });
  scene.time.delayedCall(1550, () => dino.runHome(done));
}

export function useAbility(context: AbilityContext): void {
  const { kind, hits } = context.dino.info.ability;
  context.dino.prepare();
  if (kind === 'flight') flight(context);
  else if (kind === 'combo') combo(context, hits);
  else if (kind === 'slash') slash(context);
  else if (kind === 'stomp') stomp(context, hits);
  else if (kind === 'wave') wave(context);
  else roar(context);
}
