import * as Phaser from 'phaser';

// Held upright, a phone shows the game lying on its side, see #game in index.html.
// Phaser finds the touched spot by itself, but it measures the outline on the screen,
// where width and height are swapped. Here it gets the sizes from before the turn.
const upright = window.matchMedia('(orientation: portrait) and (pointer: coarse)');

export function supportTurnedPicture(): void {
  const scale = Phaser.Scale.ScaleManager.prototype;
  const { getParentBounds, updateCenter } = scale;

  scale.getParentBounds = function (this: Phaser.Scale.ScaleManager): boolean {
    if (!upright.matches) return getParentBounds.call(this);
    const { clientWidth, clientHeight } = this.parent as HTMLElement;
    if (this.parentSize.width !== clientWidth || this.parentSize.height !== clientHeight) {
      this.parentSize.setSize(clientWidth, clientHeight);
      return true;
    }
    if (!this.canvas) return false;
    const { left, top } = this.canvas.getBoundingClientRect();
    return left + window.scrollX !== this.canvasBounds.x || top + window.scrollY !== this.canvasBounds.y;
  };

  scale.updateCenter = function (this: Phaser.Scale.ScaleManager): void {
    if (!upright.matches) return updateCenter.call(this);
    const { style } = this.canvas;
    style.marginLeft = Math.floor((this.parentSize.width - this.displaySize.width) / 2) + 'px';
    style.marginTop = Math.floor((this.parentSize.height - this.displaySize.height) / 2) + 'px';
  };
}
