import * as Phaser from 'phaser';
import { BOSS, DINOS, ISLAND } from '../config';
import { drawCastle, drawEgg, drawStraw } from '../draw';
import { CASTLE, CASTLE_GATE, DINO_PLACES, GANG_PLACES, isLand, NEST } from '../islandMap';
import { Dino } from '../objects/Dino';
import { FirstPersonAxe } from '../objects/FirstPersonAxe';
import { Gang } from '../objects/Gang';
import { addPlants, prepareIslandArt, type Plant } from '../objects/islandArt';
import { HoppingEgg, WalkingDino } from '../objects/IslandWalker';
import { MiniMap } from '../objects/MiniMap';
import { WalkView } from '../objects/WalkView';
import { sounds } from '../sound';
import { countXxlTime, journey, nextDino, state } from '../state';
import { COLORS, WIDTH } from '../theme';
import { FieldScene } from './FieldScene';
import { t } from '../texts';

interface Spot { x: number; y: number }

// A shorter touch is a tap: you walk to that place by yourself
const TAP_MS = 230;
// Radians per second
const TURN_SPEED = 1.9;

export class IslandScene extends FieldScene {
  private view!: WalkView;
  private map!: MiniMap;
  private axe!: FirstPersonAxe;
  private player?: WalkingDino | HoppingEgg;
  private heading = 0;
  // Current turning, from -1 to 1. Changes softly.
  private turning = 0;
  private target?: Spot;
  // When the finger that steers came down
  private steeringSince?: number;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private gangs: Gang[] = [];
  // Places you already stand at. They only react again after you left them.
  private visited = new Set<string>();
  private leaving = false;
  // With a remote: true while you choose a button instead of walking
  private menuOpen = false;
  private plants: { trees: Plant[]; small: Plant[] } = { trees: [], small: [] };
  // Everything else that stands on the island
  private standing: { thing: Phaser.GameObjects.Container; spot: Spot }[] = [];
  private carriedEgg?: Phaser.GameObjects.Graphics;
  private nest!: Phaser.GameObjects.Container;
  private nestEggs: Phaser.GameObjects.Graphics[] = [];
  private arrow!: Phaser.GameObjects.Graphics;

  constructor() {
    super('island');
  }

  create(): void {
    this.target = undefined;
    this.steeringSince = undefined;
    this.turning = 0;
    this.leaving = false;
    this.menuOpen = false;
    this.player = undefined;
    this.nestEggs = [];
    this.standing = [];
    this.carriedEgg = undefined;
    prepareIslandArt(this);
    this.view = new WalkView(this);
    this.plants = addPlants(this);
    this.addCastle();
    this.addNest();
    this.addWildDino();
    const now = Date.now();
    this.gangs = GANG_PLACES.flatMap((place, i) => (now < (journey.gangsBack[i] ?? 0) ? [] : [new Gang(this, i, place)]));
    const goal = this.goal() ?? CASTLE_GATE;
    this.heading = journey.heading ?? Math.atan2(goal.y - journey.y, goal.x - journey.x);

    this.arrow = this.add.graphics({ x: WIDTH / 2, y: 250 }).setDepth(8);
    this.arrow.fillStyle(COLORS.ink).fillTriangle(-34, -46, -34, 46, 54, 0);
    this.arrow.fillStyle(COLORS.mustard).fillTriangle(-23, -28, -23, 28, 32, 0);
    this.addPlayer();
    this.axe = new FirstPersonAxe(this, 1420);
    if (journey.carryingEgg) {
      this.carriedEgg = this.add.graphics({ x: 590, y: 800 }).setDepth(7);
      drawEgg(this.carriedEgg);
    }

    this.addInterface('island');
    this.map = new MiniMap(this);
    this.drawDinoSlots(() => this.addPlayer());

    this.visited = new Set(['nest', 'castle', 'dino', ...GANG_PLACES.map((_, i) => `gang${i}`)]);
    this.keys = this.input.keyboard?.createCursorKeys();
    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || this.leaving) return;
      this.target = undefined;
      this.steeringSince = this.time.now;
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.steeringSince === undefined) return;
      if (this.time.now - this.steeringSince < TAP_MS) this.target = this.view.spotUnder(pointer.worldX, pointer.worldY);
      this.steeringSince = undefined;
    });
    this.sayGoal();
    this.update(0, 0);
  }

  override update(_time: number, delta: number): void {
    // After a break the first step must not be a giant leap
    const step = Math.min(delta, 50);
    const { turn, go } = this.leaving ? { turn: 0, go: 0 } : this.steer();
    this.turning = Phaser.Math.Linear(this.turning, turn, Math.min(1, step / 90));
    this.heading = Phaser.Math.Angle.Wrap(this.heading + (this.turning * TURN_SPEED * step) / 1000);
    journey.heading = this.heading;
    const distance = (ISLAND.speed * go * step) / 1000;
    const walking = distance !== 0 && this.walk(distance);
    if (distance !== 0 && !walking) this.target = undefined;

    countXxlTime(step);
    this.player?.move(walking, step);
    this.axe.update(step * (walking ? 2.6 : 1));
    this.carriedEgg?.setAngle(walking ? Math.sin(this.time.now / 90) * 12 : 0);
    this.view.look(journey.x, journey.y, this.heading);
    for (const plants of [this.plants.trees, this.plants.small]) {
      for (const { image, x, y, size, farthest } of plants) this.view.place(image, x, y, size, farthest);
    }
    for (const { thing, spot } of this.standing) this.view.place(thing, spot.x, spot.y, 1);
    for (const gang of this.gangs) gang.update(step, this.distanceTo(gang), this.view);
    this.pointToGoal();
    this.drawMap();
    if (!this.leaving) this.checkPlaces(walking);
  }

  remoteSelects(): boolean {
    return this.menuOpen;
  }

  remoteMenu(open: boolean): void {
    this.menuOpen = open && !this.leaving;
    this.input.keyboard?.resetKeys();
  }

  remoteDefault(): Phaser.GameObjects.Container | undefined {
    return this.chosenDinoSlot ?? this.hud.homeButton;
  }

  override remoteBack(): boolean {
    if (this.menuOpen) this.menuOpen = false;
    else this.scene.start('intro');
    return true;
  }

  private addPlayer(): void {
    this.player?.destroy();
    this.player = state.companion ? new WalkingDino(this, state.companion) : new HoppingEgg(this);
  }

  // Both from -1 to 1: how much you turn to the right and how fast you walk ahead
  private steer(): { turn: number; go: number } {
    const { left, right, up, down } = this.keys ?? {};
    const turn = Number(right?.isDown ?? 0) - Number(left?.isDown ?? 0);
    const go = Number(up?.isDown ?? 0) - Number(down?.isDown ?? 0);
    if (turn !== 0 || go !== 0) {
      this.target = undefined;
      return { turn, go: go < 0 ? -0.5 : go };
    }
    const pointer = this.input.activePointer;
    if (this.steeringSince !== undefined) {
      if (pointer.isDown) {
        // Hold the finger: you walk ahead and turn towards it
        const side = Phaser.Math.Clamp((pointer.worldX - WIDTH / 2) / (WIDTH / 2), -1, 1);
        return { turn: Math.abs(side) < 0.07 ? 0 : side, go: 1 - 0.6 * side * side };
      }
      this.steeringSince = undefined;
    }
    if (!this.target) return { turn: 0, go: 0 };
    if (this.distanceTo(this.target) < 60) {
      this.target = undefined;
      return { turn: 0, go: 0 };
    }
    const angle = this.view.turnTo(journey.x, journey.y, this.target.x, this.target.y);
    return { turn: Phaser.Math.Clamp(angle * 2.5, -1, 1), go: Math.max(0.12, Math.cos(angle)) };
  }

  // Slides along the beach, the trees and the castle instead of getting stuck
  private walk(distance: number): boolean {
    const [x, y] = [Math.cos(this.heading) * distance, Math.sin(this.heading) * distance];
    for (const [dx, dy] of [[x, y], [x, 0], [0, y]]) {
      if (Math.abs(dx) + Math.abs(dy) < Math.abs(distance) * 0.2) continue;
      const next = this.pushOut({ x: journey.x + dx, y: journey.y + dy });
      if (!isLand(next.x, next.y)) continue;
      Object.assign(journey, next);
      return true;
    }
    return false;
  }

  private pushOut(spot: Spot): Spot {
    for (const { x, y, room } of [...this.plants.trees.map((tree) => ({ x: tree.x, y: tree.y, room: 50 })), { ...CASTLE, room: 140 }]) {
      const gap = Math.hypot(spot.x - x, spot.y - y);
      if (gap >= room || gap === 0) continue;
      return { x: x + ((spot.x - x) / gap) * room, y: y + ((spot.y - y) / gap) * room };
    }
    return spot;
  }

  private distanceTo({ x, y }: Spot): number {
    return Math.hypot(x - journey.x, y - journey.y);
  }

  // True once when you come to a place
  private arrivesAt(key: string, spot: Spot, radius: number): boolean {
    if (this.distanceTo(spot) > radius) {
      this.visited.delete(key);
      return false;
    }
    if (this.visited.has(key)) return false;
    this.visited.add(key);
    return true;
  }

  private checkPlaces(walking: boolean): void {
    if (walking) {
      for (const gang of this.gangs) {
        if (this.arrivesAt(`gang${gang.index}`, gang, 135)) {
          this.leaveFor('battle', { gang: gang.index });
          return;
        }
      }
    }
    if (this.arrivesAt('nest', NEST, 190)) this.visitNest();
    if (this.arrivesAt('castle', CASTLE_GATE, 190)) this.visitCastle();
    const next = nextDino();
    if (next && this.arrivesAt('dino', DINO_PLACES[next], 230)) this.visitDino();
  }

  private visitNest(): void {
    if (!journey.carryingEgg) {
      this.say(state.companion ? t().eggMoves : t().nestEmpty);
      return;
    }
    journey.carryingEgg = false;
    this.carriedEgg?.destroy();
    this.carriedEgg = undefined;
    this.drawNestEggs();
    const egg = this.nestEggs[this.nestEggs.length - 1];
    this.tweens.add({ targets: egg, y: { from: egg.y - 160, to: egg.y }, duration: 500, ease: 'Bounce.Out' });
    sounds.win();
    this.player?.cheer();
    this.target = undefined;
    this.say(t().eggHome);
  }

  private visitCastle(): void {
    if (state.tamed.length < BOSS.dinosNeeded) {
      this.say(t().castleClosed);
      return;
    }
    this.leaveFor('battle', { boss: true, fromIsland: true });
  }

  private visitDino(): void {
    const next = nextDino();
    if (!next) return;
    const { cost } = DINOS[next];
    const missing = cost - state.sausages;
    if (missing > 0) {
      this.say(t().hungry(next, missing));
      return;
    }
    this.leaveFor('jungle', { fromIsland: true });
  }

  private leaveFor(scene: string, data: object): void {
    this.leaving = true;
    this.steeringSince = undefined;
    this.target = undefined;
    this.cameras.main.fadeOut(300, 255, 255, 255);
    this.time.delayedCall(320, () => this.scene.start(scene, data));
  }

  // What to do next: bring the egg home, tame a dino, visit the castle or collect sausages
  private goal(): Spot | undefined {
    if (journey.carryingEgg) return NEST;
    const next = nextDino();
    if (next && state.sausages >= DINOS[next].cost) return DINO_PLACES[next];
    if (state.tamed.length >= BOSS.dinosNeeded && state.eggs === 0) return CASTLE_GATE;
    return [...this.gangs].sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
  }

  private sayGoal(): void {
    const next = nextDino();
    if (journey.carryingEgg) this.say(t().bringEgg);
    else if (next && state.sausages >= DINOS[next].cost) this.say(t().dinoWaits(next));
    else if (state.tamed.length >= BOSS.dinosNeeded && state.eggs === 0) this.say(t().eggInCastle);
    else if (next) this.say(t().findSausages);
    else this.say(t().allFriends);
  }

  private pointToGoal(): void {
    const goal = this.goal();
    const far = goal !== undefined && this.distanceTo(goal) > 450;
    this.arrow.setVisible(far && !this.leaving);
    if (!goal) return;
    // Up means straight ahead
    this.arrow.setRotation(this.view.turnTo(journey.x, journey.y, goal.x, goal.y) - Math.PI / 2).setScale(1 + Math.sin(this.time.now / 160) * 0.07);
  }

  private drawMap(): void {
    const next = nextDino();
    this.map.draw(journey, this.heading, [
      { spot: NEST, color: 0xffffff, size: 8 },
      { spot: CASTLE, color: COLORS.castle, size: 12 },
      ...(next ? [{ spot: DINO_PLACES[next], color: COLORS.mustard, size: 9 }] : []),
      ...this.gangs.map((spot) => ({ spot, color: 0xb5278f, size: 6 })),
    ]);
  }

  private stand(spot: Spot, things: Phaser.GameObjects.GameObject[]): Phaser.GameObjects.Container {
    const thing = this.add.container(0, 0, things);
    this.standing.push({ thing, spot });
    return thing;
  }

  private addNest(): void {
    const straw = this.add.graphics({ x: 0, y: -45 }).setScale(1.5, 1.3);
    drawStraw(straw);
    this.nest = this.stand(NEST, [straw]);
    this.drawNestEggs();
  }

  // The egg that rolled away lies here as soon as a dino walks with you, plus all rescued ones
  private drawNestEggs(): void {
    for (const egg of this.nestEggs) egg.destroy();
    const amount = (state.companion ? 1 : 0) + state.eggs - (journey.carryingEgg ? 1 : 0);
    this.nestEggs = Array.from({ length: amount }, (_, i) => {
      const egg = this.add.graphics({ x: (i - (amount - 1) / 2) * 80, y: -77 }).setScale(0.8);
      drawEgg(egg);
      return egg;
    });
    this.nest.addAt(this.nestEggs, 0);
  }

  private addCastle(): void {
    const castle = this.add.graphics({ x: -1085 * 0.8, y: -850 * 0.8 }).setScale(0.8);
    drawCastle(castle, true);
    this.stand(CASTLE, [castle]);
    this.stand({ x: CASTLE.x - 60, y: CASTLE.y + 60 }, [this.add.image(0, 0, 'knight').setOrigin(0.5, 0.88).setScale(0.5)]);
  }

  private addWildDino(): void {
    const next = nextDino();
    if (!next) return;
    const wild = new Dino(this, 0, 0, next).disableInteractive();
    const size = wild.scaleX * 0.7;
    wild.setScale(size).setPosition(0, -134 * size);
    this.stand(DINO_PLACES[next], [wild, this.priceSign(DINOS[next].cost).setPosition(0, -wild.tallness * 0.7 - 60).setScale(0.6)]);
  }
}
