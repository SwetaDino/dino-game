// The Android app offers this, in a normal browser it is missing
declare global {
  interface Window {
    dinoApp?: { rumble(ms: number): void };
  }
}

// Shakes the gamepad or Wii Remote you play with
export function rumble(ms: number): void {
  window.dinoApp?.rumble(ms);
}
