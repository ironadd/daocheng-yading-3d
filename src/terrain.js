import * as T from 'three';
import { smooth, clamp, noise, extent } from './height.js';

// Every tile is sampled in metres. Match the boundary of the coarser
// neighbour to remove cracks, retaining fine geometry only near the routes.

import { nearWalk, tracks } from './paths.js';
const tile = 64;
const walkCells = new Set();
const key = (x, z) => Math.floor(x / 64) * 1024 + Math.floor(z / 64);
for (const t of tracks)
  for (const p of t.stations)
    for (const i of [-5, 5]) for (const j of [-5, 5]) walkCells.add(key(p.x + i, p.z + j));

export function meshSpacing(x, z, portable = false) {
  const distance = (cx, cz, w, d) => Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d);

  if (walkCells.has(key(x, z))) return 1;
  const site = Math.min(
    distance(1041, 1644, 124, 146),
    distance(791, 1872, 187, 194),
    distance(-1407, -2899, 61, 59),
    distance(-1903, -2241, 38, 62),
    distance(-1717, -2272, 44, 66),
    distance(-1009, -2824, 139, 128),
    distance(-2377, 3388, 141, 173),
    distance(-1912, 2734, 199, 138),
    distance(-3179, -5846, 156, 98),
    distance(-144, 2626, 51, 54),
  );
  const peak = Math.min(
    distance(-1400, 5330, 399, 442),
    distance(-1978, 1116, 491, 382),
    distance(4508, 2219, 382, 382),
  );
  if (site < 23) return 2;
  if (site < 119 || nearWalk(x, z) || peak < 18) return 4;
  if (site < 268 || peak < 580 || distance(614, -453, 1510, 1809) < 40) return 8;
  if (site < 645 || peak < 1674 || distance(218, 1470, 3650, 4790) < 126) return 16;
  if (site < 1432 || distance(0, 1000, 7012, 7203) < 176) return 32;
  return 64;
}
function level(i, j) {
  return meshSpacing((i + 0.5) * tile, (j + 0.5) * tile);
}
// Ground decorations on the same two triangles used for rendering.
export function levelAt(x, z, height) {
  const s = level(Math.floor(x / tile), Math.floor(z / tile));
  const X = Math.floor(x / s) * s,
    Z = Math.floor(z / s) * s;
  const u = (x - X) / s,
    v = (z - Z) / s;
  if (u + v <= 1) return height(X, Z) * (1 - u - v) + height(X + s, Z) * u + height(X, Z + s) * v;
  return height(X + s, Z + s) * (u + v - 1) + height(X + s, Z) * (1 - v) + height(X, Z + s) * (1 - u);
}

function rockMaterial(stone, season, shade, lightMask) {
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  stone.anisotropy = 4;
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uStone = { value: stone };
    shader.uniforms.uWinter = season;
    shader.uniforms.uHorizon = { value: shade };
    shader.uniforms.uMask = lightMask;
    shader.vertexShader =
      'varying vec3 terrainPoint; varying vec3 terrainNormal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nterrainPoint=position;terrainNormal=normal;',
      );
    shader.fragmentShader =
      `
      varying vec3 terrainPoint;
      varying vec3 terrainNormal;
      uniform sampler2D uStone;
      uniform float uWinter;
      uniform sampler2D uHorizon;
      uniform vec3 uMask;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=terrainPoint;
      vec3 n=normalize(terrainNormal);
      vec2 ground=p.xz;
      vec2 wall=vec2(.79*p.x+.51*p.z, p.y*1.63 +p.x*.07+sin(p.z*.05)*2.);
      float steep=1.-smoothstep(.32,.835,n.y);
      vec3 field=texture2D(uStone,ground/1470.).rgb;
      vec3 soil=texture2D(uStone,ground/91.).rgb;
      vec3 bluff=texture2D(uStone,wall/142.).rgb;
      vec3 detail=texture2D(uStone,(ground+vec2(.5,1.)*p.y)/11.).rgb;
      vec3 grit=texture2D(uStone,ground/2.7).rgb;
      float value=mix(soil.g,bluff.g,steep);
      float abrasion=field.r*.62+soil.r*.38;
      float bare=smoothstep(.51,.94,steep+(.5-abrasion)*1.4+(.5-value)*.44);
      vec3 bedrock;
      vec3 needles=mix(vec3(.016,.043,.025),vec3(.11,.16,.062),smoothstep(.16,.83,abrasion));
      vec3 grass=mix(vec3(.036,.060,.017),vec3(.21,.20,.070),smoothstep(.18,.79,abrasion));
      vec3 base;
      float outcrop = smoothstep(-220., 110., p.y + field.r*94. + 65.*bluff.g);
      bare=max(bare, outcrop*(.052+.49*steep));
      // Canopy follows cracks and sheltered folds on the near cliffs.
      float cover=smoothstep(.21,.84,field.r*.43+soil.r*.48+detail.g*.23);
      bare*=1.-cover*.59;
      vec3 streak=texture2D(uStone,wall*vec2(.093,.012)).rgb;
      bedrock=mix(vec3(.085,.061,.048),vec3(.38,.314,.231),smoothstep(.13,.86,bluff.r*.46+value*.34+streak.g*.20));
      bedrock*=.72+.41*streak.r;
      base=mix(needles*.87,bedrock,bare);
      base=mix(base,grass,(.19+.42*smoothstep(605.,765.,p.y))*soil.r*(1.-steep));

      float bareRock = smoothstep(261.,558.,p.y+field.r*95.-soil.r*150.);
      float talus=steep*(.47+.43*field.r);
      float meadow=1.-smoothstep(.56,1.184,min(length((p.xz-vec2(863.,1807.))/vec2(421.,568.)),length((p.xz-vec2(-1021.,-2831.))/vec2(274.,199.))));
      vec3 hay=mix(vec3(.116,.071,.019),vec3(.56,.364,.085),smoothstep(.26,.76,abrasion+grit.g*.081));
      base=mix(base,hay,meadow*(1.-steep));
      float chalk=1.-smoothstep(.22,1.,length((p.xz-vec2(-2183.,3032.))/vec2(1368.,1218.)));
      bareRock=max(bareRock,chalk*.873);
      bareRock=max(bareRock,talus*.51);
      vec3 shelf=mix(vec3(.023,.022,.023),vec3(.209,.192,.179),smoothstep(.15,.94,.41*bluff.r+.49*value+.16*streak.g));
      shelf*=.57+.46*streak.r+.18*detail.g;
      float seams=sin(.41*p.y-p.x*.249+p.z*.14+bluff.r*4.5);
      shelf*=.833+.183*seams+.139*detail.g;
      shelf+=vec3(.301,.263,.209)*chalk*(.86-.74*steep)*(.57+.89*field.r);
      shelf*=1.+.26*sin(p.y*.083-p.x*.008+field.r*7.)*steep;
      base=mix(base,shelf+talus*vec3(.118,.089,.066),bareRock);
      base*=clamp(.21+value*.77+detail.g*.47+grit.b*.22+field.g*.20,.24,1.33);
      float snowline=smoothstep(782.,1266.,p.y+soil.r*98.-bluff.g*136.+uWinter*1530.);
      float wind=n.y*.88+(.49-soil.r)*.54+(.47-grit.b)*.167+(.52-bluff.r)*.46+(.48-detail.r)*.26;
      vec3 faceNormal=normalize(cross(dFdx(p),dFdy(p)));
      float shelter=.31*n.y+.69*abs(faceNormal.y);
      float frost=smoothstep(1068.,1768.,p.y);
      vec2 divide=p.xz-vec2(-1400.,5330.);
      float ribs=dot(divide,vec2(.917,.399))-.155*(1933.-p.y);
      float gully=1.-abs(fract(ribs*.0093+soil.g*.089)-.5)*2.;
      float cliffFace = smoothstep(.423,.647,shelter+.134*frost+.098*gully);
      float snow=snowline*cliffFace*smoothstep(.384,.628,wind+.207*uWinter+.057*seams+.135*frost+.107*gully);
      vec3 powder=mix(vec3(.452,.604,.716),vec3(.935,.957,.973),clamp(.4+.39*detail.r+.25*grit.b+.22*field.r-.32*steep,0.,1.));
      float summit=smoothstep(1180.,1780.,p.y+bluff.g*89.-133.*soil.g);
      snow=max(snow,max(summit*.89,snowline*smoothstep(.88,.982,gully)*.326));
      base=mix(base,powder,snow);
      float blaze=smoothstep(870.,1590.,p.y)*(uMask.y*(.42+.58*smoothstep(-.35,.28,n.x))+uMask.z*(.24+.76*smoothstep(-.28,.35,-n.x)));
      base*=mix(vec3(1.),vec3(1.26,.52,.182),blaze);
      // Cast distant ridgeline shadows beyond the local shadow camera.
      vec2 mapUV=ground/36864.*(768./769.)+.5;
      float sunlit=dot(texture2D(uHorizon,mapUV).rgb,uMask);
      diffuseColor.rgb*=base*mix(vec3(.55,.64,.79),vec3(1.),sunlit);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.64,.87),uMask.y*(1.-blaze));
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 bump=mat3(viewMatrix)*vec3(detail.r-.5,grit.g-.5,value-.54);
      normal=normalize(normal+bump*(.36+steep*.45)*(1.-snow*.74));
    `,
        );
  };
  return mat;
}
export function buildTerrain({ scene, height, raw, stone, season, shade, lightMask }) {
  const groups = new Map(),
    mat = rockMaterial(stone, season, shade, lightMask);
  mat.name = '山体 · 岩层与植被';
  const counts = { triangles: 0, tiles: 0 };
  for (let j = -extent / tile; j < extent / tile; j++)
    for (let i = -extent / tile; i < extent / tile; i++) {
      const step = level(i, j);
      const groupSize = step < 6 ? 4 : step < 32 ? 9 : 32;
      const key = [groupSize, Math.floor(i / groupSize), Math.floor(j / groupSize)].join('/');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ i, j, step });
    }
  for (const [key, list] of groups) {
    let n = 0,
      t = 0;
    for (const { step } of list) {
      n += (tile / step + 1) ** 2;
      t += 6 * (tile / step) ** 2;
    }
    const pos = new Float32Array(3 * n),
      colors = new Uint8Array(3 * n);
    const index = n < 65536 ? new Uint16Array(t) : new Uint32Array(t);
    let at = 0,
      idx = 0,
      finest = 128;
    for (const { i, j, step } of list) {
      const start = at,
        m = tile / step,
        stride = m + 1;
      const west = level(i - 1, j),
        east = level(i + 1, j),
        north = level(i, j - 1),
        south = level(i, j + 1);
      finest = Math.min(step, finest);
      for (let b = 0; b <= m; b++)
        for (let a = 0; a <= m; a++) {
          const x = i * tile + a * step,
            z = j * tile + b * step;
          const dx = a === 0 ? west : a === m ? east : 0,
            dz = b === 0 ? north : b === m ? south : 0;
          let h;
          if (dx > step && z % dx !== 0) {
            const zz = Math.floor(z / dx) * dx,
              u = (z - zz) / dx;
            h = height(x, zz) * (1 - u) + height(x, zz + dx) * u;
          } else if (dz > step && x % dz !== 0) {
            const xx = Math.floor(x / dz) * dz,
              u = (x - xx) / dz;
            h = height(xx, z) * (1 - u) + height(xx + dz, z) * u;
          } else h = height(x, z);
          const offset = at * 3;
          pos[offset] = x;
          pos[offset + 1] = h;
          pos[offset + 2] = z;
          // Concave ground retains less skylight. Large-scale ambient shade is
          // independent of the small moving shadows near the visitor.
          let ao = 1;
          if (step <= 32) {
            const avg = (raw(x - 77, z) + raw(x + 77, z) + raw(x, z - 77) + raw(x, z + 77)) * 0.25;
            ao = clamp(1 - (avg - h) / 100, 0.46, 1);
          }
          const lum = clamp(ao * (0.93 + noise(x / 116, z / 116) * 0.105));
          colors[offset] = colors[offset + 1] = colors[offset + 2] = lum * 255;
          if (a < m && b < m) {
            index[idx++] = at;
            index[idx++] = at + stride;
            index[idx++] = at + 1;
            index[idx++] = at + 1;
            index[idx++] = at + stride;
            index[idx++] = at + stride + 1;
          }
          at++;
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('color', new T.BufferAttribute(colors, 3, true));
    g.setIndex(new T.BufferAttribute(index, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, mat);
    mesh.name = '地形 ' + key;
    mesh.castShadow = finest <= 12;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.userData.terrain = true;
    mesh.userData.spacing = finest;
    scene.add(mesh);
    counts.tiles++;
    counts.triangles += idx / 3;
  }
  return counts;
}
