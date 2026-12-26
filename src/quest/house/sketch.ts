import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Point } from '../../draw';
import { profiles, RIGS, type Part } from '../../objects/dinoRigs';
import { HAT_SEATS } from '../../objects/hats';
import type { DinoId } from '../../state';
import { COLORS } from '../../theme';
import { at, group, Shapes } from './shapes';

// Draw the reverse side of a slightly wider silhouette. The pen follows the
// moving joints, and the width stays even on stretched spheres and thin tails.
function outline(color: number) {
  const material = new T.MeshBasicMaterial({ color, side: T.BackSide });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      vec3 outward = normalize(normalMatrix * normal);
      mvPosition.xyz += outward * 0.052;
      gl_Position = projectionMatrix * mvPosition;
    `);
  };
  return material;
}

// Work in the drawing's coordinates. The pencil goes right along -Z, down
// along -Y. Only the thickness and the distance between the paws are new.
export function sketch(parent: T.Group, a: Shapes, id: DinoId) {
  const rig = RIGS[id];
  const bird = id === 'microraptor', spino = id === 'spinosaurus', rex = id === 'tyrannosaurus';
  const green = id === 'giganotosaurus' || id === 'babyGiganotosaurus';
  const big = rex || green;
  const key = id === 'babyGiganotosaurus' ? 'giganotosaurus' : id;
  const line = new T.Color(COLORS[key]).multiplyScalar(0.52).getHex();
  const fill = COLORS[`${key}Fill`];
  const ink = COLORS.ink;
  const profile = bird ? profiles.microraptor : spino ? profiles.spinosaurus : profiles.raptor;
  const model = group(parent, 0, 1.34, 0);
  model.scale.setScalar(0.01);
  function joint(part: Part, depth = 0, parent = model) {
    const [x, y] = rig.pivots[part]!;
    const pivot = group(parent, depth, -y, -x);
    const layer = group(pivot, 0, y, x);
    return { pivot, layer };
  }
  const head = joint('head'), tail = joint('tail');
  const arms: T.Group[] = [], legs: T.Group[] = [], eyes: T.Group[] = [];
  const knees: T.Group[] = [], ankles: T.Group[] = [];
  const palette = new Map<number, T.MeshBasicMaterial>();
  function paint(c: number) {
    if (!palette.has(c)) palette.set(c, new T.MeshBasicMaterial({ color: c }));
    return palette.get(c)!;
  }
  // Sweep a round nib along the original curve, tapering it towards the tip.
  function stroke(p: T.Group, path: Point[], width: number, color: number, end = width, depth: number | number[] = 0) {
    const points = path.map(([x, y], i) => new T.Vector3(typeof depth === 'number' ? depth : depth[i], -y, -x));
    const curve = new T.CatmullRomCurve3(points);
    const n = Math.min(32, Math.max(2, points.length * 2));
    const geo = new T.TubeGeometry(curve, n, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i <= n; i++) {
      const center = curve.getPointAt(i / n);
      const radius = T.MathUtils.lerp(width, end, i / n) / 2;
      for (let j = 0; j <= 12; j++) {
        const k = i * 13 + j;
        const v = new T.Vector3().fromBufferAttribute(pos, k).sub(center).multiplyScalar(radius).add(center);
        pos.setXYZ(k, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    const tube = new T.Mesh(geo, paint(color));
    tube.castShadow = true;
    p.add(tube);
    for (const [v, r] of [[points[0], width / 2], [points[points.length - 1], end / 2]] as const) {
      a.oval(p, color, v.x, v.y, v.z, r, r, r);
    }
  }
  function extrude(p: T.Group, points: Point[], c: number, thickness: number, bevel = 2) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, -y)));
    let geo: T.BufferGeometry = new T.ExtrudeGeometry(shape, { depth: thickness, bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel });
    if (bevel > 2) {
      // The outline expands along normals. Weld the bevel to keep it continuous.
      geo.deleteAttribute('normal');
      geo.deleteAttribute('uv');
      geo = mergeVertices(geo);
      geo.computeVertexNormals();
    }
    const panel = at(p, new T.Mesh(geo, paint(c)), -thickness / 2, 0, 0);
    panel.rotation.y = Math.PI / 2;
    panel.castShadow = true;
  }
  const spine = big ? profiles.giant.body : bird ? profiles.microraptor.body : spino ? profiles.spinosaurus.neck : profiles.raptor.neck;
  stroke(model, spine, big ? 107 : bird ? 89 : 80, fill);
  if (bird) {
    for (const plume of profiles.microraptor.feathers) stroke(tail.layer, plume, 27, fill, 15);
  } else {
    const path = big ? profiles.giant.tail : spino ? profiles.spinosaurus.tail : profiles.raptor.tail;
    stroke(tail.layer, path, big ? 100 : 76, fill, 8);
  }
  const h = head.layer;
  const jaw = joint('jaw', 0, h);
  if (green) {
    extrude(h, profiles.giganotosaurus.head, fill, 88, 7);
    a.box(jaw.layer, fill, 0, 65, 107, 96, 29, 143, 14);
  } else if (rex) {
    a.box(h, fill, 0, 112, 98, 102, 76, 160, 29);
    a.box(jaw.layer, fill, 0, 68, 101, 88, 42, 135, 18);
    a.box(h, line, 0, 81, 113, 96, 5, 119, 2);
  } else {
    stroke(h, profile.snout, spino ? 43 : 54, fill);
    stroke(jaw.layer, profile.jaw, 23, fill);
  }
  if (spino) {
    extrude(model, profiles.spinosaurus.sail, COLORS.sailFill, 15);
    stroke(model, profiles.spinosaurus.sail, 10, COLORS.sail);
    for (const [x, y] of [[4, -80], [28, -92], [54, -88], [76, -62]]) {
      for (const s of [-1, 1]) stroke(model, [[x, y], [x - 4, y + 30]], 7, COLORS.sail, 7, s * 10);
    }
    extrude(h, [[-92, -112], [-84, -150], [-58, -160], [-62, -142], [-34, -136], [-40, -104]], COLORS.sail, 14);
    stroke(tail.layer, [[92, -44], [112, -20], [122, -34], [136, -8], [148, -20], [160, 4], [172, -6], [186, 20], [198, 12], [212, 38]], 10, COLORS.sail);
  }
  if (bird || id === 'deinonychus') {
    const feathers: Point[] = bird ? [[-50,-138],[-14,-132],[-26,-112],[2,-98],[-20,-84],[2,-62],[-24,-56]]
      : [[-56,-134],[-22,-134],[-32,-112],[-4,-106],[-22,-90],[-2,-76],[-26,-66]];
    extrude(h, feathers, line, 18);
    stroke(h, feathers, 12, line);
  }
  if (rex) {
    for (const x of [51, 128]) a.oval(h, COLORS.tyrannosaurusSpots, 0, 148, x, 34, 6, 14);
    for (const [z, y] of [[-74, 26], [-123, 5], [-168, -28]]) a.oval(tail.layer, COLORS.tyrannosaurusSpots, 0, y, z, 17, 7, 12);
    a.oval(model, COLORS.tyrannosaurusSpots, 0, 34, -8, 24, 10, 14);
  }
  for (const s of [-1, 1]) {
    const [ex, ey] = rig.pivots.eye!;
    const eye = group(h, s * (big ? 51 : bird ? 40 : spino ? 37 : 34), -ey, -ex);
    eyes.push(eye);
    const radius = big ? 19 : 16;
    a.oval(eye, ink, 0, 0, 0, 9, radius + 1, radius);
    a.oval(eye, 0xffffff, s * 3, 0, 0, 9, radius - 1, radius - 2);
    a.oval(eye, ink, s * 10, 0, 5, 5, 9, 8);
    a.oval(eye, 0xffffff, s * 15, 3, 7, 1, 2.5, 2.5);
    a.oval(h, 0xff938a, s * (big ? 50 : bird ? 44 : 39), big ? 104 : 82, big ? 51 : bird ? 57 : 68, 4, 8, 10);
    if (green) {
      a.oval(h, ink, s * 51, 102, 153, 4, 4, 4);
      stroke(h, profiles.giganotosaurus.teeth, 4, ink, 4, s * 51);
      // Carry the zigzag around the curved nose.
      stroke(h, [[-169, -74], [-178, -81], [-181, -74], [-182, -81], [-181, -74], [-182, -81]],
        4, ink, 4, [51, 51, 42, 28, 14, 0].map(x => s * x));
    } else {
      const nose = big ? 158 : spino ? 194 : bird ? 120 : 146;
      a.oval(h, ink, s * (big ? 49 : spino ? 18 : 23), big ? 123 : spino ? 98 : bird ? 96 : 106, nose, 5, 5, 5);
      // The smile curls up at the cheeks and wraps around the snout.
      const tip = big ? 166 : spino ? 186 : bird ? 115 : 137;
      const cheek = big ? 82 : spino ? 80 : bird ? 71 : 87;
      const lip = big ? 80 : bird ? 71 : 76;
      const depth = big ? 47 : spino ? 15 : 21;
      const smile: Point[] = [[-tip, -lip], [-(tip + cheek) / 2, -lip + 5], [-cheek, -lip - 6]];
      stroke(h, smile, big ? 6 : 5, line, 5, s * depth);
      if (!big) {
        const corner = group(h, 0, lip, tip);
        corner.rotation.y = Math.PI / 2;
        stroke(corner, [[-s * depth, 0], [-s * depth * 0.6, 3], [0, 4]], 5, line, 5, 0);
      }
    }
    const leg = joint('nearLeg', s * (big ? 34 : 25));
    legs.push(leg.pivot);
    const thigh = big ? profiles.giant.thigh : spino ? profiles.spinosaurus.thigh : profiles.raptor.thigh;
    const [kx, ky] = bird ? [54, 93] : thigh[thigh.length - 1];
    const [ax, ay] = bird ? [50, 124] : big ? profiles.giant.shin[1] : [58, 122];
    const knee = group(leg.layer, 0, -ky, -kx);
    const ankle = group(knee, 0, ky - ay, kx - ax);
    knees.push(knee);
    ankles.push(ankle);
    const width = bird ? 16 : big ? 24 : 18;
    const color = bird ? line : fill;
    if (bird) stroke(leg.layer, [[46, 60], [kx, ky]], width, color);
    else stroke(leg.layer, thigh, big ? 86 : 71, fill, big ? 44 : 33);
    stroke(knee, [[0, 0], [ax - kx, ay - ky]], width, color);
    const foot = group(ankle, 0, ay, ax);
    stroke(foot, [[ax, ay], bird ? [30, 128] : big ? profiles.giant.shin[2] : [28, 124]], width, color);
    if (!bird && !big && !spino) stroke(foot, [[32, 116], [20, 108], [22, 96]], 8, ink, 3);
    const arm = joint(bird ? 'wing' : 'arm', s * (big ? 47 : 40));
    arms.push(arm.pivot);
    if (bird) {
      extrude(arm.layer, profiles.microraptor.wing, fill, 16);
      stroke(arm.layer, profiles.microraptor.wing, 11, line);
    } else {
      const palm = spino ? 114 : big ? 104 : 90;
      stroke(arm.layer, big ? [[-62,14],[-88,32],[-106,24]] : spino ? [[-44,18],[-70,54],[-116,42]] : [[-42,18],[-62,46],[-92,40]], 16, line);
      for (const y of spino ? [28, 42, 56] : big ? [16,34] : [34,48]) stroke(arm.layer, [[-palm, big ? 24 : 40], [-palm - 16, y]], 8, line, 5);
    }
  }
  const border = outline(line);
  const surfaces: T.Mesh[] = [];
  model.traverse(o => {
    if (o instanceof T.Mesh) surfaces.push(o);
  });
  for (const mesh of surfaces) {
    // Shapes also draws the furniture, so leave its shared paints intact.
    if (!(mesh.material instanceof T.MeshBasicMaterial || mesh.material instanceof T.MeshStandardMaterial)) continue;
    const color = mesh.material.color.getHex();
    mesh.material = paint(color);
    if (color === fill || color === COLORS.sailFill) {
      const edge = new T.Mesh(mesh.geometry, border);
      edge.raycast = () => {};
      mesh.add(edge);
    }
  }
  // Unlike a cap, the headphones straddle the head. Let the depth buffer
  // hide the far ear cup as the dinosaur turns.
  let headphones: T.Group | undefined;
  function showHeadphones(show: boolean) {
    if (!headphones && show) {
      const [ex, ey] = rig.pivots.eye!;
      const r = big ? 55 : bird ? 45 : 41;
      headphones = group(h, 0, -ey - 10, -ex - (big ? 44 : 37));
      const arc = new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => {
        const angle = Math.PI * i / 16;
        return new T.Vector3(r * Math.cos(angle), (big ? 76 : 66) * Math.sin(angle), 0);
      }));
      const band = new T.Mesh(new T.TubeGeometry(arc, 24, 6, 12), paint(0x5fe3ff));
      band.add(new T.Mesh(band.geometry, outline(ink)));
      headphones.add(band);
      for (const side of [-1, 1]) {
        const cup = group(headphones, side * r, 0, 0);
        const oval = (color: number, x: number, w: number, height: number, depth: number) => {
          const mesh: T.Mesh = a.oval(cup, color, side * x, 0, 0, w, height, depth);
          mesh.material = paint(color);
        };
        oval(ink, 0, 16, 29, 24);
        oval(0xff6ec7, 7, 12, 22, 18);
        oval(0xffffff, 18, 3, 8, 8);
      }
    }
    if (headphones) headphones.visible = show;
  }
  const [hx, hy, scale] = HAT_SEATS[id];
  const hat = group(h, 0, -hy, -hx);
  hat.scale.setScalar(100 * scale);
  return { head: head.pivot, jaw: jaw.pivot, tail: tail.pivot, arms, legs, knees, ankles, eyes, hat, showHeadphones };
}
