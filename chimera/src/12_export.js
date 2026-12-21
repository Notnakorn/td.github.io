// ───────────────────────── export: rigged, weighted, animated glTF (zipped) ─────────────────────────
const quatOf = m => { // column-major 3x3 → [x,y,z,w]
  const t = m[0] + m[4] + m[8]; let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m[5] - m[7]) / s; y = (m[6] - m[2]) / s; z = (m[1] - m[3]) / s; }
  else if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; w = (m[5] - m[7]) / s; x = s / 4; y = (m[3] + m[1]) / s; z = (m[6] + m[2]) / s; }
  else if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; w = (m[6] - m[2]) / s; x = (m[3] + m[1]) / s; y = s / 4; z = (m[7] + m[5]) / s; }
  else { const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; w = (m[1] - m[3]) / s; x = (m[6] + m[2]) / s; y = (m[7] + m[5]) / s; z = s / 4; }
  const l = Math.hypot(x, y, z, w) || 1; return [x / l, y / l, z / l, w / l];
};
CH.exportGLB = function (rig, geo, M, colors, name) {
  const B = rig.bones, nb = B.length, V = geo.V, sc = rig.scale, F = 32, chunks = [], views = [], acc = []; let off = 0;
  const push = (arr, target) => { const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - u8.length % 4) % 4; chunks.push(u8); if (pad) chunks.push(new Uint8Array(pad)); views.push(Object.assign({ buffer: 0, byteOffset: off, byteLength: u8.length }, target ? { target } : {})); off += u8.length + pad; return views.length - 1; };
  const A = (arr, comp, type, count, extra, target) => { acc.push(Object.assign({ bufferView: push(arr, target), componentType: comp, count, type }, extra)); return acc.length - 1; };
  const pos = new Float32Array(V * 3); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < V * 3; i++) { pos[i] = geo.rest[i] * sc; const a = i % 3; if (pos[i] < lo[a]) lo[a] = pos[i]; if (pos[i] > hi[a]) hi[a] = pos[i]; }
  const aPos = A(pos, 5126, 'VEC3', V, { min: lo, max: hi }, 34962), aNrm = A(geo.nrm, 5126, 'VEC3', V, {}, 34962);
  const aCol = colors ? A(colors, 5121, 'VEC4', V, { normalized: true }, 34962) : -1;
  const jnt = geo.bone.slice(); for (let i = 0; i < jnt.length; i++) if (!geo.wgt[i]) jnt[i] = 0;
  const aJnt = A(jnt, 5121, 'VEC4', V, {}, 34962), aWgt = A(geo.wgt, 5121, 'VEC4', V, { normalized: true }, 34962), aIdx = A(geo.idx, 5125, 'SCALAR', geo.idx.length, {}, 34963);
  const ibm = new Float32Array(nb * 16); for (let i = 0; i < nb; i++) { const o = i * 16; ibm[o] = ibm[o + 5] = ibm[o + 10] = ibm[o + 15] = 1; ibm[o + 12] = -B[i].head[0] * sc; ibm[o + 13] = -B[i].head[1] * sc; ibm[o + 14] = -B[i].head[2] * sc; }
  const aIbm = A(ibm, 5126, 'MAT4', nb);
  // nodes: 0 = root (turns the engine's +X-forward into glTF's +Z-forward), 1..nb = joints, nb+1 = mesh
  const nodes = [{ name: name || 'creature', rotation: [0, -Math.SQRT1_2, 0, Math.SQRT1_2], children: [] }];
  for (let i = 0; i < nb; i++) { const b = B[i], p = b.parent >= 0 ? B[b.parent].head : [0, 0, 0]; nodes.push({ name: b.name, translation: [(b.head[0] - p[0]) * sc, (b.head[1] - p[1]) * sc, (b.head[2] - p[2]) * sc] }); }
  for (let i = 0; i < nb; i++) { const p = B[i].parent; (p >= 0 ? (nodes[p + 1].children || (nodes[p + 1].children = [])) : nodes[0].children).push(i + 1); }
  nodes.push({ name: 'skin', mesh: 0, skin: 0 });
  // The clips, sampled from the same functions the viewer uses: one gait cycle, and for an animal with a skull-built face each of its
  // gestures (roar, bite). What a gesture does to the eyes is paint, so it is not in the file; the jaw, lips, ears, neck and body are.
  const keep = M.mo.alive, keepAct = M.act; M.mo.alive = 0; M.act = null;
  const clip = (cname, dur, n, poseAt) => { const times = new Float32Array(n + 1), rot = [], tr = [];
    for (let i = 0; i < nb; i++) { rot.push(new Float32Array((n + 1) * 4)); tr.push(new Float32Array((n + 1) * 3)); }
    for (let f = 0; f <= n; f++) {
      times[f] = dur * f / n; poseAt(f / n);
      for (let i = 0; i < nb; i++) {
        const p = B[i].parent, d = rig.D[i], h = rig.Hd[i];
        const lr = p >= 0 ? m3mul(m3t(rig.D[p]), d) : d, lt = p >= 0 ? m3v(m3t(rig.D[p]), sub(h, rig.Hd[p])) : h, q = quatOf(lr);
        if (f) { const o = (f - 1) * 4, r = rot[i]; if (r[o] * q[0] + r[o + 1] * q[1] + r[o + 2] * q[2] + r[o + 3] * q[3] < 0) { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; q[3] = -q[3]; } }
        rot[i].set(q, f * 4); tr[i].set([lt[0] * sc, lt[1] * sc, lt[2] * sc], f * 3);
      }
    }
    const aT = A(times, 5126, 'SCALAR', n + 1, { min: [0], max: [times[n]] }), samplers = [], channels = [];
    for (let i = 0; i < nb; i++) { samplers.push({ input: aT, output: A(rot[i], 5126, 'VEC4', n + 1), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'rotation' } }); samplers.push({ input: aT, output: A(tr[i], 5126, 'VEC3', n + 1), interpolation: 'LINEAR' }); channels.push({ sampler: samplers.length - 1, target: { node: i + 1, path: 'translation' } }); }
    return { name: cname, samplers, channels }; };
  const animations = [clip(M.name, M.T, F, u => M.pose(u % 1, 0))];
  if (M.gestLen) for (const k of Object.keys(M.gestLen)) { const L = M.gestLen[k]; M.act = { kind: k, t0: 0 }; animations.push(clip(((M.gestName || {})[k] || k).toLowerCase(), L, Math.round(L * 30), u => M.pose(0, u * L))); M.act = null; }   // named for what this animal does: roar and bite, threat and bite, threat and pinch
  M.mo.alive = keep; M.act = keepAct; M.pose(0, 0);
  const attr = { POSITION: aPos, NORMAL: aNrm, JOINTS_0: aJnt, WEIGHTS_0: aWgt }; if (aCol >= 0) attr.COLOR_0 = aCol;
  const gltf = { asset: { version: '2.0', generator: 'Chimera creature engine' }, scene: 0, scenes: [{ nodes: [0, nb + 1] }], nodes, meshes: [{ name: 'skin', primitives: [{ attributes: attr, indices: aIdx, material: 0 }] }], materials: [{ name: 'skin', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: .7 } }],
    skins: [{ joints: B.map((_, i) => i + 1), inverseBindMatrices: aIbm, skeleton: 1 }], animations, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  let js = new TextEncoder().encode(JSON.stringify(gltf)); const jp = (4 - js.length % 4) % 4; if (jp) { const t = new Uint8Array(js.length + jp).fill(32); t.set(js); js = t; }
  const out = new Uint8Array(12 + 8 + js.length + 8 + off), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true); dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20);
  let o = 20 + js.length; dv.setUint32(o, off, true); dv.setUint32(o + 4, 0x004E4942, true); o += 8; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
};
// minimal store-only zip, so the .glb travels through an allow-listed extension
CH.zip = function (files) {
  const T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = u => { let c = -1; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc(data), h = new Uint8Array(30 + nm.length), d = new DataView(h.buffer);
    d.setUint32(0, 0x04034b50, true); d.setUint16(4, 20, true); d.setUint16(8, 0, true); d.setUint32(14, c, true); d.setUint32(18, data.length, true); d.setUint32(22, data.length, true); d.setUint16(26, nm.length, true); h.set(nm, 30);
    const e = new Uint8Array(46 + nm.length), g = new DataView(e.buffer); g.setUint32(0, 0x02014b50, true); g.setUint16(4, 20, true); g.setUint16(6, 20, true); g.setUint32(16, c, true); g.setUint32(20, data.length, true); g.setUint32(24, data.length, true); g.setUint16(28, nm.length, true); g.setUint32(42, off, true); e.set(nm, 46);
    parts.push(h, data); cen.push(e); off += h.length + data.length;
  }
  const cl = cen.reduce((a, c) => a + c.length, 0), end = new Uint8Array(22), d = new DataView(end.buffer); d.setUint32(0, 0x06054b50, true); d.setUint16(8, files.length, true); d.setUint16(10, files.length, true); d.setUint32(12, cl, true); d.setUint32(16, off, true);
  const all = parts.concat(cen, [end]), out = new Uint8Array(all.reduce((a, c) => a + c.length, 0)); let o = 0; for (const c of all) { out.set(c, o); o += c.length; } return out;
};
