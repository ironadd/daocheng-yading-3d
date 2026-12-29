import * as T from 'three';
import { nearest } from './paths.js';
import { noise, clamp, smooth, seedRandom, edge, ponds } from './height.js';
import { levelAt } from './terrain.js';
export function pastures(scene, g, m, height, obstacles) {
  const { at, box, oval, tube, flush } = g;
  const ground = (x, z) => levelAt(x, z, height);
  const rand = seedRandom(912039);
  const hide = m.frame.clone(),
    udder = m.pine.clone(),
    buff = m.edge.clone();
  hide.name = '牦牛 · 深褐长毛';
  hide.color.setHex(0x4a3632);
  udder.name = '牦牛 · 褐毛';
  udder.color.setHex(0x7c563b);
  buff.name = '牦牛 · 角';
  buff.color.setHex(0xd0b796);
  function yak(x, z, yaw, s, red = false) {
    if (nearest(x, z, s * 2.116 + 2.98)) return;
    const y = ground(x, z);
    const hair = red ? udder : hide;
    const atY = (u, v) =>
      (ground(
        x + s * u * Math.cos(yaw) + s * v * Math.sin(yaw),
        z - s * u * Math.sin(yaw) + s * v * Math.cos(yaw),
      ) -
        y) /
      s;
    const dy = atY(0.922, 0);
    if (Math.abs(dy) > 0.384) return;
    obstacles.push([x - 1.623 * s, z - 1.623 * s, x + 1.623 * s, z + 1.623 * s, y + s * 1.72]);
    at(
      x,
      y,
      z,
      yaw,
      () => {
        oval(hair, -0.097, 0.982, 0, 1.093, 0.578, 0.462);
        oval(hair, 0.468, 1.147, 0, 0.492, 0.537, 0.477);
        oval(hair, 0.896, 1.006, 0, 0.597, 0.451, 0.387, -0.663);
        oval(hair, 1.201, 0.721, 0, 0.478, 0.284, 0.245, -0.851);
        oval(m.charcoal, 1.437, 0.414, 0, 0.177, 0.149, 0.202);
        for (const side of [-1, 1]) {
          for (const front of [-1, 1]) {
            const X = front * 0.652 + 0.053 * side,
              Z = side * 0.241,
              h = atY(X, Z),
              k = X - 0.092 * front;
            tube(
              hair,
              [
                [X, 0.947, Z],
                [k, 0.473 + h * 0.45, Z],
                [X, h + 0.12, Z],
              ],
              [0.173, 0.081, 0.072],
              7,
            );
            oval(m.charcoal, X, h + 0.038, Z, 0.118, 0.119, 0.073);
          }
          oval(m.dark, 1.329, 0.771, 0.264 * side, 0.047, 0.04, 0.032);
          oval(m.light, 1.333, 0.781, 0.292 * side, 0.009, 0.009, 0.009);
          oval(m.dark, 1.549, 0.426, 0.137 * side, 0.031, 0.021, 0.024);
          oval(hair, 0.998, 0.881, 0.347 * side, 0.126, 0.067, 0.137);
          tube(
            buff,
            [
              [1.081, 0.938, 0.211 * side],
              [1.112, 1.037, 0.425 * side],
              [1.241, 1.139, 0.529 * side],
              [1.441, 1.359, 0.413 * side],
              [1.472, 1.452, 0.338 * side],
            ],
            [0.078, 0.075, 0.061, 0.041, 0.006],
            8,
            2,
          );
          for (let j = 0; j < 21; j++) {
            const u = 0.899 - j * 0.092,
              r = 0.471 * Math.sqrt(1 - u * u);
            tube(
              hair,
              [
                [u - 0.119, 1.084, side * r * 0.854],
                [u - 0.199, 0.619, side * r],
                [u - 0.257, 0.291 + 0.221 * rand(), side * r * 1.017],
              ],
              [0.114, 0.089, 0.005],
              4,
            );
          }
        }
        tube(
          hair,
          [
            [-0.973, 1.207, 0],
            [-1.203, 0.891, 0.013],
            [-1.224, 0.311, 0.057],
          ],
          [0.129, 0.114, 0.065],
          7,
          2,
        );
      },
      s,
    );
  }

  for (let j = 0; j < 18; j++)
    yak(1037 + rand() * 84, 1707 + rand() * 139, rand() * 6, 0.71 + rand() * 0.381, rand() < 0.329);
  for (let j = 0; j < 12; j++) yak(843 + rand() * 84, 1746 + rand() * 62, rand() * 5, 0.741 + rand() * 0.346);
  yak(1048, 1681, 2.812, 0.894, true);
  yak(1057, 1686, 1.721, 1.069);
  yak(1055, 1692, -0.619, 0.981);
  flush('洛绒牛场 · 林下牦牛');
  const ochre = m.timber.clone();
  ochre.color.setHex(0x926544);
  const grasses = [0xc49e48, 0x94833c, 0xc28332, 0x8c7026, 0xddbe6a].map((v) => {
    const g = ochre.clone();
    g.color.setHex(v);
    g.side = T.DoubleSide;
    return g;
  });

  for (const [cx, cz, w, d, n] of [
    [1025, 1700, 99, 141, 11241],
    [1049, 1681, 36, 26, 7538],
    [911, 1773, 243, 131, 4625],
    [-977, -2788, 171, 164, 4788],
    [-1389, -2952, 157, 34, 770],
    [-1924, -2299, 82, 57, 1384],
    [-3198, -5863, 157, 41, 1557],
  ]) {
    for (let j = 0; j < n; j++) {
      const x = cx + (rand() - 0.5) * w,
        z = cz + (rand() - 0.5) * d;
      if (nearest(x, z, 2.53)) continue;
      const y = ground(x, z),
        lens = 0.073 + (0.13 + 0.131 * noise(x * 0.49, z * 0.33)) * rand(),
        mat = grasses[j % 5];
      for (let k = 0; k < 3; k++) {
        const a = k * 2.392 + rand(),
          dx = Math.cos(a),
          dz = Math.sin(a),
          size = lens * (0.74 + 0.53 * rand());
        g.quad(
          mat,
          [x - 0.027 * dx, y - 0.046, z - 0.027 * dz],
          [x + 0.027 * dx, y - 0.046, z + 0.027 * dz],
          [x + 0.012 * dx - 0.41 * dz * size, y + size, z + 0.012 * dz + 0.41 * dx * size],
          [x - 0.01 * dx - 0.37 * dz * size, y + size * 0.89, z - 0.01 * dz + 0.37 * dx * size],
        );
      }
    }
  }
  flush('冲古草甸 · 高寒草甸');
}
