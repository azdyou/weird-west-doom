// Core math, deterministic noise, and Gribb/Hartmann frustum culling
// (Frustum plane extraction & conservative p-vertex AABB test modeled directly on
// daggerfall-js-source/src/render/frustum.js).

export const DEG2RAD = Math.PI / 180;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// Deterministic 32-bit integer hash (fast, cross-platform identical)
export function hash2i(x, z, seed = 1879) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function hash2f(x, z, seed = 1879) {
  return hash2i(x, z, seed) / 4294967296;
}

export function hash3i(x, y, z) {
  return hash2i(x, y, (z | 0) * 97 + 1879) / 4294967296;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise (continuous across every chunk boundary by design!)
export function valueNoise2D(x, z, seed = 1879) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const v00 = hash2f(ix, iz, seed);
  const v10 = hash2f(ix + 1, iz, seed);
  const v01 = hash2f(ix, iz + 1, seed);
  const v11 = hash2f(ix + 1, iz + 1, seed);
  return lerp(lerp(v00, v10, ux), lerp(v01, v11, ux), uz);
}

export function fbm2D(x, z, octaves = 4, seed = 1879, lacunarity = 2.02, gain = 0.5) {
  let amp = 0.5;
  let freq = 1.0;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(x * freq, z * freq, seed + i * 1013);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / norm;
}

export function ridgeNoise2D(x, z, octaves = 4, seed = 4111) {
  let amp = 0.5;
  let freq = 1.0;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq, seed + i * 797) * 2.0 - 1.0);
    sum += amp * n * n;
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum / norm;
}

// Distance from point (px, pz) to line segment (ax, az)-(bx, bz), plus parameter t in [0,1]
export function distToSegment2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return { dist: Math.hypot(ex, ez), t: 0, cx: ax, cz: az };
  }
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return { dist: Math.hypot(px - cx, pz - cz), t, cx, cz };
}

// Column-major 4x4 matrices (zero-allocation variants for hot render loop)
export function mat4Identity(out = new Float32Array(16)) {
  out.fill(0);
  out[0] = out[5] = out[10] = out[15] = 1;
  return out;
}

export function mat4Perspective(out, fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4LookDir(out, ex, ey, ez, yaw, pitch) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  // Forward vector (looking toward +sin(yaw), -cos(yaw) in right-handed XZ)
  const fx = sy * cp;
  const fy = sp;
  const fz = -cy * cp;
  // Right vector = normalize(cross(forward, up(0,1,0)))
  const rx = cy;
  const ry = 0;
  const rz = sy;
  // Up vector = cross(right, forward)
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  out[0] = rx;  out[4] = ry;  out[8]  = rz;  out[12] = -(rx * ex + ry * ey + rz * ez);
  out[1] = ux;  out[5] = uy;  out[9]  = uz;  out[13] = -(ux * ex + uy * ey + uz * ez);
  out[2] = -fx; out[6] = -fy; out[10] = -fz; out[14] = (fx * ex + fy * ey + fz * ez);
  out[3] = 0;   out[7] = 0;   out[11] = 0;   out[15] = 1;
  return out;
}

export function mat4Multiply(out, a, b) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function mat4Translation(out, x, y, z) {
  mat4Identity(out);
  out[12] = x;
  out[13] = y;
  out[14] = z;
  return out;
}

// Gribb/Hartmann 6 frustum planes [a,b,c,d] x 6 from column-major proj*view
export function frustumPlanes(m, out = new Float32Array(24)) {
  for (let i = 0; i < 3; i++) {
    const o = i * 8;
    out[o]     = m[3]  + m[i];
    out[o + 1] = m[7]  + m[4 + i];
    out[o + 2] = m[11] + m[8 + i];
    out[o + 3] = m[15] + m[12 + i];
    out[o + 4] = m[3]  - m[i];
    out[o + 5] = m[7]  - m[4 + i];
    out[o + 6] = m[11] - m[8 + i];
    out[o + 7] = m[15] - m[12 + i];
  }
  return out;
}

// Conservative p-vertex AABB frustum cull test (zero allocations per frame)
export function aabbOutside(planes, box, ox = 0, oy = 0, oz = 0) {
  const minX = box[0] + ox, minY = box[1] + oy, minZ = box[2] + oz;
  const maxX = box[3] + ox, maxY = box[4] + oy, maxZ = box[5] + oz;
  for (let p = 0; p < 24; p += 4) {
    const a = planes[p], b = planes[p + 1], c = planes[p + 2], d = planes[p + 3];
    const px = a >= 0 ? maxX : minX;
    const py = b >= 0 ? maxY : minY;
    const pz = c >= 0 ? maxZ : minZ;
    if (a * px + b * py + c * pz + d < 0) return true;
  }
  return false;
}
