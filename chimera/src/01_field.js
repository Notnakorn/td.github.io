// ───────────────────────── math ─────────────────────────
const CH = {};
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const frac = x => x - Math.floor(x);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const madd = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlen = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// 3x3, column-major
const m3id = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
const m3mul = (a, b) => {
  const o = new Array(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++)
    o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
  return o;
};
const m3v = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const m3t = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const m3axis = (ax, ang) => {
  const [x, y, z] = norm(ax), c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c];
};
const RX = a => m3axis([1, 0, 0], a), RY = a => m3axis([0, 1, 0], a), RZ = a => m3axis([0, 0, 1], a);
const m3euler = (yaw, pitch, roll) => m3mul(RY(yaw), m3mul(RZ(pitch), RX(roll)));
// frame with y along d, x toward ref
const frame = (d, ref) => {
  const y = norm(d); let x = sub(ref, mul(y, dot(ref, y)));
  if (vlen(x) < 1e-4) { x = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; x = sub(x, mul(y, dot(x, y))); }
  x = norm(x); const z = cross(x, y);
  return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]];
};
const rng = seed => { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
Object.assign(CH, { DEG, TAU, clamp, lerp, sstep, frac, add, sub, mul, madd, dot, cross, vlen, norm, mix3, m3id, m3mul, m3v, m3t, m3axis, RX, RY, RZ, m3euler, frame, rng });

// ───────────────────────── implicit field ─────────────────────────
// A primitive is 16 floats (identical on CPU and in the GPU texture):
//  capsule : A.xyz rA | B.xyz rB | Ua.xyz aspA | aspB part kScale 0 | Ub.xyz -
//  sheet   : A.xyz rA | B.xyz rB | C.xyz rC    | 0    part kScale 1 | -
// The section's axis U turns from Ua to Ub along the capsule, so a twisted spine stays smooth instead of stepping.
// r is the half-width; asp = height/width of the elliptic section along U.
const PS = 20;
let oD = 0, oK = 0, oGx = 0, oGy = 1, oGz = 0, oH = 0, oBu = 0, oBv = 0;
function primEval(P, o, x, y, z, K0) {
  const ax = P[o], ay = P[o + 1], az = P[o + 2], ra = P[o + 3];
  if (P[o + 15] < 0.5) {
    const bx = P[o + 4] - ax, by = P[o + 5] - ay, bz = P[o + 6] - az;
    const px = x - ax, py = y - ay, pz = z - az;
    const bb = bx * bx + by * by + bz * bz;
    let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const vx = px - bx * h, vy = py - by * h, vz = pz - bz * h;
    const r = ra + (P[o + 7] - ra) * h, asp = P[o + 11] + (P[o + 12] - P[o + 11]) * h;
    let ux = P[o + 8] + (P[o + 16] - P[o + 8]) * h, uy = P[o + 9] + (P[o + 17] - P[o + 9]) * h, uz = P[o + 10] + (P[o + 18] - P[o + 10]) * h; const ul = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vu = vx * ux + vy * uy + vz * uz;
    const wx = vx - vu * ux, wy = vy - vu * uy, wz = vz - vu * uz;
    const qx = vu / asp, ql = Math.sqrt(qx * qx + wx * wx + wy * wy + wz * wz), s = qx / asp;
    const gx = s * ux + wx, gy = s * uy + wy, gz = s * uz + wz, gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
    if (gl < 1e-9) { oD = -r * Math.min(1, asp); oGx = ux; oGy = uy; oGz = uz; }
    else { oD = (ql - r) * ql / gl; oGx = gx / gl; oGy = gy / gl; oGz = gz / gl; }
    oK = K0 * P[o + 14] * r * (asp < 1 ? asp : 1); oH = h;
  } else {
    const bx = P[o + 4], by = P[o + 5], bz = P[o + 6], cx = P[o + 8], cy = P[o + 9], cz = P[o + 10];
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
    const apx = x - ax, apy = y - ay, apz = z - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let u = 0, v = 0; // barycentric weights of B and C
    done: {
      if (d1 <= 0 && d2 <= 0) break done;
      const bpx = x - bx, bpy = y - by, bpz = z - bz;
      const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { u = 1; break done; }
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); break done; }
      const cpx = x - cx, cpy = y - cy, cpz = z - cz;
      const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
      if (d6 >= 0 && d5 <= d6) { v = 1; break done; }
      const vb = d5 * d2 - d1 * d6;
      if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = d2 / (d2 - d6); break done; }
      const va = d3 * d6 - d5 * d4;
      if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) { v = (d4 - d3) / ((d4 - d3) + (d5 - d6)); u = 1 - v; break done; }
      const dn = 1 / (va + vb + vc); u = vb * dn; v = vc * dn;
    }
    const qx = ax + abx * u + acx * v, qy = ay + aby * u + acy * v, qz = az + abz * u + acz * v;
    const r = ra + (P[o + 7] - ra) * u + (P[o + 11] - ra) * v;
    let gx = x - qx, gy = y - qy, gz = z - qz; const gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
    if (gl < 1e-9) { gx = aby * acz - abz * acy; gy = abz * acx - abx * acz; gz = abx * acy - aby * acx; const n = Math.hypot(gx, gy, gz) || 1; oGx = gx / n; oGy = gy / n; oGz = gz / n; oD = -r; }
    else { oGx = gx / gl; oGy = gy / gl; oGz = gz / gl; oD = gl - r; }
    oK = K0 * P[o + 14] * r; oH = 0; oBu = u; oBv = v;
  }
}
// Radius-relative soft union: hard min inside a part (no joint bulge along a chain),
// log-sum-exp across parts in units of each part's own blend radius.
let fD = 0, fGx = 0, fGy = 1, fGz = 0;
// Dimples: places where the surface is pressed inward (eye sockets). Each is [x, y, z, 1/sigma^2, depth].
let DIM = null; CH.setDimples = d => { DIM = d && d.length ? d : null; };
function fieldAt(P, ids, n, x, y, z, K0) {
  let sum = 0, ks = 0, gx = 0, gy = 0, gz = 0, cur = -1, bd = 1e9, bk = 1, bgx = 0, bgy = 1, bgz = 0;
  for (let i = 0; i < n; i++) {
    const o = ids[i] * PS, part = P[o + 13];
    if (part !== cur) {
      if (cur >= 0) { const e = Math.exp(-bd / bk); sum += e; ks += e * bk; const w = e / bk; gx += bgx * w; gy += bgy * w; gz += bgz * w; }
      cur = part; bd = 1e9;
    }
    primEval(P, o, x, y, z, K0);
    if (oD < bd) { bd = oD; bk = oK; bgx = oGx; bgy = oGy; bgz = oGz; }
  }
  if (cur >= 0) { const e = Math.exp(-bd / bk); sum += e; ks += e * bk; const w = e / bk; gx += bgx * w; gy += bgy * w; gz += bgz * w; }
  if (sum < 1e-30) { fD = 1e3; fGx = 0; fGy = 1; fGz = 0; return; }
  fD = -Math.log(sum) * (ks / sum);
  const gl = Math.hypot(gx, gy, gz) || 1; fGx = gx / gl; fGy = gy / gl; fGz = gz / gl;
  if (DIM) for (const m of DIM) { const dx = x - m[0], dy = y - m[1], dz = z - m[2], q = (dx * dx + dy * dy + dz * dz) * m[3]; if (q < 9) { const e = m[4] * Math.exp(-q), k = 2 * e * m[3]; fD += e; let ax = fGx - k * dx, ay = fGy - k * dy, az = fGz - k * dz; const l = Math.hypot(ax, ay, az) || 1; fGx = ax / l; fGy = ay / l; fGz = az / l; } }
}
CH.fieldAt = (P, ids, n, x, y, z, K0) => { fieldAt(P, ids, n, x, y, z, K0); return [fD, fGx, fGy, fGz]; };
CH.project = (P, ids, n, p, K0, iters, maxStep) => {
  let x = p[0], y = p[1], z = p[2];
  for (let i = 0; i < iters; i++) { fieldAt(P, ids, n, x, y, z, K0); const s = clamp(fD, -maxStep, maxStep); x -= s * fGx; y -= s * fGy; z -= s * fGz; }
  return [x, y, z];
};

function primBounds(P, o, K0, pad, kMul) {
  const t = P[o + 15] > 0.5, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const R = t ? Math.max(P[o + 3], P[o + 7], P[o + 11]) : Math.max(P[o + 3], P[o + 7]) * Math.max(1, P[o + 11], P[o + 12]);
  const rm = t ? R : Math.max(P[o + 3], P[o + 7]) * Math.min(1, Math.max(P[o + 11], P[o + 12]));
  const m = R + (kMul || 7) * K0 * P[o + 14] * rm + pad;
  for (let c = 0; c < (t ? 3 : 2); c++) for (let a = 0; a < 3; a++) { const v = P[o + c * 4 + a]; if (v - m < lo[a]) lo[a] = v - m; if (v + m > hi[a]) hi[a] = v + m; }
  return [lo, hi];
}

// ───────────────────────── block-sparse surface nets ─────────────────────────
CH.mesh = function (P, nP, K0, h) {
  const BIG = 1e3; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const pb = [];
  for (let i = 0; i < nP; i++) { const b = primBounds(P, i * PS, K0, 2.5 * h, 3.2); pb.push(b); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[0][a]); hi[a] = Math.max(hi[a], b[1][a]); } }
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 2, ny = Math.ceil((hi[1] - lo[1]) / h) + 2, nz = Math.ceil((hi[2] - lo[2]) / h) + 2;
  const bx = (nx >> 3) + 1, by = (ny >> 3) + 1, bz = (nz >> 3) + 1;
  const blockOf = new Int32Array(bx * by * bz).fill(-1); let nB = 0;
  const ir = pb.map(b => [0, 1, 2].map(a => [Math.max(0, Math.floor((b[0][a] - lo[a]) / h)), Math.min([nx, ny, nz][a] - 1, Math.ceil((b[1][a] - lo[a]) / h))]));
  for (const r of ir) for (let k = r[2][0] >> 3; k <= r[2][1] >> 3; k++) for (let j = r[1][0] >> 3; j <= r[1][1] >> 3; j++) for (let i = r[0][0] >> 3; i <= r[0][1] >> 3; i++) { const b = i + bx * (j + by * k); if (blockOf[b] < 0) blockOf[b] = nB++; }
  const N = nB * 512, sum = new Float32Array(N), ksum = new Float32Array(N), tD = new Float32Array(N).fill(1e9), tK = new Float32Array(N);
  const nidx = (i, j, k) => { const b = blockOf[(i >> 3) + bx * ((j >> 3) + by * (k >> 3))]; return b < 0 ? -1 : b * 512 + (i & 7) + 8 * ((j & 7) + 8 * (k & 7)); };
  // group by part
  const parts = new Map();
  for (let i = 0; i < nP; i++) { const p = P[i * PS + 13]; if (!parts.has(p)) parts.set(p, []); parts.get(p).push(i); }
  for (const list of parts.values()) {
    for (const pi of list) {
      const r = ir[pi], o = pi * PS;
      for (let k = r[2][0]; k <= r[2][1]; k++) { const z = lo[2] + k * h; for (let j = r[1][0]; j <= r[1][1]; j++) { const y = lo[1] + j * h; for (let i = r[0][0]; i <= r[0][1]; i++) {
        const id = nidx(i, j, k); primEval(P, o, lo[0] + i * h, y, z, K0);
        if (oD < tD[id]) { tD[id] = oD; tK[id] = oK; }
      } } }
    }
    for (const pi of list) {
      const r = ir[pi];
      for (let k = r[2][0]; k <= r[2][1]; k++) for (let j = r[1][0]; j <= r[1][1]; j++) for (let i = r[0][0]; i <= r[0][1]; i++) {
        const id = nidx(i, j, k), d = tD[id]; if (d > 1e8) continue;
        const kk = tK[id], q = d / kk; if (q < 14) { const e = Math.exp(-q); sum[id] += e; ksum[id] += e * kk; }
        tD[id] = 1e9;
      }
    }
  }
  const F = tD; // reuse
  for (let i = 0; i < N; i++) F[i] = sum[i] > 1e-12 ? -Math.log(sum[i]) * (ksum[i] / sum[i]) : BIG;
  const getF = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return BIG; const id = nidx(i, j, k); return id < 0 ? BIG : F[id]; };
  // vertices
  const cellV = new Int32Array(N).fill(-1), pos = []; const c = new Float32Array(8);
  const EA = [0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3], EB = [1, 3, 3, 2, 5, 7, 7, 6, 4, 5, 6, 7]; // corner bit: x=1,y=2,z=4
  const E0 = [0, 1, 2, 0, 4, 5, 6, 4, 0, 1, 2, 3], E1 = [1, 3, 3, 2, 5, 7, 7, 6, 4, 5, 6, 7];
  for (let b = 0; b < blockOf.length; b++) {
    const bi = blockOf[b]; if (bi < 0) continue;
    const b0 = (b % bx) << 3, b1 = (Math.floor(b / bx) % by) << 3, b2 = Math.floor(b / (bx * by)) << 3;
    for (let lk = 0; lk < 8; lk++) for (let lj = 0; lj < 8; lj++) for (let li = 0; li < 8; li++) {
      const i = b0 + li, j = b1 + lj, k = b2 + lk; let mask = 0;
      for (let q = 0; q < 8; q++) { const v = getF(i + (q & 1), j + ((q >> 1) & 1), k + ((q >> 2) & 1)); c[q] = v; if (v < 0) mask |= 1 << q; }
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (let e = 0; e < 12; e++) {
        const a = E0[e], d = E1[e]; if (((mask >> a) & 1) === ((mask >> d) & 1)) continue;
        const t = c[a] / (c[a] - c[d]);
        sx += (a & 1) + ((d & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((d >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((d >> 2) & 1) - ((a >> 2) & 1)) * t; cnt++;
      }
      cellV[bi * 512 + li + 8 * (lj + 8 * lk)] = pos.length / 3;
      pos.push(lo[0] + (i + sx / cnt) * h, lo[1] + (j + sy / cnt) * h, lo[2] + (k + sz / cnt) * h);
    }
  }
  const cv = (i, j, k) => { if (i < 0 || j < 0 || k < 0) return -1; const id = nidx(i, j, k); return id < 0 ? -1 : cellV[id]; };
  // quads: for every grid edge with a sign change, join the 4 cells around it
  const quads = [];
  for (let b = 0; b < blockOf.length; b++) {
    const bi = blockOf[b]; if (bi < 0) continue;
    const b0 = (b % bx) << 3, b1 = (Math.floor(b / bx) % by) << 3, b2 = Math.floor(b / (bx * by)) << 3;
    for (let lk = 0; lk < 8; lk++) for (let lj = 0; lj < 8; lj++) for (let li = 0; li < 8; li++) {
      const i = b0 + li, j = b1 + lj, k = b2 + lk, f0 = F[bi * 512 + li + 8 * (lj + 8 * lk)];
      for (let a = 0; a < 3; a++) {
        const f1 = getF(i + (a === 0), j + (a === 1), k + (a === 2)); if ((f0 < 0) === (f1 < 0)) continue;
        let q;
        if (a === 0) q = [cv(i, j - 1, k - 1), cv(i, j, k - 1), cv(i, j, k), cv(i, j - 1, k)];
        else if (a === 1) q = [cv(i - 1, j, k - 1), cv(i - 1, j, k), cv(i, j, k), cv(i, j, k - 1)];
        else q = [cv(i - 1, j - 1, k), cv(i, j - 1, k), cv(i, j, k), cv(i - 1, j, k)];
        if (q[0] < 0 || q[1] < 0 || q[2] < 0 || q[3] < 0) continue;
        if (f0 < 0) quads.push(q[0], q[1], q[2], q[3]); else quads.push(q[3], q[2], q[1], q[0]);
      }
    }
  }
  return { pos: new Float32Array(pos), quads: new Uint32Array(quads), lo, hi, nodes: N };
};
CH._prim = { PS, primEval, primBounds, get: () => ({ d: oD, k: oK, gx: oGx, gy: oGy, gz: oGz, h: oH, u: oBu, v: oBv }) };
