// A second game where everything is open, with its own save. The secret code on the title picture
// switches it on and off, ?alle in the address opens it as well.
const FLAG = 'sweta-dino-alles-offen';
const PARAM = 'alle';

type Direction = 'up' | 'down' | 'left' | 'right';
const CODE: Direction[] = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right'];
// Waiting longer than this between two steps starts the code again
const PAUSE_MS = 2500;
// Shorter movements of a finger are taps
const SWIPE_PX = 40;

function readFlag(): boolean {
  try {
    return localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

export const ALL_OPEN = new URLSearchParams(location.search).has(PARAM) || readFlag();

let steps: Direction[] = [];
let lastStep = 0;

// Returns true with the last step of the code
export function secretStep(direction: Direction): boolean {
  const now = performance.now();
  if (now - lastStep > PAUSE_MS) steps = [];
  lastStep = now;
  steps = [...steps, direction].slice(-CODE.length);
  if (steps.length < CODE.length || CODE.some((step, i) => step !== steps[i])) return false;
  steps = [];
  return true;
}

export function swipeDirection(dx: number, dy: number): Direction | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

// The saves are read at the start, so the page loads again
export function switchAllOpen(): void {
  try {
    if (ALL_OPEN) localStorage.removeItem(FLAG);
    else localStorage.setItem(FLAG, '1');
  } catch {
    // Without storage only the address can open everything
    return;
  }
  const url = new URL(location.href);
  if (!url.searchParams.has(PARAM)) return location.reload();
  url.searchParams.delete(PARAM);
  location.replace(url);
}
