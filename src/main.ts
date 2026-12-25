import * as Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { IntroScene } from './scenes/IntroScene';
import { IslandScene } from './scenes/IslandScene';
import { JungleScene } from './scenes/JungleScene';
import { QuestMapScene } from './quest/QuestMapScene';
import { QuestScene } from './quest/QuestScene';
import { EndScene } from './quest/EndScene';
import { RainbowScene } from './quest/RainbowScene';
import { startRemote } from './remote';
import { loadFont } from './loadFont';
import { loadQuest } from './quest/progress';
import { unlockSound } from './sound';
import { load } from './state';
import { COLORS, HEIGHT, WIDTH } from './theme';
import { translatePage } from './texts';

load();
loadQuest();
translatePage();
window.addEventListener('pointerdown', unlockSound, { capture: true });
window.addEventListener('pointerup', unlockSound, { capture: true });

await loadFont();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.paper,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // The first one starts by itself
  scene: [IntroScene, IslandScene, BattleScene, JungleScene, QuestMapScene, QuestScene, RainbowScene, EndScene],
});

startRemote(game);

// Lets us inspect the running game while developing
if (import.meta.env.DEV) Object.assign(window, { game });
