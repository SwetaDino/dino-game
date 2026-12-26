import * as T from 'three';
import type { DinoId } from '../../state';
import { drawHeart } from '../../draw';
import { HATS } from '../../objects/hats';
import { bake, prepareFigures } from '../../objects/islandArt';
import { quest, type Furniture } from '../progress';
import { at, group, Shapes } from './shapes';
import { flatDino } from './flatDino';
import { sketch } from './sketch';
import { stations } from './room';

const skins: Record<DinoId, [number, number, number]> = {
  microraptor: [0x58bff2, 0x307aba, 0.79],
  velociraptor: [0xffae33, 0xe16e1c, 0.91],
  deinonychus: [0x8097f7, 0x354baf, 0.96],
  babyGiganotosaurus: [0x86df6c, 0x35a665, 0.81],
  spinosaurus: [0xcb95df, 0x7650a4, 1],
  giganotosaurus: [0x54c875, 0x208263, 1.05],
  tyrannosaurus: [0xff8953, 0xc04934, 1.09],
};

// Seconds until the sausage arrives
const FLIGHT = 0.6;

export class Resident {
  root: T.Group;
  private flat?: ReturnType<typeof flatDino>;
  private body: T.Group;
  private head!: T.Group;
  private jaw?: T.Group;
  private tail!: T.Group;
  private eyes: T.Group[] = [];
  private legs: T.Group[] = [];
  private arms: T.Group[] = [];
  private start = new T.Vector3();
  private end = new T.Vector3();
  private since = -1;
  private activity?: Furniture;
  private size: number;
  private heading = 0;
  private heart: T.Sprite;
  private bubbles: T.Group;
  cheer = 0;
  // When the last sausage was thrown
  private meal = -9;
  private swallowed = true;
  private sausage: T.Sprite;

  constructor(scene: Phaser.Scene, world: T.Scene, a: Shapes, readonly id: DinoId, readonly index: number, private readonly drawn: boolean) {
    const [skin, accent, size] = skins[id];
    this.size = size;
    this.root = group(world);
    this.body = group(this.root);
    bake(scene, 'house-heart', 80, 80, 1, drawHeart);
    const map = new T.CanvasTexture(scene.textures.get('house-heart').getSourceImage() as HTMLCanvasElement);
    map.colorSpace = T.SRGBColorSpace;
    this.heart = at(this.root, new T.Sprite(new T.SpriteMaterial({map})), 0, 3, 0);
    prepareFigures(scene);
    const food = new T.CanvasTexture(scene.textures.get('sausage-defeated').getSourceImage() as HTMLCanvasElement);
    food.colorSpace = T.SRGBColorSpace;
    this.sausage = at(this.root, new T.Sprite(new T.SpriteMaterial({ map: food, depthTest: false })), 0, 0, 0);
    this.sausage.visible = false;
    this.bubbles = group(this.root);
    for (let i = 0; i < 6; i++) a.oval(this.bubbles, 0xadf6ff, 0, 0, 0, 0.086, 0.086, 0.086);
    if (quest.flatDinos) {
      this.flat = flatDino(scene, this.body, id);
      return;
    }
    let anchor: T.Group;
    if (drawn) {
      const model = sketch(this.body, a, id);
      this.head = model.head;
      this.jaw = model.jaw;
      this.tail = model.tail;
      this.arms = model.arms;
      this.legs = model.legs;
      this.eyes = model.eyes;
      model.showHeadphones(quest.wearing[id] === 'disco');
      anchor = model.hat;
    } else {
      this.toy(a, id, skin, accent);
      anchor = group(this.head, 0, 0.78, 0.12);
    }
    const hat = quest.wearing[id];
    if (hat && !(drawn && hat === 'disco')) {
      const key = 'house-hat-' + hat;
      bake(scene, key, 320, 320, 1, g => HATS[hat](g));
      const texture = new T.CanvasTexture(scene.textures.get(key).getSourceImage() as HTMLCanvasElement);
      texture.colorSpace = T.SRGBColorSpace;
      const sprite = at(anchor, new T.Sprite(new T.SpriteMaterial({ map: texture })), 0, 0, 0);
      sprite.scale.setScalar(2.94);
    }
  }

  private toy(a: Shapes, id: DinoId, skin: number, accent: number) {
    const cream = 0xffefbf, dark = 0x302339;
    const b = this.body;
    const bird = id === 'microraptor';
    const rex = id === 'tyrannosaurus';
    a.oval(b, skin, 0, 0.95, 0, 0.65, 0.78, 0.86);
    a.oval(b, cream, 0, 0.9, 0.35, 0.53, 0.68, 0.57);
    this.tail = group(b, 0, 0.89, -0.5);
    for (let i = 0; i < 7; i++) {
      const r = 0.44 - i * 0.055;
      a.oval(this.tail, skin, 0, 0.013 * i * i, -i * 0.23, r, r, r + 0.19).rotation.x = i * 0.11;
      if (i < 5) a.oval(this.tail, accent, 0, 0.013 * i * i + r, -i * 0.23, 0.085, 0.17, 0.12);
    }
    if (id === 'spinosaurus') {
      for (let i = 0; i < 6; i++) a.oval(b, i % 2 ? accent : 0xe573b3, 0, 1.48, -0.91 + 0.19 * i, 0.13, 0.55 + Math.sin(i * 0.61) * 0.49, 0.21);
    }
    this.head = group(b, 0, 1.99, 0.54);
    const h = this.head;
    if (rex) h.scale.setScalar(1.09);
    a.oval(h, skin, 0, 0, 0, 0.8, 0.78, 0.82);
    a.oval(h, cream, 0, -0.36, 0.51, 0.64, 0.32, 0.68);
    a.oval(h, dark, 0, -0.28, 0.61, 0.62, 0.18, 0.65);
    a.oval(h, skin, 0, -0.12, 0.63, 0.69, 0.37, 0.69);
    for (const s of [-1, 1]) {
      const eye = group(h, s * 0.52, 0.19, 0.49);
      eye.rotation.y = s * 0.62;
      a.oval(eye, 0xffffff, 0, 0, 0, 0.246, 0.31, 0.16);
      a.oval(eye, dark, -s * 0.025, -0.015, 0.077, 0.179, 0.236, 0.137);
      a.oval(eye, 0xffffff, 0.028, 0.082, 0.205, 0.055, 0.065, 0.028);
      this.eyes.push(eye);
      a.oval(h, accent, s * 0.255, 0.033, 1.19, 0.068, 0.056, 0.061);
      a.oval(h, 0xff9581, s * 0.696, -0.126, 0.375, 0.087, 0.086, 0.154);
      if (rex || id === 'giganotosaurus') a.oval(h, 0xfffefa, s * 0.4, -0.37, 1.087, 0.076, 0.115, 0.062);
      const leg = group(b, s * 0.49, 0.83, -0.16);
      this.legs.push(leg);
      a.oval(leg, skin, 0, -0.2, 0, 0.31, 0.5, 0.37);
      a.oval(leg, skin, 0, -0.64, 0.14, 0.32, 0.21, 0.44);
      for (const toe of [-1, 0, 1]) a.oval(leg, cream, toe * 0.14, -0.69, 0.49 - Math.abs(toe) * 0.04, 0.085, 0.084, 0.136);
      const arm = group(b, s * 0.55, 1.21, 0.39);
      this.arms.push(arm);
      a.oval(arm, skin, s * 0.08, -0.2, 0.17, 0.16, 0.32, 0.2).rotation.x = -0.58;
      if (bird) for (let i = 0; i < 3; i++) a.oval(arm, accent, s * (0.25 + 0.115 * i), 0.06, -0.16 * i, 0.17, 0.16, 0.51).rotation.y = -s * 0.73;
    }
    for (let i = 0; i < 3; i++) a.oval(h, accent, 0, 0.75 - i * 0.12, -0.08 - i * 0.24, 0.11, 0.19, 0.18).rotation.x = -0.45;
  }

  move(slot: number, idle: number, time: number, initial: boolean) {
    this.activity = quest.furniture[slot];
    const [x, z] = this.activity ? stations[this.activity] : [
      -9.45 + (slot - quest.furniture.length + 1) * 18.9 / (idle + 1), -2.05 + (slot % 2 ? -0.87 : 0.87),
    ];
    this.start.copy(this.root.position);
    this.end.set(x + (this.activity === 'ball' ? 0.79 : 0), 0, z);
    this.since = initial || Math.hypot(this.start.x - this.end.x, this.start.z - this.end.z) < 0.1 ? -1 : time;
    if (initial) this.root.position.copy(this.end);
  }

  feed(time: number) {
    this.meal = time;
    this.swallowed = false;
  }

  // A sausage falls into its mouth, then it chews. Returns how strongly it bites right now.
  private eat(time: number): number {
    const since = time - this.meal;
    this.sausage.visible = since < FLIGHT;
    if (since < FLIGHT) {
      const u = since / FLIGHT;
      const reach = this.id === 'microraptor' ? 1.05 : 1.4;
      // The flat drawings look along the x axis, the models along z
      const [x, z] = this.flat ? [-reach * this.flat.root.scale.x, 0.3] : [0, reach];
      this.sausage.position.set(x, 1.95 + 2.5 * (1 - u * u), z);
      this.sausage.scale.set(1.4, 1.83, 1).multiplyScalar(1 - 0.55 * u);
      this.sausage.material.rotation = u * 7;
      // The mouth opens before it arrives
      return Math.max(0, 2 * u - 1);
    }
    if (!this.swallowed) {
      this.swallowed = true;
      this.cheer = time + 0.92;
    }
    return since < FLIGHT + 0.9 ? Math.abs(Math.sin((since - FLIGHT) * 14)) : 0;
  }

  using(item: Furniture, time: number) {
    return this.activity === item && (this.since < 0 || time - this.since >= 1.1);
  }

  update(time: number) {
    const t = time + this.index * 0.91;
    const u = this.since < 0 ? 1 : Math.min(1, (time - this.since) / 1.1);
    const walking = u < 1;
    const activity = walking ? undefined : this.activity;
    const bed = activity === 'bed', pool = activity === 'pool';
    const kick = activity === 'ball' ? Math.abs(Math.sin(time * 3)) : 0;
    const bounce = activity === 'trampoline' ? 4 * (t % 1) * (1 - t % 1) : 0;
    const bite = this.eat(time);
    const awake = time - this.meal < FLIGHT + 1.2;
    const happy = Math.max(0, this.cheer - time);
    this.heart.visible = happy > 0;
    this.heart.position.y = 4.45 - happy * 1.42;
    this.heart.scale.setScalar(Math.min(0.85, happy * 4));
    this.bubbles.visible = pool;
    if (pool) this.bubbles.children.forEach((bubble, i) => {
      const phase = (time * 1.3 + i / 6) % 1;
      bubble.position.set((i % 2 ? 1 : -1) * (0.74 + phase * 0.66), 0.86 + phase * 0.86, 0.67 * Math.cos(i * 3.7));
      bubble.scale.setScalar(0.13 * (1 - phase));
    });
    this.root.position.lerpVectors(this.start, this.end, u * u * (3 - 2 * u));
    const restingAngle = this.drawn && !activity ? 1.15 : 0.86;
    const yaw = walking ? Math.atan2(this.end.x - this.start.x, this.end.z - this.start.z)
      : bed ? -1.4 : activity === 'ball' ? -1.06 : (this.end.x > 0 ? -restingAngle : restingAngle) + Math.sin(t * 1.7) * 0.13;
    this.heading += Math.atan2(Math.sin(yaw - this.heading), Math.cos(yaw - this.heading)) * 0.2;
    if (this.since < 0) this.heading = yaw;
    this.root.rotation.y = this.flat ? 0 : this.heading;
    if (pool) {
      this.root.position.x += Math.sin(t * 1.6) * 0.29;
      this.root.position.z += Math.cos(t * 1.6) * 0.26;
    }
    const scale = this.size * (bed || (this.drawn && !activity && !walking) ? 0.86 : 1);
    this.root.scale.setScalar(this.since < 0 ? scale : T.MathUtils.lerp(this.root.scale.x, scale, 0.16));
    this.root.position.y = walking ? Math.sin(Math.PI * u) * 1.28 : bed ? (this.drawn ? 0.66 : 0.94) : pool ? 1.33 - this.size * 1.2 + Math.sin(t * 4) * 0.085
      : activity === 'trampoline' ? 0.8 + bounce * 1.95 : 0.08;
    this.body.position.y = Math.sin(t * 3.2) * 0.028 + happy * Math.abs(Math.sin(happy * 9)) * 0.63;
    this.body.scale.y = 1 - bite * 0.06;
    if (this.flat) {
      const { root, far, near, arm, eye, tail } = this.flat;
      const step = walking ? Math.sin(t * 19) * 0.5 : bounce * 0.45;
      root.scale.x = yaw > 0 ? -1 : 1;
      root.rotation.z = bed ? 0.34 : pool ? Math.sin(t * 4) * 0.12 : bounce * 0.15;
      eye.scale.y = (bed && !awake) || t % 3.7 < 0.14 ? 0.08 : 1;
      tail.rotation.z = Math.sin(t * 3) * (bed ? 0.04 : 0.16);
      far.rotation.z = step;
      near.rotation.z = -step - (activity === 'ball' ? (1 - kick) * 1.15 : 0);
      arm.rotation.z = pool ? Math.sin(t * 6) * 0.85 : -bounce - happy;
      return;
    }
    this.body.rotation.x = bed ? 0.47 : pool ? 0.085 : -bounce * 0.17;
    this.head.rotation.x = (bed ? -0.24 : Math.sin(t * 3) * 0.066) + bite * 0.17;
    this.head.rotation.z = Math.sin(t * 2) * 0.087;
    if (this.jaw) this.jaw.rotation.x = bite * 0.5;
    this.tail.rotation.y = Math.sin(t * 3) * (bed ? 0.05 : 0.34);
    this.eyes.forEach(eye => eye.scale.y = (bed && !awake) || t % 3.7 < 0.14 ? 0.08 : 1);
    this.legs.forEach((leg, i) => {
      const s = i ? 1 : -1;
      leg.rotation.x = walking ? s * Math.sin(t * 19) * 0.76 : bed ? -1 : bounce * s * 0.56 - (i && activity === 'ball' ? (1 - kick) * 1.24 : 0);
      this.arms[i].rotation.z = s * (pool ? 1.1 + Math.sin(t * 6) * 0.85 : bounce + happy);
    });
  }
}
