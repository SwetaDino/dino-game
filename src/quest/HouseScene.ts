import * as Phaser from 'phaser';
import { WideScene } from '../WideScene';
import type { HouseView } from './house/HouseView';
import { usingRemote } from '../inputMode';
import { marker } from '../draw';
import { playMusic } from '../music';
import { DinoFigure } from '../objects/dinoRigs';
import { sounds } from '../sound';
import { t } from '../texts';
import { COLORS, FONT, FULL_WIDTH, LEFT, RIGHT } from '../theme';
import type { DinoId } from '../state';
import { addHomeButton } from '../ui/homeButton';
import { addMuteButton } from '../ui/muteButton';
import { addViewButtons, toggleView, miniSausage } from '../ui/panels';
import { furniture, quest, saveQuest, type Furniture } from './progress';

const costs: Record<Furniture, number> = { bed: 10, ball: 15, trampoline: 25, pool: 40 };
const center = (i: number) => 255 + i * 470;
// The feed button comes first, then the furniture
const buttonX = (i: number) => 204 + i * 378;
const BUTTON = { y: 964, width: 346, height: 158 };
const MEAL_MS = 1500;
type Resident = { figure: DinoFigure; activity?: Furniture; walking: boolean; chewing: number };

export class HouseScene extends WideScene {
  private residents: Resident[] = [];
  private buttons: Phaser.GameObjects.Container[] = [];
  private balance!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private ball!: Phaser.GameObjects.Graphics;
  private sleep!: Phaser.GameObjects.Text;
  private turn = 0;
  // Until when each dino is busy with its sausage, and who had the last one
  private meals = new Map<DinoId, number>();
  private lastFed = -1;
  private view?: HouseView;
  private ready = false;
  private rotation!: Phaser.Time.TimerEvent;

  constructor() {
    super('house');
  }

  create(): void {
    playMusic('intro');
    this.turn = 0;
    this.ready = false;
    this.meals.clear();
    this.lastFed = -1;
    this.buttons = [];
    this.add.rectangle(960, 540, FULL_WIDTH, 1080, 0xffedcb).setDepth(-10);
    addMuteButton(this);
    addHomeButton(this, () => this.remoteBack());
    this.label(960, 48, t().quest.house, 66);
    this.message = this.label(960, 115, quest.dinos.length ? t().quest.shop : t().quest.adopt, 43);
    miniSausage(this, 0.32).setPosition(94, 92);
    this.balance = this.label(165, 92, String(quest.sausages), 56).setOrigin(0, 0.5);
    let closed = false;
    this.events.once('shutdown', () => {
      closed = true;
      this.view = undefined;
    });
    // Devices without WebGL 2 keep the playable flat room.
    void import('./house/HouseView').then(({ HouseView }) => {
      if (!closed) this.view = HouseView.create(this, quest.drawn, id => this.feed(id));
    }).catch(error => console.warn('3D room unavailable', error)).then(() => {
      if (!closed) this.populate();
    });
  }

  private say(text: string): void {
    this.message.setText(text);
    this.message.setScale(Math.min(1, 1200 / this.message.width));
  }

  private hint(): string {
    if (!quest.dinos.length) return t().quest.adopt;
    return this.view && !usingRemote() ? t().quest.petDino : t().quest.shop;
  }

  private populate(): void {
    this.say(this.hint());
    if (!this.view) {
      this.room();
      this.sleep = this.label(342, 521, 'Z z z', 49).setAngle(-12).setDepth(6);
    }
    if (this.view) {
      addViewButtons(this, control => {
        toggleView(control);
        this.scene.restart();
      }, 'house');
    }
    if (this.view && !quest.flatDinos) {
      const box = this.add.graphics().fillStyle(0xffffff).fillRoundedRect(-103, -32, 206, 64, 24)
        .lineStyle(4, COLORS.ink).strokeRoundedRect(-103, -32, 206, 64, 24);
      const label = this.label(0, 0, quest.drawn ? t().quest.toys : t().quest.sketches, 32);
      this.add.container(399, 47, [box, label]).setSize(206, 64).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          quest.drawn = !quest.drawn;
          saveQuest();
          this.scene.restart();
        });
    }
    this.ready = true;
    this.buttons = [this.feedButton(), ...furniture.map((item, i) => this.station(item, i))];
    this.residents = this.view ? [] : quest.dinos.map(id => {
      const figure = new DinoFigure(this, id, true).wear(quest.wearing[id]);
      this.add.existing(figure);
      return { figure, walking: false, chewing: 0 };
    });
    this.assign(true);
    this.rotation = this.time.addEvent({ delay: 8500, loop: true, callback: () => {
      if (quest.furniture.length && Math.max(quest.furniture.length, quest.dinos.length) > 1) {
        this.turn++;
        this.assign(false);
      }
    } });
  }

  private room(): void {
    const g = this.add.graphics().setDepth(-1);
    g.fillStyle(0xffedc9).fillRect(LEFT, 0, FULL_WIDTH, 1080);
    for (let x = -380; x < RIGHT; x += 95) g.fillStyle(0xf9dfb1).fillRect(x, 0, 10, 484);
    g.fillStyle(0xe5ac76).fillRect(LEFT, 480, FULL_WIDTH, 600);
    g.fillStyle(COLORS.bunLine).fillRect(LEFT, 464, FULL_WIDTH, 24);
    for (let y = 560; y < 1080; y += 92) g.fillStyle(0xc98958).fillRect(LEFT, y, FULL_WIDTH, 6);
    for (let i = 0; i < 4; i++) {
      const x = center(i);
      g.fillStyle(COLORS.bunLine).fillRoundedRect(x - 158, 238, 316, 205, 38);
      g.fillStyle(0xade0f8).fillRoundedRect(x - 145, 251, 290, 178, 26);
      g.fillStyle(0xffffff).fillEllipse(x - 47, 309, 132, 38).fillCircle(x - 56, 292, 28);
      g.fillStyle(0x96ce7d).fillEllipse(x, 401, 284, 54);
      g.fillStyle(COLORS.bunLine).fillRect(x - 7, 240, 14, 195).fillRect(x - 150, 339, 300, 14);
      g.fillStyle([0xfac7cc, 0xffdf83, 0xcbe5a6, 0x94dcdf][i]).fillEllipse(x, 765, 447, 148);
      g.lineStyle(6, 0xffffff, 0.7).strokeEllipse(x, 765, 407, 123);
    }
  }

  private flatStation(item: Furniture, i: number) {
    const x = center(i);
    const back = this.add.graphics({ x, y: 751 });
    const front = this.add.graphics({ x, y: 751 }).setDepth(5);
    if (item === 'bed') {
      back.fillStyle(COLORS.bunLine).fillRoundedRect(-181, -149, 36, 185, 16).fillRoundedRect(145, -91, 36, 127, 16);
      back.fillStyle(0xfff9ed).fillRoundedRect(-166, -82, 332, 85, 24).fillEllipse(-109, -90, 112, 62);
      front.fillStyle(0xe78395).fillRoundedRect(-49, -105, 212, 110, 23);
      front.fillStyle(0xffc7cf).fillRoundedRect(-61, -106, 45, 114, 13);
      for (let k = 0; k < 3; k++) front.fillStyle(0xfff0bc).fillCircle(23 + k * 49, -56, 13);
    } else if (item === 'ball') {
      this.ball = front;
      front.fillStyle(COLORS.ink).fillCircle(0, 0, 60).fillStyle(0x4994dd).fillCircle(0, 0, 53);
      front.fillStyle(0xffdb64).fillEllipse(0, 0, 105, 36).fillEllipse(0, 0, 36, 105);
      front.fillStyle(0xffffff).fillCircle(0, 0, 17);
    } else if (item === 'trampoline') {
      for (const dx of [-130, 130]) marker(back, [[dx, -48], [dx, 32]], 19, COLORS.ink);
      back.fillStyle(0x24896c).fillEllipse(0, -37, 386, 91).fillStyle(0x6edd9a).fillEllipse(0, -55, 386, 86);
      back.fillStyle(0x374460).fillEllipse(0, -55, 332, 58);
    } else {
      back.fillStyle(0xfff0b5).fillEllipse(0, -90, 402, 148).fillStyle(0x47c3ee).fillEllipse(0, -90, 363, 115);
      front.fillStyle(0x49b8df).fillRoundedRect(-199, -79, 398, 110, 50);
      front.fillStyle(0x9feafa).fillEllipse(0, -66, 395, 65);
      for (let k = -2; k <= 2; k++) front.fillStyle(0xffffff).fillCircle(k * 65, -28, 12);
    }
    return [back, front];
  }

  private paint(box: Phaser.GameObjects.Graphics, color: number): void {
    const { width, height } = BUTTON;
    box.clear().fillStyle(color).fillRoundedRect(-width / 2, -height / 2, width, height, 32)
      .lineStyle(7, COLORS.ink).strokeRoundedRect(-width / 2, -height / 2, width, height, 32);
  }

  // A TV remote cannot point at a dino, so the button feeds one after the other
  private feedButton(): Phaser.GameObjects.Container {
    const box = this.add.graphics();
    this.paint(box, 0xffd9a0);
    const icon = miniSausage(this, 0.17).setPosition(41, 36);
    return this.add.container(buttonX(0), BUTTON.y, [box, this.label(0, -36, t().quest.feed, 44), this.label(-30, 37, '1', 45), icon])
      .setDepth(10).setSize(BUTTON.width, BUTTON.height).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.feed());
  }

  // Without an id it is the turn of the next one who is not eating
  private feed(id?: DinoId): void {
    const { dinos } = quest;
    if (!dinos.length) {
      this.say(t().quest.adopt);
      sounds.boo();
      return;
    }
    const free = (one: DinoId) => (this.meals.get(one) ?? 0) <= this.time.now;
    const next = dinos.map((_, i) => dinos[(this.lastFed + 1 + i) % dinos.length]).find(free);
    const eater = id ?? next;
    if (!eater || !free(eater)) return;
    if (quest.sausages === 0) {
      this.say(t().quest.noFood);
      // Being petted is free
      if (id) {
        this.view?.pet(id);
        sounds.collect();
      } else sounds.boo();
      return;
    }
    quest.sausages--;
    saveQuest();
    this.balance.setText(String(quest.sausages));
    this.meals.set(eater, this.time.now + MEAL_MS);
    this.lastFed = dinos.indexOf(eater);
    sounds.whoosh();
    this.view?.feed(eater);
    this.time.delayedCall(600, () => {
      sounds.munch();
      this.say(t().quest.fedAtHome(t().dinos[eater].name));
      const flat = this.residents[dinos.indexOf(eater)];
      if (flat) flat.chewing = this.time.now + 900;
    });
  }

  private station(item: Furniture, i: number): Phaser.GameObjects.Container {
    const x = buttonX(i + 1);
    const parts = this.view ? [] : this.flatStation(item, i);
    const box = this.add.graphics();
    const name = this.label(0, -36, t().quest.furniture[i], 44);
    const price = this.label(-30, 37, String(costs[item]), 45);
    const icon = miniSausage(this, 0.17).setPosition(41, 36);
    const button = this.add.container(x, BUTTON.y, [box, name, price, icon]).setDepth(10).setSize(BUTTON.width, BUTTON.height).setInteractive({ useHandCursor: true });
    const refresh = () => {
      const owned = quest.furniture.includes(item);
      for (const part of parts) part.setAlpha(owned ? 1 : 0.35);
      this.paint(box, owned ? 0xccecbc : 0xfff7dc);
      icon.setVisible(!owned);
      if (owned) price.setText('✓').setX(0);
    };
    refresh();
    return button.on('pointerdown', () => {
      if (!quest.furniture.includes(item)) {
        const missing = costs[item] - quest.sausages;
        if (missing > 0) {
          this.say(t().quest.missingFood(missing));
          sounds.boo();
          return;
        }
        quest.sausages -= costs[item];
        quest.furniture.push(item);
        saveQuest();
        this.balance.setText(String(quest.sausages));
        refresh();
        sounds.win();
      }
      this.say(this.hint());
      this.rotation.elapsed = 0;
      this.turn = quest.furniture.indexOf(item);
      this.assign(false, item);
    });
  }

  // Empty stations take turns too, so one dino can try everything.
  private assign(initial: boolean, selected?: Furniture): void {
    if (this.view) return this.view.assign(this.turn, initial, selected);
    const count = Math.max(this.residents.length, quest.furniture.length);
    this.residents.forEach((resident, i) => {
      const slot = (i + this.turn) % count;
      const activity = quest.furniture[slot];
      const { figure } = resident;
      const idle = this.residents.length - quest.furniture.length;
      const x = activity ? center(furniture.indexOf(activity)) + (activity === 'ball' ? 65 : 0)
        : (slot - quest.furniture.length + 1) * 1920 / (idle + 1);
      const y = activity ? 647 : 449;
      this.tweens.killTweensOf(figure);
      resident.activity = activity;
      resident.walking = !initial;
      figure.setDepth(activity ? 4 : 2).setAngle(0).setScale(activity ? 0.79 : 0.51);
      if (initial) figure.setPosition(x, y);
      else this.tweens.add({ targets: figure, x, y, duration: 930, ease: 'Sine.InOut', onComplete: () => resident.walking = false });
    });
  }

  override update(time: number, delta: number): void {
    if (!this.ready) return;
    if (this.view) return this.view.update(delta);
    const beat = time / 1000;
    this.sleep.setVisible(false);
    this.ball.setPosition(center(1) - 106, 705);
    for (const [i, resident] of this.residents.entries()) {
      const { figure, walking } = resident;
      const activity = walking ? undefined : resident.activity;
      const wave = Math.sin(beat * 4 + i);
      const sleeping = activity === 'bed';
      const jump = activity === 'trampoline' ? 1 - (2 * (beat % 1) - 1) ** 2 : 0;
      const step = walking ? Math.sin(beat * 22) * 31 : jump * 24;
      figure.turn('nearLeg', step);
      figure.turn('farLeg', -step);
      figure.turn('tail', wave * (sleeping ? 2 : 11));
      figure.turn('eye', 0, sleeping ? 0.09 : 1);
      figure.turn('arm', activity === 'pool' ? wave * 43 : -jump * 38);
      if (time < resident.chewing) figure.turn('jaw', -Math.abs(Math.sin(beat * 14)) * figure.jawAngle);
      else figure.turn('jaw', 0);
      if (walking) continue;
      figure.setAngle(sleeping ? -12 : activity === 'pool' ? wave * 7 : jump * 10);
      if (sleeping) {
        figure.setY(600 + wave * 3);
        this.sleep.setVisible(true).setY(515 + wave * 12);
      } else if (activity === 'ball') {
        const bounce = Math.abs(Math.sin(beat * 3));
        figure.setY(646 - (1 - bounce) * 24);
        figure.turn('nearLeg', (1 - bounce) * 45);
        this.ball.setPosition(center(1) - 96 - 42 * bounce, 701 - 152 * bounce).setAngle(beat * 150);
      } else if (activity === 'trampoline') figure.setY(591 - jump * 209);
      else if (activity === 'pool') figure.setY(639 + wave * 18);
      else figure.setY(449 + wave * 5);
    }
  }

  private label(x: number, y: number, text: string, size: number) {
    return this.add.text(x, y, text, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color: '#30273c',
      stroke: '#fff8e4', strokeThickness: 8 }).setOrigin(0.5);
  }

  remoteAbility() { this.view?.rotate(-1); }
  remoteSwitch() { this.view?.rotate(1); }

  remoteDefault() { return this.buttons[0]; }

  remoteBack(): boolean {
    this.scene.start('questMap', {});
    return true;
  }
}
