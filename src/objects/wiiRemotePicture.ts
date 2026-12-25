import * as Phaser from 'phaser';
import { COLORS, FONT } from '../theme';
import { t } from '../texts';

const X = 960;
const TOP = 275;
const LINE = 0x8a8f98;

// A Wii Remote with a sign at every button that does something
export function drawWiiRemote(scene: Phaser.Scene): void {
  const lines = scene.add.graphics();
  const g = scene.add.graphics();
  const label = (x: number, y: number, content: string, size: number, color = '#2b2b2b'): Phaser.GameObjects.Text =>
    scene.add.text(x, y, content, { fontFamily: FONT, fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5);
  const round = (x: number, y: number, radius: number, sign: string, color = 0xffffff): void => {
    g.fillStyle(color).fillCircle(x, y, radius).lineStyle(6, COLORS.ink).strokeCircle(x, y, radius);
    label(x, y, sign, radius * 1.1);
  };

  // The trigger is on the back, so only its edge looks out
  g.fillStyle(0xd5d9de).fillRoundedRect(X - 142, 455, 80, 130, 26).lineStyle(6, COLORS.ink).strokeRoundedRect(X - 142, 455, 80, 130, 26);
  g.fillStyle(0xffffff).fillRoundedRect(X - 110, TOP, 220, 780, 44).lineStyle(9, COLORS.ink).strokeRoundedRect(X - 110, TOP, 220, 780, 44);
  label(X - 125, 520, 'B', 30);
  g.fillStyle(0xe4e7ea).lineStyle(6, COLORS.ink);
  const cross = [[-22, -66], [22, -66], [22, -22], [66, -22], [66, 22], [22, 22], [22, 66], [-22, 66], [-22, 22], [-66, 22], [-66, -22], [-22, -22]]
    .map(([x, y]) => new Phaser.Math.Vector2(X + x, 375 + y));
  g.fillPoints(cross, true).strokePoints(cross, true, true);
  round(X, 520, 46, 'A', 0xe4e7ea);
  round(X - 66, 655, 25, '−');
  round(X, 655, 25, '⌂');
  round(X + 66, 655, 25, '+');
  round(X, 850, 34, '1');
  round(X, 950, 34, '2');

  // From the button to a sign on the left or right side
  const sign = (fromX: number, y: number, left: boolean, content: string, signY = y): void => {
    const edge = X + (left ? -240 : 240);
    lines.lineStyle(7, LINE).lineBetween(fromX, y, edge, signY);
    const text = label(0, signY, content, 42);
    const width = text.width + 56;
    text.setX(edge + ((left ? -1 : 1) * width) / 2);
    const box = scene.add.graphics();
    box.fillStyle(0xffffff).fillRoundedRect(text.x - width / 2, signY - 42, width, 84, 24);
    box.lineStyle(6, COLORS.ink).strokeRoundedRect(text.x - width / 2, signY - 42, width, 84, 24);
    text.setDepth(1);
  };
  const texts = t().wiiButtons;
  sign(X - 60, 375, true, texts.cross);
  sign(X - 140, 520, true, texts.b);
  sign(X - 88, 655, true, texts.minus);
  sign(X + 44, 520, false, texts.a);
  sign(X + 88, 655, false, texts.menu);
  sign(X + 20, 690, false, texts.home, 785);
  const swing = label(430, 890, texts.swing, 42).setAlign('center').setDepth(1);
  const box = scene.add.graphics();
  box.fillStyle(COLORS.mustard).fillRoundedRect(430 - swing.width / 2 - 34, 890 - swing.height / 2 - 24, swing.width + 68, swing.height + 48, 30);
  box.lineStyle(6, COLORS.ink).strokeRoundedRect(430 - swing.width / 2 - 34, 890 - swing.height / 2 - 24, swing.width + 68, swing.height + 48, 30);
}
