// ───────────────────────── skin: vertices learn their bones, their flesh and their body coordinates ─────────────────────────
// Which side of a mouth a point is on: +1 on the skull's side (roof, upper lip), -1 on the jaw's (floor, lower lip), 0 outside it.
// The mouth is the wedge between the two lip planes, forward of its corner, plus a thin band outside each plane for the lips.
CH.mouthSide = function (F, x, y, z) {
  const dx = x - F.J[0], dy = y - F.J[1], dz = z - F.J[2], a = dx * F.nA[0] + dy * F.nA[1] + dz * F.nA[2], b = dx * F.nB[0] + dy * F.nB[1] + dz * F.nB[2];
  const fa = dx * F.fA[0] + dy * F.fA[1] + dz * F.fA[2], fb = dx * F.fB[0] + dy * F.fB[1] + dz * F.fB[2], w = Math.abs(dx * F.Z[0] + dy * F.Z[1] + dz * F.Z[2]), m = F.L * .03;
  if (Math.max(fa, fb) < F.xc || Math.max(fa, fb) > F.reach || w > F.hw || a > m || b < -m) return 0;
  return a + b > 0 ? 1 : -1;
};
CH.skin = function (rig, m) {
  const P = rig.P, K0 = rig.K0, nP = rig.nP, meta = rig.meta, h = rig.h, V = m.pos.length / 3, lo = m.lo, hi = m.hi;
  const cs = h * 6, gx = Math.ceil((hi[0] - lo[0]) / cs) + 1, gy = Math.ceil((hi[1] - lo[1]) / cs) + 1, gz = Math.ceil((hi[2] - lo[2]) / cs) + 1, cells = new Array(gx * gy * gz);
  for (let i = 0; i < nP; i++) {
    const [a, b] = primBounds(P, i * PS, K0, h * 2);
    for (let k = Math.max(0, Math.floor((a[2] - lo[2]) / cs)); k <= Math.min(gz - 1, Math.floor((b[2] - lo[2]) / cs)); k++) for (let j = Math.max(0, Math.floor((a[1] - lo[1]) / cs)); j <= Math.min(gy - 1, Math.floor((b[1] - lo[1]) / cs)); j++) for (let q = Math.max(0, Math.floor((a[0] - lo[0]) / cs)); q <= Math.min(gx - 1, Math.floor((b[0] - lo[0]) / cs)); q++) { const c = q + gx * (j + gy * k); (cells[c] || (cells[c] = [])).push(i); }
  }
  const rest = new Float32Array(V * 3), bone = new Uint8Array(V * 4), wgt = new Uint8Array(V * 4), prA = new Uint16Array(V * 4).fill(65535), prB = new Uint16Array(V * 4).fill(65535);
  const bodyA = new Float32Array(V * 4), flow = new Float32Array(V * 4), misc = new Float32Array(V * 4), nrm = new Float32Array(V * 3);
  const cx = new Float32Array(256), cd = new Float32Array(256), ck = new Float32Array(256), chh = new Float32Array(256), cu = new Float32Array(256), cv = new Float32Array(256), ids = new Uint16Array(8), bw = new Float32Array(rig.bones.length), touched = [];
  const eyeRigid = rig.eyes.filter(e => e.up && /^lid/.test(e.kind));
  const TAUW = rig.tauW || .45, tb = new Int16Array(V * 4).fill(-1), tw = new Float32Array(V * 4);
  for (let v = 0; v < V; v++) {
    let x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
    const cell = cells[Math.min(gx - 1, Math.floor((x - lo[0]) / cs)) + gx * (Math.min(gy - 1, Math.floor((y - lo[1]) / cs)) + gy * Math.min(gz - 1, Math.floor((z - lo[2]) / cs)))] || [];
    const nc = Math.min(256, cell.length);
    // Inside a mouth, the roof belongs to the skull and the floor to the jaw. If either surface also listened to the other's flesh it
    // would be dragged across the gap, or thrown out through the face when the mouth shuts and the two overlap.
    let ban = -1; for (const F of rig.faces || []) { const s = CH.mouthSide(F, x, y, z); if (s) ban = s > 0 ? F.jb : -2 - F.jb; }
    const banned = pi => { if (ban === -1) return false; const b = meta[pi].b, jb = ban >= 0 ? ban : -2 - ban, isJaw = b[0] === jb && b[1] === jb, mixed = (b[0] === jb) !== (b[1] === jb); return mixed || (ban >= 0 ? isJaw : !isJaw); };
    for (let i = 0; i < nc; i++) { primEval(P, cell[i] * PS, x, y, z, K0); cx[i] = oD / oK + (banned(cell[i]) ? 1e6 : 0); }
    // the 8 most influential primitives, kept in part order so the GPU can fold them the same way
    const sel = []; let xmin = 1e9; for (let i = 0; i < nc; i++) if (cx[i] < xmin) xmin = cx[i];
    for (let s = 0; s < 8; s++) { let bi = -1, bx = xmin + 10; for (let i = 0; i < nc; i++) if (cx[i] < bx && !sel.includes(i)) { bx = cx[i]; bi = i; } if (bi < 0) break; sel.push(bi); }
    const sid = sel.map(i => cell[i]).sort((a, b) => P[a * PS + 13] - P[b * PS + 13] || a - b), n = sid.length;
    for (let i = 0; i < n; i++) ids[i] = sid[i];
    for (let it = 0; it < 5; it++) { fieldAt(P, ids, n, x, y, z, K0); const s = clamp(fD, -h, h); x -= s * fGx; y -= s * fGy; z -= s * fGz; }
    fieldAt(P, ids, n, x, y, z, K0); const nx = fGx, ny = fGy, nz = fGz;
    rest[v * 3] = x; rest[v * 3 + 1] = y; rest[v * 3 + 2] = z; nrm[v * 3] = nx; nrm[v * 3 + 1] = ny; nrm[v * 3 + 2] = nz;
    for (let i = 0; i < 8; i++) (i < 4 ? prA : prB)[v * 4 + (i & 3)] = i < n ? sid[i] : 65535;
    // re-evaluate every candidate at the final position
    let dOwn = 1e9, rOwn = 1, own = 0, xm2 = 1e9;
    for (let i = 0; i < nc; i++) { const o = cell[i] * PS; primEval(P, o, x, y, z, K0); const bn = banned(cell[i]) ? 1e6 : 0; cd[i] = oD + bn; ck[i] = oK / (K0 * P[o + 14]); cx[i] = oD / oK + bn; chh[i] = oH; cu[i] = oBu; cv[i] = oBv; if (oD < dOwn) { dOwn = oD; rOwn = ck[i]; } if (cx[i] < xm2) { xm2 = cx[i]; own = i; } }
    let es = 0, s = 0, t = 0, fx = 0, fy = 0, fz = 0, fur = 0, ker = 0, mem = 0, fea = 0, eye = 0;
    for (let i = 0; i < nc; i++) {
      const pi = cell[i], mt = meta[pi], o = pi * PS, e = Math.exp(-Math.min(30, cx[i] - xm2));
      if (e > 1e-4) { const hh = chh[i]; es += e; s += e * lerp(mt.sA, mt.sB, hh); t += e * lerp(mt.tA, mt.tB, P[o + 15] > .5 ? cu[i] : hh); fx += e * mt.flow[0]; fy += e * mt.flow[1]; fz += e * mt.flow[2]; fur += e * mt.fur * (1 + mt.mane * sstep(.2, .8, ny)); ker += e * (mt.mat === 1); mem += e * (mt.mat === 3 || mt.mat === 4); fea += e * (mt.mat === 4); eye += e * (mt.mat === 2); }
      const w = Math.exp(-Math.max(0, cd[i] - dOwn) / (TAUW * Math.min(ck[i], rOwn)));
      if (w > .004) {
        if (P[o + 15] > .5) { const ws = [1 - cu[i] - cv[i], cu[i], cv[i]]; for (let q = 0; q < 3; q++) { const b = mt.b[q], ww = w * ws[q]; if (bw[b] === 0) touched.push(b); if (ww > bw[b]) bw[b] = ww; } }
        else if (mt.b[1] !== mt.b[0]) { const ws = [1 - chh[i], chh[i]]; for (let q = 0; q < 2; q++) { const b = mt.b[q], ww = w * ws[q]; if (bw[b] === 0) touched.push(b); if (ww > bw[b]) bw[b] = ww; } }   // a muscle strung between two bones
        else { const b = mt.b[0]; if (bw[b] === 0) touched.push(b); if (w > bw[b]) bw[b] = w; }
      }
    }
    // An eye and its lids ride on one bone. Shared between several, the skin there would be dragged apart as they move.
    for (const e of eyeRigid) { const q = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) / e.r; if (q < 2.8) { const b = e.bone; if (bw[b] === 0) touched.push(b); bw[b] += 60 * (1 - sstep(1.5, 2.8, q)); } }
    touched.sort((a, b) => bw[b] - bw[a]); const nb = Math.min(4, touched.length);
    for (let i = 0; i < nb; i++) { tb[v * 4 + i] = touched[i]; tw[v * 4 + i] = bw[touched[i]]; }
    for (const b of touched) bw[b] = 0; touched.length = 0;
    const fl = Math.hypot(fx, fy, fz) || 1, om = meta[cell[own]];
    bodyA[v * 4] = s / es; bodyA[v * 4 + 1] = t / es; bodyA[v * 4 + 2] = ny; bodyA[v * 4 + 3] = om ? om.reg : 0;
    flow[v * 4] = fx / fl; flow[v * 4 + 1] = fy / fl; flow[v * 4 + 2] = fz / fl; flow[v * 4 + 3] = fur / es * (1 - eye / es);
    misc[v * 4] = ker / es; misc[v * 4 + 1] = mem / es; misc[v * 4 + 2] = fea / es; misc[v * 4 + 3] = eye / es;
  }
  // Colour the bones so a bone keeps one slot (0-3) across neighbouring vertices. Each slot can then carry
  // its own rigid texture frame through the rasteriser, which is what keeps the skin's grain from stretching.
  const Q = m.quads, nBn = rig.bones.length, conf = new Map(), deg = new Float32Array(nBn), set = [];
  for (let q = 0; q < Q.length; q += 4) {
    set.length = 0;
    for (let c = 0; c < 4; c++) { const v = Q[q + c]; for (let i = 0; i < 4; i++) { const b = tb[v * 4 + i]; if (b >= 0 && tw[v * 4 + i] > .02 && !set.includes(b)) set.push(b); } }
    for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) { const a = Math.min(set[i], set[j]), b = Math.max(set[i], set[j]), k = a * 256 + b; conf.set(k, (conf.get(k) || 0) + 1); deg[a]++; deg[b]++; }
  }
  const adj = Array.from({ length: nBn }, () => []); for (const [k, c] of conf) { const a = k >> 8, b = k & 255; adj[a].push([b, c]); adj[b].push([a, c]); }
  const col = new Int8Array(nBn).fill(-1), order = Array.from({ length: nBn }, (_, i) => i).sort((a, b) => deg[b] - deg[a]);
  for (const b of order) { const cost = [0, 0, 0, 0]; for (const [o, c] of adj[b]) if (col[o] >= 0) cost[col[o]] += c; let best = 0; for (let k = 1; k < 4; k++) if (cost[k] < cost[best]) best = k; col[b] = best; }
  const sb = new Int16Array(V * 4).fill(-1), wq = [0, 0, 0, 0];
  for (let v = 0; v < V; v++) {
    let ws = 0, top = 0; wq[0] = wq[1] = wq[2] = wq[3] = 0;
    for (let i = 0; i < 4; i++) { const b = tb[v * 4 + i]; if (b < 0) break; const c = col[b]; if (sb[v * 4 + c] < 0) { sb[v * 4 + c] = b; wq[c] = tw[v * 4 + i]; ws += wq[c]; if (wq[c] > wq[top]) top = c; } }
    let acc = 0; for (let c = 0; c < 4; c++) { const qv = Math.round(wq[c] / ws * 255); wgt[v * 4 + c] = qv; acc += qv; } wgt[v * 4 + top] += 255 - acc;
  }
  for (let pass = 0; pass < 3; pass++) for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) {
    let fb = -1, fw = -1; for (let c = 0; c < 4; c++) { const v = Q[q + c]; if (sb[v * 4 + k] >= 0 && wgt[v * 4 + k] > fw) { fb = sb[v * 4 + k]; fw = wgt[v * 4 + k]; } }
    if (fb >= 0) for (let c = 0; c < 4; c++) { const v = Q[q + c]; if (sb[v * 4 + k] < 0) sb[v * 4 + k] = fb; }
  }
  for (let v = 0; v < V; v++) { let f = 0; for (let k = 0; k < 4; k++) if (wgt[v * 4 + k] > wgt[v * 4 + f]) f = k; for (let k = 0; k < 4; k++) bone[v * 4 + k] = sb[v * 4 + k] < 0 ? sb[v * 4 + f] : sb[v * 4 + k]; }
  // quads → triangles along the shorter diagonal, plus the quad edges for the wire view
  const nq = Q.length / 4, idx = new Uint32Array(nq * 6), lines = [];
  const d2 = (a, b) => (rest[a * 3] - rest[b * 3]) ** 2 + (rest[a * 3 + 1] - rest[b * 3 + 1]) ** 2 + (rest[a * 3 + 2] - rest[b * 3 + 2]) ** 2;
  let vol = 0, cxm = 0, cym = 0, czm = 0;
  for (let q = 0; q < nq; q++) {
    const a = Q[q * 4], b = Q[q * 4 + 1], c = Q[q * 4 + 2], d = Q[q * 4 + 3], o = q * 6;
    if (d2(a, c) <= d2(b, d)) { idx[o] = a; idx[o + 1] = b; idx[o + 2] = c; idx[o + 3] = a; idx[o + 4] = c; idx[o + 5] = d; } else { idx[o] = a; idx[o + 1] = b; idx[o + 2] = d; idx[o + 3] = b; idx[o + 4] = c; idx[o + 5] = d; }
    for (const [p, r] of [[a, b], [b, c], [c, d], [d, a]]) if (p < r) lines.push(p, r);
    for (let k = 0; k < 2; k++) { const i0 = idx[o + k * 3] * 3, i1 = idx[o + k * 3 + 1] * 3, i2 = idx[o + k * 3 + 2] * 3; const vv = rest[i0] * (rest[i1 + 1] * rest[i2 + 2] - rest[i1 + 2] * rest[i2 + 1]) + rest[i0 + 1] * (rest[i1 + 2] * rest[i2] - rest[i1] * rest[i2 + 2]) + rest[i0 + 2] * (rest[i1] * rest[i2 + 1] - rest[i1 + 1] * rest[i2]); vol += vv; cxm += vv * (rest[i0] + rest[i1] + rest[i2]); cym += vv * (rest[i0 + 1] + rest[i1 + 1] + rest[i2 + 1]); czm += vv * (rest[i0 + 2] + rest[i1 + 2] + rest[i2 + 2]); }
  }
  const com = [cxm / (4 * vol), cym / (4 * vol), czm / (4 * vol)]; vol /= 6;
  let lo2 = [1e9, 1e9, 1e9], hi2 = [-1e9, -1e9, -1e9]; for (let v = 0; v < V; v++) for (let a = 0; a < 3; a++) { const q = rest[v * 3 + a]; if (q < lo2[a]) lo2[a] = q; if (q > hi2[a]) hi2[a] = q; }
  rig.volume = vol; rig.massKg = Math.abs(vol) * Math.pow(rig.scale, 3) * 1000 * (rig.density || 1); rig.breathT = clamp(1.5 * Math.pow(rig.massKg, .26), .45, 7); rig.com = com; rig.lo = lo2; rig.hi = hi2;
  return { V, rest, nrm, bone, wgt, prA, prB, body: bodyA, flow, misc, idx, lines: new Uint32Array(lines), quads: Q };
};

CH.build = function (body, q) {
  q = q || {}; const t0 = Date.now();
  const vb = q.verts || 32000, rig = CH.buildRig(body); rig.tauW = q.tauW; rig.density = q.density; CH.fit(rig, q.nodes || 1.3e6, vb);
  CH.setDimples(rig.dimples); let m; try {
  m = CH.mesh(rig.P, rig.nP, rig.K0, rig.h);
  if (m.pos.length / 3 > vb * 1.3) { CH.thicken(rig, rig.h * Math.sqrt(m.pos.length / 3 / (vb * 1.05))); m = CH.mesh(rig.P, rig.nP, rig.K0, rig.h); }
  // Where an eye is smaller than the mesh can model (a tiger's is barely a voxel across), the vertices around it are drawn in
  // toward it before skinning, which then drops them back onto the surface: up to two and a half times as many of them in the
  // socket and lids, without changing the mesh's connections. Gently, and only there: a strong pull tears the skin.
  for (const e of rig.eyes) if (!CH.noPack && e.up && /^lid/.test(e.kind) && e.r < rig.h * 2.2) { const s0 = [e.c[0] + e.dir[0] * e.r * .25, e.c[1] + e.dir[1] * e.r * .25, e.c[2] + e.dir[2] * e.r * .25], Rw = Math.max(e.r * 4, rig.h * 3), a = clamp(e.r / (rig.h * 2.2), .4, 1), P3 = m.pos;
    for (let i = 0; i < P3.length; i += 3) { const dx = P3[i] - s0[0], dy = P3[i + 1] - s0[1], dz = P3[i + 2] - s0[2], q = Math.hypot(dx, dy, dz); if (q < Rw) { const t = q / Rw, k = a + (1 - a) * t * t * (3 - 2 * t); P3[i] = s0[0] + dx * k; P3[i + 1] = s0[1] + dy * k; P3[i + 2] = s0[2] + dz * k; } } }
  var geo = CH.skin(rig, m); } finally { CH.setDimples(null); }
  rig.stats = { verts: geo.V, tris: geo.idx.length / 3, bones: rig.bones.length, prims: rig.nP, nodes: m.nodes, h: rig.h, ms: Date.now() - t0 };
  return { rig, geo };
};

// ───────────────────────── the lab: measure the motion that was actually produced ─────────────────────────
function hull(pts) { // 2D convex hull (monotone chain) of [x,z]
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
function inHull(hl, q, margin) {
  if (hl.length < 3) { if (hl.length < 2) return hl.length === 1 && Math.hypot(q[0] - hl[0][0], q[1] - hl[0][1]) < margin; const [a, b] = hl, ab = [b[0] - a[0], b[1] - a[1]], t = clamp(((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1]), 0, 1); return Math.hypot(q[0] - a[0] - ab[0] * t, q[1] - a[1] - ab[1] * t) < margin; }
  for (let i = 0; i < hl.length; i++) { const a = hl[i], b = hl[(i + 1) % hl.length]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < -margin * Math.hypot(b[0] - a[0], b[1] - a[1])) return false; }
  return true;
}
CH.lab = function (rig, M, geo) {
  const mo = M.mo, keep = mo.alive; mo.alive = 0; const R0 = { Girth: prof(rig.body.torso.r, .5) * Math.sqrt(prof(rig.body.torso.asp ?? 1, .5)) };
  const rows = [], sc = rig.scale, legs = rig.limbs.filter(l => l.kind === 'leg'), N = 96, out = { rows, mode: M.mode, feet: [] };
  const fmt = (x, d) => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(d ?? 2));
  const len = x => { const m = x * sc; return m >= 1 ? fmt(m) + ' m' : m >= .01 ? fmt(m * 100, 1) + ' cm' : fmt(m * 1000, 1) + ' mm'; };
  const row = (k, v, exp, ok, note) => rows.push({ k, v, exp: exp || '', ok, note: note || '' });
  const mass = rig.massKg; out.mass = mass;
  row('Body mass (from skin volume)', mass >= 1 ? fmt(mass) + ' kg' : mass >= .001 ? fmt(mass * 1000, 1) + ' g' : fmt(mass * 1e6, 1) + ' mg', '', 'info', 'Skin volume × tissue density. Sets breathing and wing-beat rates.');
  if (M.mode === 'gait') {
    const feet = legs.map(() => ({ c: [], p: [] })), stab = []; let over = 0, minFeet = 99;
    const cb = rig.spine.torso[Math.floor(rig.spine.torso.length / 2)], rb = rig.bones[cb].head;
    for (let i = 0; i < N; i++) {
      M.pose(i / N, 0);
      const com = add(rig.Hd[cb], m3v(rig.D[cb], sub(rig.com, rb))), sup = [];
      legs.forEach((l, j) => { const c = l.cur.contact && l.cur.over < 1e-4; feet[j].c.push(c); feet[j].p.push(l.cur.ball.slice()); if (l.cur.contact) over = Math.max(over, l.cur.over); if (c) sup.push([l.cur.ball[0], l.cur.ball[2]]); });
      minFeet = Math.min(minFeet, sup.length); stab.push(sup.length >= 2 && inHull(hull(sup), [com[0], com[2]], sup.length > 2 ? 0 : rig.hipH * .06));
    }
    let slip = 0, trav = 0, dsum = 0; const dt = M.T / N;
    feet.forEach((f, j) => {
      let on = 0; for (let i = 0; i < N; i++) { const k = (i + 1) % N; if (f.c[i]) on++; if (f.c[i] && f.c[k]) { const dx = f.p[k][0] - f.p[i][0] + M.dir[0] * M.v * dt, dz = f.p[k][2] - f.p[i][2] + M.dir[2] * M.v * dt; slip += Math.hypot(dx, dz); trav += M.v * dt; } }
      f.duty = on / N; dsum += f.duty; const l = legs[j], nS = rig.stations.length; out.feet.push({ name: (l.side < 0 ? 'L' : l.side > 0 ? 'R' : 'M') + (nS === 1 ? (legs.length > 2 ? j + 1 : '') : nS === 2 ? (l.station ? 'F' : 'H') : nS - l.station), side: l.side, station: l.station, c: f.c, duty: f.duty });
    });
    const duty = dsum / legs.length, Fr = M.Fr, rel = M.v * M.T / rig.hipH, relE = 2.3 * Math.pow(Fr, .3), stabF = stab.filter(Boolean).length / N, vm = M.v * sc;
    const sprawl = legs[0].spec.sprawl > .3;
    row('Gait', M.G.label, '', 'info', `${legs.length} feet, ${rig.stations.length} girdle${rig.stations.length > 1 ? 's' : ''}`);
    row('Speed', fmt(vm) + ' m/s', '', 'info', fmt(vm * 3.6, 1) + ' km/h · ' + fmt(1 / M.T) + ' strides/s');
    row('Froude number v²/gh', fmt(Fr), Fr < .5 ? 'walk < 0.5' : Fr < 2.5 ? 'run/trot 0.5–2.5' : 'gallop > 2.5', 'info', 'Hip height ' + len(rig.hipH) + '. Animals of any size switch gaits at the same Froude number.');
    const walkExp = Fr < .5, isWalk = duty > .5;
    row('Duty factor (measured)', fmt(duty), walkExp ? '> 0.5 at this Froude' : Fr > 1 ? '< 0.5 at this Froude' : '≈ 0.5 (transition)', (Fr >= .5 && Fr <= 1) || walkExp === isWalk ? 'ok' : 'warn', isWalk ? 'Each foot is down more than half the stride: a walk, no aerial phase.' : 'Each foot is down less than half the stride: a running gait with aerial phases.');
    row('Stride length ÷ hip height', fmt(rel), fmt(relE) + (sprawl ? ' (mammal rule)' : ' ±30%'), sprawl ? 'info' : Math.abs(rel / relE - 1) < .3 ? 'ok' : 'warn', M.cadenceRaised ? 'Legs are too short for the dynamically similar stride, so cadence was raised.' : 'Alexander’s dynamic-similarity rule: 2.3·Fr^0.3.');
    row('Foot slip while planted', fmt(trav ? slip / trav * 100 : 0, 1) + ' %', '0 %', (trav ? slip / trav : 0) < .03 ? 'ok' : 'warn', 'Ground-relative travel of feet in contact, as a share of stride travel.');
    row('Leg over-reach', fmt(over * 100, 1) + ' %', '0 %', over < .005 ? 'ok' : 'warn', over < .005 ? 'Every foot target is inside the leg’s reach.' : 'Some targets are beyond the leg; the foot lifts early.');
    const expStab = duty > .72 && legs.length >= 4;
    row('Static stability', Math.round(stabF * 100) + ' % of stride', legs.length < 4 ? (legs.length === 3 ? 'impossible with 3 legs' : 'dynamic balance') : expStab ? 'high for a slow walk' : duty > .5 ? 'partial is normal in a walk' : 'not needed when running', legs.length < 4 || !expStab || stabF > .6 ? (stabF > .95 ? 'ok' : 'info') : 'warn', `Fewest feet down at once: ${minFeet}. Centre of mass over the support polygon.`);
    if (M.breathCoupled) row('Breathing', '1 breath per stride', '1:1 in gallop/trot', 'ok', 'Locomotor–respiratory coupling, as in running quadrupeds.');
    out.duty = duty; out.slip = trav ? slip / trav : 0;
  } else if (M.mode === 'swim' || M.mode === 'fly') {
    const St = M.f * M.sweep / M.v, vm = M.v * sc, sw = rig.body.swim || {};
    row('Mode', M.mode === 'swim' ? ((sw.plane === 'v' ? 'Dorso-ventral' : 'Lateral') + ' undulation') : 'Flapping flight', M.mode === 'swim' ? (sw.plane === 'v' ? 'whales, seals' : 'fish, sharks, reptiles') : '', 'info', M.mode === 'swim' ? 'Mammal spines flex up-down, fish spines side-to-side.' : '');
    row('Speed', fmt(vm) + ' m/s', '', 'info', M.mode === 'swim' ? fmt(M.v / rig.length) + ' body lengths/s' : fmt(vm * 3.6, 1) + ' km/h');
    row(M.mode === 'swim' ? 'Tail-beat frequency' : 'Wing-beat frequency', fmt(M.f) + ' Hz', M.mode === 'fly' ? fmt(3.87 * Math.pow(mass, -.33)) + ' Hz for ' + (mass >= 1 ? fmt(mass, 1) + ' kg' : fmt(mass * 1000, 0) + ' g') : '', M.mode === 'fly' ? (Math.abs(M.f / (3.87 * Math.pow(mass, -.33)) - 1) < .45 ? 'ok' : 'warn') : 'info', M.mode === 'fly' ? 'Pennycuick’s allometry: f ≈ 3.87·m^−⅓.' : 'Scales with body length^−0.55.');
    row(M.mode === 'swim' ? 'Tail sweep (measured)' : 'Wing-tip sweep (measured)', len(M.sweep), M.mode === 'swim' ? '≈ 0.2 body lengths' : '', M.mode === 'swim' ? (Math.abs(M.sweep / rig.length / .2 - 1) < .5 ? 'ok' : 'warn') : 'info', M.mode === 'swim' ? fmt(M.sweep / rig.length) + ' body lengths peak to peak.' : '');
    row('Strouhal number f·A/U', fmt(St), '0.2–0.4', St > .19 && St < .41 ? 'ok' : 'warn', 'Efficient swimmers and fliers of every size cruise in this band.');
    if (M.mode === 'swim') { const V = M.f * rig.length / (sw.n ?? 1); row('Swim speed ÷ body-wave speed', fmt(M.v / V), '0.5–0.8', M.v / V > .4 && M.v / V < .9 ? 'ok' : 'warn', 'The wave must run back along the body faster than the animal moves forward.'); }
  } else if (M.mode === 'slither') {
    const ch = rig.spine.tail.concat(rig.spine.torso), prev = []; let perp = 0, tot = 0; const dt = M.T / N;
    for (let i = 0; i <= N; i++) {
      M.pose(i / N, 0);
      ch.forEach((b, j) => { const p = rig.Hd[b].slice(); if (i) { const q = prev[j], vx = p[0] - q[0] + M.v * dt, vz = p[2] - q[2], d = rig.D[b], tx = d[0], tz = d[2], tl = Math.hypot(tx, tz) || 1; perp += Math.abs(vx * -tz / tl + vz * tx / tl); tot += M.v * dt; } prev[j] = p; });
    }
    row('Mode', 'Lateral undulation', 'snakes, legless lizards', 'info', 'The body follows one fixed track on the ground.');
    row('Speed', fmt(M.v * sc) + ' m/s', '', 'info', fmt(M.f) + ' waves/s · ' + fmt(M.waves, 1) + ' waves on the body');
    row('Sideways slip off the track', fmt(perp / tot * 100, 1) + ' %', '≈ 0 %', perp / tot < .1 ? 'ok' : 'warn', 'A snake leaves a single line in sand: every point follows the point ahead.');
    out.slip = perp / tot;
  } else row('Mode', M.mode === 'contort' ? 'Torture test' : M.mode === 'jet' ? 'Jet propulsion' : 'Standing', '', 'info', M.mode === 'contort' ? 'The spine twists ±120° and the neck ±86°: built to break ordinary skinning.' : '');
  // skin: how far does plain linear-blend skinning drift from the flesh, and how much do edges stretch?
  if (geo) {
    const Q = geo.quads, nq = Q.length / 4, S = Math.min(1400, nq), r = rng(7), bo = new Float32Array(rig.bones.length * 12), pp = new Float32Array(rig.nP * PS), ids = new Uint16Array(8);
    const pick = []; for (let i = 0; i < S; i++) { const q = Math.floor(r() * nq) * 4; pick.push(Q[q], Q[q + 1]); }
    const posed = (v, proj) => {
      let x = 0, y = 0, z = 0; const rx = geo.rest[v * 3], ry = geo.rest[v * 3 + 1], rz = geo.rest[v * 3 + 2];
      for (let i = 0; i < 4; i++) { const w = geo.wgt[v * 4 + i] / 255; if (!w) continue; const o = geo.bone[v * 4 + i] * 12; x += w * (bo[o] * rx + bo[o + 1] * ry + bo[o + 2] * rz + bo[o + 3]); y += w * (bo[o + 4] * rx + bo[o + 5] * ry + bo[o + 6] * rz + bo[o + 7]); z += w * (bo[o + 8] * rx + bo[o + 9] * ry + bo[o + 10] * rz + bo[o + 11]); }
      let n = 0; for (let i = 0; i < 8; i++) { const id = (i < 4 ? geo.prA : geo.prB)[v * 4 + (i & 3)]; if (id === 65535) break; ids[n++] = id; }
      fieldAt(pp, ids, n, x, y, z, rig.K0); const err = Math.abs(fD);
      let res = 0; if (proj) { const ms = R0.Girth * .7; for (let it = 0; it < 3; it++) { fieldAt(pp, ids, n, x, y, z, rig.K0); const s = clamp(fD, -ms, ms); x -= s * fGx; y -= s * fGy; z -= s * fGz; } fieldAt(pp, ids, n, x, y, z, rig.K0); res = Math.abs(fD); }
      return [x, y, z, err, res];
    };
    const st = { n: [], f: [] }; let errN = 0, errMax = 0, cnt = 0, resN = 0, resMax = 0;
    for (const ph of [.1, .35, .6, .85]) {
      M.pose(ph, 0); CH.packPose(rig, bo, pp);
      for (let i = 0; i < S; i++) {
        const a = pick[i * 2], b = pick[i * 2 + 1], l0 = Math.hypot(geo.rest[a * 3] - geo.rest[b * 3], geo.rest[a * 3 + 1] - geo.rest[b * 3 + 1], geo.rest[a * 3 + 2] - geo.rest[b * 3 + 2]); if (l0 < 1e-6) continue;
        const na = posed(a, 0), nb = posed(b, 0), fa = posed(a, 1), fb = posed(b, 1);
        st.n.push(Math.abs(Math.hypot(na[0] - nb[0], na[1] - nb[1], na[2] - nb[2]) / l0 - 1)); st.f.push(Math.abs(Math.hypot(fa[0] - fb[0], fa[1] - fb[1], fa[2] - fb[2]) / l0 - 1));
        errN += na[3]; errMax = Math.max(errMax, na[3]); resN += fa[4]; resMax = Math.max(resMax, fa[4]); cnt++;
      }
    }
    const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; };
    out.skin = { naive95: pct(st.n, .95), field95: pct(st.f, .95), naiveMean: st.n.reduce((a, b) => a + b, 0) / cnt, fieldMean: st.f.reduce((a, b) => a + b, 0) / cnt, drift: errN / cnt, driftMax: errMax, res: resN / cnt, resMax };
    row('Skin drift, plain skinning', 'up to ' + len(errMax), '', 'info', 'How far linear-blend skinning lands from the posed flesh surface (mean ' + len(errN / cnt) + ').');
    row('Skin drift, field projection', 'mean ' + len(resN / cnt), '≈ 0', resN / cnt < rig.h * .5 ? 'ok' : 'warn', 'What is left after three projection steps on the GPU (worst sampled vertex ' + len(resMax) + ').');
    row('Edge strain, 95th percentile', fmt(out.skin.field95 * 100, 1) + ' %', '', 'info', 'Real skin strain where joints bend (plain skinning shows ' + fmt(out.skin.naive95 * 100, 1) + ' % because it hides strain by losing volume). Patterns follow it; the grain does not.');
  }
  mo.alive = keep; M.pose(0, 0);
  return out;
};

// ── Coat coherence: does the head wear the same coat as the body? Works on any creature, because it reads only two flat pictures:
// the paint, and for each pixel its body coordinate s (0 at the nose, growing toward the tail), region, up-ness and fur length.
// The animal is cut into zones from the trunk forward (trunk, chest, neck, back of the head, face) and each zone is measured:
//   marks: how much of it is covered by the coat's second tone, and how far apart the marks are (run lengths across them)
//   ground: the colour between the marks
//   fur: its length
// Neighbouring zones must not differ by more than a coat does on a real animal. A face may carry finer marks and shorter fur
// than the neck, but by a step, not a jump.
CH.coatCheck = function (paint, ident, W, H, o) {
  const zdef = [['face', 0, o.sHead * .5], ['back of head', o.sHead * .5, o.sHead], ['neck', o.sHead, o.sNeck], ['chest', o.sNeck, o.sNeck + o.sTorso * .28], ['trunk', o.sNeck + o.sTorso * .28, o.sNeck + o.sTorso * .62]].filter(z => z[2] - z[1] > .012);
  const zone = new Int8Array(W * H).fill(-1), lum = new Float32Array(W * H), upn = new Float32Array(W * H), toLin = v => Math.pow(v / 255, 2.2);
  for (let i = 0; i < W * H; i++) { const k = i * 4; if (paint[k] > 250 && paint[k + 1] < 6 && paint[k + 2] > 250) continue;   // background
    const s = ident[k] / 255 / 1.6, g8 = ident[k + 1] / 255 * 8, reg = Math.floor(g8 + 1e-3), dv = (g8 - reg) * 2 - 1; if (reg > 2 || dv < -.3) continue;   // trunk, neck and head only; not the underside
    for (let z = 0; z < zdef.length; z++) if (s >= zdef[z][1] && s < zdef[z][2]) { zone[i] = z; break; }
    upn[i] = dv; lum[i] = .2126 * toLin(paint[k]) + .7152 * toLin(paint[k + 1]) + .0722 * toLin(paint[k + 2]); }
  { // the grain of fur and scales flickers across any threshold: smooth it away first (a 5 by 5 box, zone pixels only)
    const src = lum.slice(), R2 = 2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (zone[i] < 0) continue; let a = 0, n = 0; for (let dy = -R2; dy <= R2; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -R2; dx <= R2; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; const q = yy * W + xx; if (zone[q] >= 0) { a += src[q]; n++; } } } lum[i] = a / n; } }
  // two tones: split the lightness of everything measured into two groups (the smaller one over the trunk is "the marks")
  const all = []; for (let i = 0; i < W * H; i += 3) if (zone[i] >= 0) all.push(Math.cbrt(lum[i])); if (all.length < 200) return { zones: [], problems: [], note: 'too little of the animal in view to measure' };
  let c0 = Math.min(...all), c1 = Math.max(...all); for (let it = 0; it < 12; it++) { let s0 = 0, n0 = 0, s1 = 0, n1 = 0; const mid = (c0 + c1) / 2; for (const v of all) if (v < mid) { s0 += v; n0++; } else { s1 += v; n1++; } if (n0) c0 = s0 / n0; if (n1) c1 = s1 / n1; }
  const mid = (c0 + c1) / 2, twoTone = c1 - c0 > .16; let dk = 0, tn = 0; const tz = zdef.length - 1; for (let i = 0; i < W * H; i++) if (zone[i] >= Math.max(0, tz - 1)) { tn++; if (Math.cbrt(lum[i]) < mid) dk++; }
  const marksDark = dk < tn / 2, isMark = i => twoTone && (Math.cbrt(lum[i]) < mid) === marksDark;
  const med = a => { if (!a.length) return null; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  // Runs of mark and ground are followed along rows and columns across the whole animal, not zone by zone (a zone holds only a stripe
  // or two, and cutting runs at its edges would bias them short). Each complete mark with the gap after it counts for the zone its middle is in.
  const valid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const k = i * 4; if (paint[k] > 250 && paint[k + 1] < 6 && paint[k + 2] > 250) continue; const g8 = ident[k + 1] / 255 * 8, reg = Math.floor(g8 + 1e-3), dv = (g8 - reg) * 2 - 1; if (reg <= 2 && dv >= -.08 && zone[i] >= 0) valid[i] = 1; }   // flank and back only: lower down the marks fade into the belly
  const runs = zdef.map(() => [[], []]);   // per zone, per direction: [mark + gap, mark]
  if (twoTone) for (let dir = 0; dir < 2; dir++) { const A = dir ? W : H, B = dir ? H : W; for (let a = 0; a < A; a += 2) { let cur = -1, len = 0, hist = [];   // hist: completed runs since the last break [isMark, start, len]
    for (let b = 0; b <= B; b++) { const i = b < B ? (dir ? b * W + a : a * W + b) : -1, ok = i >= 0 && valid[i];
      if (!ok) { cur = -1; len = 0; hist = []; continue; } const mk = isMark(i) ? 1 : 0; if (mk === cur) { len++; continue; }
      if (cur >= 0) { hist.push([cur, b - len, len]); const n = hist.length; if (n >= 4 && hist[n - 1][0] === 0 && hist[n - 2][0] === 1) { const m = hist[n - 2], g = hist[n - 1], midB = m[1] + (m[2] >> 1), z = zone[dir ? midB * W + a : a * W + midB]; if (z >= 0 && m[2] >= 3 && g[2] >= 3) runs[z][dir].push([m[2] + g[2], m[2]]); } }
      cur = mk; len = 1; } } }
  const zones = zdef.map(([name], z) => { let n = 0, nm = 0, fur = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; const gs = [];
    for (let i = 0; i < W * H; i++) if (zone[i] === z) { n++; const k = i * 4, px = i % W, py = (i / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; fur += ident[k + 2] / 255 * 2; if (isMark(i)) nm++; else if (upn[i] > .15) gs.push([lum[i], toLin(paint[k]), toLin(paint[k + 1]), toLin(paint[k + 2])]); }   // ground colour from the back and upper flank, where a coat is one tone
    // the middle half by lightness, so a pale ear or a white brow patch does not pass for a change of coat
    gs.sort((a, b) => a[0] - b[0]); const g = [0, 0, 0]; let gn = 0; for (let q = gs.length >> 2; q < gs.length - (gs.length >> 2); q++) { g[0] += gs[q][1]; g[1] += gs[q][2]; g[2] += gs[q][3]; gn++; }
    let sp = null, mw = null; for (let dir = 0; dir < 2; dir++) { const r = runs[z][dir]; if (r.length < 10) continue; const p = med(r.map(x => x[0])); if (sp == null || p < sp) { sp = p; mw = med(r.map(x => x[1])); } }
    if (sp != null && sp > .45 * Math.min(x1 - x0, y1 - y0)) sp = mw = null;   // the zone is too small to show a whole mark and gap: no reading rather than a wrong one
    return { name, n, cover: n ? nm / n : 0, spacing: sp == null ? null : sp * o.upp * o.scale, mark: mw == null ? null : mw * o.upp * o.scale, ground: gn ? g.map(v => v / gn) : null, fur: n ? fur / n * o.furLen * o.scale : 0 }; }).filter(z => z.n > 150);
  // Compare neighbours. A difference the design asked for is not a fault: a mane, a head given its own colour, a skin split into
  // two surfaces. Those are reported as notes. Marks are only compared on an animal whose coat has a pattern.
  const problems = [], notes = [], lab = c => { const f = v => Math.cbrt(Math.max(v, 1e-5)), Y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return [116 * f(Y) - 16, 500 * (f((.4124 * c[0] + .3576 * c[1] + .1805 * c[2]) / .9505) - f(Y)), 200 * (f(Y) - f((.0193 * c[0] + .1192 * c[1] + .9505 * c[2]) / 1.089))]; }, cm = v => (v * 100).toFixed(v < .1 ? 1 : 0) + ' cm', pc = v => (v * 100).toFixed(0) + '%';
  for (let i = 0; i + 1 < zones.length; i++) { const a = zones[i], b = zones[i + 1], face = a.name === 'face', onHead = /head|face/.test(a.name), meant = o.split || (onHead && o.headColour), say = t => (meant ? notes : problems).push(t);
    if (o.patterned && twoTone) {
      if (a.spacing && b.spacing) { const r = Math.max(a.spacing, b.spacing) / Math.min(a.spacing, b.spacing); if (r > (face ? 2.3 : 1.9)) say(`Marks are ${cm(a.spacing)} apart on the ${a.name} and ${cm(b.spacing)} on the ${b.name}: ${r.toFixed(1)} times between neighbours. They should change by a step, not a leap.`); }
      if (!face) { if (Math.abs(a.cover - b.cover) > .22) say(`Marks cover ${pc(a.cover)} of the ${a.name} but ${pc(b.cover)} of the ${b.name}.`); else if ((a.cover < .015) !== (b.cover < .015) && Math.max(a.cover, b.cover) > .08) say(`The ${a.cover < .015 ? a.name : b.name} carries none of the marks that the ${a.cover < .015 ? b.name : a.name} does.`); } }
    if (a.ground && b.ground && !face) { const A = lab(a.ground), B = lab(b.ground), dE = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); if (dE > 14) say(`The ground colour changes sharply between the ${a.name} and the ${b.name} (difference ${dE.toFixed(0)}; under 14 reads as one coat).`); }
    if (o.furLen > 0 && Math.max(a.fur, b.fur) > .004) { const r = (Math.max(a.fur, b.fur) + .002) / (Math.min(a.fur, b.fur) + .002); if (r > (face ? 3 : 2)) (o.mane || o.furGiven || meant ? notes : problems).push(`Fur is ${cm(a.fur)} long on the ${a.name} and ${cm(b.fur)} on the ${b.name}: ${r.toFixed(1)} times, which shows as a collar.`); } }
  return { zones, problems, notes, twoTone: twoTone && !!o.patterned };
};
