import { TouchPad } from '../ui/TouchPad';
import { DINOS } from '../config';
import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { playMusic } from '../music';
import { Dino } from '../objects/Dino';
import { DinoFigure } from '../objects/dinoRigs';
import { FirstPersonAxe } from '../objects/FirstPersonAxe';
import { panHit } from '../objects/panHit';
import { playSuperShow } from '../objects/superShow';
import { rumble } from '../rumble';
import { sounds } from '../sound';
import { nextDino, state, type DinoId } from '../state';
import { t } from '../texts';
import { COLORS, FONT, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { Foe, type FoeKind } from './Foe';
import {
  AXE_ATTACK, AXE_DAMAGE, DINO_ATTACKS, ENERGY, LEVELS, ROCK_BREAKER_DAMAGE, SAUSAGE_HP, strengthOf, SUPER, THINGS, TREASURE_SAUSAGES, type Attack, type Level, type Theme,
} from './level';
import { addExits, portalPicture, type Exit } from './exits';
import { LAND } from './mapArt';
import { addGatePortrait, portraitSpot, type GatePortrait } from './gatePortrait';
import { shuffled } from './shuffle';
import { addSignposts, turnBoards, type Signpost } from './signposts';
import { isCountry } from './tourArt';
import { Maze, type Spot } from './Maze';
import { addHeart, quest, saveQuest, takePhoto, unfinished } from './progress';
import { toggleView, type ViewControl, SAUSAGE_SLOT } from '../ui/panels';
import { DinoPov } from './DinoPov';
import { damageOf, QuestHud } from './QuestHud';
import { prepareBoss, prepareQuestArt } from './questArt';
import { QuestView, ZOOM } from './QuestView';
import { turnWorld } from './turnWorld';

// Steps and radians per second
const WALK_SPEED = 2.7;
const TURN_SPEED = 2.1;
// A shorter touch hits, a longer one walks
const TAP_MS = 200;
const BITE_MS = 150;
// How near you have to be to feed a dino or to dig
const FEED_RANGE = 3.4;
const DIG_RANGE = 2.5;
const DIG_TAP_RADIUS = 115;
const SOCK_RANGE = 12;
// The arrow only points at what you have seen, or at everything after so many seconds without luck
const HINT_AFTER = 10;

const SANTA_SAUSAGES = 10;
const FOOD = 'fFh';
const PICKUP_RANGE = 0.75;
const MAGNET_RANGE = 1.4;

interface Item extends Spot { letter: string; picture: Phaser.GameObjects.Image; backAt: number; gone: boolean }
interface DigSpot extends Spot { picture: Phaser.GameObjects.Image; hides: 'thing' | 'sock' | 'duck'; dug: boolean }
interface WildDino extends Spot { id: DinoId; wants: number; price: Phaser.GameObjects.Text; chewing: number; stand: Phaser.GameObjects.Container; figure: DinoFigure; size: number }

// One level: walk through the jungle, beat the sausages, find dinos, bone and egg
export class QuestScene extends WideScene {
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
  private santa?: Spot & { picture: Phaser.GameObjects.Image; met: boolean };
  private dancer?: Spot & { picture: Phaser.GameObjects.Image; met: boolean };
  private axe!: FirstPersonAxe;
  private energy = ENERGY.full;
  private charge = 0;
  private found = 0;
  // The super power fills the screen
  private showing = false;
  private throwingSock = false;
  private digs: DigSpot[] = [];
  private digTarget?: DigSpot;
  private digSight!: Phaser.GameObjects.Container;
  // They open as soon as you carry the egg
  private exits: Exit[] = [];
  private posts: Signpost[] = [];
  private portrait?: GatePortrait;
  private get hasEgg(): boolean {
    return quest.done.includes(this.level.theme);
  }
  private firstTime = true;
  private readonly known = new Set<object>();
  // When you found or tamed the last one
  private luckAt = 0;
  private held!: Phaser.GameObjects.Image;
  private sausagesEach = 1;
  private beaten = 0;
  private treasures = 0;
  private readyAt = 0;
  private bossSeen = false;
  private leaving = false;
  private clock = 0;
  private mapClock = 0;
  private steering?: { pointer: Phaser.Input.Pointer; since: number };
  private pad?: TouchPad;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly told = new Map<string, number>();

  constructor() {
    super('quest');
  }

  create({ level = 0, portal = false }: { level?: number; portal?: boolean }): void {
    this.index = level;
    this.level = LEVELS[level];
    const { theme } = this.level;
    this.firstTime = !this.hasEgg;
    this.found = this.firstTime ? 0 : THINGS;
    Object.assign(this, {
      menuOpen: false, energy: ENERGY.full, charge: 0, showing: false, throwingSock: false, luckAt: 0, beaten: 0, treasures: 0, readyAt: 0, bossSeen: false,
      leaving: false, turning: 0, clock: 0, mapClock: 0, steering: undefined, dino: undefined, pov: undefined, dancer: undefined, santa: undefined,
    });
    this.told.clear();
    this.known.clear();
    playMusic(this.level.theme);
    prepareQuestArt(this, this.level.theme);
    if (this.firstTime || theme === 'castle') prepareBoss(this, this.level.boss);
    const rows = quest.done.length === 0 ? this.level.rows : shuffled(this.level);
    // Behind the cracked rock lies one treasure less, there is the secret exit
    this.maze = new Maze(theme === 'castle' ? rows : rows.join('\n').replace('T', 'Q').split('\n'));
    this.view = new QuestView(this, this.maze, this.level.theme, this.trails());
    this.view.addPlants(this, this.level.theme);
    const [start] = this.maze.find('P');
    this.you = { x: start.x, y: start.y };
    // Look along the way
    const ahead = this.maze.straightWay(start, this.maze.find('r')[0], true)?.[1] ?? start;
    this.heading = Math.atan2(ahead.y - start.y, ahead.x - start.x);

    this.gates = this.maze.find(this.firstTime ? 'DRX' : 'DX').map((gate) => ({ ...gate, moving: false }));
    this.items = this.maze.find(this.firstTime ? 'fFphrTES' : 'fFphTS').map((spot) => ({ ...spot, picture: this.add.image(0, 0, spot.letter === 'r' ? this.thing : `item-${spot.letter}`).setOrigin(0.5, 0.85), backAt: 0, gone: spot.letter === 'E' }));
    const hides = Phaser.Math.RND.shuffle<DigSpot['hides']>(['thing', 'sock', 'duck']);
    this.digs = this.maze.find('x').flatMap((spot, i) => {
      const hidesHere = hides[i];
      if (!this.firstTime && hidesHere === 'thing') return [];
      return [{ x: spot.x, y: spot.y, hides: hidesHere, dug: false, picture: this.add.image(0, 0, 'dig') }];
    });
    this.digTarget = undefined;
    this.digSight = this.makeDigSight();
    this.exits = theme === 'castle' ? [] : addExits(this, this.maze, theme);
    this.posts = addSignposts(this, this.maze, this.exits);
    this.portrait = this.firstTime ? addGatePortrait(this, this.maze, this.level.boss) : undefined;
    // Keep the gate closed during exit placement so both sides retain their usual exits.
    if (!this.firstTime) {
      for (const gate of this.maze.find('R')) this.maze.setOpenness(gate.x, gate.y, 1);
      // The castle has no exits. The friendly king lets you revisit the ending.
      if (theme === 'castle') {
        const [king] = this.maze.find('K');
        this.items.push({ ...king, picture: this.add.image(0, 0, 'king-laugh').setOrigin(0.5, 0.96), backAt: 0, gone: false });
      }
    }
    // Its number on your own way through the lands
    const before = this.firstTime ? quest.done.length : quest.done.indexOf(theme);
    const strength = strengthOf(this.level, this.firstTime ? before : quest.done.length - 1);
    this.foes = this.maze.find(this.firstTime ? 'smbKV' : 'smb').map((spot) => {
      if (spot.letter === 'V') return new Foe(this, 'm', 'sausage-thief', spot, SAUSAGE_HP.m * strength, 'slip', this.thing, this.level.theme);
      const kind = spot.letter as FoeKind;
      const figure = kind === 'K' ? this.level.boss : `sausage-${this.level.theme}${isCountry(this.level.theme) ? `-${kind}` : ''}`;
      return new Foe(this, kind, figure, spot, SAUSAGE_HP[kind] * strength, this.level.goof, undefined, this.level.theme);
    });
    this.wild = this.maze.find('W').flatMap((spot) => {
      // One in each level, always in the same order. One that you did not feed waits in the next level.
      const id = nextDino();
      if (!id || Object.keys(DINOS).indexOf(id) > quest.done.length) return [];
      const { cost } = DINOS[id];
      if (quest.dinos.includes(id)) return [];
      const figure = new DinoFigure(this, id);
      const size = figure.size * 1.8;
      figure.setScale(size).setY(-134 * size);
      const wants = Math.max(1, cost - (quest.fed[id] ?? 0));
      const price = this.add
        .text(0, -330 * size, `${wants} ×`, { fontFamily: FONT, fontSize: '150px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 18 })
        .setOrigin(1, 0.5);
      const sausage = this.add.image(85, price.y, 'sausage-defeated').setScale(0.55);
      return [{ x: spot.x, y: spot.y, id, wants, price, chewing: 0, figure, size, stand: this.add.container(0, 0, [figure, price, sausage]) }];
    });

    this.countSausages();
    for (const spot of this.maze.find('C')) this.santa = { ...spot, met: false, picture: this.add.image(0, 0, 'santa').setOrigin(0.5, 0.96) };
    for (const spot of this.maze.find('Z')) this.dancer = { ...spot, met: false, picture: this.add.image(0, 0, 'dancer').setOrigin(0.5, 0.96) };

    const slotBefore = state.slot;
    this.axe = new FirstPersonAxe(this);
    this.held = this.add.image(1290, 850, 'sausage-defeated').setScale(0.8).setAngle(-24).setDepth(8.95).setVisible(false);
    this.hud = new QuestHud(this, this.level.theme, () => this.takeWeapon(), () => this.superpower(), () => this.usePeas(), () => this.throwSock(), control => this.changeView(control));
    this.takeWeapon();
    this.listen();
    const { SLEEP, WAKE, SHUTDOWN } = Phaser.Scenes.Events;
    const leave = (): void => {
      state.slot = slotBefore;
    };
    // While you play a mini-game the level sleeps
    const comeBack = (): void => {
      this.steering = undefined;
      this.menuOpen = false;
      this.input.keyboard?.resetKeys();
      playMusic(this.bossSeen && this.foes.some((foe) => foe.isBoss && foe.alive) ? 'boss' : this.level.theme);
      this.hud.showHearts();
      this.hud.views.refresh();
      this.takeWeapon();
      this.hud.say(t().quest.goesOn);
    };
    this.events.on(SLEEP, leave).on(WAKE, comeBack);
    this.events.once(SHUTDOWN, () => {
      leave();
      this.events.off(SLEEP, leave).off(WAKE, comeBack);
    });
    const task = this.firstTime ? t().quest.start(t().quest.things[level][0])
      : theme === 'castle' ? t().quest.visitKing : t().quest.revisit;
    this.hud.say(`${t().quest.level(before + 1)}: ${t().quest.places[level]}\n${task}`);
    if (portal) {
      const arrival = portalPicture(this, theme, false).setPosition(960, 1160).setScale(3.2).setDepth(10);
      this.tweens.add({ targets: arrival, y: 1900, duration: 1050, ease: 'Cubic.In', onComplete: () => arrival.destroy() });
      this.hud.say(theme === 'japan' ? t().quest.soup : theme === 'italy' ? t().quest.pot : t().quest.portalArrival(this.nameOf(theme)));
      sounds.whoosh();
    }
    // And right after that, where to look
    if (this.firstTime) this.time.delayedCall(4500, () => !this.showing && this.hud.explainThings());
    if (theme === 'australia') turnWorld(this, 1500, true);
    this.update(0, 0);
  }

  override update(_time: number, delta: number): void {
    const step = Math.min(delta, 50);
    this.clock += step / 1000;
    const { turn, go } = this.leaving || this.menuOpen || this.showing ? { turn: 0, go: 0 } : this.steer();
    this.turning = Phaser.Math.Linear(this.turning, turn, Math.min(1, step / 80));
    this.heading = Phaser.Math.Angle.Wrap(this.heading + (this.turning * TURN_SPEED * step) / 1000);
    const length = (WALK_SPEED * go * step) / 1000;
    const walking = length !== 0 && this.walk(Math.cos(this.heading) * length, Math.sin(this.heading) * length);
    this.dino?.move(walking ? go : 0, step, this.turning);
    this.pov?.update(step, walking);
    this.axe.update(step * (walking ? 2.6 : 1));
    this.moveGates(step);
    this.view.look(this.you, this.heading, step, !!this.dino && !quest.flatDinos);
    for (const foe of this.foes) foe.update(this.leaving || this.showing ? 0 : step, this.you, this.maze, this.foes, this.view);
    this.showItems();
    this.showWild();
    this.showDancer();
    this.showSanta();
    if (!this.leaving) this.checkPlaces();
    // The right paw holds the sausage. When you see the dino from behind, it floats beside it.
    const paw = this.pov?.rightTip;
    if (paw) this.held.setPosition(paw.x - 6, paw.y - 62);
    else this.held.setPosition(1290, 850 + Math.sin(this.clock * 3) * 10);
    const peasReady = quest.peas > 0 && this.foes.some(foe => this.canScare(foe));
    this.hud.refresh(this.energy, this.charge, this.found, peasReady, !!this.sockTarget());
    this.mapClock -= step;
    if (this.mapClock <= 0) {
      this.mapClock = 150;
      this.drawMap();
    }
  }

  private get thing(): string {
    return `thing-${this.level.theme}`;
  }

  private get hasBone(): boolean {
    return this.found >= THINGS;
  }

  // Sandy trails lead from the start to the bone and the boss, with side trails to the wild dinos
  private trails(): Spot[][] {
    const [start] = this.maze.find('P');
    const [bone] = this.maze.find('r');
    const [boss] = this.maze.find('K');
    const ways = [[start, bone], [bone, boss], ...this.maze.find('W').map((dino) => [start, dino])];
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
    this.pad = TouchPad.create(this, () => this.attack());
    this.keys = this.input.keyboard?.createCursorKeys();
    this.input.keyboard?.on('keydown', ({ key, code, repeat }: KeyboardEvent) => {
      if (code === 'KeyP' && !repeat) this.usePeas();
      if (code === 'KeyS' && !repeat) this.throwSock();
      if (key === 'v' || key === 'V') {
        this.changeView('eye');
        this.hud.views.refresh();
      }
      if (/^[1-9]$/.test(key)) this.hud.choose(this.hud.weapons[Number(key) - 1]);
    });
    // One finger walks, a second one can hit
    if (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || this.leaving) return;
      if (this.pad?.press(pointer)) return;
      if (this.pad?.held || this.steering?.pointer.isDown) this.attack(pointer.worldX, pointer.worldY);
      else this.steering = { pointer, since: this.time.now };
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.steering?.pointer !== pointer) return;
      if (this.time.now - this.steering.since < TAP_MS) this.attack(pointer.worldX, pointer.worldY);
      this.steering = undefined;
    });
  }

  // Both from -1 to 1
  private steer(): { turn: number; go: number } {
    const pad = this.pad?.read();
    if (pad) return pad;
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
          if (gate.letter === 'R') this.dropPortrait();
        } else this.sayOnce(gate.letter, gate.letter === 'R' ? t().quest.redGate(t().quest.things[this.index][0], this.found) : t().quest.rock(ROCK_BREAKER_DAMAGE));
      }
      if (gate.moving) this.maze.setOpenness(gate.x, gate.y, Math.min(1, this.maze.openness(gate.x, gate.y) + step / 700));
    }
  }

  // It falls off when the gate opens
  private dropPortrait(): void {
    const picture = this.portrait?.picture;
    this.portrait = undefined;
    if (picture) this.tweens.add({ targets: picture, y: '+=260', angle: 35, alpha: 0, duration: 450, ease: 'Quad.In', onComplete: () => picture.destroy() });
  }

  // ---- Things in the jungle

  private showItems(): void {
    for (const item of this.items) {
      if (item.gone && item.backAt > 0 && this.clock > item.backAt) Object.assign(item, { gone: false, backAt: 0 });
      if (item.gone) item.picture.setVisible(false);
      else this.view.place(item.picture, item, item.letter === 'E' ? 3 : 2, item.letter === 'S' ? 0 : 0.03 + Math.abs(Math.sin(this.clock * 2.5 + item.x)) * 0.07);
    }
  }

  // Draw above the player so the cross stays visible in every camera mode.
  private makeDigSight(): Phaser.GameObjects.Container {
    const ring = this.add.graphics();
    for (const [width, color] of [[15, COLORS.ink], [7, COLORS.mustard]]) {
      ring.lineStyle(width, color).strokeCircle(0, 0, 65);
      for (const side of [-1, 1]) {
        ring.lineBetween(side * 50, 0, side * 83, 0);
        ring.lineBetween(0, side * 50, 0, side * 83);
      }
    }
    const cross = this.add.image(0, 0, 'dig').setScale(0.55);
    return this.add.container(0, 0, [cross, ring]).setDepth(10).setVisible(false);
  }

  private showDigSpots(): void {
    this.digTarget = undefined;
    this.digSight.setVisible(false);
    const ready = !this.showing && !this.leaving && !this.hud.food && this.time.now >= this.readyAt;
    let nearest = DIG_RANGE;
    for (const dig of this.digs) {
      const place = this.view.place(dig.picture, dig, 1.6);
      if (!ready || dig.dug) continue;
      const distance = this.distanceTo(dig);
      if (distance > nearest || !this.maze.sees(this.you, dig)) continue;
      // A cross directly under the feet has already passed below the screen.
      const underfoot = distance < 1 && (!place || place.y > HEIGHT || place.x < LEFT || place.x > RIGHT);
      if (!underfoot && (!place || place.x < LEFT || place.x > RIGHT)) continue;
      const x = underfoot ? WIDTH / 2 : Phaser.Math.Clamp(dig.picture.x, LEFT + (this.pad ? 460 : 105), RIGHT - (this.pad ? 395 : 105));
      this.digSight.setPosition(x, underfoot ? 810 : Math.min(dig.picture.y, 810));
      this.digTarget = dig;
      nearest = distance;
    }
    if (!this.digTarget) return;
    this.digTarget.picture.setVisible(false);
    this.digSight.setVisible(true).setScale(1 + 0.045 * Math.sin(this.clock * 6));
  }

  private showWild(): void {
    this.showDigSpots();
    this.hud.positionBubble(this.dino?.profileDirection === -1, this.digTarget ? this.digSight.x : undefined);
    for (const exit of this.exits) this.view.place(exit.picture, exit, exit.secret ? 2.2 : 3.4);
    if (this.portrait) this.view.place(this.portrait.picture, portraitSpot(this.portrait, this.you), 2.1, 0.42);
    for (const post of this.posts) {
      this.view.place(post.picture, post, 2.5);
      turnBoards(post, this.you);
    }
    for (const { stand, figure, size, chewing, ...spot } of this.wild) {
      this.view.place(stand, spot, 1);
      const near = Phaser.Math.Clamp((FEED_RANGE + 2 - this.distanceTo(spot)) / 3, 0, 1);
      figure.orient(-1.18 + near * 0.95 + Math.sin(this.clock * 1.4) * 0.12);
      figure.turn('jaw', this.clock < chewing ? Math.abs(Math.sin(this.clock * 16)) * figure.jawAngle * 0.7 : 0);
      const breath = 1 + 0.03 * Math.sin(this.clock * 3);
      figure.setScale(size, size * breath).setY(-134 * size * breath);
      figure.turn('tail', Math.sin(this.clock * 3) * 8);
      figure.turn('head', Math.sin(this.clock * 1.7) * 5);
    }
  }

  // The coolest sausage of all only wants to dance
  // Santa gives you something once, and a joke every time
  private showSanta(): void {
    if (!this.santa) return;
    const { picture, met } = this.santa;
    this.view.place(picture, this.santa, 1.5, 0);
    picture.setAngle(Math.sin(this.clock * 2) * 4);
    if (this.leaving || this.distanceTo(this.santa) > 1.8 || !this.maze.sees(this.you, this.santa)) return;
    if (met) {
      this.sayOnce('santa', Phaser.Math.RND.pick(t().quest.santaJokes));
      return;
    }
    this.santa.met = true;
    this.told.set('santa', this.clock + 6);
    this.energy = ENERGY.full;
    this.earn(SANTA_SAUSAGES);
    sounds.win();
    this.hud.say(t().quest.santaGift(SANTA_SAUSAGES));
  }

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
      const paper = this.add.rectangle(Phaser.Math.Between(LEFT + 100, RIGHT - 100), -40, 26, 16, color).setDepth(19);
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

  private sneeze(): void {
    if (this.leaving) return;
    sounds.whoosh();
    this.hud.say(t().quest.sneeze);
    this.cameras.main.shake(310, 0.008);
    const target = this.foes.filter(foe => foe.alive && !foe.isBoss && foe.place && foe.distanceTo(this.you) < 8 &&
      this.maze.sees(this.you, foe)).sort((a, b) => a.distanceTo(this.you) - b.distanceTo(this.you))[0];
    const x = target?.place?.x ?? WIDTH / 2;
    const y = target?.place ? target.place.y - target.place.size * 0.3 : 490;
    for (let i = 0; i < 22; i++) {
      const spark = this.add.circle(this.dino ? this.dino.x + this.dino.profileDirection * 130 : 960, this.dino ? this.dino.y - 65 : 960,
        46 + Math.random() * 45, [0xff5824, 0xff9621, 0xffe256][i % 3], 0.9).setDepth(9.4);
      this.tweens.add({ targets: spark, x: x + Phaser.Math.Between(-85, 85), y: y + Phaser.Math.Between(-90, 45),
        scale: 0.25, alpha: 0, delay: i * 14, duration: 480, onComplete: () => spark.destroy() });
    }
    this.time.delayedCall(310, () => {
      if (target?.alive && !this.leaving && this.maze.sees(this.you, target)) this.hitFoe(target, target.hp, false);
    });
  }

  // Aim by turning the camera. Only a sausage out of hiding can catch the sock.
  private sockTarget(): Foe | undefined {
    if (!quest.socks || this.throwingSock || this.leaving || this.showing) return;
    let best: Foe | undefined;
    let offset = WIDTH / 2;
    for (const foe of this.foes) {
      if (!foe.place || !foe.awake || !foe.canSmell) continue;
      const dx = Math.abs(foe.place.x - WIDTH / 2);
      if (dx >= offset || foe.distanceTo(this.you) > SOCK_RANGE || !this.maze.sees(this.you, foe)) continue;
      best = foe;
      offset = dx;
    }
    return best;
  }

  private throwSock(): void {
    if (!quest.socks || this.throwingSock || this.leaving || this.showing) return;
    const target = this.sockTarget();
    if (!target) {
      this.hud.say(t().quest.sockAim);
      return;
    }
    this.throwingSock = true;
    this.hud.hush();
    sounds.whoosh();
    const { x, y } = this.hud.sockSlot;
    const sock = this.add.image(x, y, 'junk-sock').setDepth(15).setScale(0.68);
    this.tweens.addCounter({
      from: 0, to: 1, duration: 450,
      onUpdate: tween => {
        const f = tween.getValue() ?? 0;
        const aim = target.sockAim;
        const arc = Math.sin(f * Math.PI);
        sock.setPosition(Phaser.Math.Linear(x, aim.x, f), Phaser.Math.Linear(y, aim.y, f) - 260 * arc)
          .setScale(Phaser.Math.Linear(0.68, aim.scale, f) + arc * 0.6).setAngle(f * 695);
      },
      onComplete: () => {
        this.throwingSock = false;
        if (this.leaving || !target.canSmell || !this.maze.sees(this.you, target)) {
          sock.destroy();
          return;
        }
        quest.socks--;
        saveQuest();
        target.wearSock(sock, ENERGY.smell.ms);
      },
    });
  }

  private canScare(foe: Foe): boolean {
    return foe.canSmell && foe.distanceTo(this.you) < ENERGY.smell.range && this.maze.sees(this.you, foe);
  }

  private usePeas(): void {
    if (!quest.peas || this.leaving || this.showing) return;
    const nearby = this.foes.filter(foe => this.canScare(foe));
    if (!nearby.length) {
      this.hud.say(t().quest.nobodySmells);
      return;
    }
    this.hud.hush();
    quest.peas--;
    saveQuest();
    this.energy = Math.min(ENERGY.full, this.energy + ENERGY.food.p);
    for (const foe of nearby) foe.smell(ENERGY.smell.ms);
    this.fart();
  }

  // Everybody near you runs away
  private fart(): void {
    if (this.leaving) return;
    sounds.fart();
    this.cameras.main.shake(420, 0.007);
    const from = this.dino?.visible ? { x: this.dino.x - this.dino.profileDirection * 150, y: this.dino.y - 60 } : { x: WIDTH / 2, y: HEIGHT + 40 };
    for (let i = 0; i < 20; i++) {
      const angle = -Math.PI * (0.06 + 0.88 * Math.random());
      const far = 350 + Math.random() * 750;
      const cloud = this.add.image(from.x, from.y, 'stink').setDepth(9.5).setScale(0.3).setAlpha(0.9);
      this.tweens.add({
        targets: cloud, x: from.x + Math.cos(angle) * far * 1.2, y: from.y + Math.sin(angle) * far * 0.8, scale: 1.3 + Math.random(), angle: Math.random() * 60 - 30, alpha: 0,
        delay: i * 35, duration: 1300 + Math.random() * 700, ease: 'Quad.Out', onComplete: () => cloud.destroy(),
      });
    }
    const word = this.add
      .text(WIDTH / 2, 420, t().quest.fart, { fontFamily: FONT, fontSize: '230px', color: '#6f9a2c', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 26 })
      .setOrigin(0.5).setDepth(9.6).setScale(0.2).setAngle(-7);
    this.tweens.add({ targets: word, scale: 1, duration: 260, ease: 'Back.Out' });
    this.tweens.add({ targets: word, alpha: 0, y: 330, delay: 1000, duration: 400, onComplete: () => word.destroy() });
    this.time.delayedCall(1300, () => {
      if (!this.leaving) this.hud.say(Phaser.Math.RND.pick(t().quest.notMe));
    });
  }

  private checkPlaces(): void {
    for (const item of this.items) {
      if (item.letter === 'S') {
        if (this.distanceTo(item) < 1.6) this.sayOnce('sign', t().quest.signs[this.index]);
        continue;
      }
      if (item.gone) continue;
      const distance = this.distanceTo(item);
      const magnet = quest.flatDinos && (FOOD.includes(item.letter) || 'prT'.includes(item.letter)) ? this.dino : undefined;
      if (distance >= (magnet ? MAGNET_RANGE : PICKUP_RANGE)) continue;
      if (magnet) {
        if (!this.maze.sees(this.you, item)) continue;
        // Allow the usual close pickup even when the item is already underfoot.
        const ahead = (item.x - this.you.x) * Math.cos(this.heading) + (item.y - this.you.y) * Math.sin(this.heading);
        if (distance >= PICKUP_RANGE && ahead <= 0) continue;
      }
      this.take(item, magnet);
    }
    const hungry = this.hungryDino();
    this.hud.hungryNear = hungry !== undefined;
    if (hungry && this.distanceTo(hungry) < 2.6 && !this.hud.food) this.meet(hungry);
    if (this.digTarget) this.sayOnce('dig', t().quest.digHere);
    if (!this.hasEgg && this.posts.some((post) => this.distanceTo(post) < 1.5)) this.sayOnce('post', t().quest.signpost);
    for (const exit of this.exits) {
      const distance = this.distanceTo(exit);
      if (this.hasEgg && distance < 0.8) {
        this.finish(exit.to, exit.portal);
        return;
      }
      if (!this.hasEgg && distance < 1.8 && this.maze.sees(this.you, exit)) this.sayOnce(exit.portal ? 'portal' : 'exit', exit.secret ? t().quest.secretExit : t().quest.eggFirst);
    }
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

  private take(item: Item, magnet?: Dino): void {
    const { letter } = item;
    if (letter === 'h') {
      if (quest.weapon === 'axe') {
        this.sayOnce('pepper', t().quest.needDino);
        return;
      }
      this.hud.say(t().quest.pepper);
      this.time.delayedCall(950, () => this.sneeze());
    } else if (letter === 'p') {
      quest.peas++;
      saveQuest();
      this.hud.storePeas(item.picture);
      this.hud.say(t().quest.peas);
    } else if (letter === 'f' || letter === 'F') {
      // Nobody eats without being hungry
      if (this.energy >= ENERGY.full) return;
      this.energy = Math.min(ENERGY.full, this.energy + ENERGY.food[letter]);
      item.backAt = this.clock + ENERGY.growsAgain;
      this.hud.say(t().quest.yum);
      if (quest.weapon !== 'axe') this.time.delayedCall(1300, () => this.burp());
    } else if (letter === 'r') {
      this.found++;
      this.luckAt = this.clock;
      sounds.win();
      this.hud.foundThing(this.found - 1);
      const hint = this.foes.some((foe) => foe.loot && foe.alive) ? t().quest.hintThief : this.digs.some((dig) => dig.hides === 'thing' && !dig.dug) ? t().quest.hintDig : t().quest.hintLook;
      this.hud.say(`${t().quest.things[this.index][1]}! ${this.found}/${THINGS}\n${this.hasBone ? t().quest.allFound : hint}`);
    } else if (letter === 'T') {
      this.treasures++;
      const heart = addHeart();
      if (heart) this.hud.showHearts();
      this.earn(TREASURE_SAUSAGES);
      this.hud.say(t().quest.treasure(TREASURE_SAUSAGES, heart));
    } else if (letter === 'K') {
      this.scene.start('questEnd');
    } else if (letter === 'E') this.takeEgg();
    const food = FOOD.includes(letter);
    if (magnet && letter !== 'p') magnet.attract(item.picture, food);
    else if (food) sounds.munch();
    item.picture.setVisible(false);
    item.gone = true;
  }

  private meet(dino: WildDino): void {
    if (quest.sausages === 0) this.sayOnce(dino.id, t().quest.wants(dino.id, dino.wants, dino.wants));
    else {
      this.sayOnce(dino.id, t().quest.hungry(dino.id, dino.wants));
      this.hud.pulseFood();
    }
  }

  // The closest wild dino in front of you
  private hungryDino(): WildDino | undefined {
    return this.wild
      .filter((dino) => dino.wants > 0 && this.distanceTo(dino) < FEED_RANGE && this.view.find(dino) && this.maze.sees(this.you, dino))
      .sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
  }

  // All at once
  private feed(aim: number): void {
    const dino = this.hungryDino();
    if (!dino) {
      // Sausages do not help against sausages
      if (this.foes.some((foe) => foe.alive && foe.awake && foe.distanceTo(this.you) < 4)) {
        this.hud.choose(quest.weapon);
        this.attack(aim);
      } else this.hud.say(t().quest.nobodyHungry);
      return;
    }
    if (quest.sausages === 0) {
      this.hud.say(t().quest.wants(dino.id, dino.wants, dino.wants));
      return;
    }
    this.readyAt = this.time.now + 300;
    // One tap is enough, it eats all it needs or all you have
    const handful = Math.min(quest.sausages, dino.wants);
    // Paid at once, so nothing gets lost when you leave
    quest.sausages -= handful;
    dino.wants -= handful;
    quest.fed[dino.id] = DINOS[dino.id].cost - dino.wants;
    const last = dino.wants === 0;
    if (last) {
      quest.dinos.push(dino.id);
      delete quest.fed[dino.id];
    }
    saveQuest();
    sounds.whoosh();
    const { x, y, size } = this.view.find(dino) ?? { x: WIDTH / 2, y: 700, size: 300 };
    const flying = Math.min(handful, 15);
    for (let i = 0; i < flying; i++) {
      const sausage = this.add.image(this.held.x, this.held.y, 'sausage-defeated').setScale(0.7).setDepth(9.2);
      const arrives = i === flying - 1;
      this.tweens.add({
        targets: sausage, delay: i * 60, x, y: y - (size / ZOOM) * 200 * dino.size, scale: (0.5 * size) / ZOOM, angle: 540, duration: 380,
        onComplete: () => {
          sausage.destroy();
          if (!arrives) return;
          sounds.munch();
          dino.chewing = this.clock + 1.2;
          dino.price.setText(`${dino.wants} ×`);
          if (!last) this.hud.say(t().quest.stillHungry(dino.id, dino.wants));
          if (last) this.time.delayedCall(1200, () => this.befriend(dino));
        },
      });
    }
  }

  private befriend(dino: WildDino): void {
    this.luckAt = this.clock;
    this.wild.splice(this.wild.indexOf(dino), 1);
    dino.stand.destroy();
    this.hud.choose(dino.id);
    (this.dino ?? this.pov)?.showHearts(6);
    sounds.win();
    this.hud.say(`${t().newFriend(dino.id)}`);
  }

  // When a hungry dino waits, the gang carries so many sausages that beating two thirds of it is enough
  private countSausages(): void {
    const [dino] = this.wild;
    const gang = this.foes.filter((foe) => !foe.isBoss).length;
    const missing = dino ? dino.wants - quest.sausages : 0;
    this.sausagesEach = Math.max(1, Math.ceil(missing / (gang * 0.67)));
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
    const { food } = this.hud;
    this.held.setVisible(food);
    state.slot = food ? 'sausage' : weapon === 'axe' ? 'axe' : 'dino';
    this.digTarget = undefined;
    this.digSight.setVisible(false);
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
    this.dino = quest.flatDinos
      ? Dino.sideView(this, weapon)
      : Dino.followed(this, weapon);
    this.dino.disableInteractive().setDepth(9);
  }

  private changeView(control: ViewControl): void {
    if (this.showing) return;
    if (quest.weapon === 'axe' || this.leaving) return;
    const message = toggleView(control);
    if (control === 'eye' || !quest.ownEyes) this.takeWeapon();
    this.hud.say(message);
  }

  // Everyone in reach whom you can see. `width` is how far to the side of `aim`, in pixels.
  private inReach(range: number, aim: number, width: number): Foe[] {
    return this.foes
      .filter((foe) => foe.alive && foe.place && foe.distanceTo(this.you) <= range && Math.abs(foe.place.x - aim) <= width && this.maze.sees(this.you, foe))
      .sort((a, b) => Math.abs(a.place!.x - aim) - Math.abs(b.place!.x - aim));
  }

  private attack(aim = WIDTH / 2, aimY?: number): void {
    if (this.leaving || this.menuOpen || this.showing || this.time.now < this.readyAt) return;
    if (this.hud.food) {
      this.feed(aim);
      return;
    }
    const attack: Attack = quest.weapon === 'axe' ? AXE_ATTACK : DINO_ATTACKS[quest.weapon];
    this.readyAt = this.time.now + attack.pauseMs;
    let targets: Foe[];
    if (attack.kind === 'stomp') targets = this.foes.filter((foe) => foe.alive && foe.distanceTo(this.you) <= attack.range && this.maze.sees(this.you, foe));
    else targets = this.inReach(attack.range, aim, attack.kind === 'single' ? 620 : 1000);
    if (attack.kind === 'single') targets = targets.slice(0, 1);

    // A direct tap or the remote's attack button locks in the marked spot at press time.
    const dig = this.digTarget;
    const { x, y } = this.digSight;
    if (dig && (aimY === undefined || !targets.length || Math.hypot(aim - x, aimY - y) <= DIG_TAP_RADIUS)) {
      this.hud.hush();
      sounds.whoosh();
      if (this.dino) this.dino.stompAt(x, y, BITE_MS);
      else if (this.pov) this.pov.hit(x, y, 0.8, BITE_MS);
      else this.axe.swing(x, y, 0.8);
      this.time.delayedCall(BITE_MS, () => {
        if (!this.leaving && !dig.dug) this.dig(dig, { x, y });
      });
      return;
    }

    if (targets.length === 0 && this.hud.hungryNear) {
      this.hud.say(t().quest.doNotHit);
      this.hud.pulseFood();
      return;
    }
    sounds.whoosh();
    const at = targets[0]?.place ?? { x: aim, y: 800, size: ZOOM / 2.5 };
    if (this.pov) {
      if (attack.kind === 'single' || attack.kind === 'arc') this.pov.hit(at.x, at.y - at.size * 0.3, (at.size / ZOOM) * 1.6, BITE_MS);
      else this.pov.slam(BITE_MS);
    } else if (!this.dino) this.axe.swing(at.x, at.y - at.size * 0.3, (at.size / ZOOM) * 1.6);
    else if (attack.kind === 'single' || attack.kind === 'arc') {
      this.dino.jumpAt(this.dino.spotAt(at.x - this.dino.profileDirection * at.size * 0.1, at.y, Phaser.Math.Clamp((at.size / ZOOM) * 2, 0.25, 1.5)), BITE_MS);
    } else this.dino.jumpAt({ x: this.dino.home.x + this.dino.profileDirection * 160, y: this.dino.home.y, scale: this.dino.scaleX }, BITE_MS);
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
    if (this.showing) return;
    this.charge = 0;
    if (quest.weapon !== 'axe') {
      this.showing = true;
      this.hud.hush();
      this.steering = undefined;
      this.pad?.reset();
      playSuperShow({
        scene: this,
        id: quest.weapon,
        pov: this.pov,
        hit: (last) => {
          rumble(130);
          if (last) this.strikeAll();
        },
        done: () => {
          this.showing = false;
        },
      });
      return;
    }
    sounds.roar(AXE_DAMAGE, true);
    this.show('wave', WIDTH / 2, 700);
    this.show('stomp', WIDTH / 2, 700);
    this.strikeAll();
  }

  private strikeAll(): void {
    const targets = this.foes.filter((foe) => foe.alive && foe.distanceTo(this.you) <= SUPER.range && this.maze.sees(this.you, foe));
    this.strike(targets, SUPER.power);
    this.charge = 0;
  }

  private strike(targets: Foe[], power: number): void {
    const damage = damageOf(quest.weapon, AXE_DAMAGE) * power * (this.energy === 0 ? 0.5 : 1);
    if (targets.length === 0) return;
    if (quest.weapon === 'axe') sounds.bong();
    else sounds.bite();
    rumble(130);
    this.loseEnergy(ENERGY.hit[quest.weapon]);
    this.charge = Math.min(SUPER.hits, this.charge + 1);
    for (const foe of targets) this.hitFoe(foe, damage, quest.weapon === 'axe');
  }

  private hitFoe(foe: Foe, damage: number, pan: boolean): void {
    if (foe.place && pan) panHit(this, foe.place.x, foe.place.y - foe.place.size * 0.62, foe.place.size * 0.55);
    if (foe.place) this.floatNumber(foe.place.x, foe.place.y - foe.place.size * 0.75, damage);
    if (!foe.hit(damage, this.you, this.maze)) {
      if (pan && Math.random() < 0.4) foe.fearPan();
      return;
    }
    this.beaten++;
    rumble(350);
    const amount = foe.isBoss ? 10 : this.sausagesEach + (foe.kind === 'b' ? 1 : 0);
    quest.sausages += amount;
    this.hud.flying += amount;
    saveQuest();
    foe.onLeave = () => this.collect(foe, amount);
    if (foe.isBoss) this.bossFalls();
    if (foe.loot) this.dropThing(foe);
  }

  private dropThing({ x, y }: Spot): void {
    const item: Item = { x, y, letter: 'r', picture: this.add.image(0, 0, this.thing).setOrigin(0.5, 0.85), backAt: 0, gone: false };
    this.items.push(item);
    this.known.add(item);
  }

  // The crosses hide a quest item, a sock and a rubber duck.
  private dig(dig: DigSpot, { x, y }: Spot): void {
    dig.dug = true;
    dig.picture.setTexture('dug');
    this.luckAt = this.clock;
    sounds.crack();
    const top = Math.min(y, 880);
    for (let i = 0; i < 14; i++) {
      const crumb = this.add.circle(x, top, Phaser.Math.Between(9, 24), i % 2 ? 0x7d5230 : 0xa8743f).setDepth(9.3);
      this.tweens.add({ targets: crumb, x: x + Phaser.Math.Between(-320, 320), duration: 700 });
      this.tweens.add({ targets: crumb, y: top - Phaser.Math.Between(150, 420), duration: 350, yoyo: true, ease: 'Quad.Out', onComplete: () => crumb.destroy() });
    }
    if (dig.hides === 'thing') {
      this.dropThing(dig);
      this.hud.say(t().quest.dugThing);
      return;
    }
    this.hud.say(t().quest.junk[dig.hides]);
    const junk = this.add.image(x, top, `junk-${dig.hides}`).setDepth(9.4).setScale(0.3);
    this.tweens.add({ targets: junk, y: 470, scale: 1.7, angle: 360, duration: 600, ease: 'Back.Out' });
    if (dig.hides === 'sock') {
      quest.socks++;
      saveQuest();
      const { x, y } = this.hud.sockSlot;
      this.tweens.add({ targets: junk, x, y: y - 10, scale: 0.68, delay: 650, duration: 380, ease: 'Sine.InOut', onComplete: () => junk.destroy() });
    } else {
      this.tweens.add({ targets: junk, alpha: 0, y: 380, delay: 1700, duration: 400, onComplete: () => junk.destroy() });
    }
  }

  private bossFalls(): void {
    playMusic(this.level.theme);
    sounds.win();
    this.hud.say(`${t().quest.bosses[this.level.boss].bye}\n${t().quest.bossBeaten}`);
    for (const item of this.items) if (item.letter === 'E') item.gone = false;
    takePhoto(this.level.theme);
    this.steering = undefined;
    this.scene.pause().launch('album', { victory: true });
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

  // It counts at once, so it is safe even if you leave before you have chosen an exit
  private takeEgg(): void {
    if (this.hasEgg) return;
    const { theme } = this.level;
    quest.done.push(theme);
    quest.next = this.exits[0]?.to ?? Phaser.Math.RND.pick(unfinished()) ?? 'castle';
    saveQuest();
    if (this.exits.length === 0) {
      this.finish();
      return;
    }
    sounds.win();
    (this.dino ?? this.pov)?.showHearts(6);
    this.hud.say(`${t().eggRescued}\n${t().quest.chooseExit}`);
  }

  private finish(to?: Theme, portal = false): void {
    this.leaving = true;
    sounds.win();
    this.hud.say(to ? t().quest.goingTo(this.nameOf(to)) : t().eggRescued);
    (this.dino ?? this.pov)?.showHearts(6);
    if (to) quest.next = to;
    saveQuest();
    const first = this.firstTime;
    this.time.delayedCall(1200, () => {
      if (portal && !first) {
        this.scene.restart({ level: LEVELS.findIndex(l => l.theme === to), portal: true });
        return;
      }
      // Its egg is already in the nest when you play a level again
      const next = first ? 'nest' : this.level.theme === 'castle' ? 'questEnd' : 'questMap';
      this.scene.start(next, {
        portal: portal ? to : undefined,
        finished: this.index,
        first,
        score: [this.beaten, this.foes.length, this.treasures, this.maze.find('T').length],
      });
    });
  }

  // First the dinos you can feed, then the things to find, boss and egg. Without `all` only what you have seen.
  private goal(all = false): Spot | undefined {
    const closest = <T extends Spot>(spots: T[]): T | undefined =>
      spots.filter((spot) => (all || this.known.has(spot)) && this.maze.wayTo(this.you, spot, this.hasBone)).sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
    const dino = closest(this.wild.filter(({ wants }) => wants > 0 && wants <= quest.sausages));
    if (dino) return dino;
    if (!this.hasBone) {
      return closest(this.items.filter((item) => item.letter === 'r' && !item.gone)) ?? closest(this.foes.filter((foe) => foe.loot && foe.alive)) ?? closest(this.digs.filter((dig) => !dig.dug));
    }
    if (this.hasEgg && this.level.theme === 'castle') return this.items.find(item => item.letter === 'K');
    if (this.hasEgg) return [...this.exits].filter(({ secret }) => !secret).sort((a, b) => this.distanceTo(a) - this.distanceTo(b))[0];
    return this.foes.find((foe) => foe.isBoss && foe.alive) ?? this.items.find((item) => item.letter === 'E' && !item.gone);
  }

  private lookAround(): void {
    for (const spot of [...this.exits.filter(exit => exit.portal), ...this.wild, ...this.digs, ...this.items, ...this.foes.filter((foe) => foe.awake)]) {
      if (!this.known.has(spot) && this.distanceTo(spot) < 9 && this.view.find(spot) && this.maze.sees(this.you, spot)) this.known.add(spot);
    }
  }

  private nameOf(land: Theme): string {
    return t().quest.places[LEVELS.findIndex(({ theme }) => theme === land)];
  }

  private drawMap(): void {
    this.lookAround();
    const helps = this.clock - this.luckAt > HINT_AFTER;
    if (helps && !this.hasBone) this.sayOnce('hint', t().quest.arrowHelps);
    const goal = this.goal(helps);
    // The signs point straight at the exits, so each one shows its own direction. The big arrow leads around the groves.
    const turnTo = ({ x, y }: Spot): number => Phaser.Math.Angle.Wrap(Math.atan2(y - this.you.y, x - this.you.x) - this.heading);
    const open = this.hasEgg ? this.exits.filter(({ secret }) => !secret) : [];
    if (open.length > 0) this.hud.showExits(open.map((exit) => ({ name: this.nameOf(exit.to), color: LAND[exit.to], turn: turnTo(exit) })));
    else this.hud.point(goal && this.distanceTo(goal) > 1.2 ? turnTo(this.maze.straightWay(this.you, goal, this.hasBone)?.[1] ?? goal) : undefined);
    this.hud.drawMap(this.maze, this.you, this.heading, [
      ...this.digs.filter((dig) => !dig.dug && this.known.has(dig)).map((dig) => ({ x: dig.x, y: dig.y, color: 0x7d5230 })),
      ...this.items.filter((item) => !item.gone && this.known.has(item)).map((item) => ({ ...item, color: item.letter === 'r' ? COLORS.hp : item.letter === 'S' ? COLORS.bunLine : COLORS.mustard })),
      ...this.exits.filter(exit => exit.portal && this.known.has(exit)).map(({ x, y }) => ({ x, y, color: 0xb645ff, size: 9 })),
      ...open.flatMap(({ x, y, to }) => [{ x, y, color: COLORS.ink, size: 8 }, { x, y, color: LAND[to] }]),
      ...this.wild.filter((dino) => this.known.has(dino)).map((dino) => ({ x: dino.x, y: dino.y, color: COLORS.battleTab })),
      ...this.foes.filter((foe) => foe.alive && foe.awake).map((foe) => ({ x: foe.x, y: foe.y, color: COLORS.sausage })),
    ]);
  }
}
