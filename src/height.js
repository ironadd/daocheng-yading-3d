import { nearest, nearWalk } from './paths.js';

export const extent = 18432;
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function seedRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const random = seedRandom(17177),
  table = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    i1 = (i + 1) & 255,
    i0 = i & 255,
    j0 = (j & 255) << 8,
    j1 = ((j + 1) & 255) << 8;
  let a = x - i,
    b = z - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  return (
    ((1 - a) * table[j0 + i0] + a * table[j0 + i1]) * (1 - b) +
    ((1 - a) * table[j1 + i0] + a * table[j1 + i1]) * b
  );
}
export function createHeight(buffer) {
  const data = new Int16Array(buffer),
    size = 1537;
  if (data.length !== size * size) throw Error('高程文件不完整');
  function raw(x, z) {
    const a = clamp(x / 24 + 768, 0, 1535.99999),
      b = clamp(z / 24 + 768, 0, 1535.99999);
    const i = a | 0,
      j = b | 0,
      p = j * size + i,
      u = a - i,
      v = b - j;
    return (
      0.25 *
      ((data[p] * (1 - u) + data[p + 1] * u) * (1 - v) +
        (data[p + size] * (1 - u) + data[p + size + 1] * u) * v)
    );
  }

  function height(x, z) {
    let h = raw(x, z);
    const visible = 1 - smooth(18280, 18432, Math.max(Math.abs(x), Math.abs(z)));
    const alpine = smooth(201, 912, h);
    const ridge = noise(x * 0.0043, z * 0.0041),
      grains = noise(x * 0.056, z * 0.062);
    h +=
      visible *
      ((1 - alpine) *
        (2.38 * noise(x * 0.012, z * 0.019) + 0.874 * grains + 0.317 * noise(x * 0.184, z * 0.211)));
    if (h > 201) {
      // Granite spurs and long joints run down the ridge, following the
      // elevation gradient. Broad valleys remain from the source DEM.
      const p = x + 0.299 * z - 0.16 * h + 16 * ridge;
      const r = z - 0.22 * x + 0.069 * h + 19 * noise(x * 0.0028, z * 0.0027);
      const blade = (v, k) => {
        const f = v - Math.floor(v);
        return Math.min(f / k, (1 - f) / (1 - k)) - 0.498;
      };
      const folds =
        13.4 * ridge +
        7.5 * noise(p * 0.0098, r * 0.0043) +
        2.3 * noise(r * 0.018, p * 0.008) +
        0.68 * grains;
      const spine =
        37 * blade(p * 0.0021 + 0.043 * noise(x * 0.004, z * 0.007), 0.35) +
        17 * blade((r + 0.58 * p) * 0.0031, 0.59) +
        5 * blade(p * 0.0123, 0.29);
      h += visible * alpine * (folds + spine);

      // The three principal faces are deliberately distinct. The south
      // peak has a long shoulder, the north face is broad and terraced,
      // and the eastern spire has a narrow sharp arête.
      if (h > 808) {
        for (let j = 0; j < peaks.length; j++) {
          const [cx, cz, tip, w] = peaks[j],
            X = x - cx,
            Z = z - cz,
            d = Math.hypot(X, Z);
          if (d > w) continue;
          const u = j === 0 ? -0.841 * X - 0.541 * Z : j === 1 ? -X : 0.18 * X + 0.98 * Z;
          const v = j === 0 ? 0.541 * X - 0.841 * Z : j === 1 ? -Z : -0.98 * X + 0.18 * Z;
          const rib = (a, b, k) => Math.max(0, 1 - Math.abs(u - a * v - b + 9.82 * ridge) / k);
          let face;
          if (j === 0) {
            const lip = 157 * smooth(29, 218, u);
            face = Math.max(
              0.387 * u + lip - 0.051 * v,
              -1.213 * u - 0.071 * v,
              1.134 * v + 0.05 * u,
              -1.071 * v + 0.064 * u,
            );
          } else if (j === 1) {
            face = Math.max(
              0.251 * Math.abs(u) + 113 * smooth(321, 396, Math.abs(u)) - 0.024 * v,
              1.264 * v - 0.077 * u,
              -0.911 * v + 0.229 * u,
            );
          } else {
            face = Math.max(
              0.93 * u + 0.15 * v,
              -1.207 * u - 0.25 * v,
              1.548 * v + 0.096 * u,
              -1.113 * v + 0.042 * u,
            );
          }
          const fractures =
            63 * rib(0.232, -3, 59) +
            87 * rib(-0.629, 21, 99) +
            51 * rib(1.164, 31, 91) -
            65 * rib(-0.276, 3, 53);
          const cap = tip - face + (folds * 0.39 + spine * 0.317) * smooth(0, 237, d);
          h += (cap - h) * (1 - smooth(0.207 * w, w, d));
          h += fractures * smooth(31, 384, d) * (1 - smooth(0.618 * w, w, d));
        }
      }
      h = Math.min(h, 1933);
    }
    if (Math.abs(x) > 5710 || Math.abs(z) > 7310) return h;
    for (const [cx, cz, w, dep, y] of turf) {
      const dd = Math.hypot((x - cx) / w, (z - cz) / dep);
      if (dd < 1.267) {
        const bed = y + 0.217 * noise(x * 0.023, z * 0.015) + 0.077 * grains;
        h += (bed - h) * (1 - smooth(0.663, 1.267, dd));
      }
    }
    for (const lake of ponds) {
      const dx = x - lake.x,
        dz = z - lake.z;
      if (Math.abs(dx) > lake.w + Math.abs(lake.skew * lake.d) + 81 || Math.abs(dz) > lake.d + 76) continue;
      const d = edge(x, z, lake);
      const bed = lake.y + clamp(0.227 * d, -18, 16) + 0.25 * grains;
      h += (bed - h) * (1 - smooth(1, 47, d));
    }
    const branch = flowZone(x, z);
    if (branch) {
      const c = channel(z, branch);
      const d = Math.abs(x - c.x) - c.w;
      const bed = c.y + clamp(0.187 * d, -2.4, 0.837) + 0.123 * noise(x * 0.34, z * 0.26);
      const pad =
        smooth(branch[0][0] - 18, branch[0][0], z) * (1 - smooth(branch.at(-1)[0], branch.at(-1)[0] + 18, z));
      h += (bed - h) * (1 - smooth(0, 24, d)) * pad;
    }
    const flat = (cx, cz, w, d, y, delta = 21) => {
      const dis = Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d);
      h += (y - h) * (1 - smooth(0, delta, dis));
    };

    if (z < -2741) {
      flat(-1407, -2897, 30, 34, -88.54, 31);
      flat(-3187, -5858, 33, 44, -111.63, 19);
      flat(-1517, -3266, 13, 18, -148.53, 19);
    }
    if (z > 1403 && z < 1960) {
      flat(1165, 1628, 34, 14, 84.77, 20);
      flat(937, 1598, 21, 26, 76.24, 19);
    }
    if (nearWalk(x, z)) {
      const q = nearest(x, z, 9);
      if (q) {
        const { d, p } = q;
        const bed = p.y - (p.hanging ? 1.13 : 0.36);
        const floor = p.hanging ? clamp(h, p.y - 6.47, bed) : bed;
        h += (floor - h) * (1 - smooth(p.w + 1.78, 9, d));
      }
    }
    return h;
  }
  return { height, raw };
}

export const peaks = [
  [-1400, 5330, 1933, 866],
  [-1978, 1116, 1898.5, 691],
  [4508, 2219, 1851.3, 640],
];
export const turf = [
  [946, 1750, 231, 326, 74.234],
  [736, 1923, 265, 180, 74.59],
  [-1037, -2837, 219, 146, -109.83],
];
export const ponds = [
  [-2377, 3388, 379.85, 124, 169, -0.545],
  [-1908, 2734, 426.79, 198, 114, 0.376],
  [-1903, -2241, 8.43, 36, 67, -0.334],
  [-1717, -2272, 10, 36, 63, 0.129],
  [-144, 2626, 123.67, 57, 45, -0.053],
  [-4726, 5383, 371.87, 183, 381, 0.371],
  [3480, -3060, 635.67, 278, 147, -0.104],
  [1517, -847, 41.91, 61, 98, -0.236],
].map(([x, z, y, w, d, skew]) => ({ x, z, y, w, d, skew }));
export function edge(x, z, q) {
  const u = (x - q.x - (z - q.z) * q.skew) / q.w,
    v = (z - q.z) / q.d;
  const bank = q.z === 2734 ? 34 * Math.exp(-((u - 0.67) ** 2 + (v - 0.62) ** 2) * 17) : 0;
  return (
    (Math.hypot(u, v) - 1) * Math.min(q.w, q.d) +
    bank +
    Math.min(q.w * 0.173, 16.4) * noise(x * 0.013, z * 0.011) +
    3.921 * noise(x * 0.049, z * 0.061) +
    1.106 * noise(x * 0.164, z * 0.195)
  );
}
export const rivers = [
  [
    [-3351, -1525, -168, 8],
    [-3248, -1461, -150, 7],
    [-3096, -1398, -128, 6],
    [-3056, -1341, -119, 8],
    [-3011, -1232, -113, 9],
    [-2959, -1244, -111, 6],
    [-2926, -1157, -110.91, 9],
    [-2908, -1108, -110.71, 9],
    [-2872, -1047, -110.6, 7],
    [-2814, -1002, -110.45, 10],
    [-2802, -953, -110.42, 12],
    [-2788, -901, -110.31, 10],
    [-2748, -913, -110.15, 9],
    [-2687, -844, -109, 13],
    [-2554, -725, -105, 10],
    [-2442, -583, -96, 9],
    [-2256, -403, -83, 7],
    [-2070, -223, -69, 9],
    [-1842, -47, -43, 7],
    [-1701, 229, -29, 8],
    [-1524, 545, -13, 9],
    [-1343, 846, 7, 11],
    [-1097, 1257, 24, 7],
    [-938, 1476, 41.5, 13],
  ],
  [
    [-759, 1511, 41.95, 12],
    [-598, 1503, 43.7, 12],
    [-429, 1490, 44, 13],
    [-253, 1483, 45, 8],
    [-74, 1458, 45, 12],
    [163, 1436, 48, 9],
    [327, 1395, 53, 16],
    [481, 1309, 57, 11],
    [693, 1224, 60, 12],
    [936, 1163, 68, 7],
    [1128, 1112, 71, 9],
    [1250, 1047, 72.6, 10],
    [1428, 1023, 73.1, 12],
    [1509, 993, 73.26, 9],
    [1584, 1048, 73.31, 13],
    [1641, 1047, 73.37, 14],
    [1699, 1007, 73.39, 10],
    [1729, 974, 73.43, 11],
    [1754, 969, 73.52, 12],
    [1787, 991, 73.59, 13],
    [1816, 960, 73.68, 10],
    [1863, 853, 73.74, 13],
    [1874, 812, 73.8, 11],
    [1888, 813, 73.86, 9],
    [1925, 794, 73.92, 10],
    [1996, 749, 74.12, 12],
    [2040, 666, 74.79, 9],
    [2092, 578, 76, 8],
    [2169, 445, 79, 11],
    [2293, 273, 84, 8],
    [2397, 115, 93, 9],
    [2488, 3, 114, 6],
    [2598, -99, 123.57, 7],
  ],
];
export function flowZone(x, z) {
  if (z > -3370 && z < -920 && x > -1681 && x < 1610) return rivers[0];
  if (z > -778 && z < 2617 && x > -231 && x < 1637) return rivers[1];
  return null;
}
function along(z, points) {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < z) i++;
  const a = points[i - 1],
    b = points[i],
    k = clamp((z - a[0]) / (b[0] - a[0])),
    f = 0.41 * k + 0.59 * smooth(0, 1, k);
  return { x: a[1] + (b[1] - a[1]) * f, y: a[2] + (b[2] - a[2]) * k, w: a[3] + (b[3] - a[3]) * f };
}
export function channel(z, river) {
  const r = along(z, river);
  r.x += 2.3 * noise(z * 0.013, 81) + 0.96 * noise(z * 0.068, 38);
  r.w += 1.73 * noise(z * 0.032, 7) + 0.673 * noise(z * 0.087, 12);
  return r;
}
