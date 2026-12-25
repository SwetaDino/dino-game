import type { G, Point } from './draw';

// Arms and legs of a sausage. While a pose is set, all bodies are drawn with it.
export interface Limbs { arms: [Point[], Point[]]; legs: [Point[], Point[]] }
export interface Pose extends Limbs {
  // Arms in front of the belly, not behind it
  front?: boolean;
  // How far the body sinks down
  drop?: number;
  // What is at the end of the arms
  hands?: (g: G, x: number, y: number, side: number) => void;
}

let current: { pose: Pose; holds: boolean; inFront: ((g: G) => void)[] } | undefined;

// `holds`: the right hand carries something and stays where it is
export function withPose(g: G, pose: Pose, holds: boolean, body: () => void): void {
  current = { pose, holds, inFront: [] };
  body();
  for (const draw of current.inFront) draw(g);
  current = undefined;
}

// `line` draws one arm or leg
export function drawLimbs(g: G, usual: Limbs, line: (g: G, points: Point[]) => void): void {
  if (!current) {
    for (const limb of [...usual.legs, ...usual.arms]) if (limb.length > 0) line(g, limb);
    return;
  }
  const { pose, holds, inFront } = current;
  pose.legs.forEach((leg, i) => usual.legs[i].length > 0 && line(g, leg));
  const arms = (to: G): void => pose.arms.forEach((arm, i) => {
    if (holds && i === 1) {
      line(to, usual.arms[1]);
      return;
    }
    line(to, arm);
    const [x, y] = arm[arm.length - 1];
    pose.hands?.(to, x, y, i === 0 ? -1 : 1);
  });
  if (pose.front) inFront.push(arms);
  else arms(g);
}
