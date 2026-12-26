import * as Phaser from 'phaser';
import { ABILITY_CHARGE, AXE, BOSS, DINOS, ISLAND, RAGE_MS, SAUSAGES, XXL_SAUSAGE } from '../config';
import { drawHeart } from '../draw';
import { useAbility } from '../objects/abilities';
import { Dino } from '../objects/Dino';
import { drawFightView } from '../objects/fightView';
import { FirstPersonAxe } from '../objects/FirstPersonAxe';
import { panHit } from '../objects/panHit';
import { DINO_CLOSENESS, Sausage, type SausageLook } from '../objects/Sausage';
import { feetAt } from '../perspective';
import { playSuperShow } from '../objects/superShow';
import { rumble } from '../rumble';
import { sounds } from '../sound';
import { countXxlTime, journey, nextDino, save, state, starterSausageHp, xxlHasCome, xxlIsDue } from '../state';
import { FONT, HEIGHT, WIDTH } from '../theme';
import { AbilityButton } from '../ui/AbilityButton';
import { DinoPov } from '../quest/DinoPov';
import { addHeart, quest } from '../quest/progress';
import { addViewButtons, toggleView, type ViewControl } from '../ui/panels';
import { FieldScene } from './FieldScene';
import { t } from '../texts';

// Time the dino needs to jump to a sausage
const DINO_JUMP_MS = 150;
const DINO_X = 250;
// The XXL sausage and the boss always stands in the middle
const XXL_PLACE = Math.floor(SAUSAGES.onField / 2);

export class BattleScene extends FieldScene {
  private sausages: (Sausage | undefined)[] = [];
  private lastHitAt = 0;
  // Middle of the path on the screen
  private middle = 0;
  private axe!: FirstPersonAxe;
  private companion?: Dino;
  private abilityButton?: AbilityButton;
  private usingAbility = false;
  private rageUntil = 0;
  private bossFight = false;
  private fromIsland = false;
  // Number of the island gang you fight, undefined in the endless fight
  private gang?: number;
  // Sausages of the gang that still have to appear, and those not yet collected
  private gangWaiting = 0;
  private gangLeft = 0;
  // Your own head when you look through the eyes of the dino
  private pov?: DinoPov;
  private scenery: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('battle');
  }

  create(data: { boss?: boolean; fromIsland?: boolean; gang?: number }): void {
    this.bossFight = data.boss === true;
    this.fromIsland = data.fromIsland === true;
    this.gang = data.gang;
    this.gangLeft = ISLAND.gangSize;
    this.gangWaiting = Math.max(0, ISLAND.gangSize - SAUSAGES.onField);
    this.usingAbility = false;
    this.rageUntil = 0;
    this.pov = undefined;
    this.scenery = [];
    this.drawView();
    this.sausages = [];
    this.lastHitAt = 0;
    // Sausages are no weapon
    if (state.slot !== 'axe') state.slot = state.companion ? 'dino' : 'axe';
    this.addInterface(this.bossFight ? 'boss' : 'battle');
    this.hud.onDinoAgain = () => this.nextDino();
    if (state.companion) addViewButtons(this, control => this.changeView(control));
    this.axe = new FirstPersonAxe(this);
    this.companion = undefined;
    this.abilityButton = undefined;
    this.bringDino();
    if (this.bossFight) this.spawn(XXL_PLACE, 'knight');
    else for (let place = 0; place < Math.min(SAUSAGES.onField, this.gang === undefined ? Infinity : ISLAND.gangSize); place++) this.spawn(place);
    // A tap next to the sausages is a miss, and they find that very funny
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length > 0 || state.slot === 'sausage') return;
      if (state.slot === 'axe') {
        this.axe.swing(pointer.worldX, pointer.worldY);
        sounds.whoosh();
      }
      Phaser.Utils.Array.GetRandom(this.sausages.filter((s) => s && s.hp > 0))?.laugh();
    });
    if (this.bossFight) sounds.boss();
    if (this.bossFight) this.say(t().bossGuards);
    else if (this.gang !== undefined) this.say(t().gangAppears);
    else if (this.canTame()) this.announceTaming();
    else this.say(state.companion ? t().whoFights(state.companion) : t().tapSausages);
  }

  protected override leaveField(): void {
    if (this.gang !== undefined || this.fromIsland) this.scene.start('island');
    else super.leaveField();
  }

  private drawView(): void {
    // The dino needs room on the left
    this.middle = state.companion && !quest.ownEyes ? 1060 : WIDTH / 2;
    this.tweens.killTweensOf(this.scenery);
    for (const thing of this.scenery) thing.destroy();
    const before = new Set(this.children.list);
    drawFightView(this, this.middle, this.bossFight);
    this.scenery = this.children.list.filter((thing) => !before.has(thing));
  }

  private bringDino(): void {
    const id = state.companion;
    if (!id) return;
    const { kind } = DINOS[id].ability;
    // Through its own eyes the dino itself is hidden. Its shock waves then start right in front of you.
    const x = quest.ownEyes && (kind === 'stomp' || kind === 'roar') ? WIDTH / 2 : DINO_X;
    const dino = new Dino(this, x, feetAt(1 / DINO_CLOSENESS), id, quest.flatDinos).faceRight();
    this.companion = dino;
    if (quest.ownEyes) {
      dino.setVisible(false).disableInteractive();
      this.pov = new DinoPov(this, id);
    } else dino.on('pointerdown', () => dino.showHearts(3));
    this.abilityButton = new AbilityButton(this, id, t().dinos[id].ability, () => this.startAbility());
  }

  private nextDino(): void {
    if (this.usingAbility || state.tamed.length < 2) return;
    const id = state.tamed[(state.tamed.findIndex((dino) => dino === state.companion) + 1) % state.tamed.length];
    state.companion = id;
    save();
    this.hud.showDino(id);
    this.rebuildView();
    this.say(t().comesAlong(id));
  }

  private changeView(control: ViewControl): void {
    if (!this.companion || this.usingAbility) return;
    const message = toggleView(control);
    if (control === 'eye' || !quest.ownEyes) this.rebuildView();
    this.say(message);
  }

  private rebuildView(): void {
    this.companion?.destroy();
    this.pov?.destroy();
    this.abilityButton?.destroy();
    this.companion = undefined;
    this.pov = undefined;
    this.abilityButton = undefined;
    this.drawView();
    for (const sausage of this.sausages) sausage?.setMiddle(this.middle);
    this.bringDino();
  }

  // Your mouth snaps at a sausage
  private biteFromView(sausage: Sausage, duration: number): void {
    this.pov?.hit(sausage.x, sausage.y - 40 * sausage.scale, sausage.scale * 1.1, duration);
  }

  override update(_time: number, delta: number): void {
    this.axe.update(delta);
    if (this.pov) this.pov.away = state.slot !== 'dino' && !this.usingAbility;
    this.pov?.update(delta, false);
    for (const sausage of this.sausages) sausage?.walk(Math.min(delta, 50));
    const middle = this.sausages[XXL_PLACE];
    if (this.bossFight || !this.companion || middle?.look === 'xxl') return;
    countXxlTime(Math.min(delta, 50));
    // In a gang it takes the place of another sausage, so the number of sausages stays right
    if (!xxlIsDue() || (this.gang !== undefined && !(middle && middle.hp > 0))) return;
    xxlHasCome();
    this.spawnXxl();
  }

  // The closest sausage
  remoteDefault(): Sausage | undefined {
    return this.sausages.filter((s): s is Sausage => s !== undefined && s.hp > 0).sort((a, b) => b.closeness - a.closeness)[0];
  }

  // Your own dino only shows hearts, it would be in the way.
  // The buttons at the top would end the fight by accident, they are only in the menu.
  remoteIgnores(target: Phaser.GameObjects.Container): boolean {
    return target === this.companion || (target.depth >= 10 && target.y < 300);
  }

  remoteSwing(chosen: Phaser.GameObjects.Container | undefined): Sausage | undefined | null {
    if (state.slot !== 'axe') return null;
    return chosen instanceof Sausage ? chosen : this.remoteDefault();
  }

  remoteAbility(): void {
    this.startAbility();
  }

  private spawnXxl(): void {
    this.sausages[XXL_PLACE]?.runAway();
    this.sausages[XXL_PLACE] = undefined;
    this.spawn(XXL_PLACE, 'xxl');
    this.cameras.main.shake(500, 0.008);
    sounds.boss();
    this.say(t().xxlComes);
  }

  private spawn(place: number, look: SausageLook = 'normal'): void {
    // The XXL sausage may have taken this place in the meantime
    if (this.sausages[place]) return;
    const side = (place - (SAUSAGES.onField - 1) / 2) * (this.companion ? 440 : 520);
    const { hp, size } = this.measure(look);
    const sausage = new Sausage(this, this.middle, side, hp, size, look);
    sausage.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.attack(sausage, pointer));
    this.sausages[place] = sausage;
  }

  private measure(look: SausageLook): { hp: number; size: number } {
    if (look === 'xxl') return { hp: XXL_SAUSAGE.hp, size: XXL_SAUSAGE.size };
    if (look === 'knight') {
      return { hp: BOSS.hitsNeeded * (AXE.damage + (this.companion?.info.damage ?? 0)), size: BOSS.size };
    }
    const kind = this.pickKind();
    return { hp: Math.round(starterSausageHp() * kind.hp), size: kind.size };
  }

  private pickKind(): (typeof SAUSAGES.kinds)[number] {
    let roll = Math.random() * SAUSAGES.kinds.reduce((sum, kind) => sum + kind.chance, 0);
    return SAUSAGES.kinds.find((kind) => (roll -= kind.chance) < 0) ?? SAUSAGES.kinds[0];
  }

  private attack(sausage: Sausage, pointer: Phaser.Input.Pointer): void {
    if (state.slot === 'dino') {
      this.dinoAttack(sausage);
      return;
    }
    if (state.slot !== 'axe') {
      this.say(t().takeAxe);
      sausage.laugh();
      return;
    }
    if (this.time.now - this.lastHitAt < AXE.cooldownMs) return;
    this.lastHitAt = this.time.now;
    this.axe.swing(pointer.worldX, pointer.worldY, sausage.closeness * 1.2);
    if (!sausage.inReach) {
      sounds.whoosh();
      this.showText(pointer.worldX, pointer.worldY, t().tooFar);
      return;
    }
    sounds.bong();
    panHit(this, pointer.worldX, pointer.worldY - 90 * sausage.closeness, 260 * sausage.closeness);
    this.strike(sausage, AXE.damage, pointer.worldX, pointer.worldY);
    this.chargeAbility();
  }

  // The dino runs there by itself, it reaches every distance
  private dinoAttack(sausage: Sausage): void {
    const dino = this.companion;
    if (!dino || this.usingAbility || sausage.hp <= 0) return;
    if (this.time.now - this.lastHitAt < AXE.dinoCooldownMs) return;
    this.lastHitAt = this.time.now;
    this.chargeAbility();
    if (this.pov) {
      this.biteFromView(sausage, DINO_JUMP_MS);
      sounds.bite();
    } else dino.jumpAt(sausage.biteSpot(dino), DINO_JUMP_MS);
    this.time.delayedCall(DINO_JUMP_MS, () => {
      this.strike(sausage, dino.info.damage, sausage.x + 60, sausage.y - 40);
    });
  }

  private strike(sausage: Sausage, baseDamage: number, x: number, y: number, byAbility = false): void {
    if (sausage.hp <= 0) return;
    if (sausage.shielded) {
      rumble(60);
      sausage.hitShield(byAbility);
      this.showText(x, y, sausage.shielded ? t().shieldHolds : t().shieldBreaks);
      return;
    }
    const damage = Math.round(baseDamage * (this.time.now < this.rageUntil ? 2 : 1));
    this.showText(x, y, `-${damage}`);
    const defeated = sausage.hit(damage);
    rumble(defeated ? 350 : 130);
    if (sausage.shielded) this.say(t().shielded(this.companion !== undefined));
    if (defeated) this.collect(sausage, this.sausages.indexOf(sausage));
  }

  private chargeAbility(): void {
    if (!this.abilityButton || this.usingAbility || state.charge >= ABILITY_CHARGE) return;
    state.charge++;
    this.abilityButton.refresh();
  }

  private startAbility(): void {
    const dino = this.companion;
    if (!dino || this.usingAbility) return;
    if (state.charge < ABILITY_CHARGE) {
      this.say(t().abilityLoads(ABILITY_CHARGE - state.charge));
      return;
    }
    const targets = this.sausages.filter((s): s is Sausage => s !== undefined && s.hp > 0);
    if (targets.length === 0) return;
    const { power, kind } = dino.info.ability;
    state.charge = 0;
    // The axe goes down, so it does not hit the dino
    state.slot = 'dino';
    this.hud.refresh();
    this.usingAbility = true;
    this.abilityButton?.refresh();
    this.say(`${t().dinos[state.companion!].ability}!`);
    const enrage = (): void => {
      this.rageUntil = this.time.now + RAGE_MS;
      this.say(t().rage);
    };
    const done = (): void => {
      this.usingAbility = false;
    };
    if (this.pov) {
      // Through your own eyes it fills the whole screen
      const strongest = targets.reduce((a, b) => (b.hp > a.hp ? b : a));
      const victims = kind === 'combo' || kind === 'slash' ? [strongest] : targets;
      playSuperShow({
        scene: this,
        id: state.companion!,
        pov: this.pov,
        hit: (last) => {
          for (const target of victims) this.strike(target, dino.info.damage * power, target.x + 40, target.y - 60, true);
          if (last && kind === 'roar') enrage();
        },
        done,
      });
      return;
    }
    sounds.roar(dino.info.damage, true);
    useAbility({
      scene: this,
      dino,
      targets,
      hit: (target) => {
        this.strike(target, dino.info.damage * power, target.x + 40, target.y - 60, true);
      },
      enrage,
      done,
    });
  }

  private canTame(): boolean {
    const next = nextDino();
    return !this.bossFight && this.gang === undefined && next !== undefined && this.hud.shownCount >= DINOS[next].cost;
  }

  private announceTaming(): void {
    const next = nextDino();
    if (!next) return;
    this.say(t().enoughSausages(DINOS[next].cost));
  }

  private collect(sausage: Sausage, place: number): void {
    this.sausages[place] = undefined;
    // Save right away, so the sausage is not lost when leaving the field
    const amount = { normal: 1, xxl: XXL_SAUSAGE.reward, knight: BOSS.reward }[sausage.look];
    const heart = sausage.look === 'knight' && addHeart();
    state.sausages += amount;
    save();
    this.hud.flying += amount;
    this.tweens.add({
      targets: sausage,
      x: this.hud.sausageSlot.x,
      y: this.hud.sausageSlot.y,
      scale: 0.2,
      delay: 700,
      duration: 450,
      ease: 'Cubic.In',
      onStart: () => sausage.setDepth(15),
      onComplete: () => {
        sausage.destroy();
        const before = this.hud.shownCount;
        this.hud.flying -= amount;
        this.hud.refresh();
        this.hud.bumpCount();
        sounds.collect();
        if (sausage.look === 'knight') {
          this.celebrate(heart);
          return;
        }
        if (this.gang !== undefined) {
          this.gangLeft--;
          if (this.gangLeft === 0) this.finishGang(this.gang);
          else if (amount > 1) this.say(t().xxlBeaten(amount));
          return;
        }
        const next = nextDino();
        if (next && before < DINOS[next].cost && this.canTame()) this.announceTaming();
        else if (amount > 1) this.say(t().xxlBeaten(amount));
      },
    });
    if (this.bossFight) return;
    if (this.gang !== undefined && this.gangWaiting-- <= 0) return;
    this.time.delayedCall(700 + SAUSAGES.respawnMs, () => this.spawn(place));
  }

  private finishGang(gang: number): void {
    journey.gangsBack[gang] = Date.now() + ISLAND.gangReturns * 1000;
    sounds.win();
    (this.pov ?? this.companion)?.showHearts(6);
    this.say(t().gangBeaten);
    this.time.delayedCall(2200, () => this.leaveField());
  }

  private celebrate(withHeart: boolean): void {
    sounds.win();
    (this.pov ?? this.companion)?.showHearts(8);
    this.say(t().bossBeaten(withHeart));
    if (withHeart) {
      const heart = this.add.graphics({ x: WIDTH / 2, y: HEIGHT / 2 }).setDepth(19).setScale(0);
      drawHeart(heart);
      this.tweens.add({ targets: heart, scale: 5, duration: 600, ease: 'Back.Out' });
      this.tweens.add({ targets: heart, angle: { from: -8, to: 8 }, duration: 250, yoyo: true, repeat: -1 });
    }
    this.time.delayedCall(4000, () => this.leaveField());
  }

  private showText(x: number, y: number, content: string): void {
    const text = this.add
      .text(x - 60, y - 60, content, { fontFamily: FONT, fontSize: '60px', color: '#e8413c', fontStyle: 'bold', stroke: '#ffffff', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(17);
    this.tweens.add({ targets: text, y: y - 170, alpha: 0, duration: 700, onComplete: () => text.destroy() });
  }
}
