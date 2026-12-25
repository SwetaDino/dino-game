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
  function render(model: ReturnType<typeof build>, angles = rest, blink = 1, flap = 1) {
    for (const child of world.children) child.visible = child === model.root;
    model.root.rotation.y = -1.18 + (angles.nearLeg - angles.farLeg) * 0.1;
    model.head.rotation.x = -angles.head;
    model.jaw.rotation.x = Math.abs(angles.jaw);
    model.tail.rotation.x = -angles.tail;
    model.legs[0].rotation.x = -angles.farLeg;
    model.legs[1].rotation.x = -angles.nearLeg;
    model.arms.forEach((arm, i) => {
      arm.rotation.x = -(angles.arm + angles.wing);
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
    let blink = 1, flap = 1, dirty = true, next = 0;
    const update = (time: number) => {
      if (!dirty || time < next) return;
      for (let obj: Phaser.GameObjects.Container | null = figure; obj; obj = obj.parentContainer) {
        if (!obj.visible || !obj.alpha) return;
      }
      render(model, angles, blink, flap);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(canvas, 0, 0);
      frame.refresh();
      dirty = false;
      next = time + 1000 / 30;
    };
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
    figure.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update);
      scene.textures.remove(key);
    });
    return {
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
