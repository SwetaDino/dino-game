import * as Phaser from 'phaser';
import { HouseScene } from './quest/HouseScene';
import { AlbumScene } from './quest/AlbumScene';
import { DanceScene } from './scenes/DanceScene';
import { BattleScene } from './scenes/BattleScene';
import { IntroScene } from './scenes/IntroScene';
import { IslandScene } from './scenes/IslandScene';
import { QuestMapScene } from './quest/QuestMapScene';
import { QuestScene } from './quest/QuestScene';
import { EndScene } from './quest/EndScene';
import { NestScene } from './quest/NestScene';
import { WardrobeScene } from './quest/WardrobeScene';
import { startFullscreen } from './fullscreen';
import { startRemote } from './remote';
import { loadFont } from './loadFont';
import { loadQuest } from './quest/progress';
import { unlockSound } from './sound';
import { load } from './state';
import { COLORS, FULL_WIDTH, HEIGHT } from './theme';
import { translatePage } from './texts';
import { supportTurnedPicture } from './turnedPicture';

loadQuest();
load();
translatePage();
window.addEventListener('pointerdown', unlockSound, { capture: true });
window.addEventListener('pointerup', unlockSound, { capture: true });
startFullscreen();
supportTurnedPicture();

// Keep the original drawings available on devices without WebGL 2.
Promise.all([
  loadFont(),
  import('./objects/dinoModels').then(m => m.installDinoModels()).catch(console.warn),
]).then(startGame);

function startGame() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: FULL_WIDTH,
    height: HEIGHT,
    backgroundColor: COLORS.paper,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    // The first one starts by itself
    scene: [IntroScene, IslandScene, BattleScene, QuestMapScene, QuestScene, NestScene, WardrobeScene, EndScene, AlbumScene, DanceScene, HouseScene],
  });

  startRemote(game);

  // Lets us inspect the running game while developing
  if (import.meta.env.DEV) Object.assign(window, { game });
}
