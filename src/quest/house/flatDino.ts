import * as T from 'three';
import { RIGS, type Part } from '../../objects/dinoRigs';
import { drawSeatedHat } from '../../objects/hats';
import { bake } from '../../objects/islandArt';
import type { DinoId } from '../../state';
import { quest } from '../progress';
import { at, group } from './shapes';

// Keep the original marker strokes on upright cutouts in the room. Bake each
// moving part once so walking and blinking need no new textures per frame.
export function flatDino(scene: Phaser.Scene, parent: T.Group, id: DinoId) {
  const rig = RIGS[id];
  const hat = quest.wearing[id];
  const parts: Partial<Record<Part, T.Group>> = {};
  const root = group(parent);
  const arm = id === 'microraptor' ? 'wing' : 'arm';
  let depth = 0;
  function layer(part: Part, x: number, y: number, w: number, h: number) {
    const [px, py] = rig.pivots[part] ?? [0, 0];
    const pivot = group(root, px / 100, (134 - py) / 100, depth);
    depth += 0.008;
    parts[part] = pivot;
    const key = 'house-flat-' + id + '-' + part + (part === 'body' && hat ? '-' + hat : '');
    bake(scene, key, w, h, 1, g => {
      g.translateCanvas(-x, -y);
      for (const [name, draw] of rig.layers) {
        if (part === name || (part === 'body' && (name === 'jaw' || name === 'head'))) draw(g);
      }
      if (part === 'body' && hat) drawSeatedHat(g, id, hat);
    });
    const map = new T.CanvasTexture(scene.textures.get(key).getSourceImage() as HTMLCanvasElement);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = at(pivot, new T.Mesh(new T.PlaneGeometry(w / 100, h / 100),
      new T.MeshBasicMaterial({ map, alphaTest: 0.35, side: T.DoubleSide })), (x - px) / 100, (py - y) / 100, 0);
    mesh.castShadow = true;
  }
  layer('farLeg', -10, 78, 140, 160);
  layer('tail', 130, 20, 260, 230);
  layer('body', -54, -111, 390, 420);
  layer('nearLeg', 50, 64, 154, 182);
  layer(arm, -18, 30, 266, 136);
  layer('eye', -80, -110, 96, 76);
  return { root, far: parts.farLeg!, near: parts.nearLeg!, eye: parts.eye!, arm: parts[arm]!, tail: parts.tail! };
}
