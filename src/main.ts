import * as Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { IntroScene } from './scenes/IntroScene';
import { IslandScene } from './scenes/IslandScene';
import { JungleScene } from './scenes/JungleScene';
import { unlockSound } from './sound';
import { load, state } from './state';
import { COLORS, HEIGHT, WIDTH } from './theme';

load();
window.addEventListener('pointerdown', unlockSound, { capture: true });
window.addEventListener('pointerup', unlockSound, { capture: true });

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.paper,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // The first one starts by itself
  scene: state.introSeen ? [IslandScene, IntroScene, BattleScene, JungleScene] : [IntroScene, IslandScene, BattleScene, JungleScene],
});

// Lets us inspect the running game while developing
if (import.meta.env.DEV) Object.assign(window, { game });
