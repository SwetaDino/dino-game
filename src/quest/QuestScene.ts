import * as Phaser from 'phaser';
import { playMusic } from '../music';
import { Dino } from '../objects/Dino';
import { DinoFigure } from '../objects/dinoRigs';
import { FirstPersonAxe } from '../objects/FirstPersonAxe';
import { rumble } from '../rumble';
import { sounds } from '../sound';
import { state, type DinoId } from '../state';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';
import { Foe, type FoeKind } from './Foe';
import {
  AXE_ATTACK, AXE_DAMAGE, DINO_ATTACKS, ENERGY, LEVELS, ROCK_BREAKER_DAMAGE, SAUSAGE_HP, SUPER, TREASURE_SAUSAGES, WILD, type Attack, type Level,
} from './level';
import { Maze, type Spot } from './Maze';
import { quest, saveQuest } from './progress';
import { SAUSAGE_SLOT } from '../ui/panels';
import { DinoPov } from './DinoPov';
import { damageOf, QuestHud } from './QuestHud';
import { prepareBoss, prepareQuestArt } from './questArt';
import { QuestView, ZOOM } from './QuestView';

// Steps and radians per second
const WALK_SPEED = 2.7;
const TURN_SPEED = 2.1;
// A shorter touch hits, a longer one walks
const TAP_MS = 200;
const BITE_MS = 150;

interface Item extends Spot { letter: string; picture: Phaser.GameObjects.Image; backAt: number; gone: boolean }
interface WildDino extends Spot { id: DinoId; cost: number; stand: Phaser.GameObjects.Container; figure: DinoFigure; size: number }

// One level: walk through the jungle, beat the sausages, find dinos, bone and egg
export class QuestScene extends Phaser.Scene {
  menuOpen = false;
  private index = 0;
  private level!: Level;
  private maze!: Maze;
  private view!: QuestView;
  private hud!: QuestHud;
  private you: Spot = { x: 0, y: 0 };
  private heading = 0;
  private turning = 0;
  private foes: Foe[] = [];
  private items: Item[] = [];
  private wild: WildDino[] = [];
  private gates: (Spot & { letter: string; moving: boolean })[] = [];
  // Your dino: seen from beside, or only the head when you look through its eyes
  private dino?: Dino;
  private pov?: DinoPov;
  private dancer?: Spot & { picture: Phaser.GameObjects.Image; met: boolean };
  private axe!: FirstPersonAxe;
  private energy = ENERGY.full;
  private charge = 0;
  private hasBone = false;
  private beaten = 0;
  private treasures = 0;
  private readyAt = 0;
  private bossSeen = false;
  private leaving = false;
  private clock = 0;
  private mapClock = 0;
  private steering?: { pointer: Phaser.Input.Pointer; since: number };
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly told = new Map<string, number>();

  constructor() {
    super('quest');
  }

  create({ level = 0 }: { level?: number }): void {
    this.index = level;
    this.level = LEVELS[level];
    Object.assign(this, {
      menuOpen: false, energy: ENERGY.full, charge: 0, hasBone: false, beaten: 0, treasures: 0, readyAt: 0, bossSeen: false,
      leaving: false, turning: 0, clock: 0, mapClock: 0, steering: undefined, dino: undefined, pov: undefined, dancer: undefined,
    });
    this.told.clear();
    playMusic('jungle');
    prepareQuestArt(this, this.level.theme);
    prepareBoss(this, this.level.boss);
    this.maze = new Maze(this.level.rows);
    this.view = new QuestView(this, this.maze, this.level.theme, this.trails());
    this.view.addPlants(this, this.level.theme);
    const [start] = this.maze.find('P');
    this.you = { x: start.x, y: start.y };
    // Look along the way
    const ahead = this.maze.straightWay(start, this.maze.find('r')[0], true)?.[1] ?? start;
    this.heading = Math.atan2(ahead.y - start.y, ahead.x - start.x);

    this.gates = this.maze.find('DRX').map((gate) => ({ ...gate, moving: false }));
    this.items = this.maze.find('fFrTES').map((spot) => ({ ...spot, picture: this.add.image(0, 0, `item-${spot.letter}`).setOrigin(0.5, 0.85), backAt: 0, gone: spot.letter === 'E' }));
    this.foes = this.maze.find('smbK').map((spot) => {
      const kind = spot.letter as FoeKind;
      const figure = kind === 'K' ? this.level.boss : `sausage-${this.level.theme}`;
      return new Foe(this, kind, figure, spot, SAUSAGE_HP[kind] * this.level.strength, this.level.goof);
    });
    this.wild = this.maze.find(Object.keys(WILD).join('')).flatMap((spot) => {
      const { id, cost } = WILD[spot.letter];
      if (quest.dinos.includes(id)) return [];
      const figure = new DinoFigure(this, id);
      const size = figure.size * 1.8;
      figure.setScale(size).setY(-134 * size);
      const price = this.add
        .text(0, -330 * size, `${cost} ×`, { fontFamily: FONT, fontSize: '150px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 18 })
        .setOrigin(1, 0.5);
      const sausage = this.add.image(85, price.y, 'sausage-defeated').setScale(0.55);
      return [{ x: spot.x, y: spot.y, id, cost, figure, size, stand: this.add.container(0, 0, [figure, price, sausage]) }];
    });

    for (const spot of this.maze.find('Z')) this.dancer = { ...spot, met: false, picture: this.add.image(0, 0, 'dancer').setOrigin(0.5, 0.96) };

    const slotBefore = state.slot;
    this.axe = new FirstPersonAxe(this);
    this.hud = new QuestHud(this, () => this.takeWeapon(), () => this.superpower(), () => this.changeView());
    this.takeWeapon();
    this.listen();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      state.slot = slotBefore;
    });
    this.hud.say(`${t().quest.level(level + 1)}: ${t().quest.places[level]}\n${t().quest.start}`);
    this.update(0, 0);
  }

  override update(_time: number, delta: number): void {
    const step = Math.min(delta, 50);
    this.clock += step / 1000;
    const { turn, go } = this.leaving || this.menuOpen ? { turn: 0, go: 0 } : this.steer();
    this.turning = Phaser.Math.Linear(this.turning, turn, Math.min(1, step / 80));
    this.heading = Phaser.Math.Angle.Wrap(this.heading + (this.turning * TURN_SPEED * step) / 1000);
    const length = (WALK_SPEED * go * step) / 1000;
    const walking = length !== 0 && this.walk(Math.cos(this.heading) * length, Math.sin(this.heading) * length);
    if (this.dino && !this.tweens.isTweening(this.dino.pose)) {
      this.dino.pose.walk = Phaser.Math.Linear(this.dino.pose.walk, walking ? 1 : 0, Math.min(1, step / 90));
    }
    this.pov?.update(step, walking);
    this.axe.update(step * (walking ? 2.6 : 1));
    this.moveGates(step);
    this.view.look(this.you, this.heading, step);
    for (const foe of this.foes) foe.update(this.leaving ? 0 : step, this.you, this.maze, this.foes, this.view);
    this.showItems();
    this.showWild();
    this.showDancer();
    if (!this.leaving) this.checkPlaces();
    this.hud.refresh(this.energy, this.charge, this.hasBone);
    this.mapClock -= step;
    if (this.mapClock <= 0) {
      this.mapClock = 150;
      this.drawMap();
    }
  }

  // Sandy trails lead from the start to the bone and the boss, with side trails to the wild dinos
  private trails(): Spot[][] {
    const [start] = this.maze.find('P');
    const [bone] = this.maze.find('r');
    const [boss] = this.maze.find('K');
    const ways = [[start, bone], [bone, boss], ...this.maze.find(Object.keys(WILD).join('')).map((dino) => [start, dino])];
    return ways.map(([from, to]) => {
      const corners = this.maze.straightWay(from, to, true) ?? [];
      // It winds a little through the meadow
      const points = corners.flatMap((corner, i): Spot[] => {
        const next = corners[i + 1];
        if (!next) return [corner];
        const length = Math.hypot(next.x - corner.x, next.y - corner.y);
        const bends = Math.floor(length / 4);
        const between = Array.from({ length: bends }, (_, n): Spot => {
          const share = (n + 1) / (bends + 1);
          const side = n % 2 ? -0.7 : 0.7;
          const bend = { x: Phaser.Math.Linear(corner.x, next.x, share) - ((next.y - corner.y) / length) * side, y: Phaser.Math.Linear(corner.y, next.y, share) + ((next.x - corner.x) / length) * side };
          return this.maze.isFree(bend.x, bend.y, 0.45) ? bend : { x: Phaser.Math.Linear(corner.x, next.x, share), y: Phaser.Math.Linear(corner.y, next.y, share) };
        });
        return [corner, ...between];
      });
      return new Phaser.Curves.Spline(points.map(({ x, y }) => new Phaser.Math.Vector2(x, y))).getPoints(points.length * 6);
    });
  }

  // ---- Remote control

  remoteSelects(): boolean {
    return this.menuOpen;
  }

  remoteOk(): void {
    this.attack();
  }

  remoteMenu(open: boolean): void {
    if (open && !this.menuOpen) this.hud.say(t().menuHint);
    this.menuOpen = open;
    this.input.keyboard?.resetKeys();
  }

  remoteMenuDefault(): Phaser.GameObjects.Container {
    return this.hud.chosenSlot;
  }

  remoteBack(): boolean {
    if (this.menuOpen) this.menuOpen = false;
    else this.scene.start('questMap');
    return true;
  }

  remoteAbility(): void {
    this.superpower();
  }

  remoteSwitch(): void {
    this.hud.next();
  }

  // A swing of the Wii Remote is a hit with the axe
  remoteSwing(): null {
    if (quest.weapon === 'axe') this.attack();
    return null;
  }

  // ---- Walking

  private listen(): void {
    this.keys = this.input.keyboard?.createCursorKeys();
    this.input.keyboard?.on('keydown', ({ key }: KeyboardEvent) => {
      if (key === 'v' || key === 'V') this.changeView();
      if (/^[1-9]$/.test(key)) this.hud.choose(this.hud.weapons[Number(key) - 1]);
    });
    // One finger walks, a second one can hit
    if (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || this.leaving) return;
      if (this.steering?.pointer.isDown) this.attack(pointer.worldX);
      else this.steering = { pointer, since: this.time.now };
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.steering?.pointer !== pointer) return;
      if (this.time.now - this.steering.since < TAP_MS) this.attack(pointer.worldX);
      this.steering = undefined;
    });
  }

  // Both from -1 to 1
  private steer(): { turn: number; go: number } {
    const { left, right, up, down } = this.keys ?? {};
    const turn = Number(right?.isDown ?? 0) - Number(left?.isDown ?? 0);
    const go = Number(up?.isDown ?? 0) - Number(down?.isDown ?? 0);
    if (turn !== 0 || go !== 0) return { turn, go: go < 0 ? -0.6 : go };
    if (!this.steering) return { turn: 0, go: 0 };
    const { pointer, since } = this.steering;
    if (!pointer.isDown) {
      this.steering = undefined;
      return { turn: 0, go: 0 };
    }
    if (this.time.now - since < TAP_MS) return { turn: 0, go: 0 };
    const side = Phaser.Math.Clamp((pointer.worldX - WIDTH / 2) / (WIDTH / 2), -1, 1);
    return { turn: Math.abs(side) < 0.07 ? 0 : side, go: pointer.worldY > HEIGHT * 0.88 ? -0.6 : 1 - 0.7 * side * side };
  }

  // Sausages stand in the way until they are beaten
  private walk(dx: number, dy: number): boolean {
    const blocked = this.foes.some((foe) => {
      const gap = foe.distanceTo(this.you);
      return foe.inTheWay && gap < 0.95 && Math.hypot(foe.x - this.you.x - dx, foe.y - this.you.y - dy) < gap && this.maze.sees(this.you, foe);
    });
    if (blocked) {
      this.sayOnce('way', t().quest.inTheWay);
      return false;
    }
    return this.maze.walk(this.you, dx, dy, 0.28);
  }

  private distanceTo({ x, y }: Spot): number {
    return Math.hypot(x - this.you.x, y - this.you.y);
  }

  private moveGates(step: number): void {
    for (const gate of this.gates) {
      const near = this.distanceTo(gate) < 1.7;
      if (!gate.moving && near) {
        if (gate.letter === 'D' || (gate.letter === 'R' && this.hasBone)) {
          gate.moving = true;
          sounds.crack();
        } else this.sayOnce(gate.letter, gate.letter === 'R' ? t().quest.redGate : t().quest.rock);
      }
      if (gate.moving) this.maze.setOpenness(gate.x, gate.y, Math.min(1, this.maze.openness(gate.x, gate.y) + step / 700));
    }
  }

  // ---- Things in the jungle

  private showItems(): void {
    for (const item of this.items) {
      if (item.gone && item.backAt > 0 && this.clock > item.backAt) Object.assign(item, { gone: false, backAt: 0 });
      if (item.gone) item.picture.setVisible(false);
      else this.view.place(item.picture, item, item.letter === 'E' ? 3 : 2, item.letter === 'S' ? 0 : 0.03 + Math.abs(Math.sin(this.clock * 2.5 + item.x)) * 0.07);
    }
  }

  private showWild(): void {
    for (const { stand, figure, size, ...spot } of this.wild) {
      this.view.place(stand, spot, 1);
      const breath = 1 + 0.03 * Math.sin(this.clock * 3);
      figure.setScale(size, size * breath).setY(-134 * size * breath);
      figure.turn('tail', Math.sin(this.clock * 3) * 8);
      figure.turn('head', Math.sin(this.clock * 1.7) * 5);
    }
  }

  // The coolest sausage of all only wants to dance
  private showDancer(): void {
    if (!this.dancer) return;
    const { picture, met } = this.dancer;
    const beat = this.clock * 7;
    this.view.place(picture, this.dancer, 1.7, Math.abs(Math.sin(beat)) * 0.06);
    picture.setAngle(Math.sin(beat) * 16).setFlipX(Math.sin(beat / 4) > 0);
    if (met || this.leaving || this.distanceTo(this.dancer) > 1.8 || !this.maze.sees(this.you, this.dancer)) return;
    this.dancer.met = true;
    sounds.win();
    this.hud.say(t().quest.dancer);
    for (let i = 0; i < 40; i++) {
      const color = [COLORS.hp, COLORS.mustard, COLORS.battleTab, COLORS.grass, COLORS.sausage][i % 5];
      const paper = this.add.rectangle(Phaser.Math.Between(100, WIDTH - 100), -40, 26, 16, color).setDepth(19);
      this.tweens.add({ targets: paper, y: HEIGHT + 60, x: paper.x + Phaser.Math.Between(-150, 150), angle: 900, duration: Phaser.Math.Between(1600, 3200), delay: i * 30, onComplete: () => paper.destroy() });
    }
  }

  // After a good meal
  private burp(): void {
    if (this.leaving) return;
    sounds.burp();
    this.hud.say(t().quest.burp);
    this.cameras.main.shake(250, 0.006);
    for (let i = 0; i < 7; i++) {
      const cloud = this.add.circle(WIDTH / 2 + Phaser.Math.Between(-90, 90), 880, 40, 0xb4dd9c, 0.75).setDepth(9.3);
      this.tweens.add({ targets: cloud, y: 520, x: cloud.x + Phaser.Math.Between(-200, 200), scale: 3, alpha: 0, duration: 1100, delay: i * 70, onComplete: () => cloud.destroy() });
    }
  }

  private checkPlaces(): void {
    for (const item of this.items) {
      if (item.letter === 'S') {
        if (this.distanceTo(item) < 1.6) this.sayOnce('sign', t().quest.signs[this.index]);
      } else if (!item.gone && this.distanceTo(item) < 0.75) this.take(item);
    }
    for (const dino of [...this.wild]) if (this.distanceTo(dino) < 1.4) this.meet(dino);
    const boss = this.foes.find((foe) => foe.isBoss);
    if (boss?.alive) {
      if (!this.bossSeen && boss.awake) {
        this.bossSeen = true;
        playMusic('boss');
        sounds.boss();
        this.hud.say(t().quest.bosses[this.level.boss].hello);
      }
      const [egg] = this.maze.find('E');
      if (this.distanceTo(egg) < 1) this.sayOnce('egg', t().quest.eggGuarded);
    }
  }

  private take(item: Item): void {
    const { letter } = item;
    if (letter === 'f' || letter === 'F') {
      // Nobody eats without being hungry
      if (this.energy >= ENERGY.full) return;
      this.energy = Math.min(ENERGY.full, this.energy + ENERGY.food[letter]);
      item.backAt = this.clock + ENERGY.growsAgain;
      sounds.munch();
      this.hud.say(t().quest.yum);
      if (quest.weapon !== 'axe') this.time.delayedCall(1300, () => this.burp());
    } else if (letter === 'r') {
      this.hasBone = true;
      sounds.win();
      this.hud.say(t().quest.boneFound);
    } else if (letter === 'T') {
      this.treasures++;
      this.earn(TREASURE_SAUSAGES);
      this.hud.say(t().quest.treasure(TREASURE_SAUSAGES));
    } else this.finish();
    item.gone = true;
  }

  private meet(dino: WildDino): void {
    const missing = dino.cost - quest.sausages;
    if (missing > 0) {
      this.sayOnce(dino.id, t().quest.wants(dino.id, dino.cost, missing));
      return;
    }
    quest.sausages -= dino.cost;
    quest.dinos.push(dino.id);
    this.wild.splice(this.wild.indexOf(dino), 1);
    dino.stand.destroy();
    this.hud.choose(dino.id);
    (this.dino ?? this.pov)?.showHearts(6);
    sounds.win();
    this.hud.say(`${t().newFriend(dino.id)}`);
  }

  private earn(amount: number): void {
    quest.sausages += amount;
    saveQuest();
    sounds.collect();
    this.hud.bump();
  }

  // The beaten ones fly to the counter one after the other
  private collect(foe: Foe, amount: number): void {
    const { x, y, size } = foe.place ?? { x: WIDTH / 2, y: 700, size: 300 };
    for (let i = 0; i < amount; i++) {
      const sausage = this.add.image(x, y - size * 0.35, 'sausage-defeated').setScale(Math.min(1, size / 480)).setDepth(21).setAlpha(0);
      const delay = i * 90;
      this.tweens.add({ targets: sausage, alpha: 1, delay, duration: 60 });
      this.tweens.add({ targets: sausage, x: SAUSAGE_SLOT.x, ease: 'Sine.In', delay, duration: 650 });
      this.tweens.add({
        targets: sausage, y: SAUSAGE_SLOT.y, scale: 0.33, angle: -720, ease: 'Back.In', delay, duration: 650,
        onComplete: () => {
          sausage.destroy();
          this.hud.flying--;
          this.hud.bump();
          sounds.collect();
        },
      });
    }
  }

  private loseEnergy(amount: number): void {
    if (this.leaving || this.energy === 0) return;
    this.energy = Math.max(0, this.energy - amount);
    if (this.energy > 0) return;
    if (quest.hearts === 0) {
      this.hud.say(t().quest.tired);
      return;
    }
    quest.hearts--;
    saveQuest();
    this.energy = ENERGY.full;
    this.hud.useHeart(quest.hearts);
    sounds.win();
    this.hud.say(t().quest.heartHelps);
  }

  // The same hint not again and again
  private sayOnce(key: string, text: string): void {
    if (this.clock < (this.told.get(key) ?? 0)) return;
    this.told.set(key, this.clock + 7);
    this.hud.say(text);
  }

  // ---- Fighting

  private takeWeapon(): void {
    const { weapon } = quest;
    state.slot = weapon === 'axe' ? 'axe' : 'dino';
    this.dino?.destroy();
    this.pov?.destroy();
    this.dino = undefined;
    this.pov = undefined;
    if (weapon === 'axe') return;
    // It also comes along into the mini-games
    state.companion = weapon;
    this.readyAt = 0;
    if (quest.ownEyes) {
      this.pov = new DinoPov(this, weapon);
      return;
    }
    this.dino = new Dino(this, 400, 930, weapon).faceRight();
    this.dino.disableInteractive().setDepth(9);
  }

  private changeView(): void {
    if (quest.weapon === 'axe' || this.leaving) return;
    quest.ownEyes = !quest.ownEyes;
    saveQuest();
    this.takeWeapon();
    this.hud.say(quest.ownEyes ? t().quest.ownEyes : t().quest.beside);
  }

  // Everyone in reach whom you can see. `width` is how far to the side of `aim`, in pixels.
  private inReach(range: number, aim: number, width: number): Foe[] {
    return this.foes
      .filter((foe) => foe.alive && foe.place && foe.distanceTo(this.you) <= range && Math.abs(foe.place.x - aim) <= width && this.maze.sees(this.you, foe))
      .sort((a, b) => Math.abs(a.place!.x - aim) - Math.abs(b.place!.x - aim));
  }

  private attack(aim = WIDTH / 2): void {
    if (this.leaving || this.menuOpen || this.time.now < this.readyAt) return;
    const attack: Attack = quest.weapon === 'axe' ? AXE_ATTACK : DINO_ATTACKS[quest.weapon];
    this.readyAt = this.time.now + attack.pauseMs;
    let targets: Foe[];
    if (attack.kind === 'stomp') targets = this.foes.filter((foe) => foe.alive && foe.distanceTo(this.you) <= attack.range && this.maze.sees(this.you, foe));
    else targets = this.inReach(attack.range, aim, attack.kind === 'single' ? 620 : 1000);
    if (attack.kind === 'single') targets = targets.slice(0, 1);

    sounds.whoosh();
    const at = targets[0]?.place ?? { x: aim, y: 800, size: ZOOM / 2.5 };
    if (this.pov) {
      if (attack.kind === 'single' || attack.kind === 'arc') this.pov.hit(at.x, at.y - at.size * 0.3, (at.size / ZOOM) * 1.6, BITE_MS);
      else this.pov.slam(BITE_MS);
    } else if (!this.dino) this.axe.swing(at.x, at.y - at.size * 0.3, (at.size / ZOOM) * 1.6);
    else if (attack.kind === 'single' || attack.kind === 'arc') {
      this.dino.jumpAt(this.dino.spotAt(at.x - at.size * 0.1, at.y, Phaser.Math.Clamp((at.size / ZOOM) * 2, 0.25, 1.5)), BITE_MS);
    } else this.dino.jumpAt({ x: this.dino.home.x + 160, y: this.dino.home.y, scale: this.dino.scaleX }, BITE_MS);
    this.time.delayedCall(this.dino || this.pov ? BITE_MS : 110, () => {
      this.show(attack.kind, at.x, at.y - at.size * 0.3);
      this.strike(targets, 1);
      this.hitRock();
    });
  }

  private superpower(): void {
    if (this.leaving) return;
    if (this.charge < SUPER.hits) {
      this.hud.say(t().abilityLoads(SUPER.hits - this.charge));
      return;
    }
    this.charge = 0;
    sounds.roar(damageOf(quest.weapon, AXE_DAMAGE), true);
    this.show('wave', WIDTH / 2, 700);
    this.show('stomp', WIDTH / 2, 700);
    const targets = this.foes.filter((foe) => foe.alive && foe.distanceTo(this.you) <= SUPER.range && this.maze.sees(this.you, foe));
    this.strike(targets, SUPER.power);
    this.charge = 0;
  }

  private strike(targets: Foe[], power: number): void {
    const damage = damageOf(quest.weapon, AXE_DAMAGE) * power * (this.energy === 0 ? 0.5 : 1);
    if (targets.length === 0) return;
    if (quest.weapon === 'axe') sounds.chop();
    else sounds.bite();
    rumble(130);
    this.loseEnergy(ENERGY.hit[quest.weapon]);
    this.charge = Math.min(SUPER.hits, this.charge + 1);
    for (const foe of targets) {
      if (foe.place) this.floatNumber(foe.place.x, foe.place.y - foe.place.size * 0.75, damage);
      if (!foe.hit(damage, this.you, this.maze)) continue;
      this.beaten++;
      rumble(350);
      const amount = foe.kind === 'b' ? 2 : foe.isBoss ? 10 : 1;
      quest.sausages += amount;
      this.hud.flying += amount;
      saveQuest();
      foe.onLeave = () => this.collect(foe, amount);
      if (foe.isBoss) this.bossFalls();
    }
  }

  private bossFalls(): void {
    playMusic('jungle');
    sounds.win();
    this.hud.say(`${t().quest.bosses[this.level.boss].bye}\n${t().quest.bossBeaten}`);
    for (const item of this.items) if (item.letter === 'E') item.gone = false;
  }

  // Strong dinos break the cracked rock in front of you
  private hitRock(): void {
    const rock = this.gates.find((gate) => gate.letter === 'X' && !gate.moving && this.distanceTo(gate) < 2);
    if (!rock || damageOf(quest.weapon, AXE_DAMAGE) < ROCK_BREAKER_DAMAGE) return;
    rock.moving = true;
    sounds.crack();
    this.cameras.main.shake(300, 0.01);
    this.hud.say(t().quest.rockBreaks);
  }

  // What each kind of attack looks like
  private show(kind: Attack['kind'], x: number, y: number): void {
    if (kind === 'single') return;
    const g = this.add.graphics({ x, y }).setDepth(9.2);
    const done = (): void => g.destroy();
    if (kind === 'arc') {
      for (const shift of [-60, 0, 60]) {
        g.lineStyle(20, COLORS.ink).beginPath();
        g.arc(0, 260 + shift, 420, -2.3, -0.84).strokePath();
        g.lineStyle(11, 0xffffff).beginPath();
        g.arc(0, 260 + shift, 420, -2.3, -0.84).strokePath();
      }
      this.tweens.add({ targets: g, scaleX: { from: 0.4, to: 1.5 }, alpha: { from: 1, to: 0 }, duration: 320, onComplete: done });
      return;
    }
    if (kind === 'stomp') {
      g.setPosition(WIDTH / 2, 930);
      g.lineStyle(26, COLORS.bunLine).strokeEllipse(0, 0, 900, 260).lineStyle(12, 0xf3e3b6).strokeEllipse(0, 0, 900, 260);
      this.tweens.add({ targets: g, scale: { from: 0.3, to: 2.2 }, alpha: { from: 1, to: 0 }, duration: 450, onComplete: done });
      this.cameras.main.shake(220, 0.012);
      return;
    }
    g.setPosition(WIDTH / 2, 1000);
    g.fillStyle(0x4fb3e8, 0.75).fillRect(-1100, 0, 2200, 200);
    for (let i = -6; i <= 6; i++) g.fillStyle(0x4fb3e8, 0.75).fillCircle(i * 180, 0, 95).fillStyle(0xffffff, 0.9).fillCircle(i * 180, -40, 32);
    this.tweens.add({ targets: g, y: 540, scaleX: 0.6, scaleY: 0.3, alpha: { from: 1, to: 0.2 }, duration: 520, ease: 'Sine.Out', onComplete: done });
  }

  private floatNumber(x: number, y: number, amount: number): void {
    const text = this.add
      .text(x, Math.max(260, y), `-${amount}`, { fontFamily: FONT, fontSize: '64px', color: '#e8413c', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10 })
      .setOrigin(0.5)
      .setDepth(10);
    this.tweens.add({ targets: text, y: text.y - 90, alpha: 0, duration: 700, onComplete: () => text.destroy() });
  }

  // ---- The way

  private finish(): void {
    this.leaving = true;
    sounds.win();
    this.hud.say(t().eggRescued);
    (this.dino ?? this.pov)?.showHearts(6);
    const first = quest.done <= this.index;
    quest.done = Math.max(quest.done, this.index + 1);
    saveQuest();
    this.time.delayedCall(1200, () => {
      this.scene.start('rainbow', {
        finished: this.index,
        first,
        score: [this.beaten, this.foes.length, this.treasures, this.maze.find('T').length],
      });
    });
  }

  // First the dinos you can feed, then bone, boss and egg
  private goal(): Spot | undefined {
    const reachable = (spot: Spot): boolean => this.maze.wayTo(this.you, spot, this.hasBone) !== undefined;
    const hungry = this.wild.filter((dino) => dino.cost <= quest.sausages && reachable(dino)).sort((a, b) => this.distanceTo(a) - this.distanceTo(b));
    if (hungry[0]) return hungry[0];
    if (!this.hasBone) return this.items.find((item) => item.letter === 'r');
    return this.foes.find((foe) => foe.isBoss && foe.alive) ?? this.items.find((item) => item.letter === 'E' && !item.gone);
  }

  private drawMap(): void {
    const goal = this.goal();
    // The arrow leads around the groves
    const next = goal && this.maze.straightWay(this.you, goal, this.hasBone)?.[1];
    this.hud.point(next && this.distanceTo(goal!) > 1.2 ? Phaser.Math.Angle.Wrap(Math.atan2(next.y - this.you.y, next.x - this.you.x) - this.heading) : undefined);
    this.hud.drawMap(this.maze, this.you, this.heading, [
      ...this.items.filter((item) => !item.gone).map((item) => ({ ...item, color: item.letter === 'r' ? COLORS.hp : item.letter === 'S' ? COLORS.bunLine : COLORS.mustard })),
      ...this.wild.map((dino) => ({ x: dino.x, y: dino.y, color: COLORS.battleTab })),
      ...this.foes.filter((foe) => foe.alive && foe.awake).map((foe) => ({ x: foe.x, y: foe.y, color: COLORS.sausage })),
    ]);
  }
}
