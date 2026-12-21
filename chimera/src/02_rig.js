// ───────────────────────── body-plan grammar → skeleton + flesh primitives ─────────────────────────
// Regions: 0 torso 1 neck 2 head 3 tail 4 leg 5 arm 6 wing 7 fin/sail 8 tentacle 9 keratin 10 upper
const prof = (a, u) => {
  if (typeof a === 'number') return a; if (a.length === 1) return a[0];
  if (a.length === 2) return lerp(a[0], a[1], u);
  if (a.length === 3) { const l0 = 2 * (u - .5) * (u - 1), l1 = -4 * u * (u - 1), l2 = 2 * u * (u - .5); return Math.max(1e-3, a[0] * l0 + a[1] * l1 + a[2] * l2); }
  const f = clamp(u, 0, 1) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(f)); return lerp(a[i], a[i + 1], f - i);
};
const STANCE = {
  ungu: { a: 78, ext: .88, sprawl: 0, off: 12, fold: 34, gam: .85 }, digi: { a: 62, ext: .84, sprawl: 0, off: 20, fold: 26, gam: .8 },
  planti: { a: 14, ext: .9, sprawl: 0, off: 46, fold: 8, gam: .35 }, column: { a: 80, ext: .88, sprawl: 0, off: 8, fold: 12, gam: .9 },
  sprawl: { a: 42, ext: .78, sprawl: .72, off: 14, fold: 6, gam: .5 }, arthro: { a: 66, ext: .78, sprawl: .82, off: 6, fold: 0, gam: .3 },
};
const solve2 = (hip, tgt, l1, l2, pole) => {
  let v = sub(tgt, hip), d = vlen(v); const dir = d > 1e-6 ? mul(v, 1 / d) : [0, -1, 0];
  d = clamp(d, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = sub(pole, mul(dir, dot(pole, dir))); p = vlen(p) > 1e-5 ? norm(p) : norm(cross(dir, [0, 0, 1]));
  return add(madd(hip, dir, a), mul(p, hh));
};
CH.solve2 = solve2; CH.STANCE = STANCE; CH.prof = prof;

CH.buildRig = function (body) {
  // What kind of eye an animal has follows from what it is, unless the design says otherwise: arthropods have no eyeballs or lids
  // (spiders and their kin carry simple beads, insects and crustaceans faceted domes), limbless animals have no lids (fish, snakes).
  const _legs = (body.limbs || []).filter(q => q.kind === 'leg'), _arth = _legs.some(q => q.stance === 'arthro'), _bare = !_legs.length && !(body.limbs || []).some(q => q.kind === 'wing' || q.kind === 'arm');
  const eyeKind = ey => ey.kind || (ey.compound ? 'compound' : _arth ? (_legs.length >= 4 ? 'simple' : 'compound') : _bare ? 'lidless' : 'lidded');
  const eyeCode = (ey, kind) => kind === 'compound' ? 2 : ey.pupil === 'slit' || (!ey.pupil && ey.slit) ? 1 : ey.pupil === 'bar' || (!ey.pupil && _legs.some(q => q.foot === 'hoof')) ? 3 : 0;   // 0 round, 1 slit, 2 facets, 3 bar
  const bones = [], pr = [], meta = [], limbs = [], eyes = [], spots = [], mouths = [];
  const finMat = body.finSkin ? 0 : 3, finTh = body.finSkin ? 1.7 : 1;   // a shark's or a whale's fins are thick and skinned like the body; a bony fish's are thin webs
  let nPart = 0; const part = () => nPart++;
  const bone = (name, parent, head, tail, kind, x) => { bones.push(Object.assign({ name, parent, head, tail, kind, len: vlen(sub(tail, head)) }, x)); return bones.length - 1; };
  const upRef = d => { let u = sub([0, 1, 0], mul(d, d[1])); if (vlen(u) < 1e-3) u = [-1, 0, 0]; return norm(u); };
  function cap(b, A, B, ra, rb, o) {
    o = o || {}; let d = sub(B, A); d = vlen(d) > 1e-6 ? norm(d) : [1, 0, 0];
    let u = o.u ? sub(o.u, mul(d, dot(o.u, d))) : upRef(d); u = vlen(u) > 1e-4 ? norm(u) : upRef(d);
    pr.push(A[0], A[1], A[2], ra, B[0], B[1], B[2], rb, u[0], u[1], u[2], o.aspA ?? o.asp ?? 1, o.aspB ?? o.asp ?? 1, o.part ?? part(), o.k ?? 1, 0, u[0], u[1], u[2], 0);
    meta.push({ b: [b, o.b2 ?? b, b], sA: o.sA ?? o.s ?? 0, sB: o.sB ?? o.s ?? 0, tA: o.tA ?? 0, tB: o.tB ?? 0, reg: o.reg ?? 0, mat: o.mat ?? 0, fur: o.fur ?? 1, mane: o.mane ?? 0, breath: o.breath ?? 0, flex: o.flex ?? 0, limb: o.limb ?? -1, flow: o.flow || ([0, 1, 2, 10].includes(o.reg ?? 0) ? mul(d, -1) : d), thin: o.thin || 0, fine: o.fine || 0, u, prev: -1, next: -1 });
    if (o.chain) { const c = o.chain, me = meta.length - 1; if (c.last >= 0) { meta[me].prev = c.last; meta[c.last].next = me; } c.last = me; }
    return meta.length - 1;
  }
  // ── A face built on a skull. Every length is a fraction of the head's length L, in the head's own frame: x from the back of
  // the skull to the tip of the nose, y up, z out to the side. The upper skull rides on the head bone; the lower jaw has a bone of
  // its own, hinged where a real jaw is, and the head is modelled with the mouth open so that it has an inside to show.
  function buildSkull(K, hI, hb, nk, E, hd, up, side, H) {
    const L = H.len, Pt = (x, y, z) => add(add(madd(E, hd, x * L), mul(up, y * L)), mul(side, z * L)), fur = H.fur ?? 1,   /* each part of the face scales this: the coat shortens steadily from the neck to the nose */ sx = x => sHead(clamp(x, 0, 1) * L / (L + (H.snout ? H.snout.len : 0)));
    const O = (x, o) => Object.assign({ reg: 2, fur, s: sx(x), part: part(), fine: 1 }, o || {});   // fine: the small shapes of a face do not get to set the mesh density of the whole animal
    // A cat's head is given as named parts (braincase, cheekbones, muzzle...). Any other head is given as a plain list of shapes
    // (K.parts), each saying what it rides on: the skull, the jaw, the upper-jaw/lip bone, a gill cover, or two of them. Everything
    // after the shapes is shared: the hinge, the lip planes, the mouth's inside, the teeth, and what the gestures move.
    const G = !!K.parts, tp = K.tip || { x: 1, y: 0, r: .05 };
    const c = K.cran, ck = K.cheek, bg = K.bridge, bw = K.brow, mz = K.muzzle || { x1: tp.x, y: tp.y, r0: .1, r1: .1 }, pd = K.pad, ns = K.nose || tp, hg = K.hinge, sm = K.seam, jw = K.jaw || { chin: { x: (K.chin || [sm.x, sm.y - .05])[0] - .06, y: (K.chin || [sm.x, sm.y - .05])[1] } };
    // Expression needs parts that move on the skull: the upper lip (with the whisker pads and the tip of the nose) has a bone that
    // slides up and back in a snarl, baring the teeth, which stay where they are on the skull. On a shark the same bone is the
    // upper jaw, which slides forward and down in a bite and carries its teeth with it.
    const lp = G ? K.lip : { a: [mz.x1, mz.y], b: [ns.x, ns.y] };
    const lb = lp ? bone('lip' + hI, hb, Pt(lp.a[0], lp.a[1], 0), Pt(lp.b[0], lp.b[1], 0), 'face', { hI }) : null;
    if (!G) {
    cap(hb, Pt(c.x0, c.y, 0), Pt(c.x1, c.y + .012, 0), c.r * L, c.r * L * .96, O(c.x0, { asp: c.asp ?? .92, fur: fur * .5 }));                      // braincase
    for (const sd of [-1, 1]) {
      cap(hb, Pt(ck.xb, ck.y, sd * ck.zb), Pt(ck.xf, ck.y - .012, sd * ck.zf), ck.r * L, ck.r * L * .8, O(ck.xb, { asp: 1.1, fur: fur * .46 }));    // cheekbone: the widest part of the face
      if (bw) cap(hb, Pt(bw.x - .06, bw.y + .02, sd * (bw.z - .05)), Pt(bw.x + .04, bw.y - .012, sd * (bw.z + .06)), bw.r * L, bw.r * L * .8, O(bw.x, { fur: fur * .32 }));   // brow over the eye
      if (pd) { const q = Pt(pd.x, pd.y, sd * pd.z); cap(lb, q, q, pd.r * L, pd.r * L, O(pd.x, { fur: fur * .26 })); }                  // whisker pad, which carries the upper lip
    }
    cap(hb, Pt(bg.x0, bg.y0, 0), Pt(bg.x1, bg.y1, 0), bg.r0 * L, bg.r1 * L, O(bg.x0, { asp: .8, fur: fur * .32 }));                                   // forehead running down into the bridge of the nose
    cap(hb, Pt(mz.x0, mz.y, 0), Pt(mz.x1, mz.y - .018, 0), mz.r0 * L, mz.r1 * L, O(mz.x0, { asp: mz.asp ?? .78, fur: fur * .24 }));   // upper jaw
    cap(hb, Pt(ns.x - ns.r * .55, ns.y + .012, 0), Pt(ns.x, ns.y, 0), ns.r * L, ns.r * L * .85, O(ns.x, { asp: .82, fur: 0, b2: lb }));       // the nose itself, bare
    }
    // the hinge, and the two planes the lips lie in: the upper one fixed to the skull, the lower one turning with the jaw
    const Jc = Pt(hg.x, hg.y, 0), S = Pt(sm.x, sm.y, 0), fA = norm(sub(S, Jc)), nA = norm(cross(side, fA)), th0 = (K.open ?? 26) * DEG, Ro = m3axis(side, -th0), fB = m3v(Ro, fA), nB = m3v(Ro, nA);
    const Pj = (x, y, z) => add(Jc, m3v(Ro, sub(Pt(x, y, z), Jc))), uj = m3v(Ro, up), yA = x => hg.y + (sm.y - hg.y) * (x - hg.x) / (sm.x - hg.x);
    if (!G) cap(hb, Pt(hg.x + .22, yA(hg.x + .22) + .04, 0), Pt(mz.x1, yA(mz.x1) + .036, 0), mz.r0 * L * .9, mz.r1 * L * .9, O(mz.x0, { asp: .42, fur: 0 }));   // roof of the mouth
    const jb = bone('jaw' + hI, hb, Jc, Pj(jw.chin.x + .06, jw.chin.y, 0), 'jaw', { hI }); nk.jaw = jb;
    const gills = [];
    if (G) { // the list of shapes. Coordinates are with the mouth shut; a y given as { lip: d } means d above the line of the lips at that x
      const gl = K.gill, gb = {}, gillBone = sd => gb[sd] ?? (gb[sd] = (() => { const b = bone('gill' + hI + (sd < 0 ? 'L' : 'R'), hb, Pt(gl.x, gl.y, sd * gl.z), Pt(gl.x - gl.len, gl.y, sd * gl.z), 'face', { hI }); gills.push({ b, sd }); return b; })());
      const bn = (w, sd) => w === 'jaw' ? jb : w === 'lip' ? lb : w === 'gill' ? gillBone(sd) : hb, yy = v => typeof v[1] === 'object' ? yA(v[0]) + v[1].lip : v[1], pids = {};
      for (const q of K.parts) for (const sd of (q.mir ? [-1, 1] : [1])) {
        const [wA, wB] = (q.on || 'skull').split('+'), bA = bn(wA, sd), bB = wB ? bn(wB, sd) : bA, pb = q.b || q.a, r = Array.isArray(q.r) ? q.r : [q.r, q.r];
        const at = (w, v) => (w === 'jaw' ? Pj : Pt)(v[0], yy(v), sd * v[2]), A = at(wA, q.a), B = at(wB || wA, pb);
        cap(bA, A, B, r[0] * L, r[1] * L, O((q.a[0] + pb[0]) / 2, { asp: Array.isArray(q.asp) ? undefined : q.asp ?? 1, aspA: Array.isArray(q.asp) ? q.asp[0] : undefined, aspB: Array.isArray(q.asp) ? q.asp[1] : undefined, u: q.u === 'side' ? side : wA === 'jaw' ? uj : up, fur: fur * (q.fur ?? 1), mat: q.mat ?? 0, k: q.k ?? 1, b2: bB !== bA ? bB : undefined, fine: q.fine ?? 0, part: q.part != null ? (pids[q.part + '|' + sd] ?? (pids[q.part + '|' + sd] = part())) : part() })); }
      for (const q of K.spots || []) for (const sd of (q[2] === 0 ? [0] : [-1, 1])) spots.push({ c: Pt(q[0], q[1], sd * q[2]), r: q[3] * L });
    } else {
    cap(jb, Pj(jw.x0, jw.y0, 0), Pj(jw.x1, jw.y1, 0), jw.r0 * L, jw.r1 * L, O(jw.x0, { asp: jw.asp ?? .7, u: uj, fur: fur * .34 }));   // lower jaw
    { const q = Pj(jw.chin.x, jw.chin.y, 0); cap(jb, q, q, jw.chin.r * L, jw.chin.r * L, O(jw.chin.x, { fur: fur * .3 })); }                // chin
    for (const sd of [-1, 1]) {
      cap(jb, Pj(hg.x + .03, hg.y - .01, sd * hg.z), Pj(jw.x0 + .16, jw.y0 + .01, sd * jw.r0 * .78), jw.ramus * L, jw.ramus * L * .9, O(jw.x0, { fur: fur * .6 }));   // the jaw's rising branch
      cap(hb, Pt(ck.xb + .1, ck.y - .03, sd * ck.zb * .94), Pj(jw.x0 + .06, jw.y0 - .015, sd * jw.r0 * .87), ck.r * L * .98, ck.r * L * .84, O(ck.xb, { b2: jb, fur: fur * .44 }));   // the chewing muscle, from cheekbone to jaw: it stretches as the mouth opens
      // lips: a roll of flesh along each edge of each jaw, so the two meet in a line instead of leaving the gap two round jaws would
      const ul = mz.lip, ll = jw.lip;
      if (ul) cap(hb, Pt(ul.x0, yA(ul.x0) + ul.r * .82, sd * ul.z), Pt(ul.x1, yA(ul.x1) + ul.r * .82, sd * ul.z * .92), ul.r * L, ul.r * L, O(ul.x0, { fur: fur * .2, b2: lb }));   // the lip is anchored at the corner of the mouth and lifts most at the front
      if (ll) cap(jb, Pj(ll.x0, yA(ll.x0) - ll.r * .82, sd * ll.z), Pj(ll.x1, yA(ll.x1) - ll.r * .82, sd * ll.z * .9), ll.r * L, ll.r * L, O(ll.x0, { fur: fur * .2 }));
      spots.push({ c: Pt(ns.x + ns.r * .5, ns.y - ns.r * .12, sd * ns.r * .52), r: ns.r * L * .26 });
    }
    }
    const mth = K.mouth || {};
    const F = { hI, hb, jb, lb, ears: [], gills, plan: K.kind || 'cat', idle: K.idle || (G ? 'shut' : 'cat'), lining: K.lining || null, lipDark: K.lipDark ?? (G ? 0 : 1), tb: K.upperOn === 'lip' && lb != null ? lb : hb, moves: K.moves || null, belly: K.belly || null, patch: K.patch || null, gillsAt: K.gills || null, gillEdge: K.gillEdge || null, flank: K.flank || null, barbels: K.barbels || null, blow: K.blow ?? null, act: K.act || null, pump: K.pump || null, cornerX: K.corner ?? hg.x + .4, seamX: sm.x, ref: K.ref || K.kind || null, L, O: E.slice(), X: hd.slice(), Y: up.slice(), Z: side.slice(), J: Jc, fA, nA, fB, nB, open: th0, gape: (K.gape ?? 62) * DEG, xc: (K.corner ?? hg.x + .4) * L - hg.x * L, reach: vlen(sub(S, Jc)) + (mth.past ?? ns.r) * L, hw: mth.hw != null ? mth.hw * L : (mz.r0 + (pd ? pd.r * .5 : 0)) * L * 1.25, hwIn: mth.hwIn != null ? mth.hwIn * L : (mz.lip ? mz.lip.z - mz.lip.r * .2 : mz.r0 * .8) * L, fIn: vlen(sub(S, Jc)) - (K.lipFront ?? .045) * L,
      nose: [...Pt(ns.x, ns.y, 0), ns.r * L], pad: pd ? [...Pt(pd.x, pd.y, 0), pd.r * L, pd.z * L] : null, padF: pd ? [pd.x, pd.y, pd.z, pd.r] : null, whisk: K.whiskers || null, ear: H.ear ? (() => { const er = H.ear, rY = H.r * (H.asp ?? 1); return [(L * (er.at ?? .28) - er.len * .05) / L, (rY * (er.up ?? .75) + er.len * .6) / L, (H.r * (er.side ?? .62) + er.len * .25) / L, (er.w + er.len * .4) / L]; })() : null, eyeX: (K.eyeX ?? .6) * L, paint: K.paint || null };
    { const R0 = K.teeth && K.teeth.upper && K.teeth.upper.rows && K.teeth.upper.rows[0];   // the arch the teeth stand on: what lies inside it is the inside of the mouth
      F.arch = R0 ? [(R0.x1 - hg.x) * L, (R0.x0 - hg.x) * L, R0.z * L, R0.arch ?? .5] : [F.fIn, F.xc, F.hwIn, .5]; F.archW = Math.max(F.arch[2], F.hwIn); }   // archW: out to the lips, which on a whale lie outside the teeth
    faces.push(F);
    // teeth and tongue: rigid pieces carried by the skull or the jaw, set along the two lip planes
    const T = K.teeth;
    if (T) { const on = (lower, f, z, sink) => { const fw = lower ? fB : fA, n = lower ? nB : nA; return add(add(madd(Jc, fw, f * L - hg.x * L), mul(side, z * L)), mul(n, (lower ? -1 : 1) * sink * L)); };
      const put = (lower, x, z, len, rx, rz, o) => { for (const sd of (z === 0 ? [0] : [-1, 1])) { const n = lower ? nB : nA, fw = lower ? fB : fA, d = norm(add(add(mul(n, lower ? 1 : -1), mul(side, sd * (o && o.splay || 0))), mul(fw, o && o.rake || 0)));
        teeth.push({ bone: lower ? jb : hb, lower: lower ? 1 : 0, p: on(lower, x, sd * z, (o && o.sink) || .012), d, len: len * L, rx: rx * L, rz: rz * L, fw, curve: (o && o.curve) || 0, blade: (o && o.blade) || 0, hI }); } };
      for (const lower of [0, 1]) { const t = lower ? T.lower : T.upper; if (!t) continue;
        (t.incisors || []).forEach(([x, z, len, r]) => put(lower, x, z, len, r, r * .8, { rake: .12 }));
        if (t.canine) put(lower, t.canine[0], t.canine[1], t.canine[2], t.canine[3], t.canine[3] * .78, { curve: -.16, splay: .06, rake: lower ? .1 : .16, sink: .03 });
        (t.cheek || []).forEach(([x, z, len, rx]) => put(lower, x, z, len, rx, rx * .5, { blade: 1 }));
        // a row of like teeth along the arch of the jaw, from the middle (x1, z0) round to the corner (x0, z): n a side. sizes[] scales each
        // tooth in turn; rows > 1 adds the replacement rows behind, as a shark has. shape: 2 a flat triangle, 3 a peg, 4 a hanging plate
        for (const R of t.rows || []) { const nrm = lower ? nB : nA, fw = lower ? fB : fA, e = R.arch ?? .5, z0 = R.z0 ?? 0, xz = u => [R.x1 - (R.x1 - R.x0) * Math.pow(u, R.px ?? 1), z0 + (R.z - z0) * Math.pow(u, e)];
          for (let rw = 0; rw < (R.rows || 1); rw++) for (const sd of [-1, 1]) for (let i = 0; i < R.n; i++) {
            const u = (i + .5) / R.n, [x, z] = xz(u), [x2, z2] = xz(u + .02), tg = norm(add(mul(fw, (x2 - x)), mul(side, sd * (z2 - z)))), out = norm(cross(tg, mul(nrm, -sd)));   // along the arch, and outward across it
            const k = (R.sizes ? R.sizes[Math.min(i, R.sizes.length - 1)] : 1 - (R.taper ?? .4) * u) * (1 - .22 * rw), ins = rw * (R.back ?? .022) * L, o1 = dot(out, mul(side, sd)) < 0 ? mul(out, -1) : out;
            const d = norm(add(add(mul(nrm, lower ? 1 : -1), mul(o1, (R.lean ?? 0) - rw * (R.fold ?? .45))), mul(tg, R.rake ?? 0)));
            teeth.push({ bone: lower ? jb : F.tb, lower: lower ? 1 : 0, p: madd(on(lower, x, sd * z, R.sink ?? .01), o1, -ins), d, len: R.len * k * L, rx: R.w * k * L / 2, rz: (R.th ?? R.w * .3) * k * L / 2, fw: tg, curve: R.curve || 0, blade: 0, shape: R.shape || 0, tint: R.tint || 0, row: rw, hI }); } } }
      if (T.tongue) F.tongue = { from: T.tongue[0] * L - hg.x * L, to: T.tongue[1] * L - hg.x * L, w: T.tongue[2] * L, lift: (T.tongue[3] ?? .03) * L }; }
    return Pt(ns.x, ns.y, 0);
  }
  function tri(bs, A, B, C, ra, rb, rc, o) {
    o = o || {};
    pr.push(A[0], A[1], A[2], ra, B[0], B[1], B[2], rb, C[0], C[1], C[2], rc, 0, o.part ?? part(), o.k ?? 1, 1, 0, 0, 0, 0);
    meta.push({ b: bs, sA: o.s ?? 0, sB: o.s ?? 0, tA: o.tA ?? 0, tB: o.tB ?? 1, reg: o.reg ?? 7, mat: o.mat ?? 3, fur: o.fur ?? 0, mane: 0, breath: 0, flex: 0, flow: o.flow || norm(sub(C, A)), thin: 1 });
  }
  // A head can be asked for by name (head.plan): one of the built heads with a moving jaw, sized to the length the body gives it.
  const H0 = body.head || { len: .01, r: .01 }, HP = H0.plan && !H0.none && CH.HEADS && CH.HEADS[H0.plan], hLen = H0.len + (H0.snout && !H0.skull ? H0.snout.len || 0 : 0);
  const H = HP && !(H0.skull && H0.skull.kind === HP.skull.kind) ? Object.assign({}, H0, { len: hLen, skull: HP.skull, r: HP.r * hLen / HP.len, asp: HP.asp, snout: null, fur: H0.fur ?? HP.fur, ear: HP.ear || H0.ear ? Object.assign({}, HP.ear ? Object.assign({}, HP.ear, { len: HP.ear.len * hLen / HP.len, w: HP.ear.w * hLen / HP.len }) : { at: (H0.ear.at ?? .28) * H0.len / hLen }, H0.ear ? { type: H0.ear.type, len: H0.ear.len, w: H0.ear.w, out: H0.ear.out ?? (HP.ear || {}).out, th: H0.ear.th } : null) : null, horn: H0.horn ? Object.assign({}, H0.horn, { at: (H0.horn.at ?? .3) * H0.len / hLen }) : undefined, tusk: H0.tusk ? Object.assign({}, H0.tusk, { at: (H0.tusk.at ?? .9) * H0.len / hLen }) : undefined, eye: Object.assign({}, HP.eye, { r: HP.eye.r * hLen / HP.len }) }) : H0;
  const T = body.torso, N = body.neck || { len: 0 }, TL = body.tail || { len: 0 }, U = body.upper;
  const LS = (body.limbs || []).map(l => { const o = Object.assign({ region: 'torso', at: 0, side: 'pair', yaw: 0, drop: .35, hipW: .7 }, l); if (o.kind === 'leg') { const s = STANCE[o.stance || 'digi']; for (const k in s) if (o[k] == null) o[k] = s[k]; if (o.sprawl > .3 && !l.yaw) o.yaw = 90; if (!o.pole) o.pole = o.sprawl > .3 ? 'up' : 'fwd'; o._pole = !!l.pole; } return o; });
  { // an elbow points back and a knee points forward: forelegs that were not told otherwise bend the right way
    const walkers = LS.filter(l => l.kind === 'leg' && l.region === 'torso' && !(l.sprawl > .3)), rear = Math.min(...walkers.map(l => l.at));
    if (walkers.length > 1) for (const l of walkers) if (!l._pole && l.at > .55 && l.at - rear > .3) l.pole = 'back'; }
  const rT = u => prof(T.r, u), aT = u => prof(T.asp ?? 1, u);
  // 1. stations: the legs decide how the torso sits
  const legSpecs = LS.filter(l => l.kind === 'leg'), stn = [];
  for (const L of legSpecs) {
    const [l1, l2, l3] = L.segs, rf = L.r[3] ?? L.r[2], th = L.sprawl * 62 * DEG, reach = L.ext * (l1 + l2), erect = L.sprawl <= .3, dxA = erect ? l3 * Math.cos(L.a * DEG) : 0;
    // erect legs stand with the foot under the hip so the stride is symmetric; sprawled legs reach out sideways
    L.st = { hipY: rf + l3 * Math.sin(L.a * DEG) + (erect ? Math.sqrt(Math.max(reach * reach - dxA * dxA, reach * reach * .25)) : reach * Math.cos(th)), Rh: erect ? -dxA : reach * Math.sin(th), rf };
    let s = stn.find(q => Math.abs(q.at - L.at) < 1e-3); if (!s) stn.push(s = { at: L.at, legs: [] }); s.specs = (s.specs || []).concat(L);
  }
  stn.sort((a, b) => a.at - b.at);
  const Ys = s => Math.max(...s.specs.map(L => L.st.hipY + L.drop * rT(s.at) * aT(s.at)));
  let pitch, Y0;
  if (stn.length >= 2 && T.pitch == null) { const a = stn[0], b = stn[stn.length - 1]; pitch = Math.asin(clamp((Ys(b) - Ys(a)) / (T.len * (b.at - a.at)), -.8, .8)); Y0 = Ys(a) - Math.sin(pitch) * T.len * a.at; }
  else { pitch = (T.pitch || 0) * DEG; Y0 = stn.length ? Ys(stn[0]) - Math.sin(pitch) * T.len * stn[0].at : (body.float ?? rT(0) * aT(0)); }
  // 2. the axial chain  tail ← pelvis → torso → (upper) → neck → head
  const Lhead = H.len + (H.snout ? H.snout.len : 0), Lup = U ? U.len : 0, total = Lhead + N.len + Lup + T.len + TL.len;
  const sTor = u => (Lhead + N.len + Lup + T.len * (1 - u)) / total, sUp = u => (Lhead + N.len + Lup * (1 - u)) / total;
  const sNeck = u => (Lhead + N.len * (1 - u)) / total, sHead = u => Lhead * (1 - u) / total, sTail = u => (total - TL.len + TL.len * u) / total;
  const nT = T.segs || 4, tj = [[0, Y0, 0]], spine = { torso: [], upper: [], tail: [], necks: [] };
  const pT = part(), chAx = { last: -1 }, chTail = { last: -1 }; let lastPitch = pitch, prev = -1;
  for (let i = 0; i < nT; i++) {
    const u = (i + .5) / nT, p = pitch + (T.arch || 0) * DEG * (u - .5), d = [Math.cos(p), Math.sin(p), 0]; lastPitch = p;
    tj.push(madd(tj[i], d, T.len / nT));
    prev = bone('torso' + i, prev, tj[i], tj[i + 1], 'torso', { u, cu: 0 }); spine.torso.push(prev);
    cap(prev, tj[i], tj[i + 1], rT(i / nT), rT((i + 1) / nT), { aspA: aT(i / nT), aspB: aT((i + 1) / nT), part: pT, chain: chAx, sA: sTor(i / nT), sB: sTor((i + 1) / nT), reg: 0, breath: sstep(.15, .7, u) * (T.breath ?? 1), fur: T.fur ?? 1, mane: T.mane || 0 });
  }
  const torsoPt = at => { const f = clamp(at, 0, 1) * nT, i = Math.min(nT - 1, Math.floor(f)); return mix3(tj[i], tj[i + 1], f - i); };
  const torsoBone = at => spine.torso[Math.min(nT - 1, Math.floor(clamp(at, 0, .9999) * nT))];
  const torsoUp = at => upRef(norm(sub(tj[Math.min(nT, Math.floor(clamp(at, 0, .9999) * nT) + 1)], tj[Math.floor(clamp(at, 0, .9999) * nT)])));
  let top = tj[nT], topBone = prev; const uj = [top];
  if (U) {
    const nU = U.segs || 2, pU = part(), p = U.pitch * DEG, d = [Math.cos(p), Math.sin(p), 0]; lastPitch = p;
    for (let i = 0; i < nU; i++) {
      uj.push(madd(uj[i], d, U.len / nU));
      topBone = bone('upper' + i, topBone, uj[i], uj[i + 1], 'upper', { u: (i + .5) / nU, cu: 1 }); spine.upper.push(topBone);
      cap(topBone, uj[i], uj[i + 1], prof(U.r, i / nU), prof(U.r, (i + 1) / nU), { aspA: prof(U.asp ?? 1, i / nU), aspB: prof(U.asp ?? 1, (i + 1) / nU), part: pU, chain: chAx, sA: sUp(i / nU), sB: sUp((i + 1) / nU), reg: 10, breath: .6, fur: U.fur ?? 1 });
    }
    top = uj[nU];
  }
  const upperPt = at => { const nU = uj.length - 1, f = clamp(at, 0, 1) * nU, i = Math.min(nU - 1, Math.floor(f)); return mix3(uj[i], uj[i + 1], f - i); };
  const upperBone = at => spine.upper[Math.min(spine.upper.length - 1, Math.floor(clamp(at, 0, .9999) * spine.upper.length))];
  // necks + heads (a hydra just repeats this fan)
  const nHeads = body.heads || 1, fan = (body.headFan ?? 30) * DEG, headInfo = [], faces = [], teeth = [];
  for (let hI = 0; hI < nHeads; hI++) {
    const yawF = nHeads > 1 ? (hI / (nHeads - 1) - .5) * 2 * fan : 0, nN = N.len > 0 ? (N.segs || 3) : 0, pN = part();
    let p0 = (N.pitch0 ?? (lastPitch / DEG + (N.pitch ?? 0)) / 2), cur = add(top, [0, 0, Math.sin(yawF) * rT(1) * .45]), pb = topBone; const nk = { bones: [], yaw: yawF }, chN = { last: chAx.last };
    for (let i = 0; i < nN; i++) {
      const u = (i + .5) / nN, p = (lerp(p0, N.pitch, u) + (N.curve || 0) * Math.sin(TAU * u)) * DEG, y = yawF * Math.pow(u, .7);
      const d = [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)], nx = madd(cur, d, N.len / nN);
      pb = bone('neck' + hI + '_' + i, pb, cur, nx, 'neck', { u, hI }); nk.bones.push(pb);
      cap(pb, cur, nx, prof(N.r, i / nN), prof(N.r, (i + 1) / nN), { asp: prof(N.asp ?? 1, u), part: pN, chain: chN, sA: sNeck(i / nN), sB: sNeck((i + 1) / nN), reg: 1, fur: (N.fur ?? 1) * (H.skull && !H.none ? 1 - .28 * (i + .5) / nN : 1), mane: N.mane || 0 });   // toward a skull-built head the coat begins to shorten on the neck already
      cur = nx;
    }
    const hp = (H.pitch || 0) * DEG, hd = [Math.cos(hp) * Math.cos(yawF), Math.sin(hp), Math.cos(hp) * Math.sin(yawF)];
    const hb = bone('head' + hI, pb, cur, madd(cur, hd, Lhead), 'head', { hI }); nk.head = hb; spine.necks.push(nk);
    const up = upRef(hd), side = cross(hd, up), E = cur, rY = H.r * (H.asp ?? 1), sn = H.snout, o2 = { reg: 2, fur: H.fur ?? .5 };
    const at3 = (f, u, s) => add(add(madd(E, hd, f), mul(up, u)), mul(side, s));
    const SK = H.skull && !H.none ? H.skull : null;
    if (!H.none && !SK) cap(hb, at3(H.len * .3, 0, 0), at3(H.len * .72, 0, 0), H.r, H.r * (H.taper ?? .92), Object.assign({ asp: H.asp ?? 1, sA: sHead(.3 * H.len / Lhead), sB: sHead(.72 * H.len / Lhead), part: part() }, o2));
    let tip = at3(H.len, 0, 0);
    if (SK) tip = buildSkull(SK, hI, hb, nk, E, hd, up, side, H);
    if (sn && !SK) {
      const dr = (sn.drop || 0) * rY, sA = at3(H.len * .74, -dr * .6, 0); tip = at3(H.len + sn.len - sn.r1 * .9, -dr - (sn.droop || 0) * sn.len, 0);
      const pS = part(); cap(hb, sA, tip, sn.r0, sn.r1, Object.assign({}, o2, { asp: sn.asp ?? .85, sA: sHead(.74 * H.len / Lhead), sB: sHead(1), part: pS, mat: sn.beak ? 1 : 0, fur: sn.beak ? 0 : .3, k: sn.beak ? .55 : 1 }));
      if (sn.hook) cap(hb, tip, add(tip, add(mul(hd, sn.r1 * .9), mul(up, -sn.hook))), sn.r1, sn.r1 * .25, { part: pS, mat: 1, fur: 0, reg: 2, s: sHead(1), k: .55 });
      if (H.jaw !== false) cap(hb, at3(H.len * .42, -rY * .6, 0), add(tip, add(mul(up, -sn.r1 * (sn.asp ?? .85) * .7), mul(hd, -sn.len * .1))), H.jawR ?? H.r * .6, sn.r1 * .78, Object.assign({}, o2, { asp: .7, s: sHead(.7), part: part(), mat: sn.beak ? 1 : 0, fur: sn.beak ? 0 : .3 }));
      const mo = add(sA, mul(up, -(sn.r0 * (sn.asp ?? .85)) * (sn.mouth ?? .45)));
      mouths.push({ p: mo, n: norm(add(up, mul(hd, (sn.droop || 0) + dr / Math.max(sn.len, .01) * .6))), ax: hd, from: dot(hd, at3(H.len * (sn.gape ?? .62), 0, 0)), to: dot(hd, tip) + sn.r1 });
      if (sn.nostril !== false) for (const sd of [-1, 1]) spots.push({ c: add(tip, add(mul(hd, sn.r1 * .45), add(mul(up, sn.r1 * (sn.asp ?? .85) * .5), mul(side, sd * sn.r1 * .5)))), r: sn.r1 * (sn.beak ? .16 : .26) });
    }
    const ey = H.none ? { rows: [] } : (H.eye || { r: .02, fwd: .6, up: .3, side: .85 });
    const rows = ey.rows || [[ey.fwd ?? .6, ey.up ?? .3, ey.side ?? .85, ey.r]];
    for (const [f, u, s, r] of rows) for (const sd of (s === 0 ? [0] : [-1, 1])) {
      const c = at3(H.len * f, rY * u, sd * H.r * s); if (!/^lid/.test(eyeKind(ey))) cap(hb, c, c, r, r, { part: part(), k: .32, reg: 2, fur: 0, mat: 2, s: sHead(f * H.len / Lhead) });   // beads, facets and turrets keep the knob they stand on
      { const kind = eyeKind(ey); eyes.push({ c, r: r * 1.04, dir: (() => { const hz = norm(add(mul(side, sd), mul(hd, ey.look ?? .45))), t = (ey.tilt ?? 7) * Math.PI / 180; return norm(add(mul(hz, Math.cos(t)), mul(up, Math.sin(t)))); })(), bone: hb, up: up.slice(), kind, tall: ey.tall, slant: ey.slant, rim: ey.rim ?? 0, fwdAx: hd.slice(), given: !!ey.kind, lid: kind === 'lidded' ? 1 : 0, slit: eyeCode(ey, kind), spec: c.slice(),
        // how deep the eye sits: forward-facing hunters carry theirs in sockets, wide-angle grazers nearly flush
        set: ey.set ?? (kind === 'lidded' ? clamp(.08 + .11 * Math.min(ey.look ?? .45, 2.6), .08, .38) : 0) }); }
    }
    const er = H.ear;
    if (er) for (const sd of [-1, 1]) {
      const b0 = at3(H.len * (er.at ?? .28), rY * (er.up ?? (er.type === 'flap' ? .55 : .75)), sd * H.r * (er.side ?? (er.type === 'flap' ? 1.02 : .62)));
      if (er.type === 'flap') {
        const P3 = (a, u, sdv) => add(b0, add(mul(hd, a), add(mul(up, u), mul(side, sd * sdv))));
        const tipE = P3(-er.w * .8, -er.len * .35, er.w * .62);
        const eb = bone('ear' + hI + sd, hb, b0, tipE, 'flap'); limbs.push({ kind: 'flap', side: sd, attach: hb, bones: [eb], spec: er });
        const bot = P3(-er.w * .3, -er.len, er.w * .28), topE = P3(-er.w * .45, er.len * .22, er.w * .22);
        const pE = part(), th = er.th ?? .016;
        tri([hb, eb, hb], topE, tipE, b0, th, th, th * 1.4, { part: pE, reg: 2, mat: 3, s: sHead(.2) }); tri([hb, eb, hb], b0, tipE, bot, th * 1.4, th, th, { part: pE, reg: 2, mat: 3, s: sHead(.2) });
      } else {
        const d = norm(add(add(up, mul(side, sd * (er.out ?? .35))), mul(hd, -(er.back ?? .15))));
        let eb = hb; if (SK) { eb = bone('ear' + hI + (sd < 0 ? 'L' : 'R'), hb, b0, madd(b0, d, er.len + er.w), 'face', { hI }); const F = faces.find(f => f.hI === hI); if (F) F.ears.push({ b: eb, sd }); }   // so they can flatten and flick
        cap(eb, b0, madd(b0, d, er.len), er.w, er.w * (er.type === 'round' ? .8 : .22), { asp: .3, u: add(hd, mul(side, sd * .4)), part: part(), k: .7, reg: 2, fur: .3, s: sHead(.25), fine: SK ? 1 : 0 });
      }
    }
    const hn = H.horn;
    if (hn) for (const sd of (hn.n === 1 ? [0] : [-1, 1])) for (let q = 0; q < (hn.n > 2 ? 2 : 1); q++) {
      let c = at3(H.len * ((hn.at ?? .32) + q * .22) + (hn.n === 1 && sn ? sn.len * (hn.onSnout ?? 0) : 0), rY * (hn.up ?? .82) * (hn.n === 1 && hn.onSnout ? .4 : 1), sd * H.r * (hn.side ?? .5));
      let d = norm(add(add(up, mul(side, sd * (hn.out ?? .4))), mul(hd, -(hn.back ?? .3))));
      const ax = hn.axis === 'fwd' ? hd : mul(side, -1), nS = 5, pHn = part(), sc = q ? .6 : 1, Rc = m3axis(ax, (hn.axis === 'fwd' ? sd || 1 : 1) * (hn.curl || 0) * DEG / nS);
      for (let i = 0; i < nS; i++) { const nx = madd(c, d, hn.len * sc / nS); cap(hb, c, nx, hn.r * sc * (1 - .82 * i / nS), hn.r * sc * (1 - .82 * (i + 1) / nS), { part: pHn, k: .5, mat: 1, fur: 0, reg: 9, s: sHead(.3), tA: i / nS, tB: (i + 1) / nS }); c = nx; d = m3v(Rc, d); }
    }
    const tk = H.tusk;
    if (tk && sn) for (const sd of [-1, 1]) {
      let c = add(at3(H.len * (tk.at ?? .85), -rY * .55, sd * sn.r0 * .8), [0, 0, 0]), d = norm(add(add(mul(hd, tk.fwd ?? .7), mul(up, -(tk.down ?? .7))), mul(side, sd * .25)));
      const pK = part(), Rc = m3axis(side, (tk.curl ?? 40) * DEG / 4);
      for (let i = 0; i < 4; i++) { const nx = madd(c, d, tk.len / 4); cap(hb, c, nx, tk.r * (1 - .8 * i / 4), tk.r * (1 - .8 * (i + 1) / 4), { part: pK, k: .5, mat: 1, fur: 0, reg: 9, s: sHead(.9) }); c = nx; d = m3v(Rc, d); }
    }
    if (H.crest) { const c = H.crest, pC = part(), n = 3; for (let i = 0; i < n; i++) { const f0 = c.from + (c.to - c.from) * i / n, f1 = c.from + (c.to - c.from) * (i + 1) / n; tri([hb, hb, hb], at3(H.len * f0, rY * .8, 0), at3(H.len * f1, rY * .8, 0), at3(H.len * (f0 + f1) / 2 - c.h * .3, rY * .8 + c.h * Math.sin(Math.PI * (i + .5) / n), 0), .02, .02, .012, { part: pC, reg: 7, s: sHead(.4) }); } }
    headInfo.push({ hb, E, hd, up, side, tip, rY });
  }
  // tail
  if (TL.len > 0) {
    const nL = TL.segs || 5, pL = part(); let cur = tj[0], pb = spine.torso[0];
    const base = add(tj[0], [0, (TL.up ?? 0) * rT(0) * aT(0), 0]); cur = base;
    for (let i = 0; i < nL; i++) {
      const u = (i + .5) / nL, e = (TL.pitch + (TL.curl || 0) * u) * DEG, d = [-Math.cos(e), Math.sin(e), 0], nx = madd(cur, d, TL.len / nL);
      pb = bone('tail' + i, i ? pb : spine.torso[0], cur, nx, 'tail', { u }); spine.tail.push(pb);
      cap(pb, cur, nx, prof(TL.r, i / nL), prof(TL.r, (i + 1) / nL), { aspA: prof(TL.asp ?? 1, i / nL), aspB: prof(TL.asp ?? 1, (i + 1) / nL), part: pL, chain: chTail, sA: sTail(i / nL), sB: sTail((i + 1) / nL), reg: 3, fur: (TL.fur ?? 1) * (1 + (TL.tuft || 0) * sstep(.6, 1, u)), k: TL.k ?? 1 });
      cur = nx;
    }
    const f = TL.fin, last = pb, lb = bones[last], bd = norm(sub(lb.tail, lb.head));
    if (f) {
      const ax = f.type === 'h' ? [0, 0, 1] : upRef(bd), P0 = madd(lb.tail, bd, -lb.len * .6), th = f.th ?? .014, pF = part();
      for (const sg of [1, -1]) { const sp = f.span * (sg > 0 ? 1 : (f.low ?? 1)); tri([last, last, last], P0, add(madd(lb.tail, bd, f.len), mul(ax, sg * sp)), madd(lb.tail, bd, f.len * (f.notch ?? .45)), prof(TL.r, 1) * 1.1, th * finTh, th * 1.3 * finTh, { part: pF, reg: 7, s: 1, mat: finMat, flow: bd }); }
    }
    if (TL.club) cap(last, lb.tail, madd(lb.tail, bd, TL.club * .6), TL.club, TL.club * .8, { part: part(), mat: 1, fur: 0, reg: 9, s: 1, k: .6 });
    if (TL.sting) { let c = lb.tail, d = bd; const pS = part(), Rc = m3axis([0, 0, 1], -28 * DEG); for (let i = 0; i < 3; i++) { const nx = madd(c, d, TL.sting / 3); cap(last, c, nx, prof(TL.r, 1) * (1.5 - .45 * i), prof(TL.r, 1) * (1.05 - .45 * i) * (i === 2 ? .2 : 1), { part: pS, mat: 1, fur: 0, reg: 9, s: 1, k: .6 }); c = nx; d = m3v(Rc, d); } }
  }
  // dorsal furniture
  for (const D of body.dorsal || []) {
    const onTail = D.region === 'tail', onNeck = D.region === 'neck';
    const chain = onTail ? spine.tail : onNeck ? spine.necks[0].bones : spine.torso, nC = chain.length;
    const ptAt = f => { const g = clamp(f, 0, .9999) * nC, i = Math.floor(g), b = bones[chain[i]]; const d = norm(sub(b.tail, b.head)), u = upRef(d); const uu = onTail ? i / nC + (g - i) / nC : f; const rr = onTail ? prof(TL.r, uu) * prof(TL.asp ?? 1, uu) : onNeck ? prof(N.r, f) * prof(N.asp ?? 1, f) : rT(f) * aT(f); return { p: madd(mix3(b.head, b.tail, g - i), u, rr * .85), u, d, r: rr, w: onTail ? prof(TL.r, uu) : onNeck ? prof(N.r, f) : rT(f), ax: mix3(b.head, b.tail, g - i), b: chain[i], s: onTail ? sTail(f) : onNeck ? sNeck(f) : sTor(f) }; };
    if (D.type === 'fin') { const a = ptAt(D.at + D.len / T.len / 2), b = ptAt(D.at - D.len / T.len / 2), c = ptAt(D.at); tri([a.b, b.b, c.b], a.p, b.p, add(madd(c.p, c.u, D.h), mul(c.d, -(D.sweep ?? .5) * D.h)), .028 * finTh, .02 * finTh, (D.th ?? .014) * finTh, { part: part(), reg: 7, s: c.s, mat: finMat, flow: c.u }); }
    else if (D.type === 'sail') { const n = D.n || 6, pS = part(); for (let i = 0; i < n; i++) { const a = ptAt(lerp(D.from, D.to, i / n)), b = ptAt(lerp(D.from, D.to, (i + 1) / n)), hA = D.h * Math.sin(Math.PI * (i + .15) / (n + .3)), hB = D.h * Math.sin(Math.PI * (i + 1.15) / (n + .3)), th = D.th ?? .016; const ta = madd(a.p, a.u, hA), tb = madd(b.p, b.u, hB); tri([a.b, b.b, a.b], a.p, b.p, ta, th * 1.5, th * 1.5, th, { part: pS, reg: 7, s: a.s, mat: 3, flow: a.u }); tri([b.b, b.b, a.b], b.p, tb, ta, th * 1.5, th, th, { part: pS, reg: 7, s: b.s, mat: 3, flow: a.u }); } }
    else if (D.type === 'spines') { const n = D.n || 8; for (let i = 0; i < n; i++) { const f = lerp(D.from, D.to, (i + .5) / n), a = ptAt(f), hh = D.h * (D.even ? 1 : .45 + .55 * Math.sin(Math.PI * (i + .5) / n)); for (const sd of (D.pair ? [-1, 1] : [0])) { const dd = norm(add(add(a.u, mul(a.d, -(D.back ?? .35))), [0, 0, sd * (D.out ?? .5)])); cap(a.b, madd(a.p, a.u, -hh * .15), madd(a.p, dd, hh), D.r ?? hh * .28, (D.r ?? hh * .28) * (D.flat ? .5 : .15), { asp: D.flat ? 2.6 : 1, u: a.d, part: part(), k: .5, mat: 1, fur: 0, reg: 9, s: a.s }); } } }
    else if (D.type === 'shell') { // a carapace: a flattened keratin dome that rides on the spine and swallows the back
      const n = Math.max(2, D.n || 4), pS = part(), f0 = D.from ?? .04, f1 = D.to ?? .96, w = D.w ?? 1.22, lift = D.h ?? .15;
      for (let i = 0; i < n; i++) { const a = ptAt(lerp(f0, f1, i / n)), b = ptAt(lerp(f0, f1, (i + 1) / n)), k0 = .5 + .5 * Math.sin(Math.PI * i / n), k1 = .5 + .5 * Math.sin(Math.PI * (i + 1) / n);
        cap(a.b, madd(a.ax, a.u, lift * a.w), madd(b.ax, b.u, lift * b.w), a.w * w * k0, b.w * w * k1, { asp: D.asp ?? .8, u: a.u, part: pS, k: .4, mat: 1, fur: 0, reg: 9, s: a.s }); } }
    else if (D.type === 'hump') { const a = ptAt(D.at); cap(a.b, madd(a.p, a.d, -D.len / 2), madd(a.p, a.d, D.len / 2), D.r, D.r, { asp: D.asp ?? 1, part: part(), reg: 0, s: a.s, fur: D.fur ?? 1, mane: D.mane || 0 }); }
    else if (D.type === 'shell') { const a = ptAt(.5), c = torsoPt(.5); cap(a.b, madd(c, a.d, -D.len / 2 + D.r * .2), madd(c, a.d, D.len / 2 - D.r * .2), D.r, D.r, { asp: D.asp ?? .55, part: part(), k: .5, mat: 1, fur: 0, reg: 9, s: a.s }); }
  }
  for (const e of body.eyes || []) for (const sd of (e.side === 0 ? [0] : [-1, 1])) { const p = torsoPt(e.at), u = torsoUp(e.at), c = add(madd(p, u, rT(e.at) * aT(e.at) * e.up), [0, 0, sd * rT(e.at) * e.side]); { const kd = eyeKind(e); if (/^lid/.test(kd)) { const q = madd(c, norm(sub(p, c)), e.r * .7); cap(torsoBone(e.at), q, q, e.r * 1.5, e.r * 1.5, { part: part(), reg: 2, fur: 0, s: sTor(e.at) }); }   /* an eye with skin round it stands on a mound of that skin (a soft blend: sharp ones make the surface projection overshoot) */ else cap(torsoBone(e.at), c, c, e.r, e.r, { part: part(), k: .32, reg: 2, fur: 0, mat: 2, s: sTor(e.at) }); } { const kind = eyeKind(e); eyes.push({ c, r: e.r * 1.04, dir: norm([e.look ?? 0, .2, sd || .0]), bone: torsoBone(e.at), up: u.slice(), kind, given: !!e.kind, lid: kind === 'lidded' ? 1 : 0, slit: eyeCode(e, kind), spec: c.slice() }); } }
  // 3. limbs
  const stations = stn.map(s => ({ at: s.at, x: torsoPt(s.at)[0], bone: torsoBone(s.at), legs: [] }));
  for (let L of LS) {
    const sides = L.side === 'pair' ? [-1, 1] : L.side === 'mid' ? [0] : [L.side];
    const onHead = L.region === 'head', onUp = L.region === 'upper' && U, onTail = L.region === 'tail';
    for (const sd of sides) {
      let sp, ab, up, rW, rH, sS, fw;
      if (onHead) { const hi = headInfo[0]; ab = hi.hb; up = hi.up; fw = hi.hd; sp = madd(hi.E, hi.hd, H.len * L.at); rW = H.r; rH = hi.rY; sS = sHead(L.at * H.len / Lhead); }
      else if (onUp) { sp = upperPt(L.at); ab = upperBone(L.at); up = [0, 1, 0]; fw = [1, 0, 0]; rW = prof(U.r, L.at); rH = rW * prof(U.asp ?? 1, L.at); sS = sUp(L.at); }
      else if (onTail) { const i = Math.min(spine.tail.length - 1, Math.floor(L.at * spine.tail.length)), b = bones[spine.tail[i]]; sp = L.at >= 1 ? b.tail : b.head; ab = spine.tail[i]; up = [0, 1, 0]; fw = norm(sub(b.head, b.tail)); rW = prof(TL.r, L.at); rH = rW; sS = sTail(L.at); }
      else { sp = torsoPt(L.at); ab = torsoBone(L.at); up = torsoUp(L.at); fw = [1, 0, 0]; rW = rT(L.at); rH = rW * aT(L.at); sS = sTor(L.at); }
      const side = sd, zs = [0, 0, sd], idx = limbs.length;
      if (L.kind === 'leg') {
        const [l1, l2, l3, l4] = L.segs, a = L.a * DEG, yaw = L.yaw * DEG;
        const hip = add(add(sp, mul(up, -L.drop * rH)), mul(zs, L.hipW * rW));
        const rad = L.side === 'mid' ? [Math.cos(yaw), 0, Math.sin(yaw)] : (L.yaw ? [Math.cos(yaw), 0, sd * Math.sin(yaw)] : [1, 0, 0]);
        const hz = L.side === 'mid' ? add(sp, mul(rad, L.hipW * rW)) : hip; hz[1] = hip[1];
        const out = L.st.Rh + l3 * Math.cos(a);
        // A foreleg hangs from a shoulder joint that sits ahead of the elbow: the upper arm slopes back, the forearm drops straight
        // down. So the foot stands behind the shoulder, not under it. (Planted under it, the elbow has to jut back and the leg zig-zags.)
        const fore = L.pole === 'back' && !(L.sprawl > .3) && L.stance !== 'column', hX = L.homeX ?? (fore ? -l1 * ({ ungu: .56, digi: .5, planti: .3 }[L.stance] || .4) : 0);   // pillar legs (elephant) stand under the shoulder
        if (fore && L.ext < .94) L = Object.assign({}, L, { ext: .94 });
        const ball = [hz[0] + rad[0] * out + hX, L.st.rf, hz[2] + rad[2] * out + sd * (L.splay || 0)];
        const ankle = add(add(ball, mul(rad, -l3 * Math.cos(a))), [0, l3 * Math.sin(a), 0]);
        // a leg that cannot reach the ground from where its hip ended up simply grows until it can
        { const need = vlen(sub(ankle, hz)), have = L.ext * (l1 + l2); if (need > have * 1.02) { const k = need / have; L = Object.assign({}, L, { segs: [l1 * k, l2 * k, l3, l4] }); } }
        const lA = L.segs[0], lB = L.segs[1];
        const pole = L.pole === 'up' ? norm(add([0, 1, 0], mul(rad, .15))) : L.pole === 'back' ? [-1, 0, 0] : [1, 0, 0];
        const knee = solve2(hz, ankle, lA, lB, pole), n0 = norm(cross(sub(ankle, hz), pole)), tipP = madd(ball, rad, l4);
        const J = [hz, knee, ankle, ball, tipP], bs = [], nm = ['thigh', 'shank', 'foot', 'toe'], pL = part(), tot = lA + lB + l3 + l4; let acc = 0;
        const st = stations.find(s => Math.abs(s.at - L.at) < 1e-3);
        for (let i = 0; i < 4; i++) {
          const b = bone(nm[i] + idx, i ? bs[i - 1] : ab, J[i], J[i + 1], 'leg', { F: frame(sub(J[i + 1], J[i]), n0) }); bs.push(b);
          const t0 = acc / tot; acc += L.segs[i]; const t1 = acc / tot;
          if (i < 3) cap(b, J[i], J[i + 1], L.r[i], L.r[i + 1], { asp: i === 0 ? (L.aspT ?? .85) : 1, u: n0, part: pL, reg: 4, s: sS, tA: t0, tB: t1, fur: (L.fur ?? .8) * (i === 0 ? 1 : .7), flex: i === 0 ? 1 : i === 1 ? .7 : 0, limb: idx });
          else {
            const ft = L.foot || 'paw', r3 = L.r[3], r4 = L.r[4] ?? r3 * .8, o = { part: pL, reg: 4, s: sS, tA: t0, tB: 1, fur: .4, u: [0, 1, 0] };
            if (ft === 'hoof') cap(b, J[3], madd(J[3], rad, l4 * .7), r3 * 1.05, r4, Object.assign(o, { mat: 1, fur: 0, k: .5, part: part(), reg: 9 }));
            else if (ft === 'pad' || ft === 'tip') cap(b, J[3], J[4], r3, r4, o);
            else if (ft === 'talon') { const pp = part(); for (const ang of [-32, 0, 32, 180]) { const dd = m3v(RY(ang * DEG * (sd || 1)), rad), ll = l4 * (ang === 180 ? .45 : ang === 0 ? 1 : .85), e = madd(J[3], dd, ll); cap(b, J[3], e, r3 * .62, r3 * .4, Object.assign({}, o, { part: pp, k: .6 })); cap(b, e, add(madd(e, dd, r3 * 1.3), [0, -r3 * .25, 0]), r3 * .36, r3 * .08, { part: pp, mat: 1, fur: 0, k: .6, reg: 9, s: sS, tA: 1, tB: 1 }); } }
            else { cap(b, J[3], J[4], r3 * 1.15, r4, Object.assign(o, { asp: .62 })); if (L.claws) { const pp = part(); for (const ang of [-28, 0, 28]) { const dd = m3v(RY(ang * DEG), rad), e = madd(J[4], dd, -r4 * .2); cap(b, e, add(madd(e, dd, L.claws), [0, -r4 * .5, 0]), r4 * .3, r4 * .06, { part: pp, mat: 1, fur: 0, k: .6, reg: 9, s: sS, tA: 1, tB: 1 }); } } }
          }
        }
        if (L.muscle) cap(bs[0], add(mix3(hz, knee, .08), mul(pole, -L.r[0] * .25)), add(mix3(hz, knee, .6), mul(pole, -L.r[1] * .3)), L.r[0] * L.muscle, L.r[1] * 1.05, { asp: .8, u: n0, part: part(), reg: 4, s: sS, tA: 0, tB: .3, flex: 1.4, limb: idx, fur: L.fur ?? .8 });
        const lim = { kind: 'leg', side, spec: L, attach: ab, hip: hz, bones: bs, home: ball, rad, pole, lens: [lA, lB, l3, l4], a, station: stations.indexOf(st), hipY: hz[1], ankleY: ankle[1], d0: Math.atan2(dot(sub(hz, ball), rad), hz[1] - ball[1]) };
        limbs.push(lim); st.legs.push(idx);
      } else if (L.kind === 'arm') {
        let clawFinger = null;
        const sh = add(add(sp, mul(up, (L.up ?? .2) * rH)), mul(zs, L.hipW * rW));
        const dirs = L.dirs ? L.dirs.map(q => norm([q[0], q[1], q[2] * sd])) : [norm([L.fwd ?? .06, -1, sd * (L.out ?? .25)]), norm([.28, -1, sd * .1]), norm([.3, -1, sd * .05])], bs = [], pA = part(); let c = sh, acc = 0; const tot = L.segs[0] + L.segs[1] + L.segs[2];
        for (let i = 0; i < 3; i++) { const nx = madd(c, dirs[i], L.segs[i]), b = bone('arm' + idx + '_' + i, i ? bs[i - 1] : ab, c, nx, 'arm'); bs.push(b); const t0 = acc / tot; acc += L.segs[i]; cap(b, c, nx, L.r[i] * (i === 2 ? 1.25 : 1), L.r[i + 1] * (i === 2 ? 1.1 : 1), { asp: i === 2 ? .55 : 1, u: [1, 0, 0], part: pA, reg: 5, s: sS, tA: t0, tB: acc / tot, fur: L.fur ?? .7, flex: i < 2 ? .8 : 0 }); c = nx; }
        if (L.claw) { const b = bs[2], pp = part(); for (const q of [-1, 1]) { const dd = norm(add(dirs[2], [q * .5, 0, 0])), p0 = madd(c, dirs[2], -L.segs[2] * .3), p1 = madd(c, dd, L.claw);
            // one finger of the pincer is fixed to the hand; the other has a bone of its own and shuts against it
            let fb = b; if (q > 0) { fb = bone('pinch' + idx + (sd < 0 ? 'L' : 'R'), b, p0, p1, 'claw'); clawFinger = { b: fb, ax: norm(cross(dirs[2], [1, 0, 0])), open: 2 * Math.atan(.5) }; }
            cap(fb, p0, p1, L.r[3] * .9, L.r[3] * .15, { part: q > 0 ? part() : pp, mat: 1, fur: 0, k: .6, reg: 9, s: sS, tA: 1, tB: 1, asp: .7 }); } }
        if (L.spines) { // raptorial teeth along the inner edges of the two outer segments, pointing into the fold
          const pS = part(), jt = [sh, madd(sh, dirs[0], L.segs[0])]; jt.push(madd(jt[1], dirs[1], L.segs[1]), madd(madd(jt[1], dirs[1], L.segs[1]), dirs[2], L.segs[2]));
          for (const i of [1, 2]) { const d = dirs[i], o = i === 1 ? dirs[2] : mul(dirs[1], -1); let q = sub(o, mul(d, dot(o, d))); q = vlen(q) > .05 ? norm(q) : upRef(d); const rr = lerp(L.r[i], L.r[i + 1], .5), nS = L.spines;
            for (let j = 0; j < nS; j++) { const a = mix3(jt[i], jt[i + 1], .34 + .6 * (j + .5) / nS); cap(bs[i], madd(a, q, rr * .5), madd(a, norm(add(q, mul(d, i === 1 ? .35 : -.35))), rr * (i === 1 ? 2.1 : 1.7)), rr * .34, rr * .08, { part: pS, k: .35, mat: 1, fur: 0, reg: 9, s: sS, tA: 1, tB: 1 }); } } }
        limbs.push({ kind: 'arm', side, spec: L, attach: ab, bones: bs, finger: clawFinger });
      } else if (L.kind === 'wing') {
        const S = add(add(sp, mul(up, (L.up ?? .55) * rH)), mul(zs, (L.hipW ?? .75) * rW));
        const dirs = [norm([.14, .1, sd]), norm([-.12, .03, sd]), norm([-.32, -.02, sd])], bs = [], J = [S], pW = part(), th = L.th ?? .014, rr = L.r || [.05, .04, .026, .012];
        for (let i = 0; i < 3; i++) { const nx = madd(J[i], dirs[i], L.segs[i]); J.push(nx); const b = bone('wing' + idx + '_' + i, i ? bs[i - 1] : ab, J[i], nx, 'wing'); bs.push(b); cap(b, J[i], nx, rr[i], rr[i + 1], { part: pW, reg: 6, s: sS, tA: i / 3, tB: (i + 1) / 3, fur: L.type === 'feather' ? .5 : 0, mat: L.type === 'feather' ? 0 : 3, k: .8, u: [0, 1, 0] }); }
        const back = [-1, 0, 0], ch = L.chord, o = { part: pW, reg: 6, s: sS, mat: L.type === 'feather' ? 4 : 3, flow: [-1, 0, 0] };
        const R0 = add(add(sp, mul(zs, rW * .6)), [-ch * (L.type === 'feather' ? .9 : 1.5), rH * .1, 0]);
        if (L.type === 'feather') {
          const TE1 = madd(J[1], back, ch), TE2 = madd(J[2], back, ch * .95), TE3 = add(madd(J[3], back, ch * .35), mul(zs, ch * .1));
          tri([ab, bs[0], ab], S, J[1], R0, rr[0], rr[1], th, o); tri([bs[0], bs[0], ab], J[1], TE1, R0, rr[1], th, th, o);
          tri([bs[0], bs[1], bs[0]], J[1], J[2], TE1, rr[1], rr[2], th, o); tri([bs[1], bs[1], bs[0]], J[2], TE2, TE1, rr[2], th, th, o);
          tri([bs[1], bs[2], bs[1]], J[2], J[3], TE2, rr[2], rr[3], th, o); tri([bs[2], bs[2], bs[1]], J[3], TE3, TE2, rr[3], th, th, o);
        } else {
          const fb = [bs[2]], ft = [J[3]];
          for (const [ang, ll] of [[38, .98], [78, .88], [116, .7]]) { const dd = norm([-Math.sin(ang * DEG), -.03, sd * Math.cos(ang * DEG)]), e = madd(J[2], dd, L.segs[2] * ll), b = bone('finger' + idx + '_' + fb.length, bs[1], J[2], e, 'finger', { ang }); cap(b, J[2], e, rr[2] * .8, rr[3], { part: pW, reg: 6, s: sS, mat: 3, fur: 0, k: .8, tA: .66, tB: 1 }); fb.push(b); ft.push(e); }
          for (let i = 0; i < 3; i++) tri([bs[1], fb[i], fb[i + 1]], J[2], ft[i], ft[i + 1], th * 1.2, th, th, o);
          tri([bs[0], bs[1], fb[3]], J[1], J[2], ft[3], th * 1.2, th * 1.2, th, o); tri([bs[0], fb[3], ab], J[1], ft[3], R0, th * 1.2, th, th, o); tri([ab, bs[0], ab], S, J[1], R0, rr[0], th * 1.2, th, o);
          bs.fingers = fb;
        }
        limbs.push({ kind: 'wing', side, spec: L, attach: ab, bones: bs, fingers: bs.fingers || [], J });
      } else if (L.kind === 'tentacle') {
        const n = L.n || 6, y = (L.yaw || 0) * DEG, p = (L.pitch || 0) * DEG, off = L.off || [0, 0, .8];
        let c = add(add(add(sp, mul(fw, off[0] * rW)), mul(up, off[1] * rH)), mul(zs, off[2] * rW));
        let d = add(add(mul(fw, Math.cos(p) * Math.cos(y)), mul(up, Math.sin(p))), mul([0, 0, sd || 1], Math.cos(p) * Math.sin(y))); if (L.side === 'mid') d = add(mul(fw, Math.cos(p) * Math.cos(y)), add(mul(up, Math.sin(p)), [0, 0, Math.cos(p) * Math.sin(y)]));
        if (L.dir) d = [L.dir[0], L.dir[1], L.dir[2] * (sd || 1)]; d = norm(d);
        const bs = [], pTn = part(), axC = norm(cross(d, vlen(cross(d, [0, 1, 0])) > .2 ? [0, 1, 0] : [1, 0, 0])), Rc = m3axis(axC, (L.curl || 0) * DEG / n);
        for (let i = 0; i < n; i++) { const nx = madd(c, d, L.len / n), b = bone('tent' + idx + '_' + i, i ? bs[i - 1] : ab, c, nx, 'tentacle'); bs.push(b); cap(b, c, nx, lerp(L.r0, L.r1, i / n), lerp(L.r0, L.r1, (i + 1) / n), { part: pTn, reg: L.mat === 1 ? 9 : 8, s: sS, tA: i / n, tB: (i + 1) / n, fur: L.fur ?? 0, mat: L.mat || 0, k: L.k ?? 1 }); c = nx; d = m3v(Rc, d); }
        limbs.push({ kind: 'tentacle', side, spec: L, attach: ab, bones: bs, ax: axC });
      } else if (L.kind === 'fin') {
        const base = add(add(sp, mul(up, (L.up ?? -.35) * rH)), mul(zs, rW * .85)), d = norm([-(L.sweep ?? .6), L.rise ?? -.25, sd * .75]), tipF = madd(base, d, L.len);
        const b = bone('fin' + idx, ab, base, tipF, 'fin'), th = (L.th ?? .014) * finTh;
        if (L.paddle) { // a whale's flipper: a broad, thick, round-ended paddle, not a blade
          const nrm = norm(cross(d, [1, 0, 0])), w = L.chord * .5; cap(b, madd(base, d, w * .25), madd(base, d, L.len - w * .8), w, w * .8, { part: part(), reg: 7, s: sS, mat: finMat, fur: 0, asp: L.paddle, u: nrm }); }
        else { cap(b, base, tipF, .03 * finTh, th, { part: part(), reg: 7, s: sS, mat: finMat, fur: 0, asp: .5, u: [0, 1, 0] });
        tri([ab, b, ab], madd(base, [1, 0, 0], L.chord * .5), tipF, madd(base, [1, 0, 0], -L.chord * .5), .026 * finTh, th, th * 1.2, { part: part(), reg: 7, s: sS, mat: finMat }); }
        limbs.push({ kind: 'fin', side, spec: L, attach: ab, bones: [b] });
      }
    }
  }
  if (bones.length > 255) throw new Error('Too many bones (' + bones.length + '); reduce legs or segments.');
  const P = new Float32Array(pr), nP = meta.length;
  CH.blendAxes(P, meta, nP, i => meta[i].u);
  const rig = { body, scale: body.scale || 1, K0: body.flesh ?? .3, bones, spine, stations, limbs, P, nP, meta, eyes, spots, mouths, headInfo, faces, teeth, pitch, total, hipH: stn.length ? Math.max(...limbs.filter(l => l.kind === 'leg').map(l => l.hipY)) : Math.max(.2, rT(.5) * aT(.5) * 2), nParts: nPart };
  rig.legged = stn.length > 0; rig.length = total;
  // Seat the eyes. An eye whose centre was given inside the head could never be seen, however it was drawn (the tiger's and the
  // wolf's were). Walk each one out along its gaze until it lies just under the skin.
  { const ids = Array.from({ length: nP }, (_, i) => i), f = p => CH.fieldAt(P, ids, nP, p[0], p[1], p[2], rig.K0)[0];
    const grad = q => { const r = CH.fieldAt(P, ids, nP, q[0], q[1], q[2], rig.K0); return norm([r[1], r[2], r[3]]); };
    for (const e of eyes) if (e.up) { e.want = e.dir.slice();
      const walk = dir => { let p = e.c.slice(), d = f(p), n = 0; while (d < -e.r * .25 && n++ < 80) { p = madd(p, dir(p), Math.max(e.r * .15, -d * .6)); d = f(p); } return p; };
      let p = walk(() => e.dir);
      if (f(p) > -e.r * .2) { let n = 0, d = f(p); while (d > -e.r * .25 && n++ < 80) { const gq = grad(p); p = madd(p, gq, -Math.max(e.r * .1, (d + e.r * .25) * .7)); d = f(p); } }   // given outside the head: bring it in to the skin
      // If the gaze leaves the head a long way off (eyes on top of a flat skull: frog, crocodile, scorpion), take the nearest skin
      // instead and turn the eye to look out of it.
      if (vlen(sub(p, e.c)) > e.r * 4) { p = walk(grad); const n = grad(p); if (dot(n, e.dir) < .65) e.dir = norm(madd(e.dir, n, .9)); }
      e.c = p; }
    // A lidded eye sits in a socket pressed into the skull: shallow for grazers, deep for hunters and deepest under a hawk's brow.
    // Grazers carry theirs on a bony ring that stands out from the side of the head (rim). And the opening between the lids always
    // lies in the skin: an eye cannot face 55 degrees forward out of a wall that faces sideways. The skull has to turn that way too,
    // so where it does not, the head is built up behind the eye and cut away in front of it, as a cheekbone and the root of the muzzle do.
    const dm = rig.dimples = [], lids = eyes.filter(e => e.up && /^lid/.test(e.kind)), per = lids.length <= 2 ? 4 : lids.length <= 4 ? 2 : 1;
    for (const e of lids) { const s = madd(e.c, e.dir, e.r * .25), n0 = grad(s), ang = Math.acos(clamp(dot(n0, e.dir), -1, 1));
      if (per >= 4 && e.kind === 'lidded' && e.set >= 0 && ang > .2) { const t = norm(madd(e.dir, n0, -dot(n0, e.dir))), sg = e.r * 2.1, a = sg * .7, D = Math.min(Math.tan(Math.min(ang - .1, .6)) * sg / 1.72, e.r * .85);
        dm.push([s[0] + t[0] * a, s[1] + t[1] * a, s[2] + t[2] * a, 1 / (sg * sg), D, e.bone], [s[0] - t[0] * a, s[1] - t[1] * a, s[2] - t[2] * a, 1 / (sg * sg), -D, e.bone]); }
      if (per >= 2 && e.rim > 0) { const sg = e.r * 2.3; dm.push([s[0], s[1], s[2], 1 / (sg * sg), -e.r * e.rim, e.bone]); } }
    if (dm.length) { CH.setDimples(dm); for (const e of lids) { let p = e.c, d = f(p), k = 0; while (Math.abs(d + e.r * .25) > e.r * .02 && k++ < 30) { p = madd(p, grad(p), -(d + e.r * .25)); d = f(p); } e.c = p; } }   // the skull moved: reseat
    for (const e of lids) { const n = grad(madd(e.c, e.dir, e.r * .25)), c = dot(n, e.dir), lim = Math.cos(.3);   // the opening may lean at most 17 degrees out of the skin it lies in
      if (c < lim) { const t = norm(madd(e.dir, n, -c)), a = .3; e.dir = norm(add(mul(n, Math.cos(a)), mul(t, Math.sin(a)))); } }
    for (const e of lids) if (e.kind === 'lidded' && e.set > 0) { const s = madd(e.c, e.dir, e.r * .25), sg = e.r * 1.5; e.dip = e.r * (e.set * 1.6 + .12); dm.push([s[0], s[1], s[2], 1 / (sg * sg), e.dip, e.bone]); }
    CH.setDimples(null); if (dm.length > 8) dm.length = 8;
    // Whiskers. Far too thin for the mesh, so each is a strand of its own riding on the head: one from every painted spot on the
    // whisker pads (the same grid the paint uses), the rear ones longest, and a few over each eye. Each root is found on the skin by
    // walking in from outside.
    for (const F of faces) { if (!F.barbels) continue; const L = F.L, H = F.hairs = F.hairs || [];   // barbels: a few thick, fleshy feelers at the mouth, rooted on the skin the same way
      const root = (p, dir) => { let q = p.slice(), n = 0, d = f(q); while (d > 0 && n++ < 80) { q = madd(q, dir, Math.max(d * .8, L * .004)); d = f(q); } return q; };
      for (const [bx, by, bz, bl, br, onJaw] of F.barbels) for (const sd of [-1, 1]) { const p0 = add(add(madd(F.O, F.X, bx * L), mul(F.Y, by * L)), mul(F.Z, sd * (bz + .12) * L));
        H.push({ bone: onJaw ? F.hb : (F.lb ?? F.hb), lip: onJaw ? 0 : (F.lb != null ? 1 : 0), p: root(p0, mul(F.Z, -sd)), d: norm(add(add(mul(F.Y, -.7), mul(F.Z, sd * .4)), mul(F.X, -.5))), len: bl * L, bend: norm(add(mul(F.X, -.8), mul(F.Y, -.3))), curl: .4, r: br * L, ph: .3 + .3 * onJaw, thick: 1, hI: F.hI }); } }
    for (const F of faces) { const W = F.whisk, pc = F.padF; if (!W || !pc) continue; const L = F.L, at = (fx, fy, fz) => add(add(madd(F.O, F.X, fx * L), mul(F.Y, fy * L)), mul(F.Z, fz * L));
      const root = (p, dir) => { let q = p.slice(), n = 0, d = f(q); while (d > 0 && n++ < 80) { q = madd(q, dir, Math.max(d * .8, L * .004)); d = f(q); } return q; }, rnd = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      const H = F.hairs = F.hairs || [], droop = norm(add(mul(F.X, -.45), mul(F.Y, -.9)));
      for (const sd of [-1, 1]) {
        for (let row = -1; row <= 1; row++) { const odd = Math.abs(row) % 2, fy = pc[1] + row / 30;
          for (let k = Math.ceil((pc[0] - pc[3] * .72) * 28 - .5 + .5 * odd); k < 99; k++) { const fx = (k + .5 - .5 * odd) / 28; if (fx > pc[0] + pc[3] * .52) break;
            const p = root(at(fx, fy, sd * (pc[2] + pc[3] * 1.8)), mul(F.Z, -sd)), back = clamp((pc[0] + pc[3] * .52 - fx) / (pc[3] * 1.24), 0, 1), j = rnd(H.length * 3.1 + 1);
            H.push({ bone: F.lb, lip: 1, p, d: norm(add(add(mul(F.Z, sd), mul(F.X, .3 - .7 * back + (j - .5) * .15)), mul(F.Y, row * .2 - .08 + (rnd(H.length * 7.7) - .5) * .12))), len: L * (W.len ?? .42) * (.4 + .6 * back) * (1 - .1 * Math.abs(row)) * (.9 + .2 * j), bend: droop, curl: .2 + .1 * j, r: L * (W.r ?? .0026), ph: j, hI: F.hI }); } }
        const e0 = eyes.find(e => e.bone === F.hb && e.c[2] * sd * F.Z[2] > 0) || eyes.find(e => e.bone === F.hb);
        if (e0 && (W.brow ?? 3)) { const de = sub(e0.c, F.O), ex = dot(de, F.X) / L, ey = dot(de, F.Y) / L, ez = Math.abs(dot(de, F.Z)) / L;
          for (let i = 0; i < (W.brow ?? 3); i++) { const j = rnd(i * 5.3 + 2 + sd), p = root(at(ex - .035 + i * .022, ey + .5, sd * (ez - .01 + i * .012)), mul(F.Y, -1));
            H.push({ bone: F.hb, p, d: norm(add(add(mul(F.Y, .7), mul(F.Z, sd * (.8 + .2 * i))), mul(F.X, -.1 - .25 * i))), len: L * (W.len ?? .42) * (.2 + .08 * j), bend: norm(add(mul(F.X, -.6), mul(F.Z, sd * .6))), curl: .3, r: L * (W.r ?? .0026) * .8, ph: j, hI: F.hI }); } } } }
    }
  return rig;
};

// pick the voxel size from a node / vertex budget, then thicken anything a voxel could swallow
CH.fit = function (rig, nodeBudget, vertBudget) {
  const P = rig.P, K0 = rig.K0; let vol = 0, area = 0, rmin = 1e9;
  for (let i = 0; i < rig.nP; i++) {
    if (rig.meta[i].fine) continue;   // small shapes bedded in larger flesh add detail, not surface to budget for
    const o = i * PS, [lo, hi] = primBounds(P, o, K0, 0, 3.2); vol += (hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]);
    if (P[o + 15] > .5) { const ab = [P[o + 4] - P[o], P[o + 5] - P[o + 1], P[o + 6] - P[o + 2]], ac = [P[o + 8] - P[o], P[o + 9] - P[o + 1], P[o + 10] - P[o + 2]]; area += vlen(cross(ab, ac)); }
    else { const l = Math.hypot(P[o + 4] - P[o], P[o + 5] - P[o + 1], P[o + 6] - P[o + 2]), r = (P[o + 3] + P[o + 7]) / 2, a = (P[o + 11] + P[o + 12]) / 2; area += Math.PI * r * (1 + a) * (l + r); if (!rig.meta[i].thin && !rig.meta[i].fine && rig.meta[i].mat !== 2) rmin = Math.min(rmin, Math.max(P[o + 3], P[o + 7]) * Math.min(1, a)); }
  }
  const h0 = Math.max(Math.cbrt(vol / nodeBudget), Math.sqrt(area * .62 / vertBudget));
  let h = clamp(rmin / .95, h0 * .84, h0);
  rig.h = h; CH.thicken(rig, h); return h;
};
CH.thicken = function (rig, h) {
  const P = rig.P, tmin = h * .68;
  for (let i = 0; i < rig.nP; i++) {
    const o = i * PS;
    if (P[o + 15] > .5) { for (const q of [3, 7, 11]) if (P[o + q] < tmin * 1.2) P[o + q] = tmin * 1.2; }
    else for (const q of [3, 7]) { const a = Math.min(1, q === 3 ? P[o + 11] : P[o + 12]); if (P[o + q] * a < tmin) { if (a < 1) { const na = Math.min(1, tmin / P[o + q]); if (q === 3) P[o + 11] = Math.max(P[o + 11], na); else P[o + 12] = Math.max(P[o + 12], na); } if (P[o + q] < tmin) P[o + q] = tmin; } }
  }
  rig.h = h; return h;
};

// turn each capsule's section axis from the mean with its predecessor to the mean with its successor
CH.blendAxes = function (P, meta, nP, U) {
  for (let i = 0; i < nP; i++) {
    const o = i * PS; if (P[o + 15] > .5) continue; const m = meta[i], u = U(i);
    for (const [nb, q] of [[m.prev, 8], [m.next, 16]]) { let x = u[0], y = u[1], z = u[2]; if (nb >= 0) { const v = U(nb); x += v[0]; y += v[1]; z += v[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; } P[o + q] = x; P[o + q + 1] = y; P[o + q + 2] = z; }
  }
};
