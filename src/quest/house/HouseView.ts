import * as T from 'three';
import { FULL_WIDTH } from '../../theme';
import type { DinoId } from '../../state';
import { furniture, quest, type Furniture } from '../progress';
import { buildRoom, buildStation, stations } from './room';
import { Resident } from './resident';
import { group, Shapes } from './shapes';

const top = 152;
const height = 700;

// Three renders directly into the middle of the game. Phaser owns the controls
// and input, so no frame has to be read back from one GPU canvas into the other.
export class HouseView {
  private renderer: T.WebGLRenderer;
  private world = new T.Scene();
  private camera = new T.PerspectiveCamera(26, FULL_WIDTH / height, 0.1, 80);
  private residents: Resident[];
  private props = new Map<Furniture, T.Group>();
  private ball: T.Object3D;
  private drag?: { x: number; angle: number };
  private angle = 0;
  private pan = 0;
  private focus?: Furniture;
  private until = 0;
  private time = 0;
  private lastFrame = 0;
  private look = new T.Vector3(0, 1.72, 0);

  static create(scene: Phaser.Scene, drawn: boolean, onDino: (id: DinoId) => void) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!context) return;
    return new HouseView(scene, canvas, context, drawn, onDino);
  }

  private constructor(scene: Phaser.Scene, canvas: HTMLCanvasElement, context: WebGL2RenderingContext, drawn: boolean, onDino: (id: DinoId) => void) {
    const renderer = this.renderer = new T.WebGLRenderer({ canvas, context });
    this.camera.position.set(0, 10.7, 21);
    renderer.setClearColor(0xbde7e7);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    Object.assign(canvas.style, { position: 'fixed', pointerEvents: 'none' });
    const align = () => {
      // The place inside the page element, which may be turned as a whole
      const { marginLeft, marginTop, width, height: tall } = scene.game.canvas.style;
      const rect = { left: parseFloat(marginLeft), top: parseFloat(marginTop), width: parseFloat(width), height: parseFloat(tall) };
      Object.assign(canvas.style, { left: rect.left + 'px', top: rect.top + top * rect.height / 1080 + 'px',
        width: rect.width + 'px', height: height * rect.height / 1080 + 'px' });
      const w = Math.min(FULL_WIDTH, Math.round(rect.width * window.devicePixelRatio));
      renderer.setSize(w, Math.round(w * height / FULL_WIDTH), false);
    };
    align();

    const a = new Shapes();
    const room = group(this.world);
    buildRoom(room, a);
    this.world.add(new T.HemisphereLight(0xfffaff, 0xffd5be, 2.04));
    const key = new T.DirectionalLight(0xfff2d6, 2.02);
    key.position.set(-6, 14, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 0.5, far: 40 });
    key.shadow.normalBias = 0.028;
    key.shadow.bias = -0.00025;
    this.world.add(key);
    for (const item of furniture) this.props.set(item, buildStation(room, a, item));
    this.ball = room.getObjectByName('ball')!;
    this.residents = quest.dinos.map((id, i) => new Resident(scene, this.world, a, id, i, quest.flatDinos || drawn));
    scene.scale.on('resize', align);
    scene.game.canvas.parentElement!.appendChild(canvas);
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y > top && p.y < top + height) {
        this.drag = { x: p.x, angle: this.pan };
        this.until = 0;
      }
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.drag && p.isDown) this.pan = T.MathUtils.clamp(this.drag.angle + (p.x - this.drag.x) / 1400, -0.52, 0.52);
    });
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const drag = this.drag;
      this.drag = undefined;
      if (!drag || Math.abs(drag.x - p.x) > 15) return;
      const ray = new T.Raycaster();
      const point = new T.Vector2(2 * p.x / FULL_WIDTH - 1, 1 - 2 * (p.y - top) / height);
      ray.setFromCamera(point, this.camera);
      // The flat cutouts have wide empty edges that overlap, so the closest middle counts
      const away = (d: Resident) => {
        const middle = d.root.position.clone().setY(d.root.position.y + 1).project(this.camera);
        return Math.hypot((middle.x - point.x) * FULL_WIDTH / height, middle.y - point.y);
      };
      const [dino] = this.residents.filter(d => ray.intersectObject(d.root).length).sort((a, b) => away(a) - away(b));
      if (dino) onDino(dino.id);
    });
    scene.events.once('shutdown', () => {
      scene.scale.off('resize', align);
      canvas.remove();
      const resources = new Set<{ dispose(): void }>();
      this.world.traverse(o => {
        if (o instanceof T.Mesh || o instanceof T.Sprite) {
          if (o instanceof T.Mesh) resources.add(o.geometry);
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
        }
      });
      resources.forEach(r => r.dispose());
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    });
  }

  pet(id: DinoId) {
    const dino = this.residents.find(d => d.id === id);
    if (dino) dino.cheer = this.time + 0.92;
  }

  feed(id: DinoId) {
    this.residents.find(d => d.id === id)?.feed(this.time);
  }

  rotate(direction: number) {
    this.until = 0;
    this.pan = direction * 0.6;
  }

  assign(turn: number, initial: boolean, selected?: Furniture) {
    this.props.forEach((base, item) => {
      base.scale.setScalar(quest.furniture.includes(item) ? 1 : 0.58);
    });
    const count = Math.max(this.residents.length, quest.furniture.length);
    this.residents.forEach((d, i) => d.move((i + turn) % count, this.residents.length - quest.furniture.length, this.time, initial));
    if (selected) {
      this.focus = selected;
      this.until = this.time + 4.7;
      this.pan = 0;
    }
  }

  update(delta: number) {
    this.time += Math.min(delta, 80) / 1000;
    if (this.time - this.lastFrame < 0.028) return;
    this.lastFrame = this.time;
    const t = this.time;
    this.residents.forEach(d => d.update(t));
    const kick = this.residents.some(d => d.using('ball', t)) ? Math.abs(Math.sin(t * 3)) : 0;
    this.ball.position.set(-0.88 - kick * 0.37, 0.69 + kick * 1.53, 0.39);
    this.ball.rotation.z = kick * 3;
    if (!this.drag) this.pan *= 0.953;
    this.angle += (this.pan + Math.sin(t * 0.25) * 0.054 - this.angle) * 0.14;
    const active = this.focus && t < this.until ? stations[this.focus] : undefined;
    const jumping = active && this.focus === 'trampoline';
    const radius = active ? (jumping ? 15 : 12) : 21 + Math.abs(this.angle) * 6;
    const x = active ? active[0] * 0.94 : 0;
    const z = active ? active[1] : 0;
    const target = new T.Vector3(x, jumping ? 2.95 : active ? 1.6 : 1.72, z);
    const eye = new T.Vector3(x + Math.sin(this.angle) * radius, active ? 6.6 : 10.7, z + Math.cos(this.angle) * radius);
    this.camera.position.lerp(eye, 0.095);
    this.look.lerp(target, 0.095);
    this.camera.lookAt(this.look);
    this.renderer.render(this.world, this.camera);
  }
}
