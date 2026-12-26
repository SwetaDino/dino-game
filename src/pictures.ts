import * as Phaser from 'phaser';

// Pictures painted while the game runs. A TV box has little memory, so each scene
// lets go of the ones that only an earlier scene needed.
const painted = new Set<string>();
const needed = new Set<string>();

// Call this before painting a picture. True when it is still there from before.
export function hasPicture(scene: Phaser.Scene, key: string): boolean {
  // The portraits are small and on nearly every screen
  if (!key.startsWith('portrait-')) painted.add(key);
  needed.add(key);
  return scene.textures.exists(key);
}

// Another scene can wait behind this one, like a level behind the album. It keeps its pictures.
const isAlone = (scene: Phaser.Scene): boolean =>
  scene.scene.manager.scenes.every((other) => {
    const { status } = other.sys.settings;
    return other === scene || status < Phaser.Scenes.START || status > Phaser.Scenes.SLEEPING;
  });

// Called when a scene starts. After it has built itself up, all pictures it did not ask for are thrown away.
export function tidyPictures(scene: Phaser.Scene): void {
  if (!isAlone(scene)) return;
  needed.clear();
  scene.events.once(Phaser.Scenes.Events.CREATE, () => {
    for (const key of painted) {
      if (needed.has(key)) continue;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      painted.delete(key);
    }
  });
}
