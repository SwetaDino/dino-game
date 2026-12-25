import * as Phaser from 'phaser';
import { DINOS } from '../config';
import { curve, drawEgg, drawHeart, drawStraw, marker } from '../draw';
import { Dino } from '../objects/Dino';
import { sounds } from '../sound';
import { nextDino, save, state, type DinoId } from '../state';
import { COLORS, WIDTH } from '../theme';
import { FieldScene, groundAt } from './FieldScene';

const COMPANION_X = 480;
const WILD_X = 1250;

export class JungleScene extends FieldScene {
  private companion?: Dino;
  private wild?: Dino;
  private sign?: Phaser.GameObjects.Container;
  private fromIsland = false;
  // True while a dino is being fed
  private feeding = false;

  constructor() {
    super('jungle');
  }

  create(data: { fromIsland?: boolean }): void {
    this.fromIsland = data.fromIsland === true;
    this.companion = undefined;
    this.wild = undefined;
    this.sign = undefined;
    this.feeding = false;
    this.drawTrees();
    this.drawGround();
    this.addInterface('jungle');
    if (state.eggs > 0) this.addNest();
    this.showCompanion();
    this.drawDinoSlots((id) => this.choose(id), () => !this.feeding);
    this.wildDinoArrives();
  }

  // The egg from the first boss rests in a nest
  private addNest(): void {
    const egg = this.add.graphics({ y: -34 });
    drawEgg(egg);
    const straw = this.add.graphics();
    drawStraw(straw);
    const wobble = (): void => {
      if (!this.tweens.isTweening(egg)) this.tweens.add({ targets: egg, angle: { from: -9, to: 9 }, duration: 110, yoyo: true, repeat: 3, onComplete: () => egg.setAngle(0) });
    };
    this.add
      .container(865, groundAt(865) - 30, [egg, straw])
      .setDepth(3)
      .setSize(180, 190)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        wobble();
        this.say('Im Ei bewegt sich etwas …');
      });
    this.time.addEvent({ delay: 4000, loop: true, callback: wobble });
  }

  private showCompanion(): void {
    this.companion?.destroy();
    this.companion = undefined;
    if (!state.companion) return;
    this.companion = new Dino(this, COMPANION_X, groundAt(COMPANION_X), state.companion).faceRight();
    this.makeFriendly(this.companion);
  }

  private makeFriendly(dino: Dino): void {
    dino.off('pointerdown').on('pointerdown', () => dino.showHearts(3));
  }

  private choose(id: DinoId): void {
    if (this.companion?.info !== DINOS[id]) this.showCompanion();
    this.companion?.showHearts(3);
  }

  private wildDinoArrives(): void {
    const id = nextDino();
    if (!id) {
      this.say('Super! Du hast alle Dinos gezähmt!');
      return;
    }
    const dino = new Dino(this, WIDTH + 260, groundAt(WIDTH + 260), id);
    this.wild = dino;
    dino.walkTo(WILD_X, 1900, () => {
      dino.on('pointerdown', () => this.tapWild(id));
      this.showSign(this.priceSign(dino.info.cost));
      this.say(`${dino.info.article} ${dino.info.name} kommt vorbei und hat Hunger!`);
    });
  }

  private tapWild(id: DinoId): void {
    if (this.feeding) return;
    const { article, name, cost } = DINOS[id];
    if (state.slot !== 'sausage') {
      this.say('Nicht hauen! Nimm die Würstchen.');
    } else if (state.sausages < cost) {
      const missing = cost - state.sausages;
      this.say(`${article} ${name} will ${cost} Würstchen. Dir ${missing === 1 ? 'fehlt' : 'fehlen'} noch ${missing}!`);
    } else {
      this.tame(id);
    }
  }

  private tame(id: DinoId): void {
    const { article, name, cost } = DINOS[id];
    this.feeding = true;
    // Pay and save first: leaving during the animation must not lose anything
    state.sausages -= cost;
    state.tamed.push(id);
    state.companion = id;
    state.slot = 'dino';
    save();
    this.hud.refresh();
    this.sign?.destroy();
    // Show at most 15 flying sausages, otherwise they hide the dino
    const flying = Math.min(cost, 15);
    for (let i = 0; i < flying; i++) this.throwSausage((i * 1200) / flying);
    this.time.delayedCall(350, () => this.wild?.chew(1250));
    this.time.delayedCall(1700, () => {
      this.wild?.showHearts(10);
      sounds.win();
      this.showSign(this.heartSign());
      this.say(`${article} ${name} ist jetzt dein Freund und kämpft mit!`);
      this.hud.pulseTab(this.fromIsland ? 'island' : 'battle');
    });
    this.time.delayedCall(4200, () => this.joinYou());
  }

  // The new friend walks over to the left, the old companion makes room
  private joinYou(): void {
    const friend = this.wild;
    if (!friend) return;
    this.sign?.destroy();
    this.wild = undefined;
    const old = this.companion;
    old?.walkTo(-300, 1100, () => old.destroy());
    this.companion = friend;
    this.makeFriendly(friend);
    friend.walkTo(COMPANION_X, 1500, () => {
      friend.faceRight();
      this.refreshDinoSlots();
      this.feeding = false;
      if (this.fromIsland) {
        this.time.delayedCall(700, () => this.scene.start('island'));
        return;
      }
      this.wildDinoArrives();
    });
  }

  private throwSausage(delay: number): void {
    const { x, y } = this.hud.sausageSlot;
    const sausage = this.miniSausage().setPosition(x, y).setDepth(15);
    this.tweens.add({
      targets: sausage,
      x: WILD_X - 120,
      y: groundAt(WILD_X) - (this.wild?.tallness ?? 0) * 0.75,
      angle: 360,
      delay,
      duration: 450,
      onComplete: () => sausage.destroy(),
    });
  }

  private heartSign(): Phaser.GameObjects.Container {
    const heart = this.add.graphics();
    drawHeart(heart);
    return this.add.container(0, 0, [heart.setScale(1.6)]);
  }

  private showSign(sign: Phaser.GameObjects.Container): void {
    this.sign = sign.setPosition(WILD_X, groundAt(WILD_X) - (this.wild?.tallness ?? 0) - 85).setDepth(6);
    this.tweens.add({ targets: sign, scale: { from: 0, to: 1 }, duration: 300, ease: 'Back.Out' });
  }

  private drawTrees(): void {
    const g = this.add.graphics();
    for (const [x, width] of [[90, 90], [420, 60], [1330, 70], [1690, 100]]) {
      marker(g, curve([x, 120], [x + 45, 500], [x - 10, groundAt(x)], 24), width, COLORS.trunk);
    }
    // Bushes behind the ground line
    for (let x = 0; x <= WIDTH; x += 160) {
      g.fillStyle((x / 160) % 2 ? COLORS.leaf : COLORS.leafDark, 0.7);
      g.fillCircle(x, groundAt(x), 100 + ((x / 160) % 3) * 22);
    }
    // Hanging vines with leaves
    for (const [x, length] of [[620, 330], [1120, 280], [1520, 400], [1850, 340]]) {
      const vine = curve([x, 100], [x + 50, length / 2], [x, length]);
      marker(g, vine, 9, COLORS.leafDark);
      vine.forEach(([vx, vy], i) => {
        if (i % 3 === 0) g.fillEllipse(vx + (i % 2 ? 20 : -20), vy, 38, 18);
      });
    }
    // Leaf roof
    for (let x = 0; x <= WIDTH; x += 120) {
      g.fillStyle(COLORS.leafDark).fillCircle(x, 90, 130 + ((x / 120) % 3) * 14);
    }
    for (let x = 60; x <= WIDTH; x += 120) {
      g.fillStyle(COLORS.leaf).fillCircle(x, 50, 125);
    }
  }
}
