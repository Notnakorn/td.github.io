// ───────────────────────── motion: one phase drives everything ─────────────────────────
// Fr = Froude range the gait is used at; bob > 0 vaults over the leg (walk), < 0 compresses (run).
const GAITS = CH.GAITS = {
  walk: { beta: .65, lr: .5, lag: .25, Fr: [.05, .4], bob: 1, bobA: .03, stepH: .12, flex: .65, label: 'lateral-sequence walk' },
  amble: { beta: .55, lr: .5, lag: .22, Fr: [.25, 1.1], bob: -1, bobA: .012, stepH: .12, label: 'amble' },
  pace: { beta: .58, lr: .5, lag: .06, Fr: [.1, .7], bob: 1, bobA: .025, swayA: 2.4, stepH: .12, label: 'pace' },
  trot: { beta: .42, lr: .5, lag: .5, Fr: [.5, 2.6], bob: -1, bobA: .05, stepH: .2, label: 'trot' },
  gallop: { beta: .27, lr: .1, lag: .42, Fr: [2.2, 9], bob: -1, bobA: .06, flex: 1, stepH: .26, label: 'transverse gallop' },
  bound: { beta: .3, lr: 0, lag: .5, Fr: [1.5, 6], bob: -1, bobA: .09, flex: 1.3, stepH: .26, label: 'bound' },
  pronk: { beta: .28, lr: 0, lag: 0, Fr: [1, 4], bob: -1, bobA: .24, stepH: .3, label: 'pronk' },
  crawl: { beta: .62, lr: .5, lag: .5, Fr: [.02, .5], bob: 1, bobA: .012, stepH: .16, label: 'sprawling trot' },
  run: { beta: .36, lr: .5, lag: 0, Fr: [.9, 5], bob: -1, bobA: .06, stepH: .3, lean: .16, label: 'run' },
  hop: { beta: .3, lr: 0, lag: 0, Fr: [1.2, 5], bob: -1, bobA: .17, stepH: .3, lean: .1, label: 'bipedal hop' },
  tripod: { beta: .56, lr: .5, lag: .5, Fr: [.04, 1.6], bob: 1, bobA: .006, stepH: .22, label: 'alternating sets' },
  wave: { beta: .68, lr: .5, lag: .14, Fr: [.02, .7], bob: 1, bobA: .004, stepH: .2, label: 'metachronal wave' },
  sidle: { beta: .6, lr: .25, lag: .5, Fr: [.04, .9], bob: 1, bobA: .006, stepH: .2, dir: [0, 0, 1], yawA: 0, label: 'sideways walk' },
  ring: { beta: .72, lr: 0, lag: 0, radial: 1, Fr: [.02, .45], bob: 1, bobA: .02, stepH: .2, label: 'rotary wave' },
};
function legState(ph, beta) {
  if (ph < beta) { const u = ph / beta; return { stance: true, u, fx: .5 - u, lift: 0 }; }
  const u = (ph - beta) / (1 - beta), m = Math.max(-(1 - beta) / beta, -.9), u2 = u * u, u3 = u2 * u;
  const fx = (2 * u3 - 3 * u2 + 1) * -.5 + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * .5 + (u3 - u2) * m;
  return { stance: false, u, fx, lift: Math.pow(Math.sin(Math.PI * u), .9) * (1 + .35 * Math.cos(Math.PI * u)) };
}
CH.legState = legState;
CH.gaitsFor = function (rig) {
  const legs = rig.limbs.filter(l => l.kind === 'leg'), n = rig.stations.length, out = [];
  if (rig.body.radial) out.push('ring');
  else if (n === 1) out.push('walk', 'run', 'hop');
  else if (n === 2) out.push('walk', 'amble', 'pace', 'trot', 'gallop', 'bound', 'pronk', 'crawl');
  else if (n > 2) out.push('tripod', 'wave', 'sidle');
  if (!legs.length || rig.body.habitat) out.push('swim');
  if (!legs.length && rig.body.habitat !== 'water') out.unshift('slither');
  if (rig.body.jet) out.unshift('jet');
  if (rig.limbs.some(l => l.kind === 'wing')) out.push('fly');
  out.push('idle', 'contort'); return out;
};

CH.makeMotion = function (rig, mo) {
  mo = Object.assign({ gait: 'auto', pace: .35, bounce: 1, sway: 1, twist: 1, flex: 1, stab: .85, nod: 1, tail: 1, arms: 1, lift: 1, cadence: 1, wave: 1, headBob: 0, alive: 1 }, mo);
  const { bones, limbs, stations, spine, body } = rig, nb = bones.length;
  const D = rig.D = bones.map(() => m3id()), Hd = rig.Hd = bones.map(b => b.head.slice()), E = bones.map(() => [0, 0, 0]);
  const legs = limbs.filter(l => l.kind === 'leg'), wings = limbs.filter(l => l.kind === 'wing');
  const g = 9.81 / rig.scale, h = rig.hipH, Lm = rig.length * rig.scale, valid = CH.gaitsFor(rig);
  let name = mo.gait || 'auto';
  if (name === 'auto' || !valid.includes(name)) name = valid.includes(body.gait) ? body.gait : valid[0];
  const M = { name, mode: GAITS[name] ? 'gait' : name, dir: [1, 0, 0], v: 0, L: 0, T: 1, beta: .6, stepH: 0, mo, valid };
  const G = M.G = GAITS[name] || GAITS.walk; M.beta = G.beta;
  const sprawl = legs.length && legs[0].spec.sprawl > .3, single = stations.length === 1, hasArms = limbs.some(l => l.kind === 'arm');
  // phase offsets: rear station first, each station lags the one behind it
  legs.forEach((l, i) => {
    if (G.radial || body.radial) l.off = frac(i / legs.length * (body.radialTurns || 1));
    else { let lr = l.side > 0 ? G.lr : 0; if (G === GAITS.gallop && body.rotary && l.station % 2) lr = l.side > 0 ? 0 : G.lr; l.off = frac(l.station * G.lag + lr + (l.spec.phase || 0)); }
  });
  // The shoulder blade. A foreleg does not hinge on the ribcage: it hangs from a blade that pivots high on the chest and swings
  // with the limb, so the shoulder joint itself travels. Without it a foreleg must fold deeply to cover a stride and the animal creeps.
  for (const l of legs) { l.sc = null; if (l.spec.pole === 'back' && !(l.spec.sprawl > .3) && l.spec.stance !== 'column' && stations.length === 2) { const L = l.lens[0] * .95, phi0 = 30 * DEG, P = [l.hip[0] - Math.sin(phi0) * L, l.hip[1] + Math.cos(phi0) * L]; l.sc = { L, phi0, k: .55, psi0: Math.atan2(l.home[0] - P[0], P[1] - l.home[1]) }; } }
  const scap = (l, hip, ball) => { const c = l.sc; if (!c) return hip; const P = [hip[0] - Math.sin(c.phi0) * c.L, hip[1] + Math.cos(c.phi0) * c.L], phi = c.phi0 + c.k * (Math.atan2(ball[0] - P[0], P[1] - ball[1]) - c.psi0); return [P[0] + Math.sin(phi) * c.L, P[1] - Math.cos(phi) * c.L, hip[2]]; };
  if (M.mode === 'gait') {
    const Fr = M.Fr = lerp(G.Fr[0], G.Fr[1], mo.pace), hm = h * rig.scale;
    const vm = Math.sqrt(Fr * 9.81 * hm), lam = 2.3 * Math.pow(Fr, .3) * hm;
    M.v = vm / rig.scale; M.T = lam / vm / mo.cadence; M.dir = G.dir || [1, 0, 0]; M.L = M.v * G.beta * M.T;
    let lo = 0, hi = h * 4; // longest stance travel every leg can reach without over-extending
    const dr = h * (G.bob < 0 ? .11 : .045), okL = Ls => legs.every(l => [[.5, 0], [-.5, 1], [0, .5]].every(([fx, u]) => { const b = [l.home[0] + M.dir[0] * Ls * fx, l.home[1], l.home[2] + M.dir[2] * Ls * fx]; return legGeom(l, scap(l, [l.hip[0], l.hip[1] - dr, l.hip[2]], b), b, { stance: true, u }, 'gait').over === 0; }));
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (okL(mid)) lo = mid; else hi = mid; }
    const Lmax = lo * .96;
    M.Lmax = Lmax; if (M.L > Lmax) { M.T *= Lmax / M.L; M.L = Lmax; M.cadenceRaised = true; }
    M.stepH = h * G.stepH * mo.lift; M.lam = M.v * M.T; M.hip = hm;
    // ── proportions taken from measured animals rather than one sine for everybody
    const frontSt = (legs.filter(l => l.station === stations.length - 1)[0] || legs[0] || { spec: {} }).spec.stance, walkish = G.bob > 0 && !sprawl && frontSt !== 'column', quad = !sprawl && stations.length === 2 && frontSt !== 'column';   // pillar-legged walkers keep their own, quieter walk
    M.walkish = walkish; M.quad = quad; M.frontSt = frontSt;
    // hoof clearance at a walk is about 4% of withers height (Jobst, Zsoldos & Licka), a third of the old step
    if (walkish) M.stepH *= ({ ungu: .42, column: .4, digi: .55, planti: .6 })[frontSt] || 1;
    // a walking horse's croup travels 2.4 times as far as its withers; at a trot they travel alike (Rhodin et al. 2022)
    M.bobK = quad && walkish ? [2.75, 1.15] : quad && name === 'trot' ? [1.4, 1.45] : single && walkish && frontSt === 'planti' ? [3, 3] : [1, 1];
    // the forelimb hangs in a muscular sling: the shoulder rides up over the planted leg, most visibly in cats and dogs
    M.shK = quad ? (({ digi: .014, ungu: .006, column: .004, planti: .008 })[frontSt] || 0) * (walkish ? 1 : .6) : 0;
    M.bobA = h * G.bobA * G.bob * mo.bounce; M.swayA = h * .022 * (G.swayA || 1) * mo.sway * (sprawl ? .4 : 1);
    M.yawA = (sprawl ? .4 : .085) * (G.yawA ?? 1) * mo.twist * Math.min(1.2, M.L / (h * (sprawl ? 1.6 : .9))) * (stations.length > 2 ? Math.min(1, 3.5 / stations.length) : 1); M.rollA = .045 * mo.sway * (M.walkish ? (single ? (M.frontSt === 'planti' ? 2.4 : 1.5) : 2) : 1); M.nodK = mo.nod * (sprawl ? .02 : .06);
  } else if (M.mode === 'swim') { M.f = 1.1 * Math.pow(Lm, -.55) * (.55 + .9 * mo.pace) * mo.cadence; M.T = 1 / M.f; }
  else if (M.mode === 'slither') { M.f = Math.pow(Lm, -.5) * (.45 + .9 * mo.pace) * mo.cadence; M.T = 1 / M.f; M.waves = body.waves || 1.7; M.lamX = rig.length / M.waves * .86; M.v = M.lamX * M.f; M.A = rig.length * .055 * mo.wave; }
  else if (M.mode === 'fly') { const mass = rig.massKg || 1; M.f = clamp(3.87 * Math.pow(mass, -.33), .12, 80) * (.85 + .4 * mo.pace) * mo.cadence; M.T = 1 / M.f; M.amp = (body.flapAmp || 38) * DEG * (.8 + .4 * mo.pace); M.alt = rig.hipH * .9 + (wings[0] ? wings[0].spec.segs.reduce((a, b) => a + b, 0) * .55 : 0); }
  else if (M.mode === 'jet') { M.f = .7 * Math.pow(Lm, -.5) * (.6 + .8 * mo.pace) * mo.cadence; M.T = 1 / M.f; M.v = rig.length * .5 * M.f; }
  else { M.T = M.mode === 'contort' ? 3.2 : 4; }
  const tailLag = (body.tailLag ?? .22) * mo.tail, whip = body.tailWhip ?? 1.2;
  const rest = i => bones[i].head;
  const attach = i => { const p = bones[i].parent, r = sub(rest(i), rest(p)), d = D[p]; Hd[i] = [Hd[p][0] + d[0] * r[0] + d[3] * r[1] + d[6] * r[2], Hd[p][1] + d[1] * r[0] + d[4] * r[1] + d[7] * r[2], Hd[p][2] + d[2] * r[0] + d[5] * r[1] + d[8] * r[2]]; };
  const setE = (i, e) => { E[i] = e; D[i] = m3euler(e[0], e[1], e[2]); };
  const TB = spine.torso, UB = spine.upper, nCh = TB.length + UB.length;
  // generic axial FK from the pelvis: every bone gets an absolute delta rotation
  function fk(rootOff, fT, fU, fN, fH, fTl) {
    const r = TB[0]; Hd[r] = add(rest(r), rootOff); if (M.rootAdd) Hd[r] = add(Hd[r], M.rootAdd);
    TB.forEach((b, j) => { if (j) attach(b); setE(b, fT(j, bones[b].u, (j + .5) / nCh, bones[b])); });
    UB.forEach((b, j) => { attach(b); setE(b, fU(j, bones[b].u, E[TB[TB.length - 1]])); });
    const top = UB.length ? UB[UB.length - 1] : TB[TB.length - 1];
    spine.necks.forEach((nk, hI) => { nk.bones.forEach(b => { attach(b); setE(b, fN(bones[b].u, hI, E[top])); }); attach(nk.head); setE(nk.head, fH(hI, E[top])); });
    spine.tail.forEach((b, i) => { attach(b); setE(b, fTl(i, bones[b].u, E[r])); });
  }
  // ── the face: where the animal is looking, and when it blinks. A pure function of time, so every frame can be replayed.
  // Attention comes in fixations: the eyes jump to a new target, the head follows a moment later, and as it arrives the eyes
  // settle back to the middle of their sockets. Blinks come every few seconds and ride along with most large glances.
  const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // The mouth, 0 closed to 1 at full gape: shut most of the time, a wide yawn every so often, a pant when the animal is working hard,
  // and whatever the user asks for: a held opening (M.jawSet) or a roar thrown now (M.roarAt).
  const gapeEnv = (x, up, hold, down) => x < 0 || x > up + hold + down ? 0 : x < up ? sstep(0, up, x) : x < up + hold ? 1 : 1 - sstep(up + hold, up + hold + down, x);
  M.mouth = function (t, hI) {
    if (M.jawSet != null) return clamp(M.jawSet, 0, 1);
    let j = 0; if (M.roarAt != null) { const x = t - M.roarAt, e = gapeEnv(x, .28, 1.5, .7); j = e * (.93 + .07 * Math.sin(x * 31)); }
    if (!mo.alive) return j;
    const Y = 11, k = Math.floor(t / Y + (hI || 0) * .37), x = t + (hI || 0) * .37 * Y - k * Y - 2.5 - hsh(k + 4.2) * (Y - 6.5);
    j = Math.max(j, gapeEnv(x, 1.1, .9, 1) * .86);
    if (M.v && rig.hipH && M.v / Math.sqrt(9.81 / (rig.scale || 1) * rig.hipH) > .9) j = Math.max(j, .13 + .05 * Math.sin(t * 9));   // running hard: panting
    return j;
  };
  M.face = function (t, hI) {
    if (!mo.alive) return { yaw: 0, pitch: 0, blink: 0, head: [0, 0], jaw: M.mouth(t, hI) };
    t += (hI || 0) * 1.7; const P = 2.3, n = Math.floor(t / P), u = t - n * P, tg = k => hsh(k) < .3 ? 0 : hsh(k + .5) * 2 - 1, a = tg(n - 1), b = tg(n), pa = hsh(n * 3.1 - 3.1) - .5, pb = hsh(n * 3.1) - .5;
    const sac = sstep(0, .07, u), fol = sstep(.12, .8, u), bl = x => x < 0 || x > .32 ? 0 : x < .07 ? sstep(0, .07, x) : x < .11 ? 1 : 1 - sstep(.11, .32, x);
    const Q = 3.7, m = Math.floor(t / Q); let blink = bl(t - m * Q - hsh(m + 9.3) * (Q - .6)); if (Math.abs(b - a) > .6) blink = Math.max(blink, bl(u + .03));
    const out = { yaw: (lerp(a, b, sac) - lerp(a, b, fol)) * .13, pitch: (lerp(pa, pb, sac) - lerp(pa, pb, fol)) * .08, blink, head: [lerp(a, b, fol) * .2, lerp(pa, pb, fol) * .08], jaw: M.mouth(t - (hI || 0) * 1.7, hI) };
    if (turrets) { // Turret eyes move one at a time, each scanning its own side in quick jumps through a huge arc while the head stays
      // still. Every so often both swing forward and lock on to the same point, as a chameleon does before it shoots its tongue.
      const C = 11, cu = (t % C) / C, conv = sstep(.6, .64, cu) * (1 - sstep(.84, .88, cu)); out.head = [out.head[0] * .25, out.head[1] * .25];
      out.each = rig.eyes.map((e, i) => { if (e.kind !== 'turret') return null; const s = e.dir[2] < 0 ? -1 : 1, Pe = 1.3 + 1.1 * hsh(i * 7.7 + 1), x = t / Pe + i * .37, k = Math.floor(x), q = sstep(0, .09 / Pe, x - k), tgt = m => [hsh(m * 1.3 + i * 11.1) * 2 - 1, hsh(m * 2.9 + i * 5.3) * 2 - 1], A = tgt(k - 1), B = tgt(k);
        return { yaw: s * lerp(lerp(A[0], B[0], q) * 1.05, 1.2, conv), pitch: lerp(lerp(A[1], B[1], q) * .55, .04, conv) }; }); }
    return out;
  };
  const turrets = rig.eyes.some(e => e.kind === 'turret');
  const look = (t, hI) => { if (!mo.alive) return [0, 0]; const f = M.face(t, hI).head; return [.05 * Math.sin(t * .63 + hI * 2.1) + .025 * Math.sin(t * 1.7 + hI) + f[0], .03 * Math.sin(t * .9 + hI * 1.3) + f[1]]; };
  const stSig = (st, ph) => {
    let bob = 0, sway = 0, yaw = 0, roll = 0, fx = 0; const n = st.legs.length;
    for (const li of st.legs) { const l = limbs[li], s = legState(frac(ph + l.off), M.beta), pl = s.stance ? Math.sin(Math.PI * s.u) ** 2 : 0; bob += pl; sway += l.side * pl; yaw += l.side * s.fx * 2; roll += l.side * (s.stance ? 0 : Math.sin(Math.PI * s.u)); fx += s.fx; }
    const i = stations.indexOf(st), bk = M.bobK ? (i === 0 ? M.bobK[0] : i === stations.length - 1 ? M.bobK[1] : (M.bobK[0] + M.bobK[1]) / 2) : 1;
    return { bob: (bob / n - M.beta / 2) * 2 * bk, sway: sway / n * 2, yaw: yaw / n, roll: roll / n, fx: fx / n };
  };
  const neckF = (stab, nodF, hbF, post) => (u, hI, e, t) => { const f = 1 - stab * sstep(0, 1, u * 1.15), lk = look(t, hI); return [e[0] * f + lk[0] * u, e[1] * f + nodF * u + (u < .5 ? hbF : -hbF) + post * (1 - u * .3) + lk[1] * u, e[2] * f]; };

  function spineGait(ph, t) {
    const sig = stations.map(s => stSig(s, ph)), nS = stations.length;
    const S = (x, k) => { if (nS === 1) return sig[0][k]; let i = 0; while (i < nS - 2 && x > stations[i + 1].x) i++; const a = stations[i], b = stations[i + 1]; return lerp(sig[i][k], sig[i + 1][k], clamp((x - a.x) / Math.max(1e-4, b.x - a.x), 0, 1)); };
    const x0 = rest(TB[0])[0], cRot = hasArms ? 1.7 : .7, lean = (G.lean || 0) * mo.pace;
    const flexS = nS >= 2 && !(G.bob > 0 && !M.walkish) ? (sig[0].fx - sig[nS - 1].fx) * (G.flex || 0) * mo.flex * .24 : 0;
    const fbob = sig[nS - 1].bob, nod = -fbob * (M.nodK ?? .06), L4 = M.L;
    const hbPh = frac(ph * 2 + .15), hb = mo.headBob ? mo.headBob * clamp(L4 / (4 * Math.max(.05, body.neck ? body.neck.len : .1)), 0, .5) * (hbPh < .72 ? 1 - 2 * hbPh / .72 : -1 + 2 * sstep(.72, 1, hbPh)) : 0;
    const nF = neckF(mo.stab, nod, hb, 0);
    fk([0, M.bobA * S(x0, 'bob') - (M.drop || 0), M.swayA * S(x0, 'sway')],
      (j, u, c, b) => {
        const xa = b.head[0], xb = b.tail[0], dx = xb - xa, multi = nS > 1 && Math.abs(dx) > 1e-3, xm = (xa + xb) / 2;
        return [M.yawA * S(xm, 'yaw') * (single ? 1 - cRot * c : 1) - (multi ? M.swayA * (S(xb, 'sway') - S(xa, 'sway')) / dx : 0),
        (multi ? M.bobA * (S(xb, 'bob') - S(xa, 'bob')) / dx : 0) + flexS * (1 - 2 * u) - lean, M.rollA * S(xm, 'roll') * (single ? 1 - 1.6 * c : 1)];
      },
      (j, u, e) => [e[0] * .45, e[1] * .3 - lean * .5, e[2] * .3],
      (u, hI, e) => nF(u, hI, e, t), (hI, e) => { const lk = look(t, hI); return [e[0] * (1 - mo.stab) + lk[0], e[1] * (1 - mo.stab) + lk[1] + nod * (1 - mo.stab), e[2] * (1 - mo.stab)]; },
      (i, u, e) => { const s = stSig(stations[0], ph - tailLag * u); return [M.yawA * s.yaw * (1 + whip * u) + (mo.alive ? .1 * u * Math.sin(t * 1.3) : 0), e[1] * (1 - u) - mo.tail * M.bobA / h * s.bob * u * 2.2, 0]; });
  }
  function spineStill(ph, t, kind) {
    const tw = kind === 'contort', s1 = Math.sin(TAU * ph), c1 = Math.cos(TAU * ph), br = mo.alive ? Math.sin(t * 1.1) : 0;
    const postP = M.mode === 'fly' ? -(rig.pitch * (body.flyLevel ?? .75)) : 0, fb = M.mode === 'fly' ? rig.hipH * .1 * Math.sin(TAU * ph - .4) * (body.flyBob ?? 1) + M.alt : 0;
    fk([0, fb + (tw ? 0 : br * .004 * h), tw ? 0 : .006 * h * Math.sin(t * .5) * mo.alive],
      (j, u, c) => tw ? [.42 * Math.sin(TAU * (ph + c * .8)), .18 * Math.sin(TAU * (ph * 2 + c)), 2.1 * c * s1] : [0, postP + (M.mode === 'fly' ? .05 * c1 : 0), 0],
      (j, u, e) => tw ? [e[0] + .5 * c1, e[1] * .5, e[2] + .6 * s1] : [0, e[1] * .3, 0],
      (u, hI, e) => { const lk = look(t, hI); return tw ? [e[0] + 1.25 * u * c1, e[1] * (1 - u) + .25 * u * s1, e[2] * (1 - u) + 1.5 * u * c1] : [lk[0] * u, e[1] * (1 - u) + lk[1] * u + (M.mode === 'fly' ? -(body.neckFly ?? .0) * u : 0), 0]; },
      (hI, e) => { const lk = look(t, hI); return tw ? [1.25 * c1, .25 * s1, 1.5 * c1] : [lk[0], lk[1], 0]; },
      (i, u, e) => tw ? [1.2 * u * Math.sin(TAU * (ph * 2 - u)), e[1] * (1 - u) + .7 * u * Math.sin(TAU * (ph - u * .5)), 0] : [(mo.alive ? .22 : 0) * u * Math.sin(t * 1.4 - u * 2) * mo.tail, e[1] * (1 - u) + (M.mode === 'fly' ? .08 * u * Math.sin(TAU * ph + 1) : 0), 0]);
  }
  // axial chain nose → tail, used by swimmers and slitherers
  const chain = [];
  { const nk = spine.necks[0]; let s = 0; const push = (b, fwd) => { const l = bones[b].len; chain.push({ b, fwd, s0: s / rig.total, s1: (s + l) / rig.total, len: l }); s += l; }; push(nk.head, true); nk.bones.slice().reverse().forEach(b => push(b, true)); UB.slice().reverse().forEach(b => push(b, true)); TB.slice().reverse().forEach(b => push(b, true)); spine.tail.forEach(b => push(b, false)); }
  const sw = body.swim || {}, swC0 = sw.c0 ?? .1, swP = sw.p ?? 2, swN = sw.n ?? 1, swVert = sw.plane === 'v'; let swA = sw.amp ?? .34;
  function spineSwim(ph, t) {
    let mw = 0, ma = 0; const th = chain.map(c => { const s = (c.s0 + c.s1) / 2, a = swA * (swC0 + (1 - swC0) * Math.pow(s, swP)) * Math.sin(TAU * (ph - swN * s)), w = c.len * (1.2 - s); mw += w; ma += a * w; return a; });
    ma /= mw;
    const ang = i => { const b = chain.findIndex(c => c.b === i); return th[b] - ma; };
    const e = i => swVert ? [0, ang(i), 0] : [ang(i), 0, .25 * ang(i)];
    fk([0, 0, 0], (j) => e(TB[j]), (j) => e(UB[j]), (u, hI) => { const nk = spine.necks[hI]; return e(nk.bones[Math.min(nk.bones.length - 1, Math.floor(u * nk.bones.length))]); }, hI => e(spine.necks[hI].head), (i) => e(spine.tail[i]));
    // recoil: remove the net sideways drift of the front half so the head leads cleanly
    let off = 0, wsum = 0; const ax = swVert ? 1 : 2;
    for (const c of chain) { if (c.s0 > .55) break; const w = c.len; off += (Hd[c.b][ax] - rest(c.b)[ax]) * w; wsum += w; }
    off /= wsum || 1; for (const c of chain) Hd[c.b][ax] -= off;
    if (mo.alive) { const dy = .02 * rig.length * Math.sin(t * .6); for (const c of chain) Hd[c.b][1] += dy; }
  }
  const sl = body.slither || {}, slFrom = sl.from === 'tail' ? chain.findIndex(c => !c.fwd) : 0;
  function spineSlither(ph, t) {
    const k = TAU / M.lamX, A = M.A, trail = chain.slice(slFrom), tl = trail.reduce((a, c) => a + c.len, 0);
    const z = (x, sg) => A * (sstep(0, .14, sg) * .45 + .55) * Math.sin(k * x + TAU * ph);
    let lead;
    if (slFrom > 0) { // upright front (naga): pose it rigidly, damped, then trail the tail behind the pelvis
      const r = TB[0], x0 = rest(r)[0], zz = z(x0, 0) * .5, yw = -Math.atan(A * .5 * k * Math.cos(k * x0 + TAU * ph)) * .5;
      const nF = neckF(.9, 0, 0, 0);
      fk([0, 0, zz], (j, u, c) => [yw * (1 - c * 1.2), .03 * Math.sin(TAU * ph * 2), 0], (j, u, e) => [e[0] * .2, e[1], 0], (u, hI, e) => nF(u, hI, e, t), (hI) => { const lk = look(t, hI); return [lk[0], lk[1], 0]; }, () => [0, 0, 0]);
      lead = Hd[r].slice();
    } else { const nose = bones[trail[0].b].tail; lead = [nose[0], nose[1], 0]; lead[2] = z(lead[0], 0); }
    let x = lead[0], y = lead[1], zc = slFrom > 0 ? lead[2] : z(x, 0), acc = 0; const off = slFrom > 0 ? lead[2] - z(x, 0) * 0 : 0;
    const zt = (xx, sg) => slFrom > 0 ? lead[2] * (1 - sstep(0, .12, sg)) + z(xx, sg) * sstep(0, .12, sg) : z(xx, sg);
    for (const c of trail) {
      const sg = (acc + c.len) / tl; let dx = c.len;
      for (let it = 0; it < 4; it++) { const dz = zt(x - dx, sg) - zc; dx = Math.sqrt(Math.max(1e-8, c.len * c.len - dz * dz)); }
      const nx = x - dx, nz = zt(nx, sg), yawA = Math.atan2(-(zc - nz), dx);
      D[c.b] = RY(yawA); E[c.b] = [yawA, 0, 0];
      const ry = rest(c.b)[1] - (slFrom > 0 ? 0 : 0);
      Hd[c.b] = c.fwd ? [nx, ry, nz] : [x, ry, zc];
      x = nx; zc = nz; acc += c.len;
    }
  }
  // the foot segment follows the hip→foot strut, so the leg swings like a pendulum instead of telescoping
  function legGeom(l, hip, ball, st, kind) {
    const sp = l.spec, [l1, l2, l3] = l.lens; let radP = l.rad;
    if (sp.sprawl > .3) { const hx = ball[0] - hip[0], hz = ball[2] - hip[2], hl = Math.hypot(hx, hz); if (hl > 1e-3) radP = norm(mix3(l.rad, [hx / hl, 0, hz / hl], .8)); }
    let a = l.a + (kind === 'stand' ? 0 : sp.gam * (Math.atan2(dot(sub(hip, ball), radP), hip[1] - ball[1]) - l.d0));
    if (kind !== 'stand') { const off = sp.off * DEG, fold = sp.fold * DEG * (l.pole[0] < 0 ? 1.7 : 1); a += st.stance ? off * sstep(.6, 1, st.u) : off * (1 - sstep(0, .5, st.u)) + fold * Math.sin(Math.PI * st.u); }
    if (sp.stance === 'planti' && st.stance) a = Math.max(a, 3 * DEG);
    let ankle = [ball[0] - radP[0] * l3 * Math.cos(a), ball[1] + l3 * Math.sin(a), ball[2] - radP[2] * l3 * Math.cos(a)];
    const dv = sub(ankle, hip), d = vlen(dv), maxR = (l1 + l2) * .997; let over = 0;
    if (d > maxR) { const sh = mul(dv, maxR / d - 1); ankle = add(ankle, sh); ball = add(ball, sh); over = d / maxR - 1; }
    return { ankle, ball, radP, over };
  }
  function poseLeg(l, ph, kind) {
    const sp = l.spec, [l1, l2, l3, l4] = l.lens, ab = l.attach;
    let hip = add(Hd[ab], m3v(D[ab], sub(l.hip, rest(ab))));
    let ball, ankle, radP = l.rad, over = 0, st = { stance: true, u: .5, fx: 0, lift: 0 };
    if (kind === 'tuck') {
      const R = l1 + l2, tv = m3v(D[ab], [-R * (sp.tuckX ?? .42), -R * (sp.tuckY ?? .38), l.side * R * .04 + (l.home[2] - l.hip[2]) * .5]);
      ankle = add(hip, tv); ball = [ankle[0] - .32 * l3, ankle[1] - .95 * l3, ankle[2]]; st = { stance: false, u: .5, fx: 0, lift: 1 };
    } else {
      if (kind === 'gait') { st = legState(frac(ph + l.off), M.beta); if (M.shK && l.station === stations.length - 1) hip[1] += M.shK * h * (st.stance ? Math.sin(Math.PI * st.u) ** 2 : -.3 * Math.sin(Math.PI * st.u)); }
      else if (kind === 'march') { const p = frac(ph * 2 + l.off); st = p < .5 ? { stance: true, u: p * 2, fx: 0, lift: 0 } : { stance: false, u: p * 2 - 1, fx: 0, lift: Math.sin(Math.PI * (p * 2 - 1)) }; }
      const sH = kind === 'march' ? h * .5 : M.stepH;
      ball = [l.home[0] + M.dir[0] * M.L * st.fx, l.home[1] + sH * st.lift, l.home[2] + M.dir[2] * M.L * st.fx];
      if (l.sc && (kind === 'gait' || kind === 'march')) hip = scap(l, hip, ball);
      const g2 = legGeom(l, hip, ball, st, kind); ankle = g2.ankle; ball = g2.ball; radP = g2.radP; over = g2.over;
    }
    const knee = solve2(hip, ankle, l1, l2, l.pole), n = norm(cross(sub(ankle, hip), l.pole));
    const fd = norm(sub(ball, ankle)), td = st.stance && kind !== 'tuck' ? radP : norm(mix3(radP, fd, kind === 'tuck' ? 1 : .75 * Math.sin(Math.PI * st.u)));
    const J = [hip, knee, ankle, ball, madd(ball, td, l4)];
    for (let i = 0; i < 4; i++) { const b = l.bones[i]; D[b] = m3mul(frame(sub(J[i + 1], J[i]), n), m3t(bones[b].F)); Hd[b] = J[i]; }
    l.cur = { ball, contact: st.stance && kind !== 'tuck', over, st, hip };
  }
  function poseArm(l, ph, t) {
    const A = D[l.attach], lg = legs.find(q => q.side === l.side) || legs[0]; let sw = 0;
    const act = l.spec.act || 'swing';
    if (act !== 'swing') {
      // Limbs that are held rather than swung: a mantis' forelegs, a scorpion's pincers, a theropod's small arms.
      // They ride the body and act on their own clock. A strike straightens the folded limb forward, grips, and folds back.
      if (!l.th) l.th = l.bones.map(b => { const d = sub(rig.bones[b].tail, rig.bones[b].head); return Math.atan2(d[1], Math.hypot(d[0], d[2]) * (d[0] < 0 ? -1 : 1)); });
      const T = l.spec.every || (act === 'reach' ? 4 : 5), tau = M.mode === 'contort' ? frac(ph) * T : (((t - (act === 'strike' && l.side < 0 ? .03 : 0) + (act === 'reach' && l.side < 0 ? T / 2 : 0)) % T) + T) % T, wrap = x => x - TAU * Math.round(x / TAU);
      let k = 0, grip = 0, aim = [.2, -.08, -.42];
      if (act === 'strike') { k = tau < .12 ? sstep(0, .12, tau) : tau < .32 ? 1 : 1 - sstep(.32, 1, tau); grip = sstep(.14, .26, tau) * (1 - sstep(.32, 1, tau)); k -= .1 * sstep(T - .5, T - .1, tau) * (1 - sstep(T - .1, T, tau)); }
      else if (act === 'reach') { k = .55 * Math.pow(.5 - .5 * Math.cos(TAU * Math.min(1, tau / 2.2)), 2); grip = sstep(.9, 1.3, tau) * (1 - sstep(1.3, 2.2, tau)); aim = [.05, -.3, -.6]; }
      const d0 = wrap(aim[0] - l.th[0]), d1 = wrap(aim[1] - l.th[1]), d2 = wrap(aim[2] - l.th[2]);
      const idle = mo.alive ? .035 * Math.sin(t * 1.1 + l.side) : 0, bob = M.mode === 'gait' && lg ? -.05 * legState(frac(ph + lg.off), M.beta).fx : 0;
      D[l.bones[0]] = m3mul(A, m3mul(RZ(d0 * k + idle + bob), RX(l.side * (l.spec.lift ?? 0) * (1 - k))));
      D[l.bones[1]] = m3mul(D[l.bones[0]], RZ((d1 - d0) * k - idle * .6));
      const f2 = wrap(l.th[2] - l.th[1]), tuck = (l.spec.tuck || 0) * ((f2 < 0 ? -1 : 1) * 2.95 - f2) * (1 - Math.min(1, Math.max(k, 0) * 1.6));   // modelled open, carried folded
      D[l.bones[2]] = m3mul(D[l.bones[1]], RZ((d2 - d1) * k * (1 - .7 * grip) + tuck + (act === 'reach' ? -.5 * grip : 0)));
      l.bones.forEach(attach); return;
    }
    if (M.mode === 'gait' && lg) sw = -legState(frac(ph + lg.off), M.beta).fx * 2;
    if (M.mode === 'contort') sw = 2 * Math.sin(TAU * ph + l.side);
    const amp = .5 * mo.arms * (G.bob < 0 && M.mode === 'gait' ? 1.5 : 1) * (l.spec.swing ?? 1), run = M.mode === 'gait' && G.bob < 0 ? .9 : 0;
    const idle = mo.alive ? .04 * Math.sin(t * .8 + l.side) : 0;
    const R0 = m3mul(RZ(sw * amp + idle), RX(l.side * (l.spec.lift ?? 0)));
    D[l.bones[0]] = m3mul(A, R0); D[l.bones[1]] = m3mul(D[l.bones[0]], RZ((l.spec.bend ?? .25) + run + .45 * Math.max(0, sw) * amp)); D[l.bones[2]] = D[l.bones[1]];
    l.bones.forEach(attach);
  }
  function poseWing(l, ph, t) {
    const A = D[l.attach], sd = l.side, bs = l.bones; let R0, R1, R2, cl;
    if (M.mode === 'fly') {
      const th = M.amp * Math.sin(TAU * ph) - .14, up = Math.max(0, -Math.cos(TAU * ph)), fold = (l.spec.fold ?? .55) * up;
      R0 = m3mul(RX(sd * th), RZ(-.16 * Math.cos(TAU * ph))); R1 = m3mul(RX(sd * M.amp * .3 * Math.sin(TAU * (ph - .12))), RY(-sd * fold * .7));
      R2 = m3mul(RX(sd * M.amp * .42 * Math.sin(TAU * (ph - .22))), RY(-sd * fold)); cl = .3 * up;
    } else if (M.mode === 'contort') { const s = Math.sin(TAU * ph); R0 = m3mul(RX(sd * .7 * s), RY(-sd * .5 * (1 - s))); R1 = RY(-sd * .6 * (1 + s)); R2 = RY(-sd * .5 * (1 + s)); cl = .4 * (1 + s) / 2; }
    else { const br = mo.alive ? .03 * Math.sin(t * 1.1) : 0; R0 = m3mul(RY(-sd * (1.3 + br)), RX(sd * .34)); R1 = RY(sd * 2.68); R2 = RY(-sd * 2.72); cl = .9; }
    D[bs[0]] = m3mul(A, R0); D[bs[1]] = m3mul(D[bs[0]], R1); D[bs[2]] = m3mul(D[bs[1]], R2); bs.forEach(attach);
    for (const f of l.fingers) { if (f === bs[2]) continue; D[f] = m3mul(D[bs[2]], RY(sd * (bones[f].ang * DEG - .5) * cl)); attach(f); }
  }
  function poseTent(l, ph, t) {
    const sp = l.spec, n = l.bones.length, d0 = norm(sub(bones[l.bones[0]].tail, bones[l.bones[0]].head)); let Dp = D[l.attach];
    const ax2 = norm(cross(l.ax, d0)), an = sp.anim || 'sway', k = l.side * 1.7 + (sp.yaw || 0) * .05;
    let axO = cross([-1, 0, 0], d0); axO = vlen(axO) > .05 ? norm(axO) : l.ax;
    const gs = M.mode === 'gait' ? Math.sin(TAU * ph * 2) : 0, al = mo.alive * Math.min(1, 3 / n);
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n; let R;
      if (M.mode === 'contort') R = m3mul(m3axis(l.ax, .5 * Math.sin(TAU * (ph - u) + k)), m3axis(ax2, .5 * Math.cos(TAU * (ph * 2 - u) + k)));
      else if (an === 'arm') { const pulse = Math.sin(TAU * (ph - u * .35)), open = i === 0 ? (sp.open ?? .5) * (.55 - .6 * Math.cos(TAU * ph)) : 0; R = m3mul(m3axis(axO, open + (i ? (sp.curlAmp ?? .2) * pulse * (M.mode === 'jet' ? 1 : .4) : 0)), m3axis(ax2, al * .09 * Math.sin(t * .8 + i * .6 + k))); }
      else if (an === 'trunk') R = m3mul(m3axis(l.ax, .09 * Math.sin(t * .9 + i * .45) * al + .05 * gs * u), m3axis(ax2, .1 * Math.sin(t * .55 + i * .4 + 1) * al + .04 * Math.sin(TAU * ph) * (M.mode === 'gait' ? 1 : 0)));
      else if (an === 'antenna') R = m3mul(m3axis(l.ax, .07 * Math.sin(t * 3.1 + k + i) * al), m3axis(ax2, .09 * Math.sin(t * 2.3 + k * 2 + i * .7) * al + .03 * gs));
      else if (an === 'stiff') R = m3id();
      else R = m3mul(m3axis(l.ax, .08 * Math.sin(t * 1.1 + i * .5 + k) * al), m3axis(ax2, .08 * Math.sin(t * .7 + i * .6 + k) * al + .05 * gs * u));
      Dp = m3mul(Dp, R); D[l.bones[i]] = Dp; attach(l.bones[i]);
    }
  }
  function poseSimple(l, ph, t) {
    const sd = l.side, b = l.bones[0];
    if (l.kind === 'fin') D[b] = m3mul(D[l.attach], m3mul(RX(sd * (.12 + .16 * Math.sin(TAU * ph + 1))), RY(sd * .1 * Math.sin(TAU * ph))));
    else D[b] = m3mul(D[l.attach], RY(sd * (.18 + .22 * Math.sin(t * 1.2 + sd) * (mo.alive ? 1 : 0))));
    attach(b);
  }
  M.pose = function (ph, t) {
    t = t || 0; const md = M.mode;
    { // a strike is thrown by the whole body: it rocks back, lunges and dips as the arms go out, then recovers
      const sa = M.striker; M.rootAdd = null;
      if (sa && md !== 'contort') { const T = sa.spec.every || 5, tau = ((t % T) + T) % T, k = (tau < .12 ? sstep(0, .12, tau) : tau < .32 ? 1 : 1 - sstep(.32, 1.1, tau)) - .35 * sstep(T - .6, T - .12, tau) * (1 - sstep(T - .12, T, tau)); M.rootAdd = [k * rig.length * .05, -Math.max(0, k) * h * .05, 0]; } }
    if (md === 'gait') spineGait(ph, t); else if (md === 'swim') spineSwim(ph, t); else if (md === 'slither') spineSlither(ph, t);
    else if (md === 'jet') { const s = Math.sin(TAU * ph); fk([rig.length * .035 * s, mo.alive ? .03 * Math.sin(t * .7) : 0, 0], () => [0, .03 * s, 0], () => [0, 0, 0], () => [0, 0, 0], () => [0, 0, 0], (i, u) => [0, .06 * u * s, 0]); }
    else spineStill(ph, t, md);
    for (const l of limbs) {
      if (l.kind === 'leg') poseLeg(l, ph, md === 'gait' ? 'gait' : md === 'idle' ? 'stand' : md === 'contort' ? 'march' : 'tuck');
      else if (l.kind === 'arm') poseArm(l, ph, t); else if (l.kind === 'wing') poseWing(l, ph, t);
      else if (l.kind === 'tentacle') poseTent(l, ph, t); else poseSimple(l, ph, t);
    }
    for (const F of rig.faces || []) { const g = M.mouth(t, F.hI) * F.gape; D[F.jb] = m3mul(D[F.hb], m3axis(F.Z, F.open - g)); attach(F.jb); }   // rest is open by F.open; shut is a turn the other way
    // living radii: breath and working muscle, applied to the field itself
    const lv = rig.live || (rig.live = new Float32Array(rig.nP).fill(1)), meta = rig.meta;
    const coupled = md === 'gait' && G.bob < 0 && stations.length > 1, bt = coupled ? Math.sin(TAU * ph) : Math.sin(TAU * t / (rig.breathT || 3)) * (mo.alive ? 1 : 0);
    const jet = md === 'jet' ? -.11 * Math.max(0, Math.sin(TAU * ph)) : 0;
    for (let i = 0; i < rig.nP; i++) { const m = meta[i]; let f = 1 + .028 * m.breath * bt + (m.reg === 0 ? jet : 0); if (m.limb >= 0 && m.flex && md === 'gait') { const c = limbs[m.limb].cur; if (c && c.st.stance) f += .055 * m.flex * Math.sin(Math.PI * c.st.u); } lv[i] = f; }
    M.breathCoupled = coupled;
  };
  // self-test before anyone sees it: measure what the body actually does over a cycle
  { const keep = mo.alive; mo.alive = 0;
    if (M.mode === 'swim' || M.mode === 'fly') {
      const tip = M.mode === 'swim' ? chain[chain.length - 1].b : (wings[0] ? wings[0].bones[2] : 0);
      const sweep = () => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 24; i++) { M.pose(i / 24, 0); const b = bones[tip], p = add(Hd[tip], m3v(D[tip], sub(b.tail, b.head))), q = M.mode === 'swim' ? p[swVert ? 1 : 2] : p[1]; lo = Math.min(lo, q); hi = Math.max(hi, q); } return hi - lo; };
      // tune the tail beat to the ~0.2 body lengths real swimmers use, then let Strouhal 0.3 set the speed
      if (M.mode === 'swim') for (let it = 0; it < 3; it++) swA *= clamp((sw.sweep ?? .2) * mo.wave * rig.length / Math.max(1e-4, sweep()), .4, 2.5);
      M.sweep = sweep(); M.v = M.f * M.sweep / (mo.St || .3);
    } else if (M.mode === 'gait') {
      // shorten the stride (raise cadence) until no planted foot is ever out of reach
      // crouch first (running animals ride lower), then shorten the stride, until no planted foot is out of reach
      M.drop = 0; const maxDrop = h * (G.bob < 0 ? .11 : .045);
      for (let it = 0; it < 22; it++) {
        let mx = 0, ml = 0; for (let i = 0; i < 96; i++) { M.pose(i / 96, 0); for (const l of legs) if (l.cur.contact && l.cur.over > mx) { mx = l.cur.over; ml = l.lens[0] + l.lens[1]; } }
        if (mx < 1e-4) break;
        if (M.drop < maxDrop) { M.drop = Math.min(maxDrop, M.drop + mx * ml * 1.4 + h * .006); M.crouched = M.drop > h * .03; }
        else { M.L *= .9; M.T = M.L / (M.v * G.beta); M.lam = M.v * M.T; M.yawA *= .86; M.swayA *= .9; M.cadenceRaised = true; }
      }
    }
    mo.alive = keep; }
  M.striker = limbs.find(l => l.kind === 'arm' && l.spec.act === 'strike') || null;
  // Head carriage, calibrated against measurement. At a walk a horse's head travels 3.5 times as far as its withers and
  // in the opposite sense: lowest when the withers are highest, at forelimb midstance. At a trot it rides with the trunk.
  if (M.mode === 'gait' && M.quad && spine.necks.length && body.neck && body.head && !body.head.none) {
    const tgt = M.walkish ? -({ ungu: .088, column: .035, digi: .035, planti: .025 }[M.frontSt] || .035) : name === 'trot' ? ({ ungu: .06 }[M.frontSt] || .05) : null;   // shares of hip height
    if (tgt != null) {
      const keep = mo.alive, hb = spine.necks[0].head, K = 48, front = stations[stations.length - 1]; mo.alive = 0;
      const slope = g => { M.nodK = g; const ys = [], bs = []; for (let i = 0; i < K; i++) { M.pose(i / K, 0); const b = bones[hb], d = D[hb], r = sub(b.tail, b.head); ys.push(Hd[hb][1] + d[1] * r[0] + d[4] * r[1] + d[7] * r[2]); bs.push(stSig(front, i / K).bob); }
        const my = ys.reduce((a, b) => a + b, 0) / K, mb = bs.reduce((a, b) => a + b, 0) / K; let c = 0, v = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < K; i++) { c += (ys[i] - my) * (bs[i] - mb); v += (bs[i] - mb) ** 2; lo = Math.min(lo, bs[i]); hi = Math.max(hi, bs[i]); } return [c / Math.max(v, 1e-12), hi - lo]; };
      const [s0, rb] = slope(0), [s1] = slope(.06), want = tgt * G.bob * mo.nod * h / Math.max(rb, 1e-6);   // in step with the trunk when running, against it when walking
      M.nodK = Math.abs(s1 - s0) > 1e-9 ? clamp((want - s0) / (s1 - s0) * .06, -.6, .6) : .06; mo.alive = keep;
    }
  }
  M.pose(0, 0);
  return M;
};

// skin matrices (3 rows × vec4 per bone) and the posed primitive table the GPU projects onto
CH.packPose = function (rig, bonesOut, primsOut) {
  const { bones, D, Hd, P, meta, nP } = rig, lv = rig.live;
  for (let i = 0; i < bones.length; i++) {
    const d = D[i], r = bones[i].head, h = Hd[i], o = i * 12;
    const tx = h[0] - (d[0] * r[0] + d[3] * r[1] + d[6] * r[2]), ty = h[1] - (d[1] * r[0] + d[4] * r[1] + d[7] * r[2]), tz = h[2] - (d[2] * r[0] + d[5] * r[1] + d[8] * r[2]);
    bonesOut[o] = d[0]; bonesOut[o + 1] = d[3]; bonesOut[o + 2] = d[6]; bonesOut[o + 3] = tx;
    bonesOut[o + 4] = d[1]; bonesOut[o + 5] = d[4]; bonesOut[o + 6] = d[7]; bonesOut[o + 7] = ty;
    bonesOut[o + 8] = d[2]; bonesOut[o + 9] = d[5]; bonesOut[o + 10] = d[8]; bonesOut[o + 11] = tz;
  }
  const X = (b, x, y, z, out, oo) => { const m = b * 12; out[oo] = bonesOut[m] * x + bonesOut[m + 1] * y + bonesOut[m + 2] * z + bonesOut[m + 3]; out[oo + 1] = bonesOut[m + 4] * x + bonesOut[m + 5] * y + bonesOut[m + 6] * z + bonesOut[m + 7]; out[oo + 2] = bonesOut[m + 8] * x + bonesOut[m + 9] * y + bonesOut[m + 10] * z + bonesOut[m + 11]; };
  const Us = rig._us || (rig._us = new Float32Array(nP * 3));
  for (let i = 0; i < nP; i++) {
    const o = i * PS, m = meta[i], f = lv ? lv[i] : 1;
    X(m.b[0], P[o], P[o + 1], P[o + 2], primsOut, o); X(m.b[1], P[o + 4], P[o + 5], P[o + 6], primsOut, o + 4);
    primsOut[o + 3] = P[o + 3] * f; primsOut[o + 7] = P[o + 7] * f;
    if (P[o + 15] > .5) { X(m.b[2], P[o + 8], P[o + 9], P[o + 10], primsOut, o + 8); primsOut[o + 11] = P[o + 11]; }
    else { const k = m.b[0] * 12, u = m.u, x = u[0], y = u[1], z = u[2]; Us[i * 3] = bonesOut[k] * x + bonesOut[k + 1] * y + bonesOut[k + 2] * z; Us[i * 3 + 1] = bonesOut[k + 4] * x + bonesOut[k + 5] * y + bonesOut[k + 6] * z; Us[i * 3 + 2] = bonesOut[k + 8] * x + bonesOut[k + 9] * y + bonesOut[k + 10] * z; primsOut[o + 11] = P[o + 11]; }
    primsOut[o + 12] = P[o + 12]; primsOut[o + 13] = P[o + 13]; primsOut[o + 14] = P[o + 14]; primsOut[o + 15] = P[o + 15];
  }
  const tmp = [0, 0, 0]; CH.blendAxes(primsOut, meta, nP, i => { tmp[0] = Us[i * 3]; tmp[1] = Us[i * 3 + 1]; tmp[2] = Us[i * 3 + 2]; return tmp; });
};

// bounds of the creature as it actually moves (wings folded or spread, tail swinging), for framing the camera
CH.posedBounds = function (rig, M) {
  const keep = M.mo.alive; M.mo.alive = 0; const bo = new Float32Array(rig.bones.length * 12), pp = new Float32Array(rig.nP * PS), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < 6; i++) { M.pose(i / 6, 0); CH.packPose(rig, bo, pp); for (let p = 0; p < rig.nP; p++) { const o = p * PS, n = pp[o + 15] > .5 ? 3 : 2; for (let c = 0; c < n; c++) { const r = c === 2 ? pp[o + 11] : pp[o + c * 4 + 3] * (n === 2 ? Math.max(1, pp[o + 11]) : 1); for (let a = 0; a < 3; a++) { const v = pp[o + c * 4 + a]; if (v - r < lo[a]) lo[a] = v - r; if (v + r > hi[a]) hi[a] = v + r; } } } }
  M.mo.alive = keep; M.pose(0, 0); return { lo, hi };
};
