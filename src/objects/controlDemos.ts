import * as Phaser from 'phaser';
import { drawAxe, drawSausageBody, drawSausageFace } from '../draw';
import { usingRemote } from '../inputMode';
import { PATH } from '../islandMap';
import { feetAt } from '../perspective';
import { sounds } from '../sound';
import { state, type Slot } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { Dino } from './Dino';
import { DinoFigure } from './dinoRigs';
import { drawFightView } from './fightView';
import { FirstPersonAxe } from './FirstPersonAxe';
import { HintHand } from './HintHand';
import { addPlants, prepareIslandArt } from './islandArt';
import { WalkingDino } from './IslandWalker';
import { DINO_CLOSENESS, Sausage } from './Sausage';
import { WalkView } from './WalkView';

// Each demo plays by itself with the real figures and returns what has to happen in every frame
export type Demo = (delta: number) => void;

const AXE_SLOT = { x: WIDTH - 115, y: HEIGHT - 110 };
const SAUSAGE_SLOT = { x: WIDTH - 290, y: HEIGHT - 110 };
const DINO_SLOT = { x: WIDTH - 465, y: HEIGHT - 110 };

function slotBox(scene: Phaser.Scene, { x, y }: { x: number; y: number }, icon: Phaser.GameObjects.GameObject): void {
  const box = scene.add.graphics();
  box.fillStyle(0xffffff).fillRoundedRect(-75, -75, 150, 150, 22).lineStyle(4, COLORS.ink).strokeRoundedRect(-75, -75, 150, 150, 22);
  scene.add.container(x, y, [box, icon]).setDepth(11);
}

function sausagePicture(scene: Phaser.Scene, mood: 'angry' | 'defeated'): Phaser.GameObjects.Container {
  const body = scene.add.graphics();
  drawSausageBody(body);
  const face = scene.add.graphics();
  drawSausageFace(face, mood);
  return scene.add.container(0, 0, [body, face]);
}

// Shows which slot is chosen
function frame(scene: Phaser.Scene): (at: { x: number; y: number }) => void {
  const g = scene.add.graphics().setDepth(12);
  return ({ x, y }) => g.clear().lineStyle(12, COLORS.ink).strokeRoundedRect(x - 83, y - 83, 166, 166, 26);
}

export function walkDemo(scene: Phaser.Scene): Demo {
  prepareIslandArt(scene);
  const view = new WalkView(scene);
  const { trees, small } = addPlants(scene);
  const dino = new WalkingDino(scene, 'microraptor');
  const hand = new HintHand(scene, WIDTH / 2, 620);
  // Without a finger the cross shows where to go
  if (usingRemote()) hand.hide();
  const keys = scene.sys.game.device.input.touch && !usingRemote() ? undefined : arrowKeys(scene);
  let way = 0;
  let heading = 0;
  let sinceRipple = 0;
  return (delta) => {
    way = (way + delta / 170) % (PATH.length - 12);
    const at = (position: number): [number, number] => {
      const [a, b] = [PATH[Math.floor(position)], PATH[Math.floor(position) + 1]];
      const share = position % 1;
      return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    };
    const [x, y] = at(way);
    const [aheadX, aheadY] = at(way + 7);
    const wanted = Math.atan2(aheadY - y, aheadX - x);
    const turn = Phaser.Math.Angle.Wrap(wanted - heading);
    // At the start of a round the view jumps to the path
    heading = way < 0.3 ? wanted : heading + turn * Math.min(1, delta / 300);
    view.look(x, y, heading);
    for (const { image, x: px, y: py, size, farthest } of [...trees, ...small]) view.place(image, px, py, size, farthest);
    dino.move(true, delta);
    // The finger is where the path goes
    const side = way < 0.3 ? 0 : Phaser.Math.Clamp(turn * 6, -1, 1);
    hand.setAt(WIDTH / 2 + side * 560, 640);
    keys?.(side);
    sinceRipple += delta;
    if (sinceRipple > 650) {
      sinceRipple = 0;
      hand.ripple();
    }
  };
}

function arrowKeys(scene: Phaser.Scene): (side: number) => void {
  const g = scene.add.graphics().setDepth(20);
  const places: [number, number, number][] = [[1650, 800, -Math.PI / 2], [1530, 920, Math.PI], [1650, 920, Math.PI / 2], [1770, 920, 0]];
  return (side) => {
    g.clear();
    places.forEach(([x, y, angle], i) => {
      const down = i === 0 || (i === 1 && side < -0.12) || (i === 3 && side > 0.12);
      g.fillStyle(down ? COLORS.mustard : 0xffffff).fillRoundedRect(x - 52, y - 52, 104, 104, 20);
      g.lineStyle(6, COLORS.ink).strokeRoundedRect(x - 52, y - 52, 104, 104, 20);
      const tip = (turn: number, length: number): [number, number] => [x + Math.cos(angle + turn) * length, y + Math.sin(angle + turn) * length];
      g.fillStyle(COLORS.ink).fillTriangle(...tip(0, 28), ...tip(2.3, 28), ...tip(-2.3, 28));
    });
  };
}

export function fightDemo(scene: Phaser.Scene): Demo {
  const middle = 1060;
  drawFightView(scene, middle, false);
  const dino = new Dino(scene, 250, feetAt(1 / DINO_CLOSENESS), 'velociraptor').faceRight();
  dino.disableInteractive();
  const axe = new FirstPersonAxe(scene);
  const icon = scene.add.graphics({ x: -8, y: -14 }).setScale(0.23).setAngle(-31);
  drawAxe(icon, 270, 22);
  slotBox(scene, DINO_SLOT, new DinoFigure(scene, 'velociraptor').setScale(0.3));
  slotBox(scene, SAUSAGE_SLOT, sausagePicture(scene, 'angry').setScale(0.33));
  slotBox(scene, AXE_SLOT, icon);
  const choose = frame(scene);
  const hand = new HintHand(scene, 1300, 760);
  let sausage: Sausage | undefined;

  const pick = (slot: Slot): void => {
    hand.tap();
    state.slot = slot;
    choose(slot === 'axe' ? AXE_SLOT : DINO_SLOT);
  };
  const damage = (amount: number): void => {
    if (!sausage) return;
    const text = scene.add
      .text(sausage.x, sausage.y - 60, `-${amount}`, { fontFamily: FONT, fontSize: '60px', color: '#e8413c', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(17);
    scene.tweens.add({ targets: text, y: text.y - 90, alpha: 0, duration: 800, onComplete: () => text.destroy() });
    sausage.hit(amount);
  };
  const chop = (): void => {
    if (!sausage) return;
    hand.tap();
    axe.swing(sausage.x, sausage.y, sausage.closeness * 1.2);
    sounds.chop();
    damage(5);
  };
  const bite = (): void => {
    if (!sausage) return;
    hand.tap();
    dino.jumpAt(sausage.biteSpot(dino), 150);
    scene.time.delayedCall(150, () => damage(20));
  };
  const toSausage = (): void => {
    if (sausage) hand.moveTo(sausage.x + 30, sausage.y + 20);
  };
  const round = (): void => {
    sausage?.destroy();
    sausage = new Sausage(scene, middle, 0, 50, 1);
    const steps: [number, () => void][] = [
      [500, () => hand.moveTo(AXE_SLOT.x, AXE_SLOT.y)],
      [1100, () => pick('axe')],
      [2300, toSausage],
      [2900, chop],
      [3700, chop],
      [4400, () => hand.moveTo(DINO_SLOT.x, DINO_SLOT.y)],
      [5100, () => pick('dino')],
      [5700, toSausage],
      [6400, bite],
      [7500, bite],
    ];
    for (const [at, step] of steps) scene.time.delayedCall(at, step);
    scene.time.delayedCall(9300, round);
  };
  state.slot = 'dino';
  choose(DINO_SLOT);
  round();
  return (delta) => {
    axe.update(delta);
    sausage?.walk(delta);
  };
}

export function tameDemo(scene: Phaser.Scene): Demo {
  drawFightView(scene, WIDTH / 2, false);
  slotBox(scene, SAUSAGE_SLOT, sausagePicture(scene, 'angry').setScale(0.33));
  const icon = scene.add.graphics({ x: -8, y: -14 }).setScale(0.23).setAngle(-31);
  drawAxe(icon, 270, 22);
  slotBox(scene, AXE_SLOT, icon);
  const choose = frame(scene);
  const hand = new HintHand(scene, 1300, 760);
  let wild: Dino | undefined;

  const round = (): void => {
    wild?.destroy();
    choose(AXE_SLOT);
    const dino = new Dino(scene, -250, 860, 'microraptor').faceRight();
    dino.disableInteractive();
    wild = dino;
    dino.pose.walk = 1;
    scene.tweens.add({ targets: dino, x: 820, duration: 1500, onComplete: () => (dino.pose.walk = 0) });
    scene.time.delayedCall(1500, () => hand.moveTo(SAUSAGE_SLOT.x, SAUSAGE_SLOT.y));
    scene.time.delayedCall(2200, () => {
      hand.tap();
      choose(SAUSAGE_SLOT);
    });
    scene.time.delayedCall(2800, () => hand.moveTo(dino.x + 60, dino.y));
    scene.time.delayedCall(3500, () => {
      hand.tap();
      for (let i = 0; i < 10; i++) {
        const food = sausagePicture(scene, 'defeated').setPosition(SAUSAGE_SLOT.x, SAUSAGE_SLOT.y).setScale(0.3).setDepth(16);
        scene.tweens.add({
          targets: food, x: dino.x + 130, y: dino.y - 90, angle: 360, scale: 0.12, delay: i * 90, duration: 480, onComplete: () => food.destroy(),
        });
      }
      scene.time.delayedCall(450, () => dino.chew(1000));
    });
    scene.time.delayedCall(5200, () => dino.showHearts(7));
    scene.time.delayedCall(8000, round);
  };
  round();
  return () => {};
}
