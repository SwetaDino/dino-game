import * as Phaser from 'phaser';
import { curve, drawSausageBody, marker, taper, type G, type Point } from '../draw';
import type { DinoPov } from '../quest/DinoPov';
import { sounds } from '../sound';
import type { DinoId } from '../state';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { DINOS } from '../config';
import { dinoIcon } from './Dino';
import { bake } from './islandArt';

export interface ShowContext {
  scene: Phaser.Scene;
  id: DinoId;
  pov?: DinoPov;
  // Called for every blow, the last one with true
  hit: (last: boolean) => void;
  done: () => void;
}

const [MIDDLE_X, MIDDLE_Y] = [WIDTH / 2, HEIGHT / 2];
const { Between, FloatBetween } = Phaser.Math;

// The super power fills the whole screen, seen through the eyes of the dino. The game waits meanwhile.
class SuperShow {
  // Everything of the show, below the buttons
  private readonly stage: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;

  constructor(private readonly context: ShowContext) {
    this.scene = context.scene;
    this.stage = this.scene.add.container(0, 0).setDepth(9.6);
    prepareScared(this.scene);
    context.pov?.raise(true);
    this.banner();
    this.after(850, () => {
      const { kind } = DINOS[context.id].ability;
      if (kind === 'flight') this.dive();
      else if (kind === 'combo') this.lightning();
      else if (kind === 'slash') this.sickle();
      else if (kind === 'wave') this.bigWave();
      else if (kind === 'roar') this.roar();
      else if (context.id === 'giganotosaurus') this.fromSpace();
      else this.tantrum();
    });
  }

  // ---- Tools

  private after(ms: number, what: () => void): void {
    this.scene.time.delayedCall(ms, what);
  }

  private paint(depthFirst = false): G {
    const g = this.scene.add.graphics();
    if (depthFirst) this.stage.addAt(g, 0);
    else this.stage.add(g);
    return g;
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): void {
    this.scene.tweens.add(config);
  }

  private sausage(x: number, y: number, scale: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, 'sausage-scared').setScale(scale);
    this.stage.add(image);
    return image;
  }

  private word(text: string, x: number, y: number, size: number, color = '#ffffff'): Phaser.GameObjects.Text {
    const word = this.scene.add
      .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold', stroke: '#2b2b2b', strokeThickness: size / 6 })
      .setOrigin(0.5);
    this.stage.add(word);
    return word;
  }

  // Only a single bright one for each show, quick flicker is not good for the eyes
  private flash(color = 0xffffff, duration = 260, strength = 1): void {
    const g = this.scene.add.graphics().setDepth(9.9).setAlpha(strength);
    g.fillStyle(color).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    this.tween({ targets: g, alpha: 0, duration, onComplete: () => g.destroy() });
  }

  private shake(duration: number, strength: number): void {
    this.scene.cameras.main.shake(duration, strength);
  }

  // Lines that rush past from the middle to the edges
  private speedLines(color: number, duration: number): void {
    const g = this.paint();
    const draw = (): void => {
      g.clear().fillStyle(color, 0.75);
      for (let i = 0; i < 34; i++) {
        const angle = FloatBetween(0, Math.PI * 2);
        const [near, far, half] = [Between(430, 800), 1300, FloatBetween(0.006, 0.018)];
        g.fillTriangle(
          MIDDLE_X + Math.cos(angle) * near, MIDDLE_Y + Math.sin(angle) * near,
          MIDDLE_X + Math.cos(angle - half) * far, MIDDLE_Y + Math.sin(angle - half) * far,
          MIDDLE_X + Math.cos(angle + half) * far, MIDDLE_Y + Math.sin(angle + half) * far,
        );
      }
    };
    draw();
    const timer = this.scene.time.addEvent({ delay: 55, loop: true, callback: draw });
    this.after(duration, () => {
      timer.remove();
      g.destroy();
    });
  }

  // They whirl through the air and out of the picture
  private fling(amount: number, fromY = 760): void {
    for (let i = 0; i < amount; i++) {
      const side = (i - (amount - 1) / 2) / Math.max(1, (amount - 1) / 2);
      const sausage = this.scene.add.image(MIDDLE_X + side * 420, fromY, 'sausage-scared').setScale(0.7).setDepth(9.7);
      this.tween({ targets: sausage, x: MIDDLE_X + side * 1100 + Between(-80, 80), angle: side * 900 + 360, duration: 1000 });
      this.tween({ targets: sausage, y: -350, duration: 1000, ease: 'Quad.Out', onComplete: () => sausage.destroy() });
    }
  }

  private crumbs(x: number, y: number, amount: number, colors: number[]): void {
    for (let i = 0; i < amount; i++) {
      const crumb = this.scene.add.circle(x, y, Between(10, 34), colors[i % colors.length]).setDepth(9.7);
      this.tween({ targets: crumb, x: x + Between(-900, 900), duration: 850 });
      this.tween({ targets: crumb, y: y - Between(150, 700), duration: 425, yoyo: true, ease: 'Quad.Out', onComplete: () => crumb.destroy() });
    }
  }

  // The world comes back
  private end(fade = 220): void {
    this.context.pov?.raise(false);
    this.tween({
      targets: this.stage, alpha: 0, duration: fade,
      onComplete: () => {
        this.scene.tweens.killTweensOf(this.stage.list);
        this.stage.destroy();
        this.context.done();
      },
    });
  }

  // ---- The dino introduces itself

  private banner(): void {
    const { id } = this.context;
    const shade = this.scene.add.graphics().setDepth(9.65).setAlpha(0);
    shade.fillStyle(COLORS.ink, 0.5).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    const stripe = this.scene.add.graphics();
    const slanted = (half: number): Phaser.Math.Vector2[] => [[-1500, -half + 87], [1500, -half - 87], [1500, half - 87], [-1500, half + 87]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    stripe.fillStyle(COLORS.ink).fillPoints(slanted(212), true).fillStyle(COLORS.mustard).fillPoints(slanted(196), true).fillStyle(0xfff3b0).fillPoints(slanted(150), true);
    const name = this.scene.add
      .text(300, 0, `${t().dinos[id].ability}!`, { fontFamily: FONT, fontSize: '118px', color: '#e8413c', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 22 })
      .setOrigin(0.5)
      .setAngle(-3.4);
    name.setScale(Math.min(1, 1050 / name.width));
    const dino = dinoIcon(this.scene, id).setPosition(-590, 10);
    dino.setScale(dino.scaleX * 2.6);
    const banner = this.scene.add.container(LEFT - WIDTH * 0.8, MIDDLE_Y - 60, [stripe, dino, name]).setDepth(9.8);
    sounds.roar(DINOS[id].damage, true);
    this.tween({ targets: shade, alpha: 1, duration: 150, yoyo: true, hold: 550, onComplete: () => shade.destroy() });
    this.scene.tweens.chain({
      targets: banner,
      tweens: [
        { x: MIDDLE_X - 40, duration: 200, ease: 'Quad.Out' },
        { x: MIDDLE_X + 40, duration: 480 },
        { x: RIGHT + WIDTH * 0.9, duration: 200, ease: 'Quad.In', onComplete: () => banner.destroy() },
      ],
    });
  }

  // ---- Microraptor: high up above the island, then straight down

  private dive(): void {
    const { stage, scene } = this;
    const sea = this.paint();
    sea.fillStyle(0x7cc7ee).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    const land = scene.add.container(MIDDLE_X, MIDDLE_Y);
    stage.add(land);
    const g = scene.add.graphics();
    const blob = (r: number): Phaser.Math.Vector2[] =>
      Array.from({ length: 60 }, (_, i) => {
        const angle = (i / 60) * Math.PI * 2;
        const wave = r * (1 + 0.09 * Math.sin(angle * 3 + 1) + 0.05 * Math.sin(angle * 7));
        return new Phaser.Math.Vector2(Math.cos(angle) * wave * 1.35, Math.sin(angle) * wave);
      });
    g.fillStyle(0xffffff, 0.5).fillPoints(blob(560), true).fillStyle(0xf6e6b8).fillPoints(blob(520), true).fillStyle(0xb7dc9d).fillPoints(blob(470), true);
    marker(g, curve([-560, 120], [-200, -160], [0, 20], 30), 46, 0xf6e6b8);
    marker(g, curve([0, 20], [240, 190], [520, -120], 30), 46, 0xf6e6b8);
    const random = new Phaser.Math.RandomDataGenerator(['island']);
    for (let i = 0; i < 70; i++) {
      const angle = random.realInRange(0, 6.28);
      const r = random.realInRange(150, 430);
      const [x, y] = [Math.cos(angle) * r * 1.3, Math.sin(angle) * r];
      g.fillStyle(COLORS.grass).fillCircle(x, y, 30).fillStyle(COLORS.leafDark).fillCircle(x, y, 25).fillStyle(COLORS.leaf).fillCircle(x - 8, y - 9, 9);
    }
    land.add(g);
    for (const [x, y] of [[0, 0], [-75, 38], [72, 30], [-30, -58], [48, -48]]) land.add(scene.add.image(x, y, 'sausage-scared').setScale(0.13).setAngle(Between(-14, 14)));
    // Up and up, the island gets small
    stage.setAlpha(0);
    this.tween({ targets: stage, alpha: 1, duration: 160 });
    land.setScale(3.4);
    sounds.whoosh();
    this.tween({ targets: land, scale: 0.62, angle: -14, duration: 850, ease: 'Cubic.Out' });
    for (let i = 0; i < 9; i++) {
      const cloud = this.paint().setPosition(Between(LEFT, RIGHT), MIDDLE_Y).setScale(0.3).setAlpha(0);
      cloud.fillStyle(0xffffff, 0.92);
      for (const [x, y, r] of [[-90, 0, 60], [-20, -30, 80], [65, -8, 66], [130, 8, 42]]) cloud.fillCircle(x, y, r);
      const angle = (i / 9) * Math.PI * 2;
      cloud.setPosition(MIDDLE_X + Math.cos(angle) * 1050, MIDDLE_Y + Math.sin(angle) * 700).setScale(2.4);
      this.tween({ targets: cloud, x: MIDDLE_X + Math.cos(angle) * 620, y: MIDDLE_Y + Math.sin(angle) * 400, scale: 0.9, alpha: 0.95, duration: 850, ease: 'Cubic.Out' });
      this.tween({ targets: cloud, x: MIDDLE_X + Math.cos(angle) * 1900, y: MIDDLE_Y + Math.sin(angle) * 1300, scale: 4, delay: 1150, duration: 500, ease: 'Quad.In' });
    }
    this.context.pov?.flap(3);
    // And down
    this.after(1150, () => {
      sounds.whoosh();
      this.speedLines(0xffffff, 850);
      this.context.pov?.sweepBack(850);
      this.tween({ targets: land, scale: 9, angle: 26, duration: 850, ease: 'Cubic.In' });
      const scream = this.word(t().quest.superWords.dive, MIDDLE_X, 330, 130).setScale(0);
      this.tween({ targets: scream, scale: 1.3, delay: 250, duration: 600, ease: 'Quad.In' });
    });
    this.after(2000, () => {
      this.flash();
      this.shake(420, 0.03);
      sounds.crack();
      stage.setAlpha(0);
      this.crumbs(MIDDLE_X, 860, 26, [COLORS.grass, COLORS.leaf, 0xf6e6b8]);
      for (let i = 0; i < 14; i++) {
        const feather = scene.add.ellipse(Between(LEFT + 200, RIGHT - 200), Between(-250, 100), 70, 20, i % 2 ? COLORS.microraptorFill : 0xffffff).setStrokeStyle(5, COLORS.microraptor).setDepth(9.7);
        this.tween({ targets: feather, y: HEIGHT + 80, angle: Between(-500, 500), duration: Between(1300, 2200), onComplete: () => feather.destroy() });
        this.tween({ targets: feather, x: feather.x + 120, duration: 420, yoyo: true, repeat: 2, ease: 'Sine.InOut' });
      }
      this.fling(5);
      this.context.hit(true);
      this.end(450);
    });
  }

  // ---- Velociraptor: five bites as fast as lightning

  private lightning(): void {
    const sky = this.paint();
    sky.fillStyle(0x1f1d4a, 0.94).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    for (let i = 0; i < 12; i++) sky.fillStyle(0x3b3775).fillEllipse(i * 180, 40 + (i % 3) * 40, 380, 230);
    const victim = this.sausage(MIDDLE_X, 560, 1.7);
    this.tween({ targets: victim, x: MIDDLE_X + 9, duration: 35, yoyo: true, repeat: -1 });
    const words = Phaser.Utils.Array.Shuffle([...t().quest.pawHits]);
    const places = [[430, 330], [1480, 400], [520, 700], [1420, 720], [960, 300]];
    const bites = DINOS[this.context.id].ability.hits;
    for (let i = 0; i < bites; i++) {
      this.after(250 + i * 270, () => {
        const last = i === bites - 1;
        const side = i % 2 ? -1 : 1;
        const bolt = this.paint();
        const from: Point = [MIDDLE_X + side * Between(500, 850), -40];
        const line: Point[] = [from];
        for (let k = 1; k < 6; k++) line.push([Phaser.Math.Linear(from[0], victim.x, k / 6) + (k % 2 ? 1 : -1) * Between(50, 120), Phaser.Math.Linear(-40, 560, k / 6)]);
        line.push([victim.x, 560]);
        for (const [width, color] of [[70, 0xffe27a], [38, COLORS.mustard], [16, 0xffffff]]) marker(bolt, line, width, color);
        this.tween({ targets: bolt, alpha: 0, delay: 90, duration: 170 });
        if (last) this.flash(0xfff3b0, 260, 0.6);
        this.shake(140, 0.018);
        sounds.bite();
        this.context.pov?.hit(victim.x + side * 60, 560, 1.2, 20);
        const word = this.word(words[i % words.length], places[i][0], places[i][1], 120, '#f7c81e').setAngle(side * 12).setScale(0);
        this.tween({ targets: word, scale: 1, duration: 110, ease: 'Back.Out' });
        victim.setAngle(side * 24);
        this.tween({ targets: victim, angle: 0, y: { from: 500, to: 560 }, duration: 160 });
        this.context.hit(last);
        if (!last) return;
        this.after(260, () => {
          this.scene.tweens.killTweensOf(victim);
          this.tween({ targets: victim, y: -500, x: MIDDLE_X + 500, angle: 1080, scale: 0.3, duration: 480, ease: 'Quad.In', onComplete: () => this.end() });
        });
      });
    }
  }

  // ---- Deinonychus: time stands still, one gleam, and the whole picture is cut in two

  private sickle(): void {
    const { stage } = this;
    // The cut goes from the lower left to the upper right
    const halves = [[LEFT - 80, -80, RIGHT + 80, -80, RIGHT + 80, 180, LEFT - 80, 900], [LEFT - 80, 900, RIGHT + 80, 180, RIGHT + 80, HEIGHT + 80, LEFT - 80, HEIGHT + 80]].map((p, i) => {
      const half = this.paint();
      half.fillStyle(0x16265c).fillPoints([0, 2, 4, 6].map((k) => new Phaser.Math.Vector2(p[k], p[k + 1])), true);
      if (i === 0) half.fillStyle(0xfff3d6).fillCircle(420, 300, 190).fillStyle(0xe9dcb4).fillCircle(360, 250, 34).fillCircle(480, 350, 48);
      return half;
    });
    const victim = this.sausage(MIDDLE_X + 40, 640, 1.35);
    this.tween({ targets: victim, x: MIDDLE_X + 47, duration: 40, yoyo: true, repeat: -1 });
    const drops = this.paint();
    for (const [x, y] of [[-170, -170], [170, -210], [205, -110]]) {
      drops.fillStyle(0xffffff).fillCircle(MIDDLE_X + 40 + x, 640 + y, 20).fillStyle(0x4fb3e8).fillCircle(MIDDLE_X + 40 + x, 640 + y, 13);
    }
    this.tween({ targets: drops, y: 60, alpha: { from: 1, to: 0 }, duration: 550, repeat: 1 });
    stage.setAlpha(0);
    this.tween({ targets: stage, alpha: 1, duration: 180 });
    // The famous claw, as big as a tree
    const claw = this.paint().setPosition(RIGHT + 500, 1050).setAngle(35);
    const line = curve([120, 420], [130, -60], [-330, -330], 26);
    taper(claw, line, 270, 26, COLORS.ink);
    taper(claw, line, 232, 6, 0xe8ecf4);
    taper(claw, curve([84, 330], [80, -60], [-250, -270], 22), 60, 4, 0xffffff);
    this.tween({ targets: claw, x: WIDTH - 330, y: 700, angle: 0, delay: 150, duration: 550, ease: 'Back.Out' });
    this.after(850, () => {
      const gleam = this.paint().setPosition(WIDTH - 640, 375).setScale(0);
      for (const [a, b] of [[190, 26], [26, 190]]) gleam.fillStyle(0xffffff).fillPoints([[-a, 0], [0, -b], [a, 0], [0, b]].map(([x, y]) => new Phaser.Math.Vector2(x, y)), true);
      this.tween({ targets: gleam, scale: 1, angle: 90, duration: 190, yoyo: true });
      sounds.collect();
    });
    this.after(1330, () => {
      sounds.whoosh();
      this.tween({ targets: claw, x: LEFT - 700, y: 1150, angle: -70, duration: 200, ease: 'Quad.In' });
    });
    this.after(1470, () => {
      this.flash(0xffffff, 320);
      this.shake(260, 0.024);
      sounds.chop();
      const cut = this.paint();
      for (const shift of [-150, 0, 150]) {
        taper(cut, curve([RIGHT + 100, 170 + shift], [MIDDLE_X, 430 + shift], [LEFT - 100, 910 + shift], 26), 14, 62, 0x8fd0ff);
        taper(cut, curve([RIGHT + 100, 170 + shift], [MIDDLE_X, 430 + shift], [LEFT - 100, 910 + shift], 26), 4, 32, 0xffffff);
      }
      this.tween({ targets: cut, alpha: 0, delay: 260, duration: 260 });
      this.after(380, () => {
        this.scene.tweens.killTweensOf(victim);
        this.tween({ targets: victim, x: RIGHT + 300, y: -300, angle: 1100, duration: 600, ease: 'Quad.In' });
        this.tween({ targets: halves[0], x: LEFT - 650, y: -900, duration: 560, ease: 'Quad.In' });
        this.tween({ targets: halves[1], x: 650, y: 1000, duration: 560, ease: 'Quad.In' });
        this.context.hit(true);
      });
      this.after(980, () => this.end());
    });
  }

  // ---- Baby Giganotosaurus: a proper tantrum

  private tantrum(): void {
    const red = this.paint();
    red.fillStyle(COLORS.hp, 0.28).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    this.tween({ targets: red, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
    const cracks = this.paint();
    const crowd = [-560, -190, 190, 560].map((x) => this.sausage(MIDDLE_X + x, 1330, 0.8));
    const words = t().quest.superWords.tantrum;
    // Steam comes out of both ears
    const steam = this.scene.time.addEvent({
      delay: 60, loop: true,
      callback: () => {
        for (const side of [-1, 1]) {
          const puff = this.scene.add.circle(side < 0 ? LEFT - 20 : RIGHT + 20, 520, 26, 0xffffff, 0.85);
          this.stage.add(puff);
          this.tween({ targets: puff, x: puff.x - side * Between(220, 420), y: 520 - Between(60, 330), scale: 3.4, alpha: 0, duration: 620, onComplete: () => puff.destroy() });
        }
      },
    });
    words.forEach((text, i) => {
      const last = i === words.length - 1;
      const side = i % 2 ? 1 : -1;
      const x = last ? MIDDLE_X : MIDDLE_X + side * 430;
      const foot = this.paint().setPosition(x, -900);
      drawFoot(foot);
      this.tween({
        targets: foot, y: 720, delay: 130 + i * 480, duration: 170, ease: 'Quad.In',
        onComplete: () => {
          this.shake(300, last ? 0.035 : 0.022);
          sounds.crack();
          for (let k = 0; k < 7; k++) {
            const angle = -0.15 - (k / 6) * 2.84;
            const reach = Between(320, 620);
            const line: Point[] = [[x, 900]];
            for (let s = 1; s <= 4; s++) line.push([x + (Math.cos(angle) * reach * s) / 4 + Between(-26, 26), 900 + (Math.abs(Math.sin(angle)) * 190 * s) / 4 * (k % 2 ? 1 : -0.35) + Between(-14, 14)]);
            taper(cracks, line, 26, 5, 0x5d3b22);
          }
          this.crumbs(x, 900, 12, [0xa8743f, 0x7d5230, COLORS.leafDark]);
          // Everybody hops into the air
          for (const sausage of crowd) {
            this.tween({ targets: sausage, y: Between(330, 560) - (last ? 150 : 0), angle: Between(-60, 60), duration: 210, yoyo: true, ease: 'Quad.Out' });
          }
          const word = this.word(text, x + (last ? 0 : side * 60), 300, last ? 210 : 170, '#f7c81e').setScale(0).setAngle(side * 8);
          this.tween({ targets: word, scale: 1, duration: 130, ease: 'Back.Out' });
          this.tween({ targets: word, alpha: 0, delay: 380, duration: 160 });
          this.context.hit(last);
          this.tween({ targets: foot, y: -900, delay: 170, duration: 200 });
          if (!last) return;
          this.after(520, () => {
            steam.remove();
            this.fling(4);
            this.end(300);
          });
        },
      });
    });
  }

  // ---- Spinosaurus: suddenly everything is under water

  private bigWave(): void {
    const water = this.paint();
    const level = { y: HEIGHT + 160, clock: 0 };
    const draw = (): void => {
      level.clock += 0.09;
      const crest = (lift: number, phase: number): Phaser.Math.Vector2[] => [
        ...Array.from({ length: 41 }, (_, i) => new Phaser.Math.Vector2(LEFT - 60 + (i * (FULL_WIDTH + 120)) / 40, level.y - lift + Math.sin(i * 0.42 + level.clock * phase) * 46)),
        new Phaser.Math.Vector2(RIGHT + 60, HEIGHT + 80), new Phaser.Math.Vector2(LEFT - 60, HEIGHT + 80),
      ];
      water.clear().fillStyle(0xffffff).fillPoints(crest(66, 2), true).fillStyle(0x9adcf7).fillPoints(crest(34, 2), true).fillStyle(0x4fb3e8, 0.96).fillPoints(crest(0, 2.6), true);
      water.fillStyle(0x3a97d0, 0.5);
      for (let i = 0; i < 7; i++) water.fillEllipse(((i * 330 + level.clock * 90) % (FULL_WIDTH + 380)) + LEFT - 180, level.y + 330 + (i % 3) * 230, 420, 46);
    };
    const timer = this.scene.time.addEvent({ delay: 16, loop: true, callback: draw });
    draw();
    sounds.whoosh();
    this.tween({ targets: level, y: -170, duration: 720, ease: 'Sine.In' });
    this.shake(650, 0.008);
    this.after(620, () => {
      this.context.hit(true);
      sounds.whoosh();
      // Some have a swimming ring with them, just in case
      for (let i = 0; i < 5; i++) {
        const y = 300 + ((i * 230) % 640);
        const swimmer = this.scene.add.container(LEFT - 250 - i * 270, y, [this.scene.add.image(0, 0, 'sausage-scared')]).setScale(0.62 + (i % 3) * 0.12);
        if (i % 2 === 0) {
          const ring = this.scene.add.graphics();
          for (const [width, color] of [[58, COLORS.ink], [44, 0xffffff]]) marker(ring, curve([-92, 40], [0, 96], [92, 40]), width, color);
          for (const [x, ry] of [[-66, 52], [0, 68], [66, 52]]) marker(ring, [[x - 9, ry], [x + 9, ry]], 38, COLORS.hp);
          swimmer.add(ring);
        }
        this.stage.add(swimmer);
        this.tween({ targets: swimmer, x: RIGHT + 400, angle: i % 2 ? 720 : -380, duration: 1500 + i * 60, ease: 'Sine.InOut' });
        this.tween({ targets: swimmer, y: y - 90, duration: 330, yoyo: true, repeat: 2, ease: 'Sine.InOut' });
      }
      for (const [y, color, delay] of [[250, 0xf08a3c, 100], [820, COLORS.mustard, 300], [560, 0xf59ac0, 520]]) {
        const fish = this.paint().setPosition(RIGHT + 200, y);
        fish.fillStyle(COLORS.ink).fillEllipse(0, 0, 176, 108).fillTriangle(60, 0, 142, -62, 142, 62).fillStyle(color).fillEllipse(0, 0, 156, 88).fillTriangle(72, 0, 130, -42, 130, 42);
        fish.fillStyle(0xffffff).fillCircle(-42, -12, 17).fillStyle(COLORS.ink).fillCircle(-47, -12, 9);
        marker(fish, curve([-72, 14], [-56, 28], [-40, 18]), 6, COLORS.ink);
        this.tween({ targets: fish, x: LEFT - 300, delay, duration: 1250 });
      }
      for (let i = 0; i < 40; i++) {
        const bubble = this.scene.add.circle(Between(LEFT, RIGHT), HEIGHT + 60, Between(10, 42), 0xffffff, 0.28).setStrokeStyle(5, 0xffffff, 0.9);
        this.stage.add(bubble);
        this.tween({ targets: bubble, y: -90, x: bubble.x + Between(-90, 90), delay: Between(0, 800), duration: Between(600, 1100) });
      }
      const word = this.word(t().quest.superWords.wave, MIDDLE_X, 540, 170).setAlpha(0);
      this.tween({ targets: word, alpha: 1, scale: { from: 0.6, to: 1.1 }, angle: { from: -5, to: 5 }, delay: 350, duration: 500, yoyo: true });
    });
    // The plug is pulled
    this.after(2150, () => {
      this.tween({ targets: level, y: HEIGHT + 200, duration: 560, ease: 'Sine.In' });
      this.after(570, () => {
        timer.remove();
        for (let i = 0; i < 16; i++) {
          const drop = this.scene.add.ellipse(Between(LEFT + 60, RIGHT - 60), Between(60, 700), 26, 40, 0x9adcf7, 0.85).setStrokeStyle(4, 0x4fb3e8).setDepth(9.7);
          this.tween({ targets: drop, y: drop.y + 420, alpha: 0, scaleY: 1.8, duration: Between(700, 1300), ease: 'Quad.In', onComplete: () => drop.destroy() });
        }
        this.end();
      });
    });
  }

  // ---- Giganotosaurus: jumps so high that it sees the earth from above

  private fromSpace(): void {
    const { stage } = this;
    const space = this.paint();
    space.fillStyle(0x14143a).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    for (let i = 0; i < 130; i++) space.fillStyle(i % 5 ? 0xffffff : COLORS.mustard).fillCircle(Between(LEFT, RIGHT), Between(0, HEIGHT), Between(2, 6));
    space.fillStyle(0xe9e3d6).fillCircle(330, 440, 120).fillStyle(0xc9c1b2).fillCircle(290, 400, 24).fillCircle(370, 470, 34).fillCircle(300, 500, 15);
    const earth = this.paint().setPosition(MIDDLE_X, 640).setScale(7);
    earth.fillStyle(0xbfe6f5, 0.5).fillCircle(0, 0, 232).fillStyle(0x4fb3e8).fillCircle(0, 0, 210);
    earth.fillStyle(0x8bc97a).fillEllipse(-70, -70, 180, 120).fillEllipse(-20, 10, 120, 90).fillEllipse(95, 60, 130, 170).fillEllipse(-90, 110, 110, 60).fillEllipse(90, -110, 110, 50);
    earth.fillStyle(0xffffff, 0.85).fillEllipse(0, -190, 130, 34).fillEllipse(-60, -10, 130, 22).fillEllipse(70, 10, 100, 20);
    stage.setAlpha(0);
    this.tween({ targets: stage, alpha: 1, duration: 200 });
    sounds.whoosh();
    this.tween({ targets: earth, scale: 0.8, angle: 30, duration: 800, ease: 'Cubic.Out' });
    // One sausage is up here already
    const pilot = this.scene.add.container(WIDTH - 560, 620, [this.scene.add.image(0, 0, 'sausage-scared').setScale(0.62)]).setAngle(-20);
    const helmet = this.scene.add.graphics();
    helmet.fillStyle(0xcfeaf6, 0.38).fillCircle(0, -34, 88).lineStyle(10, 0xffffff).strokeCircle(0, -34, 88);
    pilot.add(helmet);
    stage.add(pilot);
    this.tween({ targets: pilot, y: 570, angle: 14, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.after(500, () => {
      const hello = this.word(t().quest.superWords.space, WIDTH - 560, 440, 84).setScale(0);
      this.tween({ targets: hello, scale: 1, duration: 200, ease: 'Back.Out' });
      this.tween({ targets: hello, alpha: 0, delay: 800, duration: 200 });
    });
    this.after(1300, () => {
      sounds.whoosh();
      this.speedLines(0xffb347, 780);
      this.shake(780, 0.008);
      this.tween({ targets: earth, scale: 15, angle: 70, y: MIDDLE_Y, duration: 780, ease: 'Expo.In' });
      this.tween({ targets: pilot, x: RIGHT + 500, y: -300, duration: 420, ease: 'Quad.In' });
      // Glowing hot at the edges
      const glow = this.paint().setAlpha(0);
      for (let i = 0; i < 20; i++) {
        glow.fillStyle(i % 2 ? 0xf08a3c : COLORS.mustard, 0.8);
        for (const y of [-10, HEIGHT + 10]) glow.fillEllipse(i * 105, y, 190, 190 + (i % 3) * 70);
      }
      this.tween({ targets: glow, alpha: 1, duration: 600 });
    });
    this.after(2080, () => {
      this.flash(0xfff3b0, 420);
      this.shake(900, 0.04);
      sounds.crack();
      stage.removeAll(true);
      const cracks = this.paint();
      for (let i = 0; i < 13; i++) {
        const angle = (i / 13) * Math.PI * 2 + 0.2;
        const line: Point[] = [[MIDDLE_X, 860]];
        for (let s = 1; s <= 6; s++) line.push([MIDDLE_X + Math.cos(angle) * s * 210 + Between(-34, 34), 860 + Math.sin(angle) * s * 75 + Between(-16, 16)]);
        taper(cracks, line, 44, 8, 0x5d3b22);
      }
      for (let i = 0; i < 3; i++) {
        const ring = this.paint().setPosition(MIDDLE_X, 860).setScale(0.1);
        ring.lineStyle(34, COLORS.bunLine).strokeEllipse(0, 0, 1000, 300).lineStyle(15, 0xf3e3b6).strokeEllipse(0, 0, 1000, 300);
        this.tween({ targets: ring, scale: 2.6, alpha: 0, delay: i * 130, duration: 620 });
      }
      const boom = this.word(t().quest.superWords.quake, MIDDLE_X, 400, 230, '#e8413c').setScale(0);
      this.tween({ targets: boom, scale: 1, duration: 170, ease: 'Back.Out' });
      this.crumbs(MIDDLE_X, 880, 40, [0xa8743f, 0x7d5230, 0x8d8577, COLORS.leafDark]);
      this.fling(6);
      this.context.hit(true);
      this.after(700, () => this.end(300));
    });
  }

  // ---- T-Rex: so loud that everybody is blown away

  private roar(): void {
    const red = this.paint();
    red.fillStyle(0x7a1f14, 0.45).fillRect(LEFT - 60, -60, FULL_WIDTH + 120, HEIGHT + 120);
    red.setAlpha(0);
    this.tween({ targets: red, alpha: 1, duration: 250, yoyo: true, hold: 1500 });
    const crowd = [-620, -310, 0, 310, 620].map((x, i) => this.sausage(MIDDLE_X + x, 690 + (i % 2) * 60, 0.95));
    for (const sausage of crowd) {
      const { x } = sausage;
      this.tween({ targets: sausage, x: x + 12, duration: 40, yoyo: true, repeat: 22 });
    }
    this.shake(1900, 0.014);
    for (let i = 0; i < 13; i++) {
      const ring = this.paint().setPosition(MIDDLE_X, 1000).setScale(0.05);
      ring.lineStyle(46, i % 2 ? COLORS.mustard : 0xffffff, 0.8).strokeCircle(0, 0, 420);
      this.tween({ targets: ring, scale: 3.6, alpha: 0, delay: 150 + i * 125, duration: 800 });
    }
    // Every letter is bigger than the one before
    const letters = [...t().quest.superWords.roar];
    letters.forEach((letter, i) => {
      const share = i / (letters.length - 1);
      const sign = this.word(letter, 270 + share * (WIDTH - 540), 400 + Math.sin(share * Math.PI) * -110, 210 + Math.sin(share * Math.PI) * 40, '#e8413c').setScale(0);
      this.tween({ targets: sign, scale: 1, delay: 180 + i * 85, duration: 150, ease: 'Back.Out' });
      this.tween({ targets: sign, angle: { from: -9, to: 9 }, duration: 60, yoyo: true, repeat: 16 });
      this.tween({ targets: sign, scale: 2.6, alpha: 0, delay: 1650, duration: 330 });
    });
    this.after(650, () => sounds.roar(DINOS[this.context.id].damage, true));
    this.context.pov?.slam(420);
    for (let i = 0; i < 36; i++) {
      const leaf = this.scene.add.ellipse(Between(LEFT - 100, RIGHT + 100), Between(700, 1150), 44, 20, i % 3 ? COLORS.grass : COLORS.mustard).setScale(2);
      this.stage.add(leaf);
      this.tween({ targets: leaf, x: MIDDLE_X + Between(-160, 160), y: 440, scale: 0.15, angle: 900, delay: 500 + Between(0, 900), duration: 650, ease: 'Quad.Out', onComplete: () => leaf.setVisible(false) });
    }
    // Off they fly, far away to the horizon
    this.after(1050, () => {
      crowd.forEach((sausage, i) => {
        this.scene.tweens.killTweensOf(sausage);
        this.tween({ targets: sausage, x: MIDDLE_X + (i - 2) * 120, scale: 0.03, angle: 1440 * (i % 2 ? 1 : -1), duration: 800, ease: 'Quad.Out' });
        this.tween({ targets: sausage, y: 170 + (i % 2) * 90, duration: 800, ease: 'Sine.Out' });
      });
      this.context.hit(true);
    });
    this.after(2050, () => this.end());
  }
}

// The foot of the baby, seen from the front
function drawFoot(g: G): void {
  const [line, fill] = [COLORS.giganotosaurus, COLORS.giganotosaurusFill];
  for (const [grow, color] of [[0, line], [-13, fill]]) {
    marker(g, [[0, -1200], [0, 60]], 300 + grow * 2, color);
    for (const x of [-150, 0, 150]) marker(g, [[x * 0.5, 40], [x, 150]], 150 + grow * 2, color);
  }
  for (const x of [-150, 0, 150]) {
    g.fillStyle(COLORS.ink).fillTriangle(x - 46, 172, x + 46, 172, x, 262).fillStyle(0xffffff).fillTriangle(x - 28, 182, x + 28, 182, x, 238);
  }
}

// Big round eyes and an open mouth
function prepareScared(scene: Phaser.Scene): void {
  bake(scene, 'sausage-scared', 310, 405, 1, (g) => {
    drawSausageBody(g);
    const c = COLORS.sausage;
    marker(g, [[-46, -72], [-18, -80]], 8, c);
    marker(g, [[42, -72], [14, -80]], 8, c);
    for (const x of [-25, 21]) g.fillStyle(c).fillCircle(x, -44, 23).fillStyle(0xffffff).fillCircle(x, -44, 17).fillStyle(c).fillCircle(x, -42, 6);
    g.fillStyle(c).fillEllipse(-2, 12, 42, 52).fillStyle(COLORS.hp).fillEllipse(-2, 22, 24, 22);
  });
}

export function playSuperShow(context: ShowContext): void {
  new SuperShow(context);
}
