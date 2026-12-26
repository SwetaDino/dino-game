import * as Phaser from 'phaser';
import { usingRemote } from '../inputMode';
import { COLORS, LEFT, RIGHT } from '../theme';

const RADIUS = 155;
const TRAVEL = 105;
export const STRIKE = { x: RIGHT - 192, y: 690 };

// A separate finger owns the stick until release, even outside the circle.
export class TouchPad {
  private finger?: Phaser.Input.Pointer;
  private readonly base: Phaser.GameObjects.Graphics;
  private readonly thumb: Phaser.GameObjects.Graphics;
  private readonly strike?: Phaser.GameObjects.Graphics;

  static supported(scene: Phaser.Scene): boolean {
    return scene.sys.game.device.input.touch && !new URLSearchParams(location.search).has('tv');
  }

  static create(scene: Phaser.Scene, attack?: () => void): TouchPad | undefined {
    if (!TouchPad.supported(scene)) return;
    if (scene.input.manager.pointersTotal < 3) scene.input.addPointer(1);
    return new TouchPad(scene, attack);
  }

  private constructor(scene: Phaser.Scene, private attack?: () => void) {
    const disc = (x: number, radius: number) => scene.add.graphics({ x, y: STRIKE.y }).setDepth(16)
      .fillStyle(0x192638, 0.42).fillCircle(0, 0, radius)
      .lineStyle(9, COLORS.ink, 0.45).strokeCircle(0, 0, radius + 3)
      .lineStyle(6, 0xffffff, 0.9).strokeCircle(0, 0, radius);
    this.base = disc(LEFT + 200, RADIUS);
    for (let i = 0; i < 4; i++) {
      this.base.fillStyle(0xffffff, 0.9).fillTriangle(-23, -100, 0, -130, 23, -100);
      this.base.rotateCanvas(Math.PI / 2);
    }
    this.thumb = scene.add.graphics({ x: this.base.x, y: this.base.y }).setDepth(17)
      .fillStyle(0xffffff, 0.88).fillCircle(0, 0, 59)
      .lineStyle(6, COLORS.ink, 0.75).strokeCircle(0, 0, 59)
      .fillStyle(0xffffff).fillEllipse(-15, -23, 42, 23);
    if (attack) {
      this.strike = disc(STRIKE.x, 106);
      for (const x of [-35, 0, 35]) {
        this.strike.fillStyle(0xffffff).fillTriangle(x + 24, -54, x + 44, -44, x - 38, 58);
      }
    }
    scene.input.on('pointerup', this.release, this);
    scene.input.on('pointerupoutside', this.release, this);
    scene.events.on(Phaser.Scenes.Events.SLEEP, this.reset, this);
    scene.events.on(Phaser.Scenes.Events.PAUSE, this.reset, this);
    scene.game.events.on(Phaser.Core.Events.BLUR, this.reset, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.game.events.off(Phaser.Core.Events.BLUR, this.reset, this);
      scene.events.off(Phaser.Scenes.Events.SLEEP, this.reset, this);
      scene.events.off(Phaser.Scenes.Events.PAUSE, this.reset, this);
    });
    this.read();
  }

  get held(): boolean {
    return !!this.finger?.isDown;
  }

  press(pointer: Phaser.Input.Pointer): boolean {
    const { x, y } = this.base.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const inside = (disc: Phaser.GameObjects.Graphics, radius: number) =>
      Math.hypot(x - disc.x, y - disc.y) <= radius;
    if (inside(this.base, RADIUS + 16)) {
      this.finger ??= pointer;
      return true;
    }
    if (this.strike && inside(this.strike, 122)) {
      this.strike.setScale(0.86);
      this.strike.scene.tweens.add({ targets: this.strike, scale: 1, duration: 130 });
      this.attack?.();
      return true;
    }
    return false;
  }

  private release(pointer: Phaser.Input.Pointer): void {
    if (pointer === this.finger) this.reset();
  }

  reset(): void {
    this.finger = undefined;
    this.thumb.setPosition(this.base.x, this.base.y);
  }

  read() {
    const visible = !usingRemote();
    this.base.setVisible(visible).setAlpha(this.finger ? 1 : 0.72);
    this.thumb.setVisible(visible).setAlpha(this.finger ? 1 : 0.73);
    this.strike?.setVisible(visible).setAlpha(0.8);
    if (!visible || !this.finger?.isDown) {
      if (this.finger) this.reset();
      return;
    }
    // Phaser may reset worldX to screen coordinates between touch events.
    const { x, y } = this.base.scene.cameras.main.getWorldPoint(this.finger.x, this.finger.y);
    const dx = x - this.base.x;
    const dy = y - this.base.y;
    const reach = Math.max(TRAVEL, Math.hypot(dx, dy));
    this.thumb.setPosition(this.base.x + TRAVEL * dx / reach, this.base.y + TRAVEL * dy / reach);
    // Keep straight walking forgiving, with fine steering near the centre.
    const axis = (v: number) => Math.sign(v) * Math.max(0, (Math.abs(v) / reach - 0.17) / 0.83);
    return { turn: axis(dx), go: axis(-dy) * (dy > 0 ? 0.6 : 1) };
  }
}
