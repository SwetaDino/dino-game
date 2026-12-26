import * as Phaser from 'phaser';
import * as T from 'three';
import { Shapes } from '../quest/house/shapes';
import { sketch } from '../quest/house/sketch';
import type { DinoId } from '../state';
import { useDinoModels, type DinoFigure, type Part } from './dinoRigs';

// One offscreen camera for the entire game. Each Phaser figure keeps its own
// last frame, so two animals of the same species can move independently.
const WIDTH = 512, HEIGHT = 448;
const ZOOM = 1.5;
const RAD = Math.PI / 180;
let serial = 0;

type Step = { reach: number; lift: number; dip: number };

// Solve hip and knee angles for a foot target in the side view. The ankle
// cancels both rotations so the sole stays level during the supporting step.
function placeLeg(hip: T.Group, knee: T.Group, ankle: T.Group, step: Step, side: number, swing: number) {
  const x = hip.position.z - knee.position.z, y = hip.position.y - knee.position.y;
  const dx = -ankle.position.z, dy = -ankle.position.y;
  const upper = Math.hypot(x, y), lower = Math.hypot(dx, dy);
  const reach = side * step.reach * (upper + lower);
  const lift = Math.max(0, side * step.lift);
  const targetX = x + dx - reach;
  const targetY = y + dy - step.dip - lift * lower * 0.52;
  const distance = Math.min(upper + lower, Math.hypot(targetX, targetY));
  const bend = Math.acos(T.MathUtils.clamp((distance ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower), -1, 1));
  const thigh = Math.atan2(targetX, targetY) + Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend));
  hip.rotation.x = thigh - Math.atan2(x, y) - swing;
  knee.rotation.x = Math.atan2(x, y) - Math.atan2(dx, dy) - bend;
  ankle.rotation.x = -hip.rotation.x - knee.rotation.x - swing + lift * 0.23;
}

export function installDinoModels() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setSize(WIDTH * ZOOM, HEIGHT * ZOOM, false);
  const camera = new T.OrthographicCamera(-WIDTH / 200, WIDTH / 200, HEIGHT / 200, -HEIGHT / 200, 0.1, 25);
  camera.position.set(0, 1.34, 10);
  const world = new T.Scene();
  const shapes = new Shapes();
  const models = new Map<DinoId, ReturnType<typeof build>>();
  function build(id: DinoId) {
    const root = new T.Group();
    world.add(root);
    return { root, ...sketch(root, shapes, id) };
  }

  function getModel(scene: Phaser.Scene, id: DinoId) {
    if (renderer.getContext().isContextLost()) return;
    if (!models.size) scene.game.events.once(Phaser.Core.Events.DESTROY, () => {
      renderer.dispose();
      models.clear();
      world.clear();
    });
    if (!models.has(id)) models.set(id, build(id));
    return models.get(id)!;
  }

  const rest: Record<Part, number> = { head: 0, jaw: 0, tail: 0, arm: 0, wing: 0, nearLeg: 0, farLeg: 0, body: 0, eye: 0 };
  const still: Step = { reach: 0, lift: 0, dip: 0 };
  function render(model: ReturnType<typeof build>, angles = rest, blink = 1, flap = 1, step = still, yaw = -1.18, headphones = false) {
    for (const child of world.children) child.visible = child === model.root;
    model.root.rotation.y = yaw + step.reach * 0.09;
    // Look down slightly when following the dino so its tail clears the head.
    const tilt = Math.max(0, -Math.cos(yaw)) * 0.24;
    camera.position.set(0, 1.34 + 10 * Math.sin(tilt), 10 * Math.cos(tilt));
    camera.lookAt(0, 1.34, 0);
    model.showHeadphones(headphones);
    model.head.rotation.x = -angles.head;
    model.jaw.rotation.x = Math.abs(angles.jaw);
    model.tail.rotation.x = -angles.tail;
    model.legs.forEach((hip, i) => {
      placeLeg(hip, model.knees[i], model.ankles[i], step, i ? 1 : -1, i ? angles.nearLeg : angles.farLeg);
    });
    model.arms.forEach((arm, i) => {
      arm.rotation.x = -(angles.arm + angles.wing) + (i ? 1 : -1) * step.reach * 0.85;
      arm.rotation.z = (i ? 1 : -1) * (1 - flap) * 0.75;
    });
    for (const eye of model.eyes) eye.scale.y = blink;
    renderer.render(world, camera);
  }

  function attach(figure: DinoFigure, id: DinoId) {
    const scene = figure.scene;
    const model = getModel(scene, id);
    if (!model) return;
    const key = 'dino-frame-' + serial++;
    const frame = scene.textures.createCanvas(key, canvas.width, canvas.height)!;
    const ctx = frame.getContext();
    const image = scene.add.image(0, 0, key).setScale(1 / ZOOM);
    figure.add(image);
    const angles = { ...rest };
    const step = { ...still };
    const seat = new T.Vector3();
    let yaw = -1.18, headphones = false;
    let blink = 1, flap = 1, dirty = true;
    const update = () => {
      if (!dirty) return;
      for (let obj: Phaser.GameObjects.Container | null = figure; obj; obj = obj.parentContainer) {
        if (!obj.visible || !obj.alpha) return;
      }
      render(model, angles, blink, flap, step, yaw, headphones);
      model.hat.getWorldPosition(seat).project(camera);
      figure.placeHat(seat.x * WIDTH / 2, -seat.y * HEIGHT / 2, -Math.sin(yaw) * angles.head);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(canvas, 0, 0);
      frame.refresh();
      dirty = false;
    };
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
    figure.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update);
      scene.textures.remove(key);
    });
    return {
      headphones(show: boolean) {
        headphones = show;
        dirty = true;
      },
      orient(value: number) {
        if (value !== yaw) dirty = true;
        yaw = value;
      },
      stride(phase: number, walk: number, hop: number) {
        const forward = Math.sin(phase), passing = Math.cos(phase);
        step.reach = forward * walk * 0.32;
        step.lift = passing * Math.abs(passing) * walk;
        step.dip = (2 + 7 * forward ** 2) * walk;
        angles.nearLeg = -hop * 22 * RAD;
        angles.farLeg = -angles.nearLeg;
        dirty = true;
        return -step.dip;
      },
      turn(part: Part, angle: number, scaleY = 1) {
        const value = angle * RAD;
        if (angles[part] !== value || (part === 'eye' && blink !== scaleY) || (part === 'wing' && flap !== scaleY)) dirty = true;
        angles[part] = value;
        if (part === 'eye') blink = scaleY;
        if (part === 'wing') flap = scaleY;
      },
    };
  }
  useDinoModels(attach, (scene, id) => {
    const model = getModel(scene, id);
    if (!model) return;
    render(model);
    return { canvas, zoom: ZOOM };
  });
}
