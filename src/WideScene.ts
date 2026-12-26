import * as Phaser from 'phaser';
import { tidyPictures } from './pictures';
import { LEFT } from './theme';

// Keeps x = 0 at the same place in the middle part of wide screens, see theme.ts
export class WideScene extends Phaser.Scene {
  init(): void {
    this.cameras.main.setScroll(LEFT, 0);
    tidyPictures(this);
  }
}
