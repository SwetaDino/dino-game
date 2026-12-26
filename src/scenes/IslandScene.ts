import { TouchPad } from '../ui/TouchPad';
import * as Phaser from 'phaser';
import { BOSS, ISLAND } from '../config';
import { drawCastle, drawEgg, drawStraw } from '../draw';
import { DirectionArrow } from '../ui/directionArrow';
import { CASTLE, CASTLE_GATE, GANG_PLACES, isLand, NEST } from '../islandMap';
import { FirstPersonAxe } from '../objects/FirstPersonAxe';
import { Gang } from '../objects/Gang';
import { addPlants, prepareIslandArt, type Plant } from '../objects/islandArt';
import { HoppingEgg, WalkingDino } from '../objects/IslandWalker';
import { MiniMap } from '../objects/MiniMap';
import { WalkView } from '../objects/WalkView';
import { addViewButtons, toggleView } from '../ui/panels';
import { eggsHome, quest } from '../quest/progress';
import { countXxlTime, journey, state } from '../state';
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
  private pad?: TouchPad;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private gangs: Gang[] = [];
  // Places you already stand at. They only react again after you left them.
  private visited = new Set<string>();
  private leaving = false;
  private plants: { trees: Plant[]; small: Plant[] } = { trees: [], small: [] };
  // Everything else that stands on the island
  private standing: { thing: Phaser.GameObjects.Container; spot: Spot }[] = [];
  private arrow!: DirectionArrow;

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
    this.standing = [];
    prepareIslandArt(this);
    this.view = new WalkView(this);
    this.plants = addPlants(this);
    this.addCastle();
    this.addNest();
    const now = Date.now();
    this.gangs = GANG_PLACES.flatMap((place, i) => (now < (journey.gangsBack[i] ?? 0) ? [] : [new Gang(this, i, place)]));
    const goal = this.goal() ?? CASTLE_GATE;
    this.heading = journey.heading ?? Math.atan2(goal.y - journey.y, goal.x - journey.x);

    this.arrow = new DirectionArrow(this, WIDTH / 2, 250, 8);
    this.addPlayer();
    this.axe = new FirstPersonAxe(this, 1420);
    this.addInterface('island');
    this.map = new MiniMap(this);
    this.drawDinoSlots(() => this.addPlayer());
    if (state.companion) addViewButtons(this, control => {
      if (this.leaving) return;
      this.say(toggleView(control));
      this.addPlayer();
    }, 'island');

    this.visited = new Set(['nest', 'castle', ...GANG_PLACES.map((_, i) => `gang${i}`)]);
    this.pad = TouchPad.create(this);
    this.keys = this.input.keyboard?.createCursorKeys();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || this.leaving) return;
      this.target = undefined;
      if (this.pad?.press(pointer) || this.pad?.held) {
        this.steeringSince = undefined;
        return;
      }
      this.steeringSince = this.time.now;
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.steeringSince === undefined) return;
      if (this.time.now - this.steeringSince < TAP_MS) this.target = this.view.spotUnder(pointer.worldX, pointer.worldY);
      this.steeringSince = undefined;
    });
    this.say(t().findSausages);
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
    this.player?.move(walking ? go : 0, step, this.turning);
    this.axe.update(step * (walking ? 2.6 : 1));
    this.view.look(journey.x, journey.y, this.heading, this.player instanceof WalkingDino && !quest.flatDinos);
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

  override remoteMenu(open: boolean): void {
    super.remoteMenu(open && !this.leaving);
    this.input.keyboard?.resetKeys();
  }

  override remoteMenuDefault(): Phaser.GameObjects.Container | undefined {
    return this.chosenDinoSlot ?? this.hud.homeButton;
  }

  private addPlayer(): void {
    this.player?.destroy();
    this.player = state.companion ? new WalkingDino(this, state.companion, quest.flatDinos) : new HoppingEgg(this);
  }

  // Both from -1 to 1: how much you turn to the right and how fast you walk ahead
  private steer(): { turn: number; go: number } {
    const pad = this.pad?.read();
    if (pad) return pad;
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
    if (this.arrivesAt('nest', NEST, 190)) this.say(state.companion ? t().eggMoves : t().nestEmpty);
    if (this.arrivesAt('castle', CASTLE_GATE, 190)) this.visitCastle();
  }

  private visitCastle(): void {
    if (state.tamed.length < BOSS.dinosNeeded) {
      this.say(t().castleClosed);
      return;
    }
    this.leaveFor('battle', { boss: true, fromIsland: true });
  }

  private leaveFor(scene: string, data: object): void {
    this.leaving = true;
    this.steeringSince = undefined;
    this.target = undefined;
    this.cameras.main.fadeOut(300, 255, 255, 255);
    this.time.delayedCall(320, () => this.scene.start(scene, data));
  }

  // The way to the next gang. Without gangs it leads to the castle.
  private goal(): Spot | undefined {
    const nearest = [...this.gangs].sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
    return nearest ?? (state.tamed.length >= BOSS.dinosNeeded ? CASTLE_GATE : undefined);
  }

  private pointToGoal(): void {
    const goal = this.goal();
    const far = goal !== undefined && this.distanceTo(goal) > 450;
    this.arrow.point(goal && far && !this.leaving ? this.view.turnTo(journey.x, journey.y, goal.x, goal.y) : undefined);
  }

  private drawMap(): void {
    this.map.draw(journey, this.heading, [
      { spot: NEST, color: 0xffffff, size: 8 },
      { spot: CASTLE, color: COLORS.castle, size: 12 },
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
    // The egg that rolled away lies here as soon as a dino walks with you, and the eggs from the levels
    const amount = (state.companion ? 1 : 0) + eggsHome();
    const eggs = Array.from({ length: amount }, (_, i) => {
      const egg = this.add.graphics({ x: (i - (amount - 1) / 2) * Math.min(80, 240 / amount), y: -77 }).setScale(0.8);
      drawEgg(egg);
      return egg;
    });
    this.stand(NEST, [...eggs, straw]);
  }

  private addCastle(): void {
    const castle = this.add.graphics({ x: -1085 * 0.8, y: -850 * 0.8 }).setScale(0.8);
    drawCastle(castle, true);
    this.stand(CASTLE, [castle]);
    this.stand({ x: CASTLE.x - 60, y: CASTLE.y + 60 }, [this.add.image(0, 0, 'knight').setOrigin(0.5, 0.88).setScale(0.5)]);
  }
}
