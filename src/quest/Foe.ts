import * as Phaser from 'phaser';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import type { Boss, Level, Theme } from './level';
import type { Maze, Spot } from './Maze';
import { MOVES } from './moves';
import type { Place, QuestView } from './QuestView';
import { turnWorld } from './turnWorld';

const SPEED = 1.35;
const LAUGH_EVERY_MS = 3200;
// How often a sausage that was hit runs off and trips over its own feet
const SLIP_CHANCE = 0.22;
const VANISH_CHANCE = 0.35;

export type FoeKind = 's' | 'm' | 'b' | 'K';
type Mode = 'hiding' | 'coming' | 'blocking' | 'running' | 'lying' | 'fetching' | 'dancing' | 'fleeing';

// 'act' is the special dance of each place
type Tease = 'tongue' | 'silly' | 'back' | 'act';
const TEASES: Tease[] = ['tongue', 'silly', 'back', 'act', 'act', 'act', 'act'];
const TEASE_MS = 2300;
const ACT_MS = 3800;
// It takes a step back to dance, so its legs can be seen too
const STAGE = 1.65;
// At the height of his ears
const EARS_Y = -305;

const BAR_Y = -430;

const SIZES: Record<FoeKind, number> = { s: 0.85, m: 1, b: 1.25, K: 1.5 };

// A sausage that hides in a bush, jumps out, laughs and stands in your way. It never hurts you.
export class Foe {
  x: number;
  y: number;
  hp: number;
  // Called when it leaves for the inventory
  onLeave?: () => void;
  // Where it is on the screen right now
  place?: Place;
  private readonly stand: Phaser.GameObjects.Container;
  private readonly picture: Phaser.GameObjects.Image;
  private readonly bush: Phaser.GameObjects.Image;
  // The health bar with the HP as a number above it
  private readonly bar: Phaser.GameObjects.Container;
  private readonly barFill: Phaser.GameObjects.Graphics;
  private readonly barLabel: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly lootPicture?: Phaser.GameObjects.Image;
  private readonly treeEyes?: Phaser.GameObjects.Graphics;
  private nextGiggle = 1.5;
  private mode: Mode = 'hiding';
  private modeLeft = 0;
  private shoutLeft = 0;
  private laughing = false;
  private tease?: Tease;
  private teaseLeft = 0;
  private hasTeased = false;
  private shake = 0;
  private jump = 0;
  private clock = Math.random() * 10;
  // Some bosses lose their hat and run after it
  private hat?: Spot & { picture: Phaser.GameObjects.Image };
  // Every boss makes a fool of himself once
  private goofed = false;
  // How long steam still comes out of his ears, and when the next cloud is due
  private steam = 0;
  private nextSteam = 0;
  // A ninja is gone for a moment and comes back somewhere else
  private away = 0;
  // How many are still inside the wooden doll, and how big this one is
  private inside = 3;
  private size = 1;
  // Wears something high on its head
  private readonly tall: boolean;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly kind: FoeKind,
    // Which pictures it uses
    private readonly figure: string,
    spot: Spot,
    readonly maxHp: number,
    private readonly goof: Level['goof'] = 'slip',
    // Picture of the thing it has stolen. It runs away with it until it trips.
    readonly loot?: string,
    private readonly theme?: Theme,
  ) {
    this.x = spot.x;
    this.y = spot.y;
    this.hp = maxHp;
    this.picture = scene.add.image(0, 0, this.look('angry')).setOrigin(0.5, 0.96);
    // The feet stay on the ground when the picture is taller because of a hat
    this.tall = this.picture.width === 310 && this.picture.height > 405;
    if (this.picture.width === 310) this.picture.setOrigin(0.5, 0.5 + 186 / this.picture.height);
    else if (this.picture.height > 480) this.picture.setOrigin(0.5, 0.5 + 221 / this.picture.height);
    this.bush = scene.add.image(0, 0, scene.textures.exists(`hide-${theme}`) ? `hide-${theme}` : 'bush').setOrigin(0.5, 0.9);
    this.barFill = scene.add.graphics();
    this.barLabel = scene.add
      .text(0, -8, '', { fontFamily: FONT, fontSize: '48px', color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10 })
      .setOrigin(0.5, 1);
    this.bar = scene.add.container(0, BAR_Y, [this.barFill, this.barLabel]);
    this.shoutText = scene.add
      .text(0, -510, '', { fontFamily: FONT, fontSize: '64px', color: '#e0488a', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10, align: 'center' })
      .setOrigin(0.5)
      .setLineSpacing(-14);
    this.stand = scene.add.container(0, 0, [this.picture, this.bush, this.bar, this.shoutText]);
    if (kind === 'm' && !loot && (Math.floor(spot.x) + Math.floor(spot.y)) % 2 === 0) {
      this.bush.setTexture('tree-big').setScale(0.75).setOrigin(0.5, 0.96);
      this.treeEyes = scene.add.graphics({ y: -296 });
      for (const x of [-27, 27]) {
        this.treeEyes.fillStyle(COLORS.ink).fillEllipse(x, 0, 52, 65).fillStyle(0xffffff).fillEllipse(x, 0, 41, 54);
        this.treeEyes.fillStyle(COLORS.ink).fillCircle(x + 5, 4, 13);
      }
      this.stand.add(this.treeEyes);
    }
    if (loot) {
      this.lootPicture = scene.add.image(125, -215, loot).setScale(0.8).setVisible(false);
      this.stand.addAt(this.lootPicture, 1);
    }
    // In Australia the small ones stand on their heads
    this.picture.setFlipY(theme === 'australia' && kind === 's');
    // Only the bush with two eyes can be seen at first. Bosses do not hide.
    this.picture.setVisible(this.isBoss);
    this.bar.setVisible(this.isBoss);
    this.bush.setVisible(!this.isBoss);
    this.drawBar();
  }

  get isBoss(): boolean {
    return this.kind === 'K';
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  get awake(): boolean {
    return this.mode !== 'hiding';
  }

  // Lying ones can be walked over
  get inTheWay(): boolean {
    return this.alive && this.awake && this.mode !== 'lying' && this.mode !== 'fleeing' && this.away <= 0;
  }

  distanceTo(spot: Spot): number {
    return Math.hypot(spot.x - this.x, spot.y - this.y);
  }

  update(delta: number, you: Spot, maze: Maze, others: Foe[], view: QuestView): void {
    this.clock += delta / 1000;
    if (this.alive && delta > 0) this.move(delta, you, maze, others);
    this.shoutLeft -= delta;
    this.shake = Math.max(0, this.shake - delta);
    this.teaseLeft -= delta;
    if (this.tease && this.teaseLeft < 0) this.endTease();
    this.picture.setScale(1).setFlipX(false);
    const shouting = this.shoutLeft > 0;
    this.shoutText.setVisible(shouting);
    if (!this.awake) {
      if (this.treeEyes) {
        this.treeEyes.setScale(1, this.clock % 2.4 < 0.17 ? 0.09 : 1);
        if (this.place && this.distanceTo(you) < 8 && maze.sees(this, you)) {
          this.nextGiggle -= delta / 1000;
          if (this.nextGiggle <= 0) {
            this.nextGiggle = 5 + Math.random() * 3;
            this.shout(t().quest.giggle, 950);
            sounds.laugh(false);
          }
        }
      }
      this.bush.setAngle(Math.sin(this.clock * 9) * (Math.sin(this.clock * 0.9) > 0.6 ? 4 : 0));
    } else if (this.alive && this.tease && this.mode === 'blocking') {
      this.showTease(this.tease);
    } else if (this.alive && this.mode === 'fleeing') {
      this.picture.setTexture(this.look('nose')).setX(0).setY(-Math.abs(Math.sin(this.clock * 15)) * 34).setAngle(Math.sin(this.clock * 15) * 9);
    } else if (this.alive && this.mode !== 'lying') {
      const quick = shouting && this.laughing ? 14 : 9;
      this.picture
        .setTexture(this.look(shouting && this.laughing ? 'laugh' : 'angry'))
        .setY(-Math.abs(Math.sin(this.clock * (this.hops ? 5 : quick))) * (this.hops ? 110 : 20) - this.jump)
        .setX(this.shake > 0 ? Math.sin(this.clock * 90) * 16 : 0)
        .setAngle(Math.sin(this.clock * 9) * (this.mode === 'dancing' ? 22 : 5));
    }
    if (this.steam > 0 && this.alive) this.blowSteam(delta);
    this.place = view.place(this.stand, this, SIZES[this.kind] * this.size * 1.75, 0, true);
    if (this.away > 0) this.place = undefined;
    // What it says stays on the screen, also when it stands very close
    const size = this.stand.scaleY;
    // On the left it also stays below the energy and the things to find
    const left = this.stand.x - Math.min(780, this.shoutText.width * size) / 2;
    // Two lines are a bit smaller, so the face stays free
    const scale = Math.min(this.shoutText.height > 120 ? 0.72 : 1, 780 / (this.shoutText.width * size));
    // A second line grows upwards
    const more = Math.max(0, this.shoutText.height * scale - 90) / 2;
    const highest = ((left < 880 ? 345 : 100) - this.stand.y) / size + more;
    this.shoutText.setY(Math.max(-550 - more, highest)).setScale(scale);
    // The HP too: below the upper edge and below what it says
    const barScale = Phaser.Math.Clamp(1, 0.4 / size, 1.15 / size);
    const top = this.shoutText.visible ? this.shoutText.y + (this.shoutText.height / 2 - 4) * scale : (60 - this.stand.y) / size;
    let barY = Math.max(BAR_Y, top + 66 * barScale);
    // The sign on the doctor's cap stays free, then the HP moves down to the belly
    if (this.tall && (barY > BAR_Y + 20 || this.tease === 'act')) barY = -115;
    this.bar.setScale(barScale).setY(barY).setVisible(this.alive && this.away <= 0 && (this.awake || this.isBoss));
    if (this.hat) view.place(this.hat.picture, this.hat, 2.4);
  }

  // Returns true when this hit defeated it
  hit(damage: number, from: Spot, maze: Maze): boolean {
    if (!this.alive) return false;
    // Your blow went through the smoke
    if (this.away > 0) return false;
    if (!this.awake) this.jumpOut();
    this.hp = Math.max(0, this.hp - damage);
    this.shake = 200;
    // That was the end of the fun
    if (this.tease) this.shoutLeft = 0;
    this.tease = undefined;
    this.drawBar();
    const distance = Math.max(0.1, this.distanceTo(from));
    const push = this.isBoss ? 0.05 : 0.28;
    const [dx, dy] = [(this.x - from.x) / distance, (this.y - from.y) / distance];
    maze.walk(this, dx * push, dy * push, 0.25);
    if (this.alive) {
      if (this.goof === 'smaller' && this.isBoss) {
        if (Math.ceil((this.hp / this.maxHp) * 3) < this.inside) this.openUp();
      } else if (this.isBoss && !this.goofed && this.hp <= this.maxHp / 2) this.makeFool(dx, dy, maze);
      else if (this.isNinja && this.mode !== 'lying' && Math.random() < VANISH_CHANCE) this.vanish();
      else if (!this.isBoss && this.mode !== 'lying' && Math.random() < SLIP_CHANCE) {
        this.mode = 'running';
        this.modeLeft = 650;
      }
      return false;
    }
    this.scene.tweens.killTweensOf(this.picture);
    this.lootPicture?.setVisible(false);
    this.hat?.picture.destroy();
    this.hat = undefined;
    this.picture.setTexture(this.look('defeated')).setX(0);
    this.bar.setVisible(false);
    this.giveUp();
    return true;
  }

  // Nobody stays lying there: dizzy with stars around the head it gives up and flies into the inventory
  private giveUp(): void {
    this.shout(Phaser.Math.RND.pick(this.isDoctor ? t().quest.doctorWords.givesUp : t().quest.givesUp), 1500);
    const stars = Array.from({ length: 5 }, () => this.scene.add.image(0, 0, 'star'));
    this.stand.add(stars);
    const spin = { turn: 0 };
    this.scene.tweens.add({
      targets: spin, turn: 9, duration: 1000,
      onUpdate: () => {
        this.picture.setAngle(Math.sin(spin.turn * 2) * 12).setY(0);
        stars.forEach((star, i) => star.setPosition(Math.cos(spin.turn + i * 1.257) * 120, -390 + Math.sin(spin.turn + i * 1.257) * 32));
      },
      onComplete: () => {
        this.picture.setVisible(false);
        this.onLeave?.();
        stars.forEach((star, i) => {
          const angle = i * 1.257;
          this.scene.tweens.add({ targets: star, x: Math.cos(angle) * 230, y: -240 + Math.sin(angle) * 200, angle: 300, alpha: 0, delay: 250, duration: 550, onComplete: () => star.destroy() });
        });
      },
    });
  }

  // Bosses keep their own words
  fearPan(): void {
    if (!this.isBoss && this.mode !== 'lying') this.shout(Phaser.Math.RND.pick(t().quest.panFear), 1300);
  }

  get canSmell(): boolean {
    return this.alive && this.away <= 0 && !this.hat && this.mode !== 'lying' && this.mode !== 'dancing'
      && this.mode !== 'fleeing' && (this.awake || !this.isBoss);
  }

  get sockAim() {
    return { x: this.stand.x, y: this.stand.y + (this.picture.y - 245) * this.stand.scaleY, scale: this.stand.scaleY };
  }

  wearSock(sock: Phaser.GameObjects.Image, ms: number): void {
    this.smell(ms, Phaser.Math.RND.pick(t().quest.sockHit));
    this.stand.addAt(sock, 1);
    sock.setPosition(0, -245).setScale(1).setAngle(-25);
    this.scene.tweens.add({ targets: sock, angle: 18, y: -280, duration: 180, yoyo: true, repeat: 3 });
    this.scene.tweens.add({ targets: sock, y: -60, alpha: 0, delay: 1500, duration: 350, onComplete: () => sock.destroy() });
  }

  smell(ms: number, words?: string): void {
    if (!this.awake) this.jumpOut();
    this.tease = undefined;
    this.mode = 'fleeing';
    this.modeLeft = ms * (0.8 + Math.random() * 0.4);
    this.shout(words ?? (this.isBoss ? t().quest.peg : Phaser.Math.RND.pick(t().quest.stinks)), 2300);
  }

  private jumpOut(): void {
    this.mode = 'coming';
    this.modeLeft = LAUGH_EVERY_MS;
    if (this.isBoss) {
      this.laugh();
      return;
    }
    this.picture.setVisible(true);
    this.bar.setVisible(true);
    this.scene.tweens.add({ targets: this, jump: { from: 0, to: 240 }, duration: 230, yoyo: true, ease: 'Sine.Out' });
    this.treeEyes?.setVisible(false);
    // The bush is torn apart
    this.scene.tweens.add({ targets: this.bush, scaleX: 1.7, scaleY: 0.4, alpha: 0, duration: 380, onComplete: () => this.bush.setVisible(false) });
    sounds.boo();
    if (!this.lootPicture) {
      this.shout(this.treeEyes ? t().quest.tree : this.words?.boo ?? t().quest.boo, 1100);
      return;
    }
    this.lootPicture.setVisible(true);
    this.shout(t().quest.thief, 1500);
    this.mode = 'running';
    this.modeLeft = 1500;
  }

  private laugh(): void {
    this.shout(t().laugh, 1100, true);
    sounds.laugh(this.isBoss);
  }

  private startTease(others: Foe[]): void {
    const tease = Phaser.Math.RND.pick(TEASES.filter((one) => one !== 'act' || this.canAct));
    this.join(tease);
    this.shout(this.isBoss ? t().quest.bosses[this.figure as Boss].tease : Phaser.Math.RND.pick(this.wordsFor(tease)), tease === 'act' ? 2600 : TEASE_MS);
    sounds.tease(this.isBoss);
    if (this.goof === 'steam' && this.isBoss) this.steam = 1500;
    // Friends dance along
    for (const other of others) if (other !== this && other.alive && other.mode === 'blocking') other.join(tease);
  }

  private join(tease: Tease): void {
    this.hasTeased = true;
    this.tease = tease === 'act' && !this.canAct ? 'silly' : tease;
    this.teaseLeft = tease === 'act' ? ACT_MS : TEASE_MS;
    this.modeLeft = this.teaseLeft + LAUGH_EVERY_MS * Math.random();
  }

  private get canAct(): boolean {
    return this.scene.textures.exists(`${this.figure}-act0`);
  }

  private wordsFor(tease: Tease): string[] {
    const { doctorWords, teases, acts } = t().quest;
    if (tease === 'act') return this.isDoctor ? doctorWords.act : acts[this.theme ?? 'jungle'];
    return (this.isDoctor ? doctorWords : { teases }).teases[tease];
  }

  // Too much karate is bad for the back
  private endTease(): void {
    const tired = this.tease === 'act' && this.isNinja && this.mode === 'blocking' && Math.random() < 0.5;
    this.tease = undefined;
    if (!tired) return;
    this.slip();
    this.shout(Phaser.Math.RND.pick(t().quest.karateFails), 1700);
  }

  private showAct(): void {
    const { frame, flip, x, y, angle, wide } = MOVES[this.theme ?? 'jungle'].motion((ACT_MS - this.teaseLeft) / 1000);
    this.picture.setTexture(`${this.figure}-act${frame}`).setFlipX(flip).setX(x).setY(y).setAngle(angle).setScale(wide, 1);
  }

  private showTease(tease: Tease): void {
    if (tease === 'act') {
      this.showAct();
      return;
    }
    const beat = this.clock * 8;
    this.picture.setTexture(this.look(tease));
    if (tease === 'back') this.picture.setX(Math.sin(beat * 2.2) * 34).setAngle(Math.sin(beat * 2.2) * 9).setY(0);
    else if (tease === 'silly') this.picture.setX(Math.sin(beat / 2) * 70).setAngle(Math.sin(beat) * 20).setY(-Math.abs(Math.sin(beat)) * 60);
    else this.picture.setX(0).setAngle(Math.sin(beat / 2) * 14).setY(-Math.abs(Math.sin(beat)) * 26);
  }

  private shout(text: string, duration: number, laughing = false): void {
    this.shoutText.setWordWrapWidth(null).setText(text);
    // Long jokes get two lines of about the same length
    const { width } = this.shoutText;
    if (width > 1250) this.shoutText.setWordWrapWidth(width * 0.58);
    this.shoutLeft = duration;
    this.laughing = laughing;
  }

  private move(delta: number, you: Spot, maze: Maze, others: Foe[]): void {
    if (this.away > 0) {
      this.away -= delta;
      if (this.away <= 0) this.comeBack(you, maze);
      return;
    }
    const distance = this.distanceTo(you);
    if (this.mode === 'hiding') {
      if (distance < (this.isBoss ? 6 : 3.4) && maze.sees(this, you)) this.jumpOut();
      return;
    }
    const step = (SPEED * delta) / 1000;
    const toYou = Math.atan2(you.y - this.y, you.x - this.x);
    const stop = this.isBoss ? 1.4 : 1.05;
    this.modeLeft -= delta;
    if (this.tease === 'act' && this.mode === 'blocking') {
      if (distance < STAGE) maze.walk(this, -Math.cos(toYou) * step, -Math.sin(toYou) * step, 0.25);
    } else if (this.mode === 'coming' || this.mode === 'blocking') {
      if (distance > stop + (this.mode === 'blocking' ? 0.25 : 0)) {
        this.mode = 'coming';
        const angle = toYou + Math.sin(this.clock * 1.7) * 0.4;
        maze.walk(this, Math.cos(angle) * step, Math.sin(angle) * step, 0.25);
      } else if (this.mode !== 'blocking') {
        this.mode = 'blocking';
        // Bosses introduce themselves first
        if (!this.hasTeased) this.modeLeft = Math.min(this.modeLeft, this.isBoss ? 2600 : 500);
      }
      if (this.modeLeft < 0 && distance < 4) {
        this.modeLeft = LAUGH_EVERY_MS * (0.8 + Math.random() * 0.6);
        const chance = Math.random();
        if (this.isNinja && this.hasTeased && chance < 0.25) {
          this.vanish();
          return;
        }
        if (this.mode === 'blocking' && (!this.hasTeased || chance < 0.55)) this.startTease(others);
        // Now and then it has something to say instead
        else if (!this.isBoss && chance < 0.8) {
          const joke = Phaser.Math.RND.pick(this.words?.shouts ?? t().quest.shouts);
          // Long jokes stay long enough to read
          this.shout(joke, Math.max(1900, joke.length * 65));
        }
        else this.laugh();
      }
    } else if (this.mode === 'dancing') {
      if (this.modeLeft < 0) {
        this.mode = 'coming';
        this.modeLeft = LAUGH_EVERY_MS;
      }
    } else if (this.mode === 'fleeing') {
      // Bosses are too proud to run, they only step back
      const quick = this.isBoss ? 0.4 : 2.3;
      const angle = toYou + Math.PI + Math.sin(this.clock * 3) * 0.5;
      maze.walk(this, Math.cos(angle) * step * quick, Math.sin(angle) * step * quick, 0.25);
      if (this.modeLeft < 0) {
        this.mode = 'coming';
        this.modeLeft = LAUGH_EVERY_MS;
        this.shout(t().quest.freshAir, 1500);
      }
    } else if (this.mode === 'running') {
      maze.walk(this, -Math.cos(toYou) * step * 2.2, -Math.sin(toYou) * step * 2.2, 0.25);
      if (this.modeLeft < 0) this.slip();
    } else if (this.mode === 'lying') {
      if (this.modeLeft < 0) this.standUp();
      return;
    } else if (this.hat) {
      const { x, y } = this.hat;
      const angle = Math.atan2(y - this.y, x - this.x);
      const moved = maze.walk(this, Math.cos(angle) * step * 1.5, Math.sin(angle) * step * 1.5, 0.25);
      if (this.distanceTo(this.hat) < 0.3 || !moved || this.modeLeft < 0) {
        this.hat.picture.destroy();
        this.hat = undefined;
        this.mode = 'coming';
        this.modeLeft = LAUGH_EVERY_MS;
        this.shout(t().quest.hatBack, 1200);
      }
    }
    // Nobody stands inside somebody else
    for (const other of others) {
      if (other === this || !other.alive || !other.awake) continue;
      const gap = this.distanceTo(other);
      if (gap < 0.65 && gap > 0) maze.walk(this, ((this.x - other.x) / gap) * step, ((this.y - other.y) / gap) * step, 0.25);
    }
  }

  private slip(): void {
    this.mode = 'lying';
    this.modeLeft = 1700;
    this.picture.setTexture(this.look('defeated')).setX(0);
    this.scene.tweens.add({ targets: this.picture, angle: { from: 0, to: 450 }, y: { from: -160, to: -50 }, duration: 420, ease: 'Quad.In' });
    this.shout(t().quest.slip, 1300);
    sounds.slip();
  }

  private standUp(): void {
    this.scene.tweens.killTweensOf(this.picture);
    this.picture.setAngle(0);
    this.mode = 'coming';
    this.modeLeft = LAUGH_EVERY_MS;
  }

  private makeFool(dx: number, dy: number, maze: Maze): void {
    this.goofed = true;
    if (this.goof === 'slip') {
      this.slip();
      this.modeLeft = 2600;
      return;
    }
    if (this.goof === 'dance') {
      this.mode = 'dancing';
      this.modeLeft = 3500;
      this.shout(t().quest.mustDance, 3000);
      sounds.win();
      return;
    }
    if (this.goof === 'steam') {
      this.mode = 'dancing';
      this.modeLeft = 4000;
      this.steam = 3800;
      this.shout(t().quest.tooHot, 3200);
      sounds.kettle();
      return;
    }
    if (this.goof === 'upside') {
      this.mode = 'dancing';
      this.modeLeft = 4300;
      this.shout(t().quest.upsideDown, 4000);
      turnWorld(this.scene, 3000);
      sounds.whoosh();
      return;
    }
    const spot = { x: this.x, y: this.y };
    for (let i = 0; i < 12; i++) maze.walk(spot, dx * 0.2, dy * 0.2, 0.3);
    this.hat = { ...spot, picture: this.scene.add.image(0, 0, `${this.figure}-hat`).setOrigin(0.5, 0.9) };
    this.mode = 'fetching';
    this.modeLeft = 3500;
    const { wigLost, pastaLost, clipLost, hairLost, hatLost } = t().quest;
    this.shout({ sumo: wigLost, mama: pastaLost, liver: clipLost, bigdog: hairLost }[this.figure] ?? hatLost, 1600);
    sounds.slip();
  }

  // The ones in white coats say who they are: in Russia "doctor's sausage" is a real kind of sausage
  private get isDoctor(): boolean {
    return this.theme === 'russia' && 'mb'.includes(this.kind) && !this.loot;
  }

  // Every place has its own jokes
  private get words(): { boo: string; shouts: string[] } | undefined {
    if (this.isDoctor) return t().quest.doctorWords;
    return (t().quest.words as Partial<Record<Theme, { boo: string; shouts: string[] }>>)[this.theme ?? 'jungle'];
  }

  // Kangaroos
  private get hops(): boolean {
    return this.theme === 'australia' && (this.isBoss || this.kind === 'b');
  }

  private get isNinja(): boolean {
    return this.theme === 'japan' && !this.isBoss && !this.loot;
  }

  // A cloud of smoke, and nobody is there any more
  private vanish(): void {
    this.away = 1000;
    this.tease = undefined;
    this.puff();
    this.shout(t().quest.ninjaGone, 700);
    sounds.whoosh();
    this.picture.setVisible(false);
  }

  private comeBack(you: Spot, maze: Maze): void {
    const now = Math.atan2(this.y - you.y, this.x - you.x);
    for (let i = 0; i < 14; i++) {
      const angle = now + (0.5 + Math.random() * 1.1) * (Math.random() < 0.5 ? -1 : 1);
      const spot = { x: you.x + Math.cos(angle) * 2, y: you.y + Math.sin(angle) * 2 };
      if (!maze.isFree(spot.x, spot.y, 0.3) || !maze.sees(you, spot)) continue;
      Object.assign(this, spot);
      break;
    }
    this.puff();
    this.picture.setVisible(true);
    this.mode = 'coming';
    this.modeLeft = LAUGH_EVERY_MS;
    this.shout(Phaser.Math.RND.pick(t().quest.ninjaBack), 1300);
    sounds.boo();
  }

  private puff(): void {
    for (let i = 0; i < 9; i++) {
      const angle = i * 0.7;
      const cloud = this.scene.add.image(0, -190, 'puff').setScale(0.7);
      this.stand.add(cloud);
      this.scene.tweens.add({ targets: cloud, x: Math.cos(angle) * 150, y: -190 + Math.sin(angle) * 170, scale: 2, alpha: 0, duration: 650, ease: 'Quad.Out', onComplete: () => cloud.destroy() });
    }
  }

  // Like a kettle: clouds shoot out on both sides of the head
  private blowSteam(delta: number): void {
    this.steam -= delta;
    this.nextSteam -= delta;
    if (this.nextSteam > 0) return;
    this.nextSteam = 110;
    for (const side of [-1, 1]) {
      // The ears move along when he sways
      const sway = this.picture.rotation;
      const x = this.picture.x - Math.sin(sway) * EARS_Y + side * Math.cos(sway) * 84;
      const y = this.picture.y + Math.cos(sway) * EARS_Y + side * Math.sin(sway) * 84;
      const cloud = this.scene.add.image(x, y, 'puff').setScale(0.35);
      this.stand.add(cloud);
      this.scene.tweens.add({ targets: cloud, x: x + side * (150 + Math.random() * 70), y: y - 50 - Math.random() * 110, scale: 1.5, alpha: 0, duration: 700, ease: 'Quad.Out', onComplete: () => cloud.destroy() });
    }
  }

  // The wooden doll opens and a smaller one comes out
  private openUp(): void {
    this.inside = Math.ceil((this.hp / this.maxHp) * 3);
    this.size *= 0.7;
    this.puff();
    this.jump = 0;
    this.scene.tweens.add({ targets: this, jump: { from: 0, to: 200 }, duration: 260, yoyo: true, ease: 'Sine.Out' });
    this.shout(t().quest.dollOpens[this.inside === 2 ? 0 : 1], 2200);
    sounds.crack();
  }

  private look(mood: 'nose' | 'angry' | 'laugh' | 'defeated' | Exclude<Tease, 'act'>): string {
    return `${this.figure}${this.mode === 'fetching' && this.hat ? '-bald' : ''}-${mood}`;
  }

  private drawBar(): void {
    this.barFill.clear().fillStyle(0xffffff).fillRect(-90, 0, 180, 30);
    this.barFill.fillStyle(COLORS.hp).fillRect(-90, 0, (180 * this.hp) / this.maxHp, 30);
    this.barFill.lineStyle(6, COLORS.ink).strokeRect(-90, 0, 180, 30);
    this.barLabel.setText(`${Math.ceil(this.hp)}/${this.maxHp} HP`);
  }
}
