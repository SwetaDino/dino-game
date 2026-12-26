// On phones and tablets the address bar takes away much of the picture. A browser
// only allows full screen during a touch, so the first tap switches it on.

// Older Safari versions on the iPad only know the prefixed names
type OldDocument = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element };
type OldElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type Turnable = ScreenOrientation & { lock?: (side: string) => Promise<void> };

const page = document as OldDocument;
const matches = (query: string) => window.matchMedia(query).matches;

const touch = !('dinoApp' in window) && matches('(pointer: coarse)');
// Started from an icon on the home screen, without the bars of the browser
const installed = matches('(display-mode: standalone)') || matches('(display-mode: fullscreen)');
const possible = !!(page.fullscreenEnabled || page.webkitFullscreenEnabled);

// The game will get the whole screen, even if the window is still smaller now
export const FILLS_SCREEN = 'dinoApp' in window || (touch && (installed || possible));

export function startFullscreen(): void {
  if (!touch || !possible || matches('(display-mode: fullscreen)')) return;
  // Also after a break: browsers leave full screen when the player switches apps
  window.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') void enter();
  }, { capture: true });
}

async function enter(): Promise<void> {
  if (page.fullscreenElement || page.webkitFullscreenElement) return;
  const root = document.documentElement as OldElement;
  try {
    if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    else root.webkitRequestFullscreen?.();
    // Turns the picture even when the phone is held upright. Not every browser can.
    await (screen.orientation as Turnable | undefined)?.lock?.('landscape');
  } catch {
    // The game works in the window too
  }
}
