import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { curve, drawEgg, drawStraw, marker, type Point } from '../draw';
import { playMusic } from '../music';
import { HATS } from '../objects/hats';
import { bakeTree } from '../objects/islandArt';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT } from '../theme';
import { addHomeButton } from '../ui/homeButton';
import { addMuteButton } from '../ui/muteButton';
import { addFieldTabs, addSlotBox, AXE_SLOT, miniSausage, openField } from '../ui/panels';
import { COUNTRIES, LEVELS, NEIGHBORS, type Theme } from './level';
import { drawMapLand, PLACES } from './mapArt';
import { eggsHome, isOpen, quest, unfinished } from './progress';
import { prepareBossPicture, preparePlant } from './questArt';
import { isCountry, prepareCountryArt } from './tourArt';

const SIZE = 0.6;

export interface Result { portal?: Theme; finished?: number; first?: boolean; score?: [number, number, number, number] }

// Between the levels you see all the lands, your way so far and where the exit leads
export class QuestMapScene extends WideScene {
  private buttons: Phaser.GameObjects.Container[] = [];
  private message!: Phaser.GameObjects.Text;

  constructor() {
    super('questMap');
  }

  create({ finished, first, score }: Result): void {
    playMusic('intro');
    bakeTree(this);
    for (const { theme, boss } of LEVELS) {
      preparePlant(this, theme);
      if (isCountry(theme)) prepareCountryArt(this, theme);
      prepareBossPicture(this, boss);
    }
    drawMapLand(this);

    addMuteButton(this);
    addHomeButton(this, () => this.scene.start('intro'));
    const title = finished === undefined ? t().quest.mapTitle : t().quest.levelDone;
    // Between the mini-games and the house
    const heading = this.text(1230, 80, title, 76);
    heading.setScale(Math.min(1, 860 / heading.width));
    this.message = this.text(1220, 200, score ? t().quest.score(...score) : '', 46).setWordWrapWidth(960).setLineSpacing(-12);

    // The way you have come, and the new part grows step by step
    const way = quest.done.includes(quest.next) ? quest.done : [...quest.done, quest.next];
    for (let i = 1; i < way.length; i++) this.drawWay(way[i - 1], way[i], first === true && i === way.length - 1);
    this.addPanels();
    this.addWardrobe();
    const cottage = this.add.graphics();
    cottage.fillStyle(COLORS.bunLine).fillRoundedRect(-41, -15, 82, 62, 7);
    cottage.fillStyle(0xffdf96).fillRect(-34, -12, 68, 51);
    marker(cottage, [[-51, -9], [0, -49], [51, -9]], 17, COLORS.hp);
    cottage.fillStyle(COLORS.dino).fillCircle(0, 15, 17).fillRect(-17, 15, 34, 28);
    cottage.fillStyle(COLORS.mustard).fillCircle(9, 21, 4);
    addSlotBox(this, { x: 1805, y: 326 }, cottage, () => this.scene.start('house'));
    this.text(1805, 433, t().quest.house, 40);
    const camera = this.add.graphics();
    camera.fillStyle(COLORS.ink).fillRoundedRect(-52, -32, 104, 76, 13).fillRoundedRect(-26, -45, 52, 24, 8);
    camera.fillStyle(COLORS.mustard).fillCircle(0, 5, 28).fillStyle(COLORS.ink).fillCircle(0, 5, 20);
    camera.fillStyle(0xffffff).fillCircle(-6, -2, 7).fillCircle(39, -19, 5);
    addSlotBox(this, { x: 115, y: 355 }, camera, () => this.scene.start('album', { victory: false }));
    this.text(115, 465, t().quest.album, 40);
    this.buttons = LEVELS.map(({ theme }, i) => this.addPlace(PLACES[theme], i));
    const next = this.buttons[this.current];
    this.tweens.add({ targets: next, scale: SIZE * 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.cameras.main.fadeIn(280, 255, 255, 255);
  }

  remoteDefault(): Phaser.GameObjects.Container {
    return this.buttons[this.current];
  }

  remoteBack(): boolean {
    this.scene.start('intro');
    return true;
  }

  private get current(): number {
    return LEVELS.findIndex(({ theme }) => theme === quest.next);
  }

  private drawWay(from: Theme, to: Theme, growing: boolean): void {
    const [a, b] = [PLACES[from], PLACES[to]];
    // A bend to the side, so it does not run straight through the lands in between
    const bend: Point = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.25, (a[1] + b[1]) / 2 + (a[0] - b[0]) * 0.25];
    const steps = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 42));
    curve(a, bend, b, steps).slice(2, -2).forEach(([x, y], n) => {
      const step = this.add.graphics({ x, y }).setDepth(0.1);
      step.fillStyle(COLORS.bunLine).fillEllipse(0, 0, 40, 26).fillStyle(0xf3e3b6).fillEllipse(0, 0, 30, 18);
      if (!growing) return;
      step.setScale(0);
      this.tweens.add({ targets: step, scale: 1, delay: 500 + n * 130, duration: 250, ease: 'Back.Out', onStart: () => sounds.collect() });
    });
  }

  // The mini-games at the top left and your sausages at the bottom right, like everywhere
  private addPanels(): void {
    addFieldTabs(this, undefined, (field) => openField(this, field));
    this.text(45, 215, t().quest.miniGames, 42).setOrigin(0, 0.5);
    addSlotBox(this, AXE_SLOT, miniSausage(this, 0.33), () => this.message.setText(t().quest.sausagesFor));
    this.text(AXE_SLOT.x + 62, AXE_SLOT.y + 66, String(quest.sausages), 48).setOrigin(1, 1).setDepth(13);
    // How many eggs are back in the nest
    const egg = this.add.graphics({ y: -14 }).setScale(0.72);
    drawEgg(egg);
    const straw = this.add.graphics({ y: 18 }).setScale(0.75);
    drawStraw(straw);
    const nest = { x: 640, y: 95 };
    addSlotBox(this, nest, this.add.container(0, 0, [egg, straw]), () => this.message.setText(t().quest.eggsMissing(eggsHome(), LEVELS.length)));
    this.text(nest.x, 215, `${eggsHome()}/${LEVELS.length}`, 48);
  }

  // The hats of the beaten bosses
  private addWardrobe(): void {
    if (quest.dinos.length === 0) return;
    const at = { x: 115, y: AXE_SLOT.y };
    const hat = this.add.graphics({ y: 22 }).setScale(0.8);
    HATS.picnic(hat);
    addSlotBox(this, at, hat, () => this.scene.start('wardrobe', {}));
    this.text(at.x, at.y - 104, t().quest.hatsTitle, 42);
  }

  // Names the open lands whose exits lead there
  private howToGetTo(theme: Theme): string {
    const from = NEIGHBORS[theme].filter((other) => quest.done.includes(other) || quest.next === other);
    if (from.length === 0) return t().quest.notYet;
    return t().quest.wayFrom(from.map((other) => t().quest.places[LEVELS.findIndex((level) => level.theme === other)]).join(', '));
  }

  private addPlace([x, y]: Point, i: number): Phaser.GameObjects.Container {
    const { theme } = LEVELS[i];
    const open = isOpen(theme);
    const done = quest.done.includes(theme);
    const box = this.add.graphics();
    box.fillStyle(COLORS.ink).fillCircle(0, 0, 112).fillStyle(open ? 0xffffff : 0xd7dbe0).fillCircle(0, 0, 103);
    const parts: Phaser.GameObjects.GameObject[] = [box];
    parts.push(this.add.image(0, 4, `${LEVELS[i].boss}-angry`).setScale(0.4).setAlpha(open ? 1 : 0.4));
    if (done) {
      const tick = this.add.graphics({ x: 80, y: -75 });
      tick.fillStyle(COLORS.ink).fillCircle(0, 0, 38).fillStyle(COLORS.grass).fillCircle(0, 0, 32);
      marker(tick, [[-14, 1], [-3, 13], [16, -12]], 10, 0xffffff);
      parts.push(tick);
    }
    const name = this.text(0, 122, t().quest.places[i], 54).setOrigin(0.5, 0);
    name.setScale(Math.min(1, 460 / name.width));
    parts.push(name);
    return this.add
      .container(x, y, parts)
      .setScale(SIZE)
      .setDepth(5)
      .setSize(230, 230)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (open) this.scene.start('quest', { level: i });
        else this.message.setText(theme === 'castle' ? t().quest.castleShut(COUNTRIES.length - unfinished().length, COUNTRIES.length) : this.howToGetTo(theme));
      });
  }

  private text(x: number, y: number, content: string, size: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, content, { fontFamily: FONT, fontSize: `${size}px`, color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10, align: 'center' })
      .setOrigin(0.5)
      .setDepth(6);
  }
}
