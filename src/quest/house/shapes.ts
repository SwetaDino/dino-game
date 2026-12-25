import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function at<O extends T.Object3D>(parent: T.Object3D, child: O, x: number, y: number, z: number): O {
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}

export const group = (p: T.Object3D, x = 0, y = 0, z = 0) => at(p, new T.Group(), x, y, z);

// Geometries and paints are shared across the whole room and released together.
export class Shapes {
  private sphere = new T.SphereGeometry(1, 16, 12);
  private cylinder = new T.CylinderGeometry(1, 1, 1, 32);
  private cube = new T.BoxGeometry();
  private rounded = new Map<string, T.BufferGeometry>();
  private paints = new Map<number, T.MeshStandardMaterial>();

  private part(p: T.Object3D, geo: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    if (!this.paints.has(color)) this.paints.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }));
    const mesh = at(p, new T.Mesh(geo, this.paints.get(color)), x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  box(p: T.Object3D, c: number, x: number, y: number, z: number, w: number, h: number, d: number, radius = 0) {
    if (!radius) {
      const o = this.part(p, this.cube, c, x, y, z);
      o.scale.set(w, h, d);
      return o;
    }
    const key = [w, h, d, radius].join('/');
    if (!this.rounded.has(key)) this.rounded.set(key, new RoundedBoxGeometry(w, h, d, 2, radius));
    return this.part(p, this.rounded.get(key)!, c, x, y, z);
  }

  oval(p: T.Object3D, c: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) {
    const o = this.part(p, this.sphere, c, x, y, z);
    o.scale.set(rx, ry, rz);
    return o;
  }

  disc(p: T.Object3D, c: number, x: number, y: number, z: number, r: number, h: number) {
    const o = this.part(p, this.cylinder, c, x, y, z);
    o.scale.set(r, h, r);
    return o;
  }

  ring(p: T.Object3D, c: number, y: number, r: number, tube: number) {
    const key = 'ring' + r + '/' + tube;
    if (!this.rounded.has(key)) this.rounded.set(key, new T.TorusGeometry(r, tube, 10, 48));
    const o = this.part(p, this.rounded.get(key)!, c, 0, y, 0);
    o.rotation.x = Math.PI / 2;
    return o;
  }
}
