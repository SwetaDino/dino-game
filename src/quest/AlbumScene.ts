import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import { drawBeret, drawEgg } from '../draw';
import { DinoFigure } from '../objects/dinoRigs';
import { bakeTree } from '../objects/islandArt';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH } from '../theme';
import { LEVELS } from './level';
import { LAND } from './mapArt';
import { quest } from './progress';
import { preparePhoto, preparePlant } from './questArt';

export class AlbumScene extends WideScene {
  private victory = false;
  private close!: Phaser.GameObjects.Container;
  private ready = false;

  constructor() {
    super('album');
  }

  create({ victory, index = quest.photos.length - 1 }: { victory: boolean; index?: number }): void {
    this.victory = victory;
    this.ready = !victory;
    this.add.rectangle(960, 540, FULL_WIDTH, 1080, 0x254857);
    const photo = quest.photos[index];
    const title = this.label(960, 72, victory ? t().quest.cheese : t().quest.album, 64, '#ffffff');
    this.close = this.button(960, 1000, victory ? t().next : t().quest.mapTitle, () => this.remoteBack());
    if (!photo) {
      this.label(960, 530, t().quest.emptyAlbum, 56, '#ffffff');
      return;
    }
    const level = LEVELS.findIndex(l => l.theme === photo.theme);
    const { boss } = LEVELS[level];
    const key = preparePhoto(this, boss, photo.gag);
    const g = this.add.graphics();
    g.fillStyle(0x102f3b).fillRoundedRect(219, 154, 1500, 780, 18);
    g.fillStyle(0xfffdf5).fillRoundedRect(210, 142, 1500, 780, 18);
    g.fillStyle(0xbde9fb).fillRect(240, 172, 1440, 630);
    g.fillStyle(0xffdb72).fillCircle(392, 302, 81);
    for (const x of [605, 1340, 1480]) {
      g.fillStyle(0xffffff, 0.85).fillEllipse(x, 310, 204, 52).fillCircle(x - 25, 284, 42).fillCircle(x + 24, 288, 33);
    }
    g.fillStyle(LAND[photo.theme]).fillRect(240, 526, 1440, 276);
    bakeTree(this, 'tree-big', 2);
    preparePlant(this, photo.theme);
    for (const x of [390, 1530]) {
      const plant = this.textures.exists('plant-' + photo.theme) ? 'plant-' + photo.theme : 'tree-big';
      this.add.image(x, 442, plant).setScale(0.39);
    }
    g.fillStyle(0x263244, 0.16).fillEllipse(960, 645, 385, 50);
    const star = this.add.image(960, 430, boss + '-angry');
    star.setScale(Math.min(1.05, 490 / star.height));
    const team = photo.dinos.length ? photo.dinos : ['microraptor' as const];
    team.forEach((id, i) => {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      const x = 960 + side * (team.length <= 2 ? 387 : [532, 294, 490, 218][row]);
      const y = team.length <= 2 ? 717 : [540, 604, 765, 770][row];
      const size = team.length <= 2 ? 1.12 : 0.72;
      g.fillStyle(0x263244, 0.13).fillEllipse(x, y, 300 * size, 36 * size);
      const dino = new DinoFigure(this, id).wear(photo.wearing[id]).setPosition(x, y - 134 * size).setScale(side * size, size);
      this.add.existing(dino);
      if (victory) this.tweens.add({ targets: dino, y: dino.y - 36, yoyo: true, duration: 210, delay: i * 55, ease: 'Sine.Out' });
    });
    drawEgg(this.add.graphics({ x: 960, y: 711 }).setScale(1.18));
    this.label(278, 859, t().quest.places[level], 52).setOrigin(0, 0.5);
    this.label(1638, 859, (index + 1) + ' / ' + quest.photos.length, 46).setOrigin(1, 0.5);
    const snap = () => {
      star.setTexture(key).setAngle([0, -9, 10, -6][photo.gag]);
      if (photo.gag === 3) {
        const hat = this.add.graphics({ x: 1140, y: 284 }).setAngle(32);
        drawBeret(hat);
        if (victory) this.tweens.add({ targets: hat, x: { from: 952, to: 1140 }, y: { from: 242, to: 284 }, angle: { from: 0, to: 32 }, duration: 320 });
      }
      const line = t().quest.photoLines[photo.gag];
      if (victory) title.setText(line);
      else this.label(960, 859, line, 44, '#b13b55');
    };
    if (victory) {
      this.close.setVisible(false);
      this.time.delayedCall(950, snap);
      this.time.delayedCall(1280, () => {
        sounds.shutter();
        this.cameras.main.flash(220);
        this.ready = true;
        this.close.setVisible(true);
      });
    } else {
      snap();
      if (quest.photos.length > 1) {
        for (const step of [-1, 1]) {
          this.button(960 + step * 855, 530, step < 0 ? '◀' : '▶', () => {
            this.scene.restart({ victory: false, index: (index + step + quest.photos.length) % quest.photos.length });
          });
        }
      }
    }
  }

  private label(x: number, y: number, value: string, size: number, color = '#2b2b2b') {
    return this.add.text(x, y, value, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color }).setOrigin(0.5);
  }

  private button(x: number, y: number, value: string, action: () => void) {
    const label = this.label(0, 0, value, 48);
    const width = Math.max(130, label.width + 90);
    const box = this.add.graphics().fillStyle(COLORS.mustard).fillRoundedRect(-width / 2, -52, width, 104, 35);
    box.lineStyle(7, COLORS.ink).strokeRoundedRect(-width / 2, -52, width, 104, 35);
    return this.add.container(x, y, [box, label]).setSize(width, 104).setInteractive({ useHandCursor: true }).on('pointerdown', action);
  }

  remoteDefault() {
    return this.close;
  }

  remoteBack(): boolean {
    if (!this.ready) return true;
    if (this.victory) {
      this.scene.stop();
      this.scene.resume('quest');
    } else this.scene.start('questMap', {});
    return true;
  }
}
