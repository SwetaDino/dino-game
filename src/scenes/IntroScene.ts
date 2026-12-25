import * as Phaser from 'phaser';
import { drawCrown, drawEgg, drawHeart, drawSausageBody, drawSausageFace, drawStraw, marker } from '../draw';
import { DinoFigure } from '../objects/dinoRigs';
import { sounds } from '../sound';
import { save, state } from '../state';
import { COLORS, FONT, HEIGHT, WIDTH } from '../theme';

const GROUND_Y = 760;

// The story in four pictures, tap to turn the page
export class IntroScene extends Phaser.Scene {
  private page = 0;

  constructor() {
    super('intro');
  }

  create(): void {
    this.page = 0;
    this.showPage();
    this.input.on('pointerdown', () => {
      this.page++;
      if (this.page < 4) {
        this.showPage();
        return;
      }
      state.introSeen = true;
      save();
      this.scene.start('island');
    });
  }

  private showPage(): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    [() => this.nestAtNight(), () => this.kingSteals(), () => this.eggRollsAway(), () => this.newDay()][this.page]();
  }

  private nestAtNight(): void {
    this.background(true);
    this.nest(960, 4);
    this.caption('Es ist Nacht auf der Dino-Insel. Im Nest schlafen vier Dino-Eier.');
  }

  private kingSteals(): void {
    this.background(true);
    this.nest(1150, 4);
    const king = this.king(-200);
    this.tweens.add({ targets: king, x: 700, duration: 1300, ease: 'Sine.Out', onComplete: () => sounds.laugh(true) });
    this.tweens.add({ targets: king, angle: { from: -4, to: 4 }, duration: 160, yoyo: true, repeat: -1 });
    this.caption('Da schleicht der böse Wurstkönig heran. Er klaut die Eier!');
  }

  private eggRollsAway(): void {
    this.background(true);
    this.nest(420, 0);
    const king = this.king(900);
    const loot = [-62, 0, 62].map((x, i) => this.egg(x, i === 1 ? 62 : 40, 0.8));
    // He hugs the stolen eggs
    king.add(loot);
    this.tweens.add({ targets: king, x: 1500, duration: 2200, ease: 'Sine.In' });
    this.tweens.add({ targets: king, angle: { from: -5, to: 5 }, duration: 120, yoyo: true, repeat: -1 });
    const egg = this.egg(900, GROUND_Y - 60, 1.1);
    this.tweens.add({ targets: egg, x: 620, angle: -720, duration: 1900, ease: 'Sine.Out' });
    this.caption('Er rennt zu seinen Schlössern. Aber ein Ei rollt heimlich davon!');
  }

  private newDay(): void {
    this.background(false);
    const egg = this.egg(700, GROUND_Y - 65, 1.2);
    this.tweens.add({ targets: egg, y: egg.y - 90, duration: 280, yoyo: true, repeat: -1, ease: 'Sine.Out' });
    const friend = new DinoFigure(this, 'microraptor').setPosition(1180, GROUND_Y - 145);
    this.add.existing(friend);
    const heart = this.add.graphics({ x: 940, y: 430 });
    drawHeart(heart);
    this.tweens.add({ targets: heart, scale: { from: 1.4, to: 2 }, duration: 450, yoyo: true, repeat: -1 });
    this.caption('Das bist du! Finde Dino-Freunde und hol die Eier zurück!', 'Los geht’s!');
  }

  private background(night: boolean): void {
    const g = this.add.graphics();
    g.fillStyle(night ? 0x27305c : 0xcfeaf6).fillRect(0, 0, WIDTH, HEIGHT);
    if (night) {
      g.fillStyle(0xfff3c4).fillCircle(1600, 190, 95);
      g.fillStyle(0x27305c).fillCircle(1560, 165, 82);
      g.fillStyle(0xffffff);
      for (let i = 0; i < 34; i++) g.fillCircle((i * 397) % WIDTH, (i * 173) % 520, 3 + (i % 3) * 1.5);
    } else {
      g.fillStyle(COLORS.mustard).fillCircle(1620, 180, 95);
    }
    g.fillStyle(night ? 0x3c5a55 : COLORS.leaf);
    for (let x = 0; x <= WIDTH; x += 170) g.fillCircle(x, GROUND_Y, 110 + ((x / 170) % 3) * 30);
    g.fillStyle(night ? 0x4d7466 : COLORS.grassFill).fillRect(0, GROUND_Y - 20, WIDTH, HEIGHT);
    marker(g, [[0, GROUND_Y - 20], [WIDTH, GROUND_Y - 20]], 8, night ? 0x36564b : COLORS.grass);
  }

  private nest(x: number, eggs: number): void {
    for (let i = 0; i < eggs; i++) this.egg(x + (i - (eggs - 1) / 2) * 98, GROUND_Y - 75, 1.1);
    drawStraw(this.add.graphics({ x, y: GROUND_Y - 40 }).setScale(2.9, 1.7));
  }

  private egg(x: number, y: number, scale: number): Phaser.GameObjects.Graphics {
    const egg = this.add.graphics({ x, y }).setScale(scale);
    drawEgg(egg);
    return egg;
  }

  private king(x: number): Phaser.GameObjects.Container {
    const cape = this.add.graphics();
    cape.fillStyle(COLORS.hp).fillTriangle(0, -110, -150, 160, 130, 160);
    const body = this.add.graphics();
    drawSausageBody(body);
    const face = this.add.graphics();
    drawSausageFace(face, 'laugh');
    const crown = this.add.graphics();
    drawCrown(crown);
    return this.add.container(x, GROUND_Y - 270, [cape, body, face, crown]).setScale(1.45);
  }

  private caption(text: string, button = 'Tippen zum Weiterlesen'): void {
    const box = this.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(160, 840, 1600, 200, 36);
    box.lineStyle(7, COLORS.ink).strokeRoundedRect(160, 840, 1600, 200, 36);
    this.add
      .text(WIDTH / 2, 915, text, { fontFamily: FONT, fontSize: '46px', color: '#2b2b2b', align: 'center', wordWrap: { width: 1520 } })
      .setOrigin(0.5);
    const next = this.add.text(WIDTH / 2, 1002, `${button}  ▶`, { fontFamily: FONT, fontSize: '34px', color: '#2f9e3f', fontStyle: 'bold' }).setOrigin(0.5);
    this.tweens.add({ targets: next, alpha: { from: 1, to: 0.4 }, duration: 700, yoyo: true, repeat: -1 });
  }
}
