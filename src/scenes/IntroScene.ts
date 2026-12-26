import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { drawPan, drawCrown, drawEgg, drawHeart, drawSausageBody, drawSausageFace, drawStraw, marker } from '../draw';
import { playMusic } from '../music';
import { usingWii } from '../inputMode';
import { fightDemo, tameDemo, walkDemo, type Demo } from '../objects/controlDemos';
import { Dino } from '../objects/Dino';
import { eggsHome, quest } from '../quest/progress';
import { ALL_OPEN, secretStep, swipeDirection, switchAllOpen } from '../secret';
import { isSoundUnlocked, sounds } from '../sound';
import { resetProgress, save, state } from '../state';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { addMuteButton } from '../ui/muteButton';
import { drawWiiRemote } from '../objects/wiiRemotePicture';
import { getLanguage, setLanguage, t } from '../texts';

const GROUND_Y = 760;

type Page = () => void;

// Title picture, the story and how to play
export class IntroScene extends WideScene {
  // No pages: the title is shown
  private pages: Page[] = [];
  private page = 0;
  private demo?: Demo;
  // Shows the rest of the text at once, while it is still being written
  private finishText?: () => void;
  // The button a remote control starts at
  private mainButton?: Phaser.GameObjects.Container;
  private startButton?: Phaser.GameObjects.Container;
  // What you held before the demo changed it
  private slot = state.slot;

  constructor() {
    super('intro');
  }

  create(): void {
    this.slot = state.slot;
    this.pages = [];
    playMusic('intro');
    if (isSoundUnlocked()) this.showTitle();
    else this.waitForFirstTap();
    this.input.on('pointerdown', (_pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (this.pages.length === 0 || over.length > 0) return;
      if (this.finishText) this.finishText();
      else this.next();
    });
    // Fingers enter the secret code by swiping
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const direction = swipeDirection(pointer.upX - pointer.downX, pointer.upY - pointer.downY);
      if (direction) this.remoteSecret(direction);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.demo = undefined;
      state.slot = this.slot;
    });
  }

  override update(_time: number, delta: number): void {
    this.demo?.(Math.min(delta, 50));
  }

  remoteDefault(): Phaser.GameObjects.Container | undefined {
    return this.mainButton?.active ? this.mainButton : undefined;
  }

  // Only the title listens to the secret code
  remoteSecret(direction: 'up' | 'down' | 'left' | 'right'): boolean {
    if (this.pages.length > 0 || !secretStep(direction)) return false;
    sounds.win();
    this.cameras.main.flash(900, 255, 220, 90);
    // Not a timer of the scene, those stop when the picture changes
    window.setTimeout(switchAllOpen, 900);
    return true;
  }

  // From the pages and the question to the title, from there out of the game
  remoteBack(): boolean {
    if (!isSoundUnlocked() || (this.pages.length === 0 && this.mainButton === this.startButton)) return false;
    this.pages = [];
    this.showTitle();
    return true;
  }

  private story(): Page[] {
    return [() => this.nestAtNight(), () => this.kingSteals(), () => this.eggRollsAway(), () => this.newDay()];
  }

  private controls(): Page[] {
    const buttons = (): void => {
      this.background(false);
      drawWiiRemote(this);
      this.caption(t().wiiButtons.title, true);
    };
    return [
      ...(usingWii() ? [buttons] : []),
      () => {
        this.demo = walkDemo(this);
        this.caption(t().howToWalk(!this.sys.game.device.input.touch), true);
      },
      () => {
        this.demo = fightDemo(this);
        this.caption(t().howToFight, true);
      },
      () => {
        this.demo = tameDemo(this);
        this.caption(t().howToTame, true, t().letsGo);
      },
    ];
  }

  private open(pages: Page[]): void {
    this.pages = pages;
    this.page = 0;
    this.showPage();
  }

  private next(): void {
    this.page++;
    if (this.page < this.pages.length) this.showPage();
    else this.play();
  }

  private play(): void {
    state.introSeen = true;
    save();
    this.scene.start('questMap');
  }

  private clear(): void {
    this.demo = undefined;
    this.mainButton = undefined;
    this.finishText = undefined;
    state.slot = this.slot;
    this.tweens.killAll();
    // The ones that have not begun yet are kept in a list of their own
    this.time.clearPendingEvents();
    this.time.removeAllEvents();
    // removeAll() would only hide the old buttons, they could still be tapped
    for (const thing of [...this.children.list]) thing.destroy();
    this.cameras.main.fadeIn(280, 255, 255, 255);
  }

  private showPage(): void {
    this.clear();
    this.pages[this.page]();
  }

  // Without a tap the browser plays no music, so the title only starts after one
  private waitForFirstTap(): void {
    this.clear();
    this.background(false);
    const egg = this.egg(WIDTH / 2, 430, 3);
    this.tweens.add({ targets: egg, angle: { from: -9, to: 9 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const hint = this.button(WIDTH / 2, 885, t().tapToStart, 76, COLORS.dino, () => {});
    this.tweens.add({ targets: hint, scale: 1.07, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // On release, otherwise the same tap would already press a button of the title
    this.input.once('pointerup', () => this.showTitle());
  }

  private showTitle(): void {
    this.clear();
    addMuteButton(this);
    this.background(false);
    this.chase();
    this.titleLine(t().title[0], 215, 210, '#2f9e3f', 26);
    this.titleLine(t().title[1], 400, 112, '#e0488a', 18);
    if (ALL_OPEN) {
      this.add.text(WIDTH / 2, 50, `★ ${t().allOpen} ★`, { fontFamily: FONT, fontSize: '52px', color: '#ffc93c', fontStyle: 'bold', stroke: '#2b2b2b', strokeThickness: 10 })
        .setOrigin(0.5).setDepth(5);
    }
    const axe = this.add.graphics({ x: 1600, y: 190 }).setScale(0.68).setAngle(28);
    drawPan(axe, 270, 12);
    this.tweens.add({ targets: axe, angle: 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const egg = this.egg(345, 225, 1.5);
    this.tweens.add({ targets: egg, angle: { from: -9, to: 9 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const start = this.button(WIDTH / 2, 885, `${t().play}  ▶`, 76, COLORS.dino, () => (state.introSeen ? this.play() : this.open([...this.story(), ...this.controls()])));
    this.startButton = start;
    this.mainButton = start;
    this.tweens.add({ targets: start, scale: 1.07, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.button(360, 920, t().story, 46, COLORS.battleTab, () => this.open([...this.story(), ...this.controls()]));
    this.button(1560, 920, t().controls, 46, COLORS.dinoTab, () => this.open(this.controls()));
    // The game idea and all drawings are the child's own work
    this.add
      .text(40, HEIGHT - 24, `${t().credits}\n© 2026 Sweta`, {
        fontFamily: FONT, fontSize: '30px', color: '#2b2b2b', lineSpacing: 4,
      })
      .setOrigin(0, 1);
    // Shows the other language, in its own words
    const [other, label] = getLanguage() === 'de' ? (['ru', 'Русский'] as const) : (['de', 'Deutsch'] as const);
    this.button(1740, 1030, label, 34, COLORS.sausage, () => {
      setLanguage(other);
      this.showTitle();
    });
    const somethingToLose = quest.sausages > 0 || quest.dinos.length > 0 || eggsHome() > 0;
    if (somethingToLose) this.button(WIDTH / 2, 1035, t().startOver, 30, COLORS.hpSoft, () => this.askReset());
  }

  // Asks first, because the progress cannot be brought back
  private askReset(): void {
    const shade = this.add.graphics().setDepth(40);
    shade.fillStyle(COLORS.ink, 0.55).fillRect(LEFT, 0, FULL_WIDTH, HEIGHT);
    // Nothing behind the question can be touched
    const wall = this.add.zone(WIDTH / 2, HEIGHT / 2, FULL_WIDTH, HEIGHT).setDepth(40).setInteractive();
    const box = this.add.graphics().setDepth(41);
    box.fillStyle(0xffffff).fillRoundedRect(360, 270, 1200, 540, 44).lineStyle(8, COLORS.ink).strokeRoundedRect(360, 270, 1200, 540, 44);
    const text = this.add
      .text(WIDTH / 2, 455, t().startOverQuestion(quest.sausages), {
        fontFamily: FONT, fontSize: '54px', color: '#2b2b2b', align: 'center', wordWrap: { width: 1080 }, lineSpacing: 12,
      })
      .setOrigin(0.5)
      .setDepth(41);
    const keep = this.button(700, 695, t().keep, 50, COLORS.dino, () => {
      for (const part of [shade, wall, box, text, keep, wipe]) part.destroy();
      this.mainButton = this.startButton;
    }).setDepth(42);
    this.mainButton = keep;
    const wipe = this.button(1220, 695, t().wipe, 50, COLORS.hp, () => {
      resetProgress();
      this.slot = state.slot;
      this.open([...this.story(), ...this.controls()]);
    }).setDepth(42);
  }

  // Every letter drops in and then bobs in a wave
  private titleLine(content: string, y: number, size: number, color: string, stroke: number): void {
    const letters = [...content].map((letter) =>
      this.add.text(0, 0, letter, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold', stroke: '#ffffff', strokeThickness: stroke }).setOrigin(0.5).setDepth(5),
    );
    const widths = letters.map((letter) => letter.width - stroke);
    let x = WIDTH / 2 - widths.reduce((sum, width) => sum + width, 0) / 2;
    letters.forEach((letter, i) => {
      letter.setPosition(x + widths[i] / 2, -200);
      x += widths[i];
      this.tweens.add({
        targets: letter, y, delay: i * 45, duration: 650, ease: 'Bounce.Out',
        onComplete: () => this.tweens.add({ targets: letter, y: y - 14, duration: 650, delay: i * 60, yoyo: true, repeat: -1, ease: 'Sine.InOut' }),
      });
    });
  }

  // The dino chases the sausages through the picture, again and again
  private chase(): void {
    const dino = new Dino(this, LEFT - 500, GROUND_Y + 25, 'velociraptor').faceRight();
    dino.disableInteractive();
    dino.pose.walk = 1;
    const runners = [0, 1, 2].map((i) => {
      const runner = this.sausage('laugh').setPosition(0, GROUND_Y - 110).setScale(0.75 + (i % 2) * 0.12).setDepth(4);
      this.tweens.add({ targets: runner, y: runner.y - 45, duration: 170 + i * 20, yoyo: true, repeat: -1, ease: 'Sine.Out' });
      this.tweens.add({ targets: runner, angle: { from: 4, to: 16 }, duration: 190 + i * 20, yoyo: true, repeat: -1 });
      return runner;
    });
    this.tweens.add({
      targets: dino, x: RIGHT + 300, duration: 6500, repeat: -1, repeatDelay: 500,
      onUpdate: () => runners.forEach((runner, i) => runner.setX(dino.x + 330 + i * 190)),
    });
    this.tweens.add({ targets: dino.pose, jaw: 0.9, duration: 260, yoyo: true, repeat: -1, repeatDelay: 350 });
  }

  private nestAtNight(): void {
    this.background(true);
    this.nest(960, 4).forEach((egg, i) => {
      // The eggs breathe in their sleep
      this.tweens.add({ targets: egg, scaleY: 1.17, scaleX: 1.06, duration: 1100, delay: i * 230, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    this.time.addEvent({
      delay: 850, loop: true, startAt: 700,
      callback: () => {
        const z = this.add.text(Phaser.Math.Between(820, 1100), 600, 'Z', { fontFamily: FONT, fontSize: '64px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5).setScale(0.4);
        this.tweens.add({ targets: z, x: z.x + 90, y: 380, scale: 1.2, angle: 20, alpha: 0, duration: 2300, onComplete: () => z.destroy() });
      },
    });
    this.fireflies();
    this.caption(t().storyNight);
  }

  private kingSteals(): void {
    this.background(true);
    const eggs = this.nest(1150, 4);
    const king = this.king(LEFT - 220);
    // He sneaks closer step by step, stops and looks around
    this.tweens.chain({
      targets: king,
      tweens: [
        { x: 120, duration: 650, ease: 'Sine.InOut' },
        { x: 380, duration: 650, delay: 350, ease: 'Sine.InOut' },
        { x: 690, duration: 650, delay: 350, ease: 'Sine.InOut', onComplete: () => sounds.laugh(true) },
      ],
    });
    this.tweens.add({ targets: king, angle: { from: -5, to: 5 }, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    eggs.slice(0, 3).forEach((egg, i) => {
      this.tweens.add({ targets: egg, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: -1, delay: 2400 });
      this.time.delayedCall(3500 + i * 550, () => {
        sounds.whoosh();
        egg.setDepth(3);
        this.tweens.add({ targets: egg, x: 670 + i * 45, duration: 420 });
        this.tweens.add({ targets: egg, y: GROUND_Y - 420, duration: 210, yoyo: true, ease: 'Sine.Out', onComplete: () => egg.setY(GROUND_Y - 200) });
      });
    });
    this.caption(t().storyKing);
  }

  private eggRollsAway(): void {
    this.background(true);
    this.nest(420, 0);
    const king = this.king(800);
    const loot = [-62, 0, 62].map((x, i) => this.egg(x, i === 1 ? 62 : 40, 0.8));
    // He hugs the stolen eggs
    king.add(loot);
    this.tweens.add({ targets: king, x: RIGHT + 350, duration: 3300, ease: 'Sine.In' });
    this.tweens.add({ targets: king, angle: { from: -7, to: 7 }, duration: 130, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: king, y: king.y - 40, duration: 150, yoyo: true, repeat: -1, ease: 'Sine.Out' });
    this.time.delayedCall(500, () => sounds.laugh(true));
    // Dust under his feet
    this.time.addEvent({
      delay: 130, repeat: 22,
      callback: () => {
        const dust = this.add.graphics({ x: king.x - 60, y: GROUND_Y - 15 });
        dust.fillStyle(0xd8c9a8, 0.7).fillCircle(0, 0, 26);
        this.tweens.add({ targets: dust, x: dust.x - 90, y: dust.y - 50, scale: 2, alpha: 0, duration: 650, onComplete: () => dust.destroy() });
      },
    });
    const egg = this.egg(900, GROUND_Y - 330, 1.1);
    this.tweens.add({ targets: egg, y: GROUND_Y - 60, duration: 700, ease: 'Bounce.Out' });
    this.tweens.add({ targets: egg, x: 600, angle: -720, duration: 2300, ease: 'Sine.Out' });
    this.tweens.add({ targets: egg, y: GROUND_Y - 110, duration: 200, delay: 2600, yoyo: true, repeat: -1, repeatDelay: 700, ease: 'Sine.Out' });
    this.caption(t().storyEgg);
  }

  private newDay(): void {
    this.background(false);
    const egg = this.egg(LEFT - 100, GROUND_Y - 65, 1.2);
    this.tweens.add({ targets: egg, x: 720, duration: 1900, ease: 'Sine.Out' });
    this.tweens.add({ targets: egg, y: egg.y - 100, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.Out' });
    this.tweens.add({ targets: egg, angle: { from: -10, to: 10 }, duration: 260, yoyo: true, repeat: -1 });
    const friend = new Dino(this, RIGHT + 250, GROUND_Y + 15, 'microraptor');
    friend.disableInteractive();
    friend.pose.walk = 1;
    this.tweens.add({
      targets: friend, x: 1160, duration: 2000, ease: 'Sine.Out',
      onComplete: () => {
        friend.pose.walk = 0;
        friend.showHearts(5);
        const heart = this.add.graphics({ x: 940, y: 430 }).setScale(0);
        drawHeart(heart);
        this.tweens.add({ targets: heart, scale: 1.5, duration: 350, ease: 'Back.Out', onComplete: () => this.tweens.add({ targets: heart, scale: 2, duration: 450, yoyo: true, repeat: -1 }) });
      },
    });
    this.caption(t().storyYou);
  }

  private background(night: boolean): void {
    this.add.graphics().fillStyle(night ? 0x27305c : 0xcfeaf6).fillRect(LEFT, 0, FULL_WIDTH, HEIGHT);
    if (night) {
      for (let i = 0; i < 34; i++) {
        const star = this.add.graphics({ x: LEFT + ((i * 397) % FULL_WIDTH), y: (i * 173) % 520 });
        star.fillStyle(0xffffff).fillCircle(0, 0, 3 + (i % 3) * 1.5);
        this.tweens.add({ targets: star, alpha: 0.2, duration: 700 + (i % 5) * 260, delay: i * 90, yoyo: true, repeat: -1 });
      }
      const moon = this.add.graphics();
      moon.fillStyle(0xfff3c4).fillCircle(1600, 190, 95);
      moon.fillStyle(0x27305c).fillCircle(1560, 165, 82);
    } else {
      const sun = this.add.graphics({ x: 1720, y: 180 });
      sun.fillStyle(COLORS.mustard).fillCircle(0, 0, 80);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        marker(sun, [[Math.cos(angle) * 100, Math.sin(angle) * 100], [Math.cos(angle) * 130, Math.sin(angle) * 130]], 13, COLORS.mustard);
      }
      this.tweens.add({ targets: sun, angle: 360, duration: 40000, repeat: -1 });
    }
    for (const [x, y, size, seconds] of [[200, 130, 1, 60], [900, 90, 0.8, 75], [1400, 330, 1.1, 50]]) {
      const cloud = this.add.graphics({ x, y }).setScale(size);
      cloud.fillStyle(night ? 0x4a5590 : 0xffffff, night ? 0.6 : 0.95);
      for (const [cx, cy, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) cloud.fillCircle(cx, cy, r);
      this.tweens.add({ targets: cloud, x: x + 400, duration: seconds * 1000, yoyo: true, repeat: -1 });
    }
    const g = this.add.graphics();
    g.fillStyle(night ? 0x3c5a55 : COLORS.leaf);
    for (let x = -340; x <= RIGHT; x += 170) g.fillCircle(x, GROUND_Y, 110 + ((x / 170 + 3) % 3) * 30);
    g.fillStyle(night ? 0x4d7466 : COLORS.grassFill).fillRect(LEFT, GROUND_Y - 20, FULL_WIDTH, HEIGHT);
    marker(g, [[LEFT, GROUND_Y - 20], [RIGHT, GROUND_Y - 20]], 8, night ? 0x36564b : COLORS.grass);
  }

  private fireflies(): void {
    for (let i = 0; i < 9; i++) {
      const fly = this.add.graphics({ x: 200 + i * 190, y: 520 + ((i * 83) % 200) });
      fly.fillStyle(0xfff3a0, 0.3).fillCircle(0, 0, 15).fillStyle(0xfff3a0).fillCircle(0, 0, 6);
      this.tweens.add({ targets: fly, x: fly.x + 110, duration: 2300 + i * 210, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: fly, y: fly.y - 70, alpha: 0.3, duration: 1300 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }

  private nest(x: number, eggs: number): Phaser.GameObjects.Graphics[] {
    const all = Array.from({ length: eggs }, (_, i) => this.egg(x + (i - (eggs - 1) / 2) * 98, GROUND_Y - 75, 1.1));
    drawStraw(this.add.graphics({ x, y: GROUND_Y - 40 }).setScale(2.9, 1.7));
    return all;
  }

  private egg(x: number, y: number, scale: number): Phaser.GameObjects.Graphics {
    const egg = this.add.graphics({ x, y }).setScale(scale);
    drawEgg(egg);
    return egg;
  }

  private sausage(mood: 'angry' | 'laugh'): Phaser.GameObjects.Container {
    const body = this.add.graphics();
    drawSausageBody(body);
    const face = this.add.graphics();
    drawSausageFace(face, mood);
    return this.add.container(0, 0, [body, face]);
  }

  private king(x: number): Phaser.GameObjects.Container {
    const cape = this.add.graphics();
    cape.fillStyle(COLORS.hp).fillTriangle(0, -110, -150, 160, 130, 160);
    // The cape flutters
    this.tweens.add({ targets: cape, scaleX: 1.18, duration: 240, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const crown = this.add.graphics();
    drawCrown(crown);
    const king = this.sausage('laugh').setPosition(x, GROUND_Y - 270).setScale(1.45);
    return king.addAt(cape, 0).add(crown);
  }

  private button(x: number, y: number, label: string, size: number, color: number, onTap: () => void): Phaser.GameObjects.Container {
    const text = this.add.text(0, 0, label, { fontFamily: FONT, fontSize: `${size}px`, color: '#ffffff', fontStyle: 'bold', stroke: '#2b2b2b', strokeThickness: 8 }).setOrigin(0.5);
    const [width, height] = [text.width + size * 1.4, size * 2];
    const box = this.add.graphics();
    box.fillStyle(color).fillRoundedRect(-width / 2, -height / 2, width, height, size * 0.7);
    box.lineStyle(8, COLORS.ink).strokeRoundedRect(-width / 2, -height / 2, width, height, size * 0.7);
    return this.add.container(x, y, [box, text]).setDepth(32).setSize(width, height).setInteractive({ useHandCursor: true }).on('pointerdown', onTap);
  }

  // The story is told at the bottom, the explanations at the top, because the buttons are at the bottom
  private caption(content: string, atTop = false, button = t().next): void {
    const top = atTop ? 35 : 840;
    const box = this.add.graphics().setDepth(31);
    box.fillStyle(0xffffff).fillRoundedRect(160, top, 1600, 205, 36);
    box.lineStyle(7, COLORS.ink).strokeRoundedRect(160, top, 1600, 205, 36);
    const text = this.add
      .text(WIDTH / 2, top + 78, content, { fontFamily: FONT, fontSize: '46px', color: '#2b2b2b', wordWrap: { width: 1520 } })
      .setOrigin(0, 0.5)
      .setDepth(32);
    // Longer explanations get smaller letters
    for (let size = 44; text.height > 122 && size > 28; size -= 2) text.setFontSize(size);
    text.x -= text.width / 2;
    const next = this.add
      .text(WIDTH / 2, top + 170, `${button}  ▶`, { fontFamily: FONT, fontSize: '38px', color: '#2f9e3f', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);

    // Line breaks are fixed before writing, so no word jumps to the next line
    const whole = text.getWrappedText(content).join('\n');
    const height = text.height;
    text.setOrigin(0, 0).setY(top + 78 - height / 2).setText('');
    let letters = 0;
    const finish = (): void => {
      typing.remove();
      text.setText(whole);
      this.finishText = undefined;
      next.setVisible(true);
      this.tweens.add({ targets: next, alpha: { from: 1, to: 0.4 }, duration: 700, yoyo: true, repeat: -1 });
    };
    const typing = this.time.addEvent({
      delay: 32, loop: true,
      callback: () => {
        // The page was turned in the same moment
        if (!text.active) return;
        text.setText(whole.slice(0, ++letters));
        if (letters >= whole.length) finish();
      },
    });
    this.finishText = finish;
    if (!atTop) this.button(1730, 80, t().skip, 34, COLORS.hpSoft, () => (state.introSeen ? this.play() : this.open(this.controls())));
  }
}
