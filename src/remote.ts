import * as Phaser from 'phaser';
import { setUsingRemote, usingRemote, type Controller } from './inputMode';
import { unlockSound } from './sound';
import { COLORS } from './theme';

// Playing with a TV remote, a gamepad or the keyboard.
// Arrows move a yellow frame from button to button, OK presses what is inside.

type Key = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'ability' | 'switch' | 'menu';
type Target = Phaser.GameObjects.Container;

// What a scene can decide by itself
export interface RemoteScene extends Phaser.Scene {
  // Where the frame starts, without one OK is a tap on the picture
  remoteDefault?(): Target | undefined;
  // True while you choose among the buttons at the edges, see remoteMenu
  readonly menuOpen?: boolean;
  remoteMenuDefault?(): Target | undefined;
  // Things the frame should not stop at while the menu is closed
  remoteIgnores?(target: Target): boolean;
  // False while the arrows walk
  remoteSelects?(): boolean;
  // OK while the arrows walk. Without it OK opens the menu.
  remoteOk?(): void;
  remoteArrow?(direction: 'up' | 'down' | 'left' | 'right'): void;
  // Opens or closes the way to all buttons at the top and bottom
  remoteMenu?(open: boolean): void;
  // Returns false when the app should be closed
  remoteBack?(): boolean;
  remoteAbility?(): void;
  remoteSwitch?(): void;
  // Hears every arrow first. Returns true when nothing else should happen.
  remoteSecret?(direction: 'up' | 'down' | 'left' | 'right'): boolean;
  // The sausage the axe hits when you swing the Wii Remote. Null when you do not hold the axe.
  remoteSwing?(chosen: Target | undefined): Target | undefined | null;
}

const KEYS: Record<string, Key> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyX: 'ability', KeyC: 'switch', KeyM: 'menu',
};
const CODES: Record<Key, [string, number]> = {
  up: ['ArrowUp', 38], down: ['ArrowDown', 40], left: ['ArrowLeft', 37], right: ['ArrowRight', 39],
  ok: ['Enter', 13], back: ['Escape', 27], ability: ['KeyX', 88], switch: ['KeyC', 67], menu: ['KeyM', 77],
};
// Buttons of a normal gamepad, in the order browsers number them
const PAD_BUTTONS: Record<number, Key> = {
  0: 'ok', 1: 'back', 2: 'ability', 3: 'switch', 4: 'switch', 5: 'switch', 8: 'menu', 9: 'menu', 12: 'up', 13: 'down', 14: 'left', 15: 'right',
};

let game: Phaser.Game;
let focus: Target | undefined;
let focusScene: Phaser.Scene | undefined;
let focusInMenu = false;
let frame: Phaser.GameObjects.Graphics | undefined;
let backHandled = true;
let lastScene: Phaser.Scene | undefined;
let sceneSince = 0;
// Holding OK opens the menu where a short press hits. Simple TV remotes have no menu key.
let holding = 0;
const HOLD_MS = 600;

export function startRemote(theGame: Phaser.Game): void {
  game = theGame;
  window.addEventListener('keydown', onKey, { capture: true });
  window.addEventListener('keyup', ({ code }) => {
    if (KEYS[code] === 'ok') window.clearTimeout(holding);
  }, { capture: true });
  // Real fingers and mice hide the frame again
  window.addEventListener('pointerdown', () => setUsingRemote(false), { capture: true });
  game.events.on(Phaser.Core.Events.POST_STEP, () => {
    readGamepads();
    drawFrame();
  });
  // Called by the Android app. The answer 'exit' closes it.
  Object.assign(window, { dinoKey: sendKey, dinoSwing: swing });
}

function sendKey(key: Key, down: boolean, controller: Controller = 'remote'): string {
  setUsingRemote(true, controller);
  const [code, keyCode] = CODES[key];
  backHandled = true;
  const event = new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true });
  // Phaser still reads the old number
  Object.defineProperty(event, 'keyCode', { value: keyCode });
  document.body.dispatchEvent(event);
  return backHandled ? '' : 'exit';
}

function swing(): void {
  const scene = activeScene();
  if (!scene?.remoteSwing || scene.menuOpen) return;
  const target = scene.remoteSwing(currentFocus(scene));
  if (target !== null) tap(scene, target);
}

function onKey(event: KeyboardEvent): void {
  const key = KEYS[event.code];
  if (!key || event.ctrlKey || event.metaKey || event.altKey) return;
  // A real keyboard, everything else came through sendKey
  if (event.isTrusted) setUsingRemote(true, 'remote');
  unlockSound();
  const scene = activeScene();
  if (!scene) return;
  const arrow = key === 'up' || key === 'down' || key === 'left' || key === 'right';
  if (arrow && !event.repeat && scene.remoteSecret?.(key)) return;
  const selects = scene.remoteSelects?.() ?? true;
  if (arrow && scene.remoteArrow) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) scene.remoteArrow(key);
    return;
  }
  // The island reads the arrows itself
  if (arrow && !selects) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return;
  // You were still walking when the fight began. That must not move the frame away from the sausages.
  if (arrow && performance.now() - sceneSince < 1000) return;
  if (arrow) moveFocus(scene, key);
  else if (key === 'ok') press(scene, selects);
  else if (key === 'menu') scene.remoteMenu?.(!scene.menuOpen);
  else if (key === 'back') backHandled = scene.remoteBack?.() ?? true;
  else if (key === 'ability') scene.remoteAbility?.();
  else scene.remoteSwitch?.();
}

function activeScene(): RemoteScene | undefined {
  return game.scene.getScenes(true)[0];
}

function targets(scene: Phaser.Scene): Target[] {
  const all = scene.children.list as Target[];
  // A question in front of everything blocks the buttons behind it
  const wall = Math.max(-1, ...all.filter((o) => o instanceof Phaser.GameObjects.Zone && o.input?.enabled).map((o) => o.depth));
  const { menuOpen } = scene as RemoteScene;
  const lowest = menuOpen ? 10 : wall;
  return all.filter((o) => o.input?.enabled && o.visible && o.width > 0 && o.depth >= lowest && o.depth > wall && o.listenerCount('pointerdown') > 0 && (menuOpen || !(scene as RemoteScene).remoteIgnores?.(o)));
}

function currentFocus(scene: RemoteScene): Target | undefined {
  if (scene.remoteSelects?.() === false) return undefined;
  const inMenu = scene.menuOpen === true;
  if (focusScene !== scene || focusInMenu !== inMenu || !focus || !targets(scene).includes(focus)) {
    focusScene = scene;
    focusInMenu = inMenu;
    focus = inMenu ? scene.remoteMenuDefault?.() : scene.remoteDefault?.();
  }
  return focus;
}

function moveFocus(scene: RemoteScene, key: Key): void {
  const now = currentFocus(scene);
  const from = now ?? { x: scene.scale.width / 2, y: scene.scale.height / 2 };
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[key as 'up'];
  let best = Infinity;
  for (const target of targets(scene)) {
    if (target === now) continue;
    const ahead = (target.x - from.x) * dx + (target.y - from.y) * dy;
    const aside = Math.abs((target.x - from.x) * dy) + Math.abs((target.y - from.y) * dx);
    // Buttons far off to the side are not meant
    if (ahead < 20 || aside > ahead * 3 || ahead + aside * 2 >= best) continue;
    best = ahead + aside * 2;
    focus = target;
  }
}

function press(scene: RemoteScene, selects: boolean): void {
  if (!selects) {
    if (scene.remoteOk) {
      scene.remoteOk();
      window.clearTimeout(holding);
      holding = window.setTimeout(() => {
        if (activeScene() === scene && !scene.menuOpen) scene.remoteMenu?.(true);
      }, HOLD_MS);
    }
    else scene.remoteMenu?.(true);
    return;
  }
  const target = currentFocus(scene);
  tap(scene, target);
  if (!target) return;
  // Buttons send you back to the start, a sausage stays chosen for the next hit
  if (target.depth >= 10) focus = undefined;
  scene.remoteMenu?.(false);
}

// The same as a finger on the target, or next to everything
function tap(scene: Phaser.Scene, target: Target | undefined): void {
  const { x, y } = target ?? { x: scene.scale.width / 2, y: scene.scale.height * 0.6 };
  const pointer = { x, y, worldX: x, worldY: y, isDown: false };
  if (!target) {
    scene.input.emit('pointerdown', pointer, []);
    scene.input.emit('pointerup', pointer, []);
    return;
  }
  target.emit('pointerdown', pointer);
}

function drawFrame(): void {
  const scene = activeScene();
  if (!scene) return;
  if (scene !== lastScene) {
    lastScene = scene;
    sceneSince = performance.now();
  }
  if (!frame?.scene || frame.scene !== scene || !frame.active) frame = scene.add.graphics().setDepth(60).setScrollFactor(0);
  frame.clear();
  const target = usingRemote() ? currentFocus(scene) : undefined;
  if (!target) return;
  const grow = 14 + Math.sin(performance.now() / 160) * 5;
  const [w, h] = [target.width * target.scaleX + grow * 2, target.height * target.scaleY + grow * 2];
  const box = [target.x - w / 2, target.y - h / 2, w, h, Math.min(30, w / 4)] as const;
  frame.lineStyle(18, COLORS.ink).strokeRoundedRect(...box);
  frame.lineStyle(10, COLORS.mustard).strokeRoundedRect(...box);
}

let held = new Set<Key>();

function readGamepads(): void {
  const now = new Set<Key>();
  for (const pad of navigator.getGamepads?.() ?? []) {
    if (!pad) continue;
    pad.buttons.forEach((button, i) => {
      if (button.pressed && PAD_BUTTONS[i]) now.add(PAD_BUTTONS[i]);
    });
    const [x = 0, y = 0] = pad.axes;
    if (x < -0.5) now.add('left');
    if (x > 0.5) now.add('right');
    if (y < -0.5) now.add('up');
    if (y > 0.5) now.add('down');
  }
  const before = held;
  held = now;
  for (const key of before) if (!now.has(key)) sendKey(key, false);
  for (const key of now) if (!before.has(key)) sendKey(key, true);
}
