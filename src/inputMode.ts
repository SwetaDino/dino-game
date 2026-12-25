// The Android app for TV boxes opens the page with ?tv
let remote = new URLSearchParams(location.search).has('tv');

// True while you play with a remote control, gamepad or keyboard instead of touching
export function usingRemote(): boolean {
  return remote;
}

export function setUsingRemote(value: boolean): void {
  remote = value;
}
