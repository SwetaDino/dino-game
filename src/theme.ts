import { FILLS_SCREEN } from './fullscreen';

// The room everything important fits into. Its left edge is x = 0 on every screen.
export const WIDTH = 1920;
export const HEIGHT = 1080;

// Phones are wider than that. There you see more of the world on both sides instead of empty bars.
function extraWidth(): number {
  // The app and phones fill the whole screen a moment after the start, other browsers only have their window
  const view = FILLS_SCREEN ? screen : { width: innerWidth, height: innerHeight };
  const [long, short] = [Math.max(view.width, view.height), Math.min(view.width, view.height)];
  // Wider than 2.4 to 1 is rare and would show the ends of the pictures
  const shape = short > 0 ? Math.min(2.4, long / short) : 0;
  // A multiple of the wall strips in QuestView
  return Math.max(0, Math.round((HEIGHT * shape - WIDTH) / 20) * 10);
}

const SIDE = extraWidth();
// The edges of the screen. Backgrounds reach from one to the other.
export const LEFT = -SIDE;
export const RIGHT = WIDTH + SIDE;
export const FULL_WIDTH = RIGHT - LEFT;
export const FONT = '"Dino Sans", "Comic Sans MS", "Chalkboard SE", "Comic Neue", sans-serif';

export const COLORS = {
  paper: 0xfdfaf0,
  ink: 0x2b2b2b,
  dinoEye: 0x000000,
  sausage: 0xe0488a,
  sausageFill: 0xffc2d6,
  hp: 0xe8413c,
  hpSoft: 0xf28b82,
  grass: 0x5fa85a,
  grassFill: 0xdff0d2,
  battleTab: 0x4fb3e8,
  dinoTab: 0xf2b21b,
  dino: 0x2f9e3f,
  microraptor: 0x5bb8ea,
  microraptorFill: 0xb0dcf5,
  velociraptor: 0xf0a21c,
  velociraptorFill: 0xffd68a,
  giganotosaurus: 0x2f9e3f,
  giganotosaurusFill: 0xa3d89c,
  deinonychus: 0x2f4aa8,
  deinonychusFill: 0x9fb0e8,
  spinosaurus: 0xb27cc6,
  spinosaurusFill: 0xdcbce8,
  sail: 0x2c3a8c,
  sailFill: 0x7f8cd6,
  tyrannosaurus: 0xe07a45,
  tyrannosaurusFill: 0xf6b98f,
  tyrannosaurusSpots: 0x3a9cc2,
  bun: 0xe9b56b,
  bunLine: 0xa8672a,
  mustard: 0xf7c81e,
  steel: 0xb9c2cc,
  castle: 0xd9cfe3,
  trunk: 0xd8bb93,
  leaf: 0xc3e3ae,
  leafDark: 0x9ccc86,
};
