export type Controller = 'remote' | 'wii';

// The Android app opens the page with ?tv, or with ?tv=wii when a Wii Remote is connected
const start = new URLSearchParams(location.search).get('tv');
let remote = start !== null;
let controller: Controller = start === 'wii' ? 'wii' : 'remote';

// True while you play with a remote control, gamepad or keyboard instead of touching
export function usingRemote(): boolean {
  return remote;
}

export function usingWii(): boolean {
  return remote && controller === 'wii';
}

export function setUsingRemote(value: boolean, kind: Controller = controller): void {
  remote = value;
  controller = kind;
}
