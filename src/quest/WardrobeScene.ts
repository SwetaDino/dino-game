import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { marker } from '../draw';
import { Dino } from '../objects/Dino';
import { HATS } from '../objects/hats';
import { sounds } from '../sound';
import type { DinoId } from '../state';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, HEIGHT, LEFT, RIGHT, WIDTH } from '../theme';
import { addHomeButton } from '../ui/homeButton';
import { addMuteButton } from '../ui/muteButton';
import { addDinoSlots } from '../ui/panels';
import { LEVELS, type Theme } from './level';
import { ownsHat, quest, saveQuest } from './progress';

const CELL = 132;
const MIDDLE: Partial<Record<Theme, [number, number]>> = {
  jungle: [0, 14], picnic: [0, 12], beach: [10, 18], desert: [-10, -8], disco: [-6, 10], japan: [-4, 24], germany: [0, 18], italy: [0, 20], australia: [0, 10], usa: [6, 24], india: [-4, 32],
};

// Here your dinos try on what the beaten bosses left behind
export class WardrobeScene extends WideScene {
  private id!: DinoId;
  private worn!: Phaser.GameObjects.Container;

  constructor() {
    super('wardrobe');
  }

  create({ id, says, happy }: { id?: DinoId; says?: string; happy?: boolean }): void {
    this.id = id ?? quest.dinos.find((dino) => dino === quest.weapon) ?? quest.dinos[quest.dinos.length - 1];
    this.room();
    addMuteButton(this);
    addHomeButton(this, () => this.scene.start('questMap', {}));
    this.text(WIDTH / 2, 90, t().quest.hatsTitle, 80);

    const dino = new Dino(this, 500, 800, this.id).faceRight();
    dino.on('pointerdown', () => dino.showHearts(3));
    if (happy) dino.showHearts(4);
    const hat = quest.wearing[this.id];
    const speech = this.text(500, 225, says ?? t().quest.hatsHint, 52).setWordWrapWidth(820).setLineSpacing(-10);
    speech.setScale(0.6);
    this.tweens.add({ targets: speech, scale: 1, duration: 220, ease: 'Back.Out' });

    // The first place is for no hat at all
    const all: (Theme | undefined)[] = [undefined, ...LEVELS.map(({ theme }) => theme)];
    all.forEach((theme, i) => {
      const cell = this.addCell(1021 + (i % 6) * 145, 300 + Math.floor(i / 6) * 160, theme, theme === hat);
      if (theme === hat) this.worn = cell;
    });
    this.text(1384, 775, t().quest.hats[hat ?? 'none'][0], 56);

    addDinoSlots(this, this.id, (other) => this.scene.restart({ id: other }));
  }

  remoteDefault(): Phaser.GameObjects.Container {
    return this.worn;
  }

  remoteBack(): boolean {
    this.scene.start('questMap', {});
    return true;
  }

  private addCell(x: number, y: number, theme: Theme | undefined, chosen: boolean): Phaser.GameObjects.Container {
    const owned = !theme || ownsHat(theme);
    const box = this.add.graphics();
    box.fillStyle(owned ? 0xffffff : 0xdfe3e8).fillRoundedRect(-CELL / 2, -CELL / 2, CELL, CELL, 24);
    box.lineStyle(chosen ? 14 : 6, COLORS.ink).strokeRoundedRect(-CELL / 2, -CELL / 2, CELL, CELL, 24);
    const parts: Phaser.GameObjects.GameObject[] = [box];
    if (!owned) parts.push(this.text(0, 0, '?', 90).setColor('#8b949e'));
    else {
      const icon = this.add.graphics();
      if (theme) {
        HATS[theme](icon);
        // Every hat in the middle of its place
        const [dx, dy] = MIDDLE[theme] ?? [0, 28];
        icon.setScale(0.58).setPosition(dx, dy);
      } else marker(icon, [[-34, -34], [34, 34]], 14, COLORS.hp), marker(icon, [[34, -34], [-34, 34]], 14, COLORS.hp);
      parts.push(icon);
    }
    return this.add
      .container(x, y, parts)
      .setDepth(8)
      .setSize(CELL, CELL)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.choose(theme, owned));
  }

  private choose(theme: Theme | undefined, owned: boolean): void {
    const { hats, hatLocked, places } = t().quest;
    if (theme && !owned) {
      this.scene.restart({ id: this.id, says: hatLocked(places[LEVELS.findIndex((level) => level.theme === theme)]) });
      return;
    }
    if (theme) quest.wearing[this.id] = theme;
    else delete quest.wearing[this.id];
    saveQuest();
    sounds.collect();
    this.scene.restart({ id: this.id, says: hats[theme ?? 'none'][1], happy: theme !== undefined });
  }

  private room(): void {
    const g = this.add.graphics();
    g.fillStyle(0xfdf0d5).fillRect(LEFT, 0, FULL_WIDTH, HEIGHT);
    for (let x = -300; x < RIGHT; x += 120) g.fillStyle(0xf8e3bb).fillRect(x, 0, 50, 760);
    g.fillStyle(0xd9a566).fillRect(LEFT, 740, FULL_WIDTH, HEIGHT - 740).fillStyle(COLORS.bunLine).fillRect(LEFT, 736, FULL_WIDTH, 12);
    // A round carpet and the board for the hats
    g.fillStyle(0xc05a5a).fillEllipse(500, 815, 800, 120).fillStyle(0xe58c86).fillEllipse(500, 815, 720, 92);
    g.fillStyle(COLORS.bunLine).fillRoundedRect(930, 180, 908, 660, 36).fillStyle(0xf3d9a8).fillRoundedRect(944, 194, 880, 632, 28);
  }

  private text(x: number, y: number, content: string, size: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, content, { fontFamily: FONT, fontSize: `${size}px`, color: '#2b2b2b', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 10, align: 'center' })
      .setOrigin(0.5)
      .setDepth(12);
  }
}
