import * as T from 'three';

function route(points, id) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.32,
  );
  const stations = [],
    anchors = [];
  const end = points.length - 1;
  for (let i = 0; i < end; i++) {
    anchors.push(stations.length);
    const a = points[i],
      b = points[i + 1];
    const span = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const segments = Math.max(
      Math.ceil(span / (id === 4 ? 0.712 : 0.395)),
      Math.ceil(Math.abs(b[1] - a[1]) / 0.184),
    );
    const rises = Math.round(Math.abs(b[1] - a[1]) / 0.169);
    const count = Math.max(segments, rises);
    // Space risers uniformly along each flight even where the curve slows.
    const lut = [0];
    let prev = path.getPoint(i / end);
    for (let j = 1; j <= 100; j++) {
      const q = path.getPoint((i + j / 100) / end);
      lut.push(lut[j - 1] + q.distanceTo(prev));
      prev = q;
    }
    let k = 0;
    for (let j = 0; j < count; j++) {
      const d = (lut[100] * j) / count;
      while (lut[k + 1] < d) k++;
      const s = (k + (d - lut[k]) / (lut[k + 1] - lut[k])) / 100;
      const p = path.getPoint((i + s) / end);
      const y = a[1] + (rises ? Math.round((rises * j) / count) / rises : 0) * (b[1] - a[1]);
      stations.push({ x: p.x, z: p.z, y, part: i });
    }
  }
  anchors.push(stations.length);
  const [x, y, z] = points[end];
  stations.push({ x, y, z, part: end });
  for (let i = 0; i < stations.length; i++) {
    const p = stations[i],
      a = stations[Math.max(i - 1, 0)],
      b = stations[Math.min(i + 1, stations.length - 1)];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    p.dx = (b.x - a.x) / len;
    p.dz = (b.z - a.z) / len;
    p.w = [1.826, 1.804, 1.622, 1.702, 1.543, 1.552, 1.782][id];
    p.hanging =
      id === 0 || id === 2 || id === 3 || (id === 1 && p.part > 3 && p.part < 11) || (id === 4 && p.part < 7);
    p.id = id;
  }
  const walk = stations.map((p) => [p.x, p.y, p.z]);
  return { stations, walk, anchors, point: (i) => walk[anchors[i]] };
}
// Visitor segments, independent of the high alpine camera positions.
export const tracks = [
  [
    [1172, 87, 1656],
    [1149, 82, 1664],
    [1115, 79, 1668],
    [1084, 77, 1651],
    [1042, 76.8, 1628],
    [1013, 76.8, 1615],
    [979, 76.8, 1630],
    [954, 76.6, 1653],
    [927, 76.3, 1664],
    [894, 76.3, 1701],
    [844, 76.3, 1737],
    [816, 76.4, 1791],
    [751, 76.5, 1837],
    [728, 76.6, 1883],
    [676, 76.7, 1915],
    [589, 77.3, 1951],
    [544, 77.6, 2014],
    [525, 79.4, 2084],
    [479, 82, 2142],
  ],
  [
    [-1500, -146, -3267],
    [-1476, -143, -3221],
    [-1453, -130, -3154],
    [-1432, -121, -3077],
    [-1381, -115, -3045],
    [-1314, -112, -3021],
    [-1252, -108, -2993],
    [-1228, -107, -2963],
    [-1248, -107, -2947],
    [-1280, -105, -2941],
    [-1312, -101, -2942],
    [-1345, -96, -2943],
    [-1384, -91, -2941],
    [-1411, -88, -2935],
    [-1437, -88, -2926],
    [-1441, -88, -2906],
    [-1441, -88, -2882],
  ],
  [
    [-1457, -85, -2875],
    [-1472, -73, -2841],
    [-1496, -61, -2812],
    [-1503, -55, -2770],
    [-1542, -43, -2744],
    [-1569, -30, -2697],
    [-1577, -27, -2637],
    [-1606, -18, -2575],
    [-1589, -9, -2522],
    [-1618, 1, -2466],
    [-1644, 11, -2418],
    [-1683, 17, -2376],
    [-1726, 21, -2341],
    [-1770, 21, -2335],
    [-1807, 21, -2354],
    [-1843, 19, -2354],
    [-1874, 12, -2334],
    [-1904, 12, -2316],
    [-1931, 12, -2291],
    [-1947, 12, -2253],
    [-1942, 13, -2217],
  ],
  [
    [-1197, -108, -2951],
    [-1144, -108, -2957],
    [-1103, -109, -2940],
    [-1081, -110, -2905],
    [-1044, -110, -2884],
    [-998, -110, -2868],
    [-954, -110, -2855],
    [-899, -110, -2822],
    [-868, -110, -2781],
    [-818, -108, -2755],
    [-803, -107, -2714],
    [-823, -107, -2684],
    [-881, -107, -2712],
    [-932, -108, -2762],
    [-978, -109, -2775],
    [-1041, -109, -2765],
    [-1101, -109, -2783],
    [-1164, -108, -2823],
    [-1189, -108, -2880],
    [-1189, -108, -2931],
  ],
  [
    [463, 83, 2167],
    [409, 85, 2183],
    [346, 86, 2227],
    [289, 86, 2265],
    [230, 87, 2322],
    [181, 89, 2352],
    [121, 94, 2373],
    [82, 101, 2425],
    [52, 111, 2477],
    [14, 120, 2506],
    [-34, 125, 2531],
    [-91, 128, 2531],
    [-145, 128, 2541],
    [-199, 127, 2579],
    [-255, 126, 2637],
    [-304, 126, 2706],
    [-389, 127, 2757],
    [-441, 128, 2804],
    [-508, 130, 2833],
    [-545, 131, 2884],
    [-574, 132, 2961],
    [-625, 136, 3011],
    [-679, 138, 3066],
    [-704, 142, 3132],
    [-742, 149, 3192],
    [-787, 155, 3237],
    [-848, 171, 3256],
    [-884, 192, 3240],
    [-943, 212, 3248],
    [-966, 225, 3227],
    [-1005, 234, 3249],
    [-1057, 251, 3234],
    [-1113, 278, 3219],
    [-1164, 293, 3222],
    [-1224, 308, 3238],
    [-1296, 322, 3242],
    [-1330, 331, 3222],
    [-1395, 335, 3194],
    [-1449, 340, 3191],
    [-1498, 347, 3177],
    [-1554, 356, 3180],
    [-1607, 362, 3177],
    [-1661, 370, 3163],
    [-1709, 377, 3170],
    [-1784, 380, 3177],
    [-1837, 379, 3191],
    [-1891, 376, 3176],
    [-1962, 375, 3172],
    [-2017, 379, 3185],
    [-2096, 381, 3180],
    [-2126, 380, 3189],
    [-2174, 381, 3209],
    [-2218, 382, 3234],
  ],
  [
    [-2211, 383, 3262],
    [-2220, 383, 3287],
    [-2191, 388, 3303],
    [-2154, 393, 3284],
    [-2141, 393, 3236],
    [-2106, 384, 3214],
    [-2096, 381, 3180],
    [-2094, 381, 3174],
    [-2083, 402, 3134],
    [-2043, 410, 3108],
    [-2008, 421, 3064],
    [-2021, 431, 3038],
    [-1972, 442, 3016],
    [-1937, 449, 2982],
    [-1901, 443, 2940],
    [-1862, 439, 2914],
    [-1823, 434, 2877],
    [-1789, 431, 2866],
    [-1732, 432, 2850],
    [-1698, 433, 2814],
    [-1656, 437, 2792],
    [-1622, 446, 2748],
  ],
  [
    [-3334, -88, -5868],
    [-3307, -95, -5853],
    [-3278, -104, -5851],
    [-3235, -109, -5844],
    [-3183, -111, -5851],
    [-3154, -112, -5854],
    [-3127, -114, -5855],
    [-3100, -117, -5863],
    [-3075, -121, -5866],
    [-3053, -122, -5844],
    [-3008, -127, -5859],
    [-2956, -132, -5866],
    [-2902, -144, -5880],
  ],
].map(route);
const occupied = new Set();
const sector = (x, z) => Math.floor(x / 64) * 1024 + Math.floor(z / 64);
for (const t of tracks)
  for (const p of t.stations)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) occupied.add(sector(p.x, p.z) + a * 1024 + b);
export const nearWalk = (x, z) => occupied.has(sector(x, z));
const grid = new Map();
const key = (x, z) => Math.floor(x / 8) * 8192 + Math.floor(z / 8);
for (const { stations } of tracks)
  for (const p of stations) {
    const id = key(p.x, p.z);
    if (!grid.has(id)) grid.set(id, []);
    grid.get(id).push(p);
  }
export function nearest(x, z, r = 8) {
  if (!nearWalk(x, z)) return null;
  let q = null,
    d2 = r * r;
  const id = key(x, z);
  const range = Math.ceil(r / 8);
  for (let i = -range; i <= range; i++)
    for (let j = -range; j <= range; j++) {
      const items = grid.get(id + i * 8192 + j);
      if (!items) continue;
      for (const p of items) {
        const dd = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (dd < d2) {
          q = p;
          d2 = dd;
        }
      }
    }
  return q ? { p: q, d: Math.sqrt(d2) } : null;
}
export function walkwayHeight(x, z) {
  const hit = nearest(x, z, 2.01);
  return hit && hit.d <= hit.p.w ? hit.p.y : null;
}
