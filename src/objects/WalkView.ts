import * as Phaser from 'phaser';
import { MAP } from '../islandMap';
import { HORIZON, PLAYER_FEET } from '../perspective';
import { FULL_WIDTH, HEIGHT, LEFT, WIDTH } from '../theme';

// How wide you can see, bigger is narrower
const FOCUS = 1000;
// Height of your eyes above the ground
const EYES = 150;
// The eyes are a little behind the place where you stand, so nothing sticks to the screen
const BEHIND = 240;
// Things closer than this fade away
const NEAR = 210;

const FLOOR_SHADER = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uGround;
uniform vec2 uEye;
uniform float uHeight;
uniform vec2 uAhead;
varying vec2 outTexCoord;
const vec3 SEA = vec3(0.749, 0.890, 0.949);

vec3 groundAt(float row, float column) {
  float depth = ${FOCUS.toFixed(1)} * uHeight / max(row, 0.5);
  float side = column * depth / ${FOCUS.toFixed(1)};
  vec2 place = (uEye + uAhead * depth + vec2(-uAhead.y, uAhead.x) * side) / vec2(${MAP.width.toFixed(1)}, ${MAP.height.toFixed(1)});
  if (place.x < 0.0 || place.x > 1.0 || place.y < 0.0 || place.y > 1.0) return SEA;
  return texture2D(uGround, vec2(place.x, 1.0 - place.y)).rgb;
}

void main() {
  float row = (1.0 - outTexCoord.y) * ${(HEIGHT - HORIZON).toFixed(1)};
  float column = (outTexCoord.x - 0.5) * ${FULL_WIDTH.toFixed(1)};
  // Four looks per pixel keep the distance calm
  vec3 color = groundAt(row - 0.4, column - 0.3) + groundAt(row - 0.1, column + 0.3) + groundAt(row + 0.2, column - 0.1) + groundAt(row + 0.5, column + 0.1);
  gl_FragColor = vec4(mix(SEA, color * 0.25, smoothstep(0.0, 45.0, row)), 1.0);
}
`;

type Thing = Phaser.GameObjects.Image | Phaser.GameObjects.Container;

// Turns the flat island map into a world you walk through, like in old games
export class WalkView {
  private height = EYES;
  private behind = BEHIND;
  private eyeX = 0;
  private eyeY = 0;
  private aheadX = 1;
  private aheadY = 0;
  private heading = 0;
  private readonly clouds: { image: Phaser.GameObjects.Graphics; angle: number }[] = [];

  constructor(scene: Phaser.Scene) {
    scene.add.graphics().setDepth(-10).fillStyle(0xd8eefb).fillRect(LEFT, 0, FULL_WIDTH, HORIZON + 4);
    for (let i = 0; i < 9; i++) {
      const image = scene.add.graphics().setDepth(-9).setScale(0.7 + (i % 3) * 0.25);
      image.y = 215 + ((i * 67) % 130);
      image.fillStyle(0xffffff, 0.95);
      for (const [x, y, r] of [[-60, 0, 38], [-15, -20, 50], [40, -6, 42], [80, 6, 28]]) image.fillCircle(x, y, r);
      this.clouds.push({ image, angle: (i / 9) * Math.PI * 2 });
    }
    scene.add
      .shader(
        {
          name: 'IslandFloor',
          fragmentSource: FLOOR_SHADER,
          setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
            setUniform('uGround', 0);
            setUniform('uHeight', this.height);
            setUniform('uEye', [this.eyeX, this.eyeY]);
            setUniform('uAhead', [this.aheadX, this.aheadY]);
          },
        },
        WIDTH / 2,
        (HORIZON + HEIGHT) / 2,
        FULL_WIDTH,
        HEIGHT - HORIZON,
        ['ground'],
      )
      .setDepth(-5);
  }

  look(x: number, y: number, heading: number, follow = false): void {
    this.height = follow ? 175 : EYES;
    this.behind = follow ? FOCUS * this.height / (PLAYER_FEET - HORIZON) : BEHIND;
    this.heading = heading;
    this.aheadX = Math.cos(heading);
    this.aheadY = Math.sin(heading);
    this.eyeX = x - this.aheadX * this.behind;
    this.eyeY = y - this.aheadY * this.behind;
    for (const { image, angle } of this.clouds) {
      const turn = Phaser.Math.Angle.Wrap(angle - heading);
      image.setVisible(Math.abs(turn) < 1.1).setX(WIDTH / 2 + Math.tan(Phaser.Math.Clamp(turn, -1.1, 1.1)) * FOCUS);
    }
  }

  // Puts something that stands on the island onto the screen. Its (0, 0) has to be at its feet.
  place(thing: Thing, x: number, y: number, size: number, farthest = 6000): void {
    const dx = x - this.eyeX;
    const dy = y - this.eyeY;
    const depth = dx * this.aheadX + dy * this.aheadY;
    const side = dy * this.aheadX - dx * this.aheadY;
    const near = this.behind > BEHIND ? this.behind : NEAR;
    const seen = depth > near && depth < farthest && Math.abs(side) < (depth * FULL_WIDTH) / WIDTH + 700;
    thing.setVisible(seen);
    if (!seen) return;
    const scale = FOCUS / depth;
    thing
      .setPosition(WIDTH / 2 + side * scale, HORIZON + this.height * scale)
      .setScale(size * scale)
      .setDepth(6 - depth / 1100)
      .setAlpha(Phaser.Math.Clamp((depth - near) / 110, 0, 1));
  }

  // The spot on the ground under a point of the screen
  spotUnder(x: number, y: number): { x: number; y: number } {
    const depth = Phaser.Math.Clamp((FOCUS * this.height) / Math.max(y - HORIZON, 20), this.behind + 130, 1500);
    const side = ((x - WIDTH / 2) * depth) / FOCUS;
    return { x: this.eyeX + this.aheadX * depth - this.aheadY * side, y: this.eyeY + this.aheadY * depth + this.aheadX * side };
  }

  // 0 is straight ahead, positive is to the right
  turnTo(fromX: number, fromY: number, x: number, y: number): number {
    return Phaser.Math.Angle.Wrap(Math.atan2(y - fromY, x - fromX) - this.heading);
  }
}
