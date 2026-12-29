import * as T from 'three';
import { levelAt } from './terrain.js';
import { nearest } from './paths.js';
import { seedRandom } from './height.js';

export function shrines(g, m, height, obstacles) {
  const { at, box, oval, sheet, pillar, tube, turn, flush, panel } = g;
  const ground = (x, z) => levelAt(x, z, height);
  const rand = seedRandom(58314);
  const pi = Math.PI;
  const white = m.plaster.clone();
  white.name = '塔身 · 石灰抹面';
  white.color.setHex(0xfffdf6);
  white.roughness = 0.82;
  const gold = m.brass.clone();
  gold.name = '塔刹 · 鎏金';
  gold.color.setHex(0xffbd52);
  gold.roughness = 0.36;
  gold.metalness = 0.49;
  const maroon = m.lacquer.clone();
  maroon.name = '绛红色木雕';
  maroon.color.setHex(0x873323);
  const silk = [0x1843ab, 0xfaefe2, 0xd03424, 0x31824e, 0xffb727].map(
    (color, i) =>
      new T.MeshStandardMaterial({ name: '织物 ' + i, color, side: T.DoubleSide, roughness: 0.92 }),
  );
  // Sagging cords connect actual anchors. Each cloth catches a slightly
  // different amount of wind, maintaining a common edge along its cord.
  function string(p, q, n, sag = 0.44, w = 0.46) {
    const atK = (k) => p.map((v, i) => v + (q[i] - v) * k - (i === 1 ? sag * 4 * k * (1 - k) : 0));
    tube(
      m.cord,
      Array.from({ length: 22 }, (_, i) => atK(i / 21)),
      0.019,
      4,
    );
    for (let i = 0; i < n; i++) {
      const a = rand() * 1.5 + 0.5;
      sheet(silk[i % 5], 3, 2, (u, v) => {
        const [x, y, z] = atK((i + 0.07 + u * 0.88) / n);
        return [
          x + v * w * (0.28 + 0.17 * Math.sin(a * 3.3 + u * 4)),
          y - v * w * (0.86 + a * 0.12),
          z + 0.145 * Math.sin(a * 1.94 + 0.7 * v + 2 * u) * v,
        ];
      });
    }
  }
  function mast(x, z, n = 7.6) {
    const y = ground(x, z);
    pillar(m.pine, x, y + n / 2 - 0.31, z, 0.131, 0.071, n + 0.68, 8);
    oval(gold, x, y + n + 0.069, z, 0.128, 0.198, 0.128);
    obstacles.push([x - 0.2, z - 0.2, x + 0.2, z + 0.2, y + n]);
    return [x, y + n, z];
  }
  function label(x, y, z, title, yaw, w) {
    at(x, y, z, yaw, () => {
      for (const side of [-1, 1]) box(m.frame, side * w * 0.398, 0.76, 0, 0.141, 2.46, 0.152);
      box(m.frame, 0, 1.416, 0, w, 0.858, 0.161);
      box(m.timber, 0, 1.922, 0, w + 0.27, 0.125, 0.331);
      panel(m.lettering(title, 'plaque'), 0, 1.41, 0.091, w - 0.15, 0.683);
    });
    const a = Math.abs(Math.cos(yaw)) * w * 0.52 + 0.12,
      b = Math.abs(Math.sin(yaw)) * w * 0.52 + 0.12;
    obstacles.push([x - a, z - b, x + a, z + b, y + 2.1]);
  }
  const dark = m.edge.clone();
  dark.name = '深色花岗岩';
  dark.color.setHex(0x6f7472);
  const russet = m.rock.clone();
  russet.name = '日晒石片';
  russet.color.setHex(0xb7926f);
  function cairn(x, z, h = 2.35, w = 1.45) {
    const y = ground(x, z);
    obstacles.push([x - w, z - w, x + w, z + w, y + h + 0.31]);
    at(x, y, z, 0, () => {
      for (let j = 0; j < 19; j++) {
        const t = j / 19,
          r = (1 - 0.82 * t) * w;
        const count = Math.ceil(16 - 8 * t);
        pillar(m.base, 0, h * t, 0, r * 0.93, r * 0.83, h / 12, 9);
        for (let k = 0; k < count; k++) {
          const a = 2 * pi * (k / count + 0.037 * j);
          const choice = [m.base, dark, m.edge, russet, m.weathered][Math.floor(rand() * 5)];
          at(r * 0.858 * Math.sin(a), t * h + 0.011 * rand(), r * 0.858 * Math.cos(a), a, () => {
            box(
              choice,
              0,
              0,
              0,
              r * (0.43 + rand() * 0.23),
              0.101 + h * 0.013,
              r * 0.314 + 0.121,
              0.12 * (rand() - 0.5),
            );
          });
        }
      }
      oval(m.weathered, 0, h - 0.047, 0, w * 0.253, 0.136, w * 0.21);
      box(dark, 0, h + 0.186, 0, 0.126, 0.612, 0.175);
      box(dark, 0, h + 0.22, 0, 0.53, 0.135, 0.161);
    });
    return [x, y + h + 0.066, z];
  }
  const blocking = (x, z, w, d, y) => obstacles.push([x - w, z - d, x + w, z + d, y]);
  function finial(s = 1) {
    turn(
      gold,
      [
        [0.33, 0],
        [0.365, 0.16],
        [0.197, 0.25],
        [0.252, 0.621],
        [0.133, 0.868],
        [0.031, 1.432],
      ],
      16,
    );
  }
  function stupa(x, z, s) {
    const y = ground(x, z);
    blocking(x, z, s * 3.7, s * 3.7, y + s * 12.9);
    at(
      x,
      y,
      z,
      0,
      () => {
        box(m.base, 0, -0.744, 0, 7.45, 3.09, 7.45);
        for (let j = 0; j < 4; j++) {
          box(j === 0 ? maroon : white, 0, 1.17 + 0.431 * j, 0, 7.21 - j * 0.806, 0.47, 7.21 - j * 0.806);
          box(gold, 0, 1.302 + 0.431 * j, 0, 7.26 - j * 0.806, 0.079, 7.26 - j * 0.806);
        }
        box(white, 0, 3.23, 0, 4.38, 1.846, 4.38);
        turn(
          white,
          [
            [2.491, 4.029],
            [2.366, 4.386],
            [1.704, 4.726],
            [1.926, 5.821],
            [1.981, 6.372],
            [1.668, 7.126],
            [1.19, 7.422],
          ],
          24,
        );
        for (let k = 0; k < 4; k++)
          at(0, 0, 0, (k * pi) / 2, () => {
            box(maroon, 0, 3.112, 2.24, 1.612, 1.472, 0.11);
            box(gold, 0, 3.138, 2.319, 1.127, 0.937, 0.155);
            box(m.dark, 0, 3.191, 2.399, 0.867, 0.731, 0.11);
            box(maroon, 0, 5.785, 1.954, 1.107, 1.696, 0.152);
            oval(gold, 0, 5.813, 2.062, 0.382, 0.601, 0.145);
          });
        box(maroon, 0, 7.539, 0, 2.865, 0.37, 2.865);
        for (let j = 0; j < 13; j++)
          pillar(gold, 0, 7.839 + 0.202 * j, 0, 1.19 - j * 0.063, 1.08 - j * 0.061, 0.219, 16);
        turn(
          gold,
          [
            [0.399, 10.33],
            [0.946, 10.546],
            [0.971, 10.65],
            [0.348, 10.88],
          ],
          21,
        );
        at(0, 10.88, 0, 0, finial);
      },
      s,
    );
  }

  // Recessed wooden windows, perimeter mouldings and a flat stone roof.
  function house(x, y, z, w, d, levels, yaw, temple = false) {
    const a = Math.abs(Math.cos(yaw)),
      b = Math.abs(Math.sin(yaw)),
      h = levels * 3.219;
    blocking(x, z, (w * a + d * b) * 0.5, (w * b + d * a) * 0.5, y + h + 1);
    at(x, y, z, yaw, () => {
      box(m.base, 0, -3.378, 0, w + 0.529, 8.46, d + 0.48);
      box(temple ? white : m.weathered, 0, h * 0.5 + 0.419, 0, w, h, d);
      for (const [width, depth, angle] of [
        [w, d, 0],
        [d, w, pi / 2],
        [d, w, -pi / 2],
        [w, d, pi],
      ])
        at(0, 0, 0, angle, () => {
          const Z = depth * 0.5;
          const n = Math.max(2, Math.floor(width / 2.79));
          for (let j = 0; j < levels; j++) {
            const Y = 2.169 + j * 3.219;
            for (let k = 0; k < n; k++) {
              const X = ((k + 0.5 - n * 0.5) * (width - 0.859)) / n;
              const door = j === 0 && angle === 0 && Math.abs(X) < 1.47;
              box(m.dark, X, Y - 0.072, Z + 0.069, 2.281, door ? 3.05 : 2.39, 0.181);
              box(m.timber, X, Y + 0.066, Z + 0.181, 1.825, 1.857, 0.114);
              box(
                door ? m.frame : m.blackGlass,
                X,
                door ? Y - 0.441 : Y + 0.062,
                Z + 0.255,
                1.545,
                door ? 2.936 : 1.56,
                0.122,
              );
              for (const c of [-1, 0, 1])
                box(m.timber, X + c * 0.42, Y + 0.07, Z + 0.325, 0.066, 1.68, 0.061);
              box(temple ? maroon : m.pine, X, Y + 1.043, Z + 0.224, 2.349, 0.243, 0.519);
              box(temple ? gold : m.paint, X, Y + 1.177, Z + 0.284, 2.481, 0.074, 0.437);
              box(m.timber, X, Y + 0.396, Z + 0.347, 1.779, 0.082, 0.078);
            }
            box(m.frame, 0, Y + 1.364, Z + 0.123, width + 0.33, 0.107, 0.324);
          }
        });
      for (let j = 0; j < 4; j++)
        box(
          [m.frame, maroon, m.paint, m.tile][j],
          0,
          h + 0.61 + j * 0.25,
          0,
          w + 0.705 + j * 0.147,
          0.279,
          d + 0.705 + j * 0.147,
        );
      if (temple) {
        for (const side of [-1, 1])
          for (const side2 of [-1, 1])
            at(side * (w * 0.5 - 0.347), h + 1.505, side2 * (d * 0.5 - 0.347), 0, finial);
        for (let k = -Math.floor(w * 0.61); k <= Math.floor(w * 0.61); k++)
          oval(gold, k * 0.783, h + 0.897, d * 0.5 + 0.472, 0.106, 0.108, 0.082);
      } else box(m.weathered, w * 0.23, h + 1.898, -d * 0.27, 0.797, 1.924, 0.749);
    });
  }

  const cx = -1407,
    cz = -2897,
    y = -88.54;
  // Chonggu. Tapered corner ridges meet a straight, short gilded crest.
  function canopy(x, y, z, w, d, h) {
    at(x, y, z, pi, () => {
      box(maroon, 0, -0.279, 0, w * 1.71, 0.662, d * 1.69);
      box(gold, 0, -0.149, 0, w * 1.73, 0.104, d * 1.73);
      for (let k = 0; k < 4; k++)
        at(0, 0, 0, (k * pi) / 2, () => {
          const side = k % 2;
          const roof = (u, t) => {
            const j = 2 * u - 1,
              a = side ? d : w,
              b = side ? w : d;
            return [
              j * (a - t * (side ? d : d * 0.833)),
              h * (0.34 * t + 0.66 * t * t) + 0.74 * Math.pow(j, 6) * (1 - t) ** 2,
              b - t * (side ? d * 0.833 : d),
            ];
          };
          sheet(gold, 32, 8, roof);
          for (let j = 0; j <= 44; j++)
            tube(
              gold,
              Array.from({ length: 9 }, (_, k) => roof(j / 44, k / 8)),
              j % 44 === 0 ? 0.13 : 0.041,
              5,
            );
          const edge = Array.from({ length: 37 }, (_, i) => roof(i / 36, 0));
          tube(
            maroon,
            edge.map(([x, y, z]) => [x, y - 0.094, z]),
            0.122,
            6,
          );
          tube(gold, edge, 0.082, 6);
          for (let i = 1; i < 36; i += 2) {
            const [x, y, z] = edge[i];
            oval(gold, x, y - 0.16, z + 0.089, 0.045, 0.075, 0.087);
          }
          at(...edge[0], 0, finial, 0.676);
        });
      box(gold, 0, h, 0, 2 * w - 1.666 * d + 0.39, 0.277, 0.369);
      for (const k of [-1, 0, 1]) at(k * (w - d * 0.833), h, 0, 0, finial, k ? 1 : 1.48);
    });
  }
  house(cx, y, cz, 28.52, 18, 3, pi, true);
  house(cx, y + 11.075, cz + 0.1, 20.39, 13.81, 1, pi, true);
  canopy(cx, y + 16.31, cz, 11.87, 7.962, 3.39);
  house(cx + 20.714, y, cz + 1.439, 12.62, 19.81, 2, pi, true);
  house(cx - 20.714, y, cz + 1.439, 12.62, 19.81, 2, pi, true);
  for (const side of [-1, 1]) canopy(cx + side * 20.714, y + 8.764, cz + 1.439, 8.194, 5.534, 2.497);
  at(cx, y, cz - 10, pi, () => {
    for (let k = 0; k < 9; k++)
      box(m.paving[k % 3], 0, 0.082 * k - 0.107, 5.261 - k * 0.41, 10.437, 0.351, 0.482);
    box(maroon, 0, 3.599, 1.623, 10.564, 6.034, 3.659);
    for (let k = -2; k <= 2; k++) {
      box(m.frame, k * 1.209, 2.739, 3.453, 1.141, 4.546, 0.268);
      for (let j = 0; j < 5; j++) oval(gold, k * 1.209, 1.192 + 0.712 * j, 3.616, 0.082, 0.066, 0.064);
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const X = side * (3.576 + 1.373 * k);
        pillar(maroon, X, 3.23, 3.62, 0.294, 0.288, 6.429, 14);
        for (let j = 0; j < 4; j++) pillar(gold, X, 1.103 + j * 1.456, 3.62, 0.312, 0.314, 0.178, 16);
        box(m.paint, X, 6.091, 3.62, 1.332, 0.525, 1.622);
      }
    panel(m.lettering('冲古寺', 'plaque'), 0, 5.534, 3.495, 3.369, 0.902);
    // A ring of eight spokes flanked by seated deer.
    const Y = 10.427,
      Z = 1.69;
    tube(
      gold,
      Array.from({ length: 33 }, (_, i) => [
        1.289 * Math.cos((i * pi) / 16),
        Y + 1.289 * Math.sin((i * pi) / 16),
        Z,
      ]),
      0.102,
      7,
    );
    for (let j = 0; j < 8; j++)
      tube(
        gold,
        [
          [0, Y, Z],
          [1.463 * Math.cos((j * pi) / 4), Y + 1.463 * Math.sin((j * pi) / 4), Z],
        ],
        0.077,
        8,
      );
    oval(gold, 0, Y, Z, 0.354, 0.354, 0.226);
    for (const side of [-1, 1]) {
      oval(gold, side * 2.965, Y - 0.829, Z, 1.03, 0.425, 0.244);
      oval(gold, side * 2.236, Y - 0.369, Z, 0.32, 0.69, 0.22, 0.427 * side);
      oval(gold, side * 1.904, Y + 0.07, Z, 0.33, 0.185, 0.188);
      for (const dz of [-0.086, 0.086])
        tube(
          gold,
          [
            [side * 2.121, Y + 0.15, Z + dz],
            [side * 2.168, Y + 0.411, Z + dz],
            [side * 2.445, Y + 0.785, Z + dz],
          ],
          [0.086, 0.047, 0.011],
          6,
        );
    }
  });
  canopy(cx, y + 6.634, cz - 12.193, 6.601, 3.267, 1.757);
  for (const [x, z, s] of [
    [-1428, -2919, 0.708],
    [-1385, -2919, 0.866],
    [-1451, -2911, 0.521],
  ])
    stupa(x, z, s);
  // Mineral paving follows the temple forecourt. Slabs stop short of the approach.
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 16; j++) {
      const x = -1435.24 + 1.802 * i,
        z = -2926.407 + 1.169 * j;
      if (!nearest(x, z, 3.145)) box(m.paving[(i + j) % 3], x, y - 0.024, z, 1.789, 0.148, 1.155);
    }
  const center = mast(-1393, -2921, 7.08);
  for (const [x, z, h] of [
    [-1379, -2915, 4.216],
    [-1401, -2926, 3.086],
    [-1393, -2914, 2.848],
  ])
    string(center, mast(x, z, h), 26, 0.43, 0.359);
  flush('冲古寺 · 绛檐、鎏金屋顶与白塔');
  // Yading village follows the contour along the upper valley.
  for (const [x, z, levels, angle] of [
    [-3307, -5831, 2, 2.71],
    [-3282, -5837, 3, 2.839],
    [-3251, -5872, 2, 0.46],
    [-3228, -5862, 2, 0.29],
    [-3206, -5830, 2, 3.259],
    [-3182, -5834, 3, 3.204],
    [-3193, -5873, 2, 0.293],
    [-3164, -5881, 3, 0.09],
    [-3143, -5832, 2, 3.118],
    [-3107, -5884, 2, 0.26],
    [-3084, -5903, 2, 0.381],
    [-3053, -5867, 3, 0.294],
    [-3035, -5824, 2, 2.934],
    [-3006, -5835, 2, 3.11],
    [-2983, -5842, 3, 3.222],
  ]) {
    const h = ground(x, z);
    house(x, h, z, 14.553, 9.256, levels, angle);
  }
  stupa(-3159, -5839, 0.531);
  house(937, 76.24, 1598, 18.228, 8.413, 1, 0.204);
  house(1165, 84.77, 1628, 28.721, 10.421, 1, 0.073);
  house(-1517, -148.53, -3266, 13.21, 18.06, 1, pi / 2);
  flush('亚丁村 · 石屋、牧场与接驳站');
  for (const [x, z, text, yaw] of [
    [-1505, -3251, '扎灌崩', 1.357],
    [-1449, -2886, '珍珠海', 1.833],
    [-1896, -2318, '珍珠海', 1.636],
    [1121, 1661, '洛绒牛场', 0.968],
    [-1107, -2934, '冲古草甸', -1.672],
    [-2174, 3202, '牛奶海', 1.23],
    [-1648, 2793, '五色海', -1.187],
    [-3198, -5858, '亚丁村', 1.712],
  ])
    label(x, ground(x, z), z, text, yaw, 2.861);
  for (const [x, z] of [
    [-2188, 3249],
    [-2223, 3241],
    [-2165, 3307],
    [-1687, 2826],
    [-1658, 2776],
    [-1464, -2871],
    [-1859, -2346],
    [-1895, -2322],
  ])
    cairn(x, z, 0.882, 0.763);
  flush('石垒 · 林间指路牌');
}
