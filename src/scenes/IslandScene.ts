import * as Phaser from 'phaser';
import { BOSS, DINOS, ISLAND } from '../config';
import { drawCastle, drawEgg, drawStraw } from '../draw';
import { CASTLE, CASTLE_GATE, DINO_PLACES, GANG_PLACES, isLand, MAP, NEST } from '../islandMap';
import { Gang } from '../objects/Gang';
import { addTrees, prepareIslandArt } from '../objects/islandArt';
import { HoppingEgg, IslandDino } from '../objects/IslandWalker';
import { sounds } from '../sound';
import { journey, nextDino, state } from '../state';
import { COLORS } from '../theme';
import { FieldScene } from './FieldScene';

interface Spot { x: number; y: number }

export class IslandScene extends FieldScene {
  private player!: IslandDino | HoppingEgg;
  private shadow!: Phaser.GameObjects.Graphics;
  private cameraTarget!: Phaser.GameObjects.Zone;
  private target?: Spot;
  // True while the finger steers
  private steering = false;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private gangs: Gang[] = [];
  // Places you already stand at. They only react again after you left them.
  private visited = new Set<string>();
  private leaving = false;
  private trees: Phaser.GameObjects.Image[] = [];
  private carriedEgg?: Phaser.GameObjects.Graphics;
  private nestEggs: Phaser.GameObjects.Graphics[] = [];
  private arrow!: Phaser.GameObjects.Graphics;

  constructor() {
    super('island');
  }

  create(): void {
    this.target = undefined;
    this.steering = false;
    this.leaving = false;
    this.nestEggs = [];
    this.carriedEgg = undefined;
    this.cameras.main.setBounds(0, 0, MAP.width, MAP.height).setBackgroundColor(0xbfe3f2);
    prepareIslandArt(this);
    this.trees = addTrees(this);
    this.addCastle();
    this.addNest();
    this.addWildDino();
    const now = Date.now();
    this.gangs = GANG_PLACES.flatMap((place, i) => (now < (journey.gangsBack[i] ?? 0) ? [] : [new Gang(this, i, place)]));

    this.shadow = this.add.graphics();
    this.shadow.fillStyle(COLORS.ink, 0.13).fillEllipse(0, 0, 150, 34);
    this.arrow = this.add.graphics().setDepth(7);
    this.arrow.fillStyle(COLORS.ink).fillTriangle(-26, -34, -26, 34, 40, 0);
    this.arrow.fillStyle(COLORS.mustard).fillTriangle(-17, -20, -17, 20, 22, 0);
    this.addPlayer();
    if (journey.carryingEgg) {
      this.carriedEgg = this.add.graphics({ x: journey.x - 100, y: journey.y - 40 }).setScale(0.6);
      drawEgg(this.carriedEgg);
    }
    this.cameraTarget = this.add.zone(journey.x, journey.y - 80, 1, 1);
    this.cameras.main.startFollow(this.cameraTarget, true, 0.12, 0.12);
    this.cameras.main.centerOn(journey.x, journey.y - 80);

    this.addInterface('island');
    this.drawDinoSlots(() => this.addPlayer());

    this.visited = new Set(['nest', 'castle', 'dino', ...GANG_PLACES.map((_, i) => `gang${i}`)]);
    this.keys = this.input.keyboard?.createCursorKeys();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || this.leaving) return;
      const { x, y } = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      if (Math.hypot(x - journey.x, y - (journey.y - this.player.tallness / 2)) < 85) {
        this.player.cheer();
        return;
      }
      // A quick tap is enough, holding the finger down keeps steering
      this.target = { x, y };
      this.steering = true;
    });
    this.input.on('pointerup', () => {
      this.steering = false;
    });
    this.sayGoal();
  }

  override update(_time: number, delta: number): void {
    // After a break the first step must not be a giant leap
    const step = Math.min(delta, 50);
    const direction = this.leaving ? undefined : this.direction();
    const walking = direction !== undefined && this.walk(direction, (ISLAND.speed * step) / 1000);
    if (direction && !walking) this.target = undefined;
    this.player.move(walking, direction?.x ?? 0, step);
    this.player.place(journey.x, journey.y);
    this.shadow.setPosition(journey.x, journey.y).setDepth(journey.y / 1000 - 0.001);
    this.cameraTarget.setPosition(journey.x, journey.y - 80);
    this.moveCarriedEgg(step);
    for (const gang of this.gangs) gang.update(step, this.distanceTo(gang));
    this.lookThroughTrees();
    this.pointToGoal();
    if (!this.leaving) this.checkPlaces(walking);
  }

  private addPlayer(): void {
    this.player?.destroy();
    this.player = state.companion
      ? new IslandDino(this, state.companion, journey.x, journey.y)
      : new HoppingEgg(this, journey.x, journey.y);
  }

  private direction(): Phaser.Math.Vector2 | undefined {
    const { left, right, up, down } = this.keys ?? {};
    const byKeys = new Phaser.Math.Vector2(Number(right?.isDown ?? 0) - Number(left?.isDown ?? 0), Number(down?.isDown ?? 0) - Number(up?.isDown ?? 0));
    if (byKeys.length() > 0) {
      this.target = undefined;
      return byKeys.normalize();
    }
    const pointer = this.input.activePointer;
    if (this.steering && pointer.isDown) {
      const { x, y } = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.target = { x, y };
    }
    if (!this.target) return undefined;
    const way = new Phaser.Math.Vector2(this.target.x - journey.x, this.target.y - journey.y);
    if (way.length() < 14) {
      this.target = undefined;
      return undefined;
    }
    return way.normalize();
  }

  // Slides along the beach instead of getting stuck
  private walk({ x, y }: Phaser.Math.Vector2, distance: number): boolean {
    for (const [dx, dy] of [[x, y], [x, 0], [0, y]]) {
      if (Math.abs(dx) + Math.abs(dy) < 0.2) continue;
      if (!isLand(journey.x + dx * distance, journey.y + dy * distance)) continue;
      journey.x += dx * distance;
      journey.y += dy * distance;
      return true;
    }
    return false;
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
      this.say(state.companion ? 'Im Ei bewegt sich etwas …' : 'Dein Nest ist leer. Such dir einen Dino-Freund!');
      return;
    }
    journey.carryingEgg = false;
    this.carriedEgg?.destroy();
    this.carriedEgg = undefined;
    this.drawNestEggs();
    const egg = this.nestEggs[this.nestEggs.length - 1];
    this.tweens.add({ targets: egg, y: { from: egg.y - 160, to: egg.y }, duration: 500, ease: 'Bounce.Out' });
    sounds.win();
    this.player.cheer();
    this.target = undefined;
    this.say('Das Ei ist wieder zu Hause! Super gemacht!');
  }

  private visitCastle(): void {
    if (state.tamed.length < BOSS.dinosNeeded) {
      this.say(`Das Schloss vom ${BOSS.name}! Zähme zuerst ${BOSS.dinosNeeded} Dinos.`);
      return;
    }
    this.leaveFor('battle', { boss: true, fromIsland: true });
  }

  private visitDino(): void {
    const next = nextDino();
    if (!next) return;
    const { article, name, cost } = DINOS[next];
    const missing = cost - state.sausages;
    if (missing > 0) {
      this.say(`${article} ${name} hat Hunger! Dir ${missing === 1 ? 'fehlt' : 'fehlen'} noch ${missing} Würstchen.`);
      return;
    }
    this.leaveFor('jungle', { fromIsland: true });
  }

  private leaveFor(scene: string, data: object): void {
    this.leaving = true;
    this.steering = false;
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
    if (journey.carryingEgg) this.say('Bring das Ei zurück ins Nest!');
    else if (next && state.sausages >= DINOS[next].cost) this.say(`Genug Würstchen! ${DINOS[next].article} ${DINOS[next].name} wartet auf dich.`);
    else if (state.tamed.length >= BOSS.dinosNeeded && state.eggs === 0) this.say(`Im Schloss vom ${BOSS.name} ist ein Dino-Ei!`);
    else if (next) this.say('Tippe, wohin du laufen willst. Finde die bösen Würstchen!');
    else this.say('Alle Dinos sind deine Freunde!');
  }

  // A tree in front of you turns see-through
  private lookThroughTrees(): void {
    const middle = journey.y - this.player.tallness / 2;
    for (const tree of this.trees) {
      const hides = tree.y > journey.y && Math.abs(tree.x - journey.x) < tree.displayWidth / 2 + 60 && Math.abs(tree.y - tree.displayHeight * 0.6 - middle) < tree.displayHeight / 2 + 40;
      tree.setAlpha(Phaser.Math.Linear(tree.alpha, hides ? 0.35 : 1, 0.15));
    }
  }

  private pointToGoal(): void {
    const goal = this.goal();
    const far = goal !== undefined && this.distanceTo(goal) > 520;
    this.arrow.setVisible(far && !this.leaving);
    if (!far || !goal) return;
    const middle = journey.y - this.player.tallness / 2;
    const angle = Math.atan2(goal.y - middle, goal.x - journey.x);
    const reach = 185 + Math.sin(this.time.now / 160) * 9;
    this.arrow.setPosition(journey.x + Math.cos(angle) * reach, middle + Math.sin(angle) * reach).setRotation(angle);
  }

  private moveCarriedEgg(delta: number): void {
    const egg = this.carriedEgg;
    if (!egg) return;
    const gap = Math.hypot(journey.x - egg.x, journey.y - 34 - egg.y);
    if (gap > 135) {
      const share = Math.min(1, delta / 130);
      egg.x = Phaser.Math.Linear(egg.x, journey.x, share * (1 - 130 / gap));
      egg.y = Phaser.Math.Linear(egg.y, journey.y - 34, share * (1 - 130 / gap));
      egg.angle = Math.sin(this.time.now / 70) * 14;
    } else {
      egg.angle *= 0.9;
    }
    egg.setDepth((egg.y + 34) / 1000);
  }

  private addNest(): void {
    this.drawNestEggs();
    drawStraw(this.add.graphics({ x: NEST.x, y: NEST.y - 30 }).setScale(1.5, 1.3).setDepth(NEST.y / 1000 + 0.002));
  }

  // The egg that rolled away lies here as soon as a dino walks for it, plus all rescued ones
  private drawNestEggs(): void {
    for (const egg of this.nestEggs) egg.destroy();
    const amount = (state.companion ? 1 : 0) + state.eggs - (journey.carryingEgg ? 1 : 0);
    this.nestEggs = Array.from({ length: amount }, (_, i) => {
      const egg = this.add.graphics({ x: NEST.x + (i - (amount - 1) / 2) * 80, y: NEST.y - 62 }).setScale(0.8);
      drawEgg(egg);
      return egg.setDepth(NEST.y / 1000);
    });
  }

  private addCastle(): void {
    const g = this.add.graphics({ x: CASTLE.x - 1125 * 0.6, y: CASTLE.y - 850 * 0.6 }).setScale(0.6);
    drawCastle(g, true);
    g.setDepth(CASTLE.y / 1000);
    this.add.image(CASTLE.x + 150, CASTLE.y + 40, 'knight').setOrigin(0.5, 0.88).setDepth((CASTLE.y + 40) / 1000);
  }

  private addWildDino(): void {
    const next = nextDino();
    if (!next) return;
    const { x, y } = DINO_PLACES[next];
    const wild = new IslandDino(this, next, x, y);
    this.priceSign(DINOS[next].cost).setPosition(x, y - wild.tallness - 60).setScale(0.75).setDepth(6);
  }
}
