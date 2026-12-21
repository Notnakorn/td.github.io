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
  // ── Gestures: things the animal does once, when asked (M.act = { kind, t0 }), laid over whatever else it is doing. A gesture is a
  // set of channels over time, and nothing in it knows what animal this is: the jaw, a snarl (the upper lip drawn up off the teeth),
  // a squint, the pupils, the ears, the neck and head, and a shift of the whole body. Any creature with a skull-built face plays them.
  //   roar  the "defence threat" face (Schaller 1967): mouth wide with its corners pulled back, canines bared, ears flattened, pupils
  //         large; here with the eyes narrowed and the head pushed forward. A breath in first; the lips move before the jaw and let go after it.
  //   bite  a rock back, a lunge with the neck reaching out and the mouth opening on the way, the jaw snapping shut at full reach,
  //         a hold with a tug, and the way back.
  const seg = (x, a, b) => clamp((x - a) / (b - a), 0, 1), ease = x => x * x * (3 - 2 * x), G0 = () => ({ jaw: 0, snarl: 0, squint: 0, pupil: 0, ears: 0, np: 0, ny: 0, hp: 0, hy: 0, root: [0, 0, 0], busy: 0, gill: 0, roll: 0, fins: 0, arch: 0, claw: 0, pinch: 0, spread: 0, dark: 0, legs: 0, trunk: 0, strike: 0 });
  // Which set of gestures an animal plays is decided by how its head is built (cat, shark, whale, fish), or, for an animal with no
  // skull at all, by its body (crab: claws; octopus: arms round a mouth). Every set has the same two: a bite (or strike), and a
  // threat display, which on a cat is the roar.
  const faceOf = hI => (rig.faces || []).find(f => f.hI === (hI || 0)) || (rig.faces || [])[0];
  M.plan = (() => { const F = faceOf(0); if (F) return F.plan || 'cat'; if (body.gait === 'sidle' && limbs.some(l => l.kind === 'arm' && l.spec && l.spec.claw)) return 'crab'; if (body.jet) return 'octopus'; return limbs.some(l => l.kind === 'leg' || l.kind === 'arm') ? 'body' : null; })();   /* anything else that has limbs still has a threat and an attack, made with its body */
  const TRK = .3, ACT = faceOf(0) && faceOf(0).act;   // a head can bring its own two gestures, as numbers: see the 'heads of the land animals' in the designs
  M.gestLen = ACT ? { roar: (ACT.len || [3.4])[0], bite: (ACT.len || [0, 1.9])[1] } : ({ cat: { roar: 3.6, bite: 1.9 }, shark: { roar: 4.6, bite: 2.3 }, whale: { roar: 3.4, bite: 2.0 }, fish: { roar: 3.2, bite: 1.1 }, crab: { roar: 3.4, bite: 1.6 }, octopus: { roar: 3.8, bite: 2.2 }, body: { roar: 3.4, bite: 1.6 } })[M.plan] || {};
  // A big animal is slower at it: a blue whale's lunge takes seconds where a killer whale's snap takes a fraction of one.
  M.tempo = M.plan === 'whale' ? clamp(Math.sqrt(rig.length * (rig.scale || 1) / 6), 1, 3) : 1; if (M.tempo !== 1) for (const k in M.gestLen) M.gestLen[k] *= M.tempo;
  M.gestName = ACT && ACT.names ? { roar: ACT.names[0], bite: ACT.names[1] } : M.plan === 'cat' ? { roar: 'Roar', bite: 'Bite' } : M.plan === 'crab' ? { roar: 'Threat', bite: 'Pinch' } : M.plan === 'octopus' ? { roar: 'Threat', bite: 'Grab' } : M.plan === 'body' ? { roar: 'Threat', bite: 'Strike' } : { roar: 'Threat', bite: 'Bite' };
  M.gest = function (t, hI) {
    const G = G0(), A = M.act; if (!A || !(M.gestLen[A.kind] > 0)) return G; const x0 = t - A.t0 - (hI || 0) * .12, Lb = rig.length, hh = rig.hipH || Lb * .3; if (x0 < 0 || x0 > M.gestLen[A.kind]) return G; const x = x0 / M.tempo;
    const P = M.plan, K = A.kind;
    if (ACT && K === 'bite') {
      // The bite every jawed animal shares: a wind-up, a drive forward with the mouth opening, the snap, a hold with a shake or a
      // tug, the release. The head's own numbers say how wide, how far, how much of the opening is the head lifting instead of
      // the jaw dropping (a crocodile's jaw lies on the ground: its head goes up), and whether the strike comes in sideways.
      const b = ACT.bite || {}, Fc = faceOf(hI), hd = b.hold ?? .35, back = ease(seg(x, 0, .2)) * (1 - ease(seg(x, .2, .32))), go = ease(seg(x, .2, .4)) * (1 - ease(seg(x, .6 + hd, 1.4 + hd))), snap = seg(x, .4, .4 + (b.snap ?? .055)), tug = ease(seg(x, .47, .58)) * (1 - ease(seg(x, .45 + hd, .75 + hd)));
      G.jaw = (b.jaw ?? .85) * ease(seg(x, .05, .33)) * (1 - snap) + .03 * tug; G.snarl = (b.snarl ?? 0) * ease(seg(x, .04, .3)) * (1 - ease(seg(x, .5, .95 + hd)));
      G.ears = (b.ears ?? 0) * ease(seg(x, 0, .22)) * (1 - ease(seg(x, .7 + hd, 1.5 + hd))); G.squint = (b.squint ?? .4) * Math.max(.5 * go, tug, snap * (1 - ease(seg(x, .45 + hd, .75 + hd)))); G.pupil = ease(seg(x, 0, .2)) * (1 - ease(seg(x, .75 + hd, 1.45 + hd)));
      const lift = (b.lift ?? 0) * G.jaw * (Fc ? Fc.gape : 1), sh = (b.shake ?? .07) * tug * Math.sin((x - .47) * (b.shakeHz ?? 31)), sd = (b.side ?? 0) * (go - .6 * back);
      G.np = (b.neck ?? .09) * back - (b.reach ?? .3) * go + .4 * lift; G.hp = -.06 * back + (b.up ?? .17) * go - (b.tugUp ?? .09) * tug + .6 * lift; G.hy = sh + .6 * sd; G.ny = .5 * sh + .4 * sd;
      G.root = [Lb * (-.03 * back + (b.lunge ?? .075) * go - .016 * tug), hh * (-.03 * back + (b.rise ?? -.06) * go), 0]; G.arch = (b.arch ?? 0) * go; G.fins = (b.fins ?? 0) * go; G.trunk = (b.trunk ?? 0) * go; G.busy = Math.max(back, go);
    } else if (ACT) {
      // The threat: the mouth held open at the other animal, with whatever else that kind does: ears flattened, lips drawn off
      // the teeth, the head raised or lowered, a tremble, a slow sway, the body lifted or drawn back.
      const h = ACT.threat || {}, Fc = faceOf(hI), Lg = M.gestLen.roar / M.tempo, on = ease(seg(x, 0, h.in ?? .5)) * (1 - ease(seg(x, Lg - (h.out ?? .8), Lg))), pu = h.pulse ? 1 - (h.pulseAmp ?? .3) * (.5 - .5 * Math.cos(x * h.pulse)) : 1;
      G.jaw = (h.jaw ?? .7) * on * pu * (1 + (h.tremble ?? 0) * Math.sin(x * 58)); G.snarl = (h.snarl ?? 0) * ease(seg(x, 0, (h.in ?? .5) * .8)) * (1 - ease(seg(x, Lg - (h.out ?? .8) * .7, Lg)));
      G.ears = (h.ears ?? 0) * on; G.squint = (h.squint ?? .3) * on; G.pupil = (h.pupil ?? 1) * on; G.gill = (h.gill ?? 0) * on;
      const lift = (h.lift ?? 0) * G.jaw * (Fc ? Fc.gape : 1), sw = (h.sway ?? 0) * on * Math.sin(x * (h.swayHz ?? 4));
      G.np = (h.neck ?? 0) * on + .4 * lift; G.hp = (h.up ?? 0) * on + .6 * lift + (h.tremble ?? 0) * .4 * on * Math.sin(x * 61); G.hy = sw; G.ny = .5 * sw;
      G.root = [Lb * (h.fwd ?? 0) * on, hh * (h.rise ?? 0) * on, 0]; G.arch = (h.arch ?? 0) * on; G.fins = (h.fins ?? 0) * on; G.trunk = (h.trunk ?? 0) * on; G.busy = on;
    } else if (P === 'body' && K === 'bite') {
      // An animal with no jaws to speak of strikes with its body: it rears with the front legs (or its grasping arms) up, drives
      // forward and brings them down.
      const back = ease(seg(x, 0, .25)) * (1 - ease(seg(x, .25, .38))), go = ease(seg(x, .28, .42)) * (1 - ease(seg(x, .8, 1.5))), up = ease(seg(x, 0, .3)) * (1 - seg(x, .4, .46));
      G.legs = up; G.claw = up; G.strike = seg(x, .4, .46) * (1 - ease(seg(x, .7, 1.1))); G.root = [Lb * (-.04 * back + .1 * go), hh * (.15 * up - .08 * go), 0]; G.np = -.2 * go; G.hp = .1 * back - .15 * go; G.busy = Math.max(back, go, up);
    } else if (P === 'body') {
      // The threat of spiders, mantises and scorpions alike: the front of the body lifted, the front legs raised and held up.
      const on = ease(seg(x, 0, .5)) * (1 - ease(seg(x, 2.5, 3.4)));
      G.legs = on * (.9 + .1 * Math.sin(x * 7)); G.claw = on; G.spread = on; G.root = [-Lb * .03 * on, hh * .22 * on, 0]; G.np = .2 * on; G.hp = .15 * on; G.busy = on;
      if (body.upper) { G.root = [0, 0, 0]; G.np = 0; G.hp = .1 * on; }   // an animal that already carries its front upright (a mantis) shows its arms instead
    } else if (P === 'cat' && K === 'roar') {
      const draw = ease(seg(x, 0, .3)) * (1 - ease(seg(x, .3, .52))), on = ease(seg(x, .3, .58)) * (1 - ease(seg(x, 2.15, 2.85)));
      G.jaw = on * (.76 + .03 * Math.sin(x * 58)); G.snarl = ease(seg(x, .2, .48)) * (1 - ease(seg(x, 2.4, 3.2)));
      G.ears = ease(seg(x, .04, .38)) * (1 - ease(seg(x, 2.7, 3.6))); G.squint = .55 * on + .2 * draw; G.pupil = ease(seg(x, .1, .5)) * (1 - ease(seg(x, 2.6, 3.5)));
      G.np = .05 * draw - .1 * on; G.hp = -.1 * draw + .2 * on + .012 * on * Math.sin(x * 61); G.hy = .016 * on * Math.sin(x * 47);
      G.root = [Lb * (-.012 * draw + .028 * on), -hh * .03 * on, 0]; G.busy = Math.max(draw, on);
    } else if (P === 'cat') {
      const back = ease(seg(x, 0, .2)) * (1 - ease(seg(x, .2, .32))), go = ease(seg(x, .2, .4)) * (1 - ease(seg(x, .95, 1.75))), snap = seg(x, .4, .455), tug = ease(seg(x, .47, .58)) * (1 - ease(seg(x, .8, 1.1)));   /* the tug starts once the teeth have met, not while they are closing */
      G.jaw = .85 * ease(seg(x, .05, .33)) * (1 - snap) + .03 * tug; G.snarl = .85 * ease(seg(x, .04, .3)) * (1 - ease(seg(x, .5, 1.3)));
      G.ears = ease(seg(x, 0, .22)) * (1 - ease(seg(x, 1.05, 1.85))); G.squint = .25 * go + .5 * Math.max(tug, snap * (1 - ease(seg(x, .8, 1.1)))); G.pupil = ease(seg(x, 0, .2)) * (1 - ease(seg(x, 1.1, 1.8)));
      G.np = .09 * back - .3 * go; G.hp = -.06 * back + .17 * go - .09 * tug; G.hy = .07 * tug * Math.sin((x - .47) * 31);
      G.root = [Lb * (-.03 * back + .075 * go - .016 * tug), -hh * (.03 * back + .06 * go), 0]; G.busy = Math.max(back, go);
    } else if (P === 'shark' && K === 'bite') {
      // Tricas & McCosker's five parts, in their order: the snout lifts, the lower jaw drops, the upper jaw is thrust forward and
      // down, the lower jaw closes, the snout drops. The eye rolls back as the jaws go out. Then it holds on and shakes its head.
      // Their figures for a 3.5 m shark: the snout rises 30 to 40 degrees, the lower jaw drops in about 0.14 s, the upper jaw takes
      // 0.2 to 0.3 s to come out, and the whole bite lasts 0.75 to 1.71 s (0.99 on average).
      const go = ease(seg(x, 0, .45)) * (1 - ease(seg(x, 1.6, 2.3))), lift = ease(seg(x, .05, .3)) * (1 - ease(seg(x, .62, .95))), shut = ease(seg(x, .52, .62)), hold = ease(seg(x, .68, .82)) * (1 - ease(seg(x, 1.3, 1.6)));
      G.jaw = .92 * ease(seg(x, .2, .39)) * (1 - shut) + .05 * hold; G.snarl = ease(seg(x, .34, .58)) * (1 - ease(seg(x, .95, 1.4)));
      G.roll = ease(seg(x, .25, .45)) * (1 - ease(seg(x, 1.4, 1.9))); G.hp = .42 * lift - .05 * hold; G.np = .19 * lift; G.hy = .13 * hold * Math.sin((x - .68) * 24); G.ny = .5 * G.hy;
      G.root = [Lb * .07 * go, 0, Lb * .02 * hold * Math.sin((x - .68) * 24 - .8)]; G.gill = .5 * hold; G.busy = Math.max(go, hold);
    } else if (P === 'shark') {
      // The agonistic display (Johnson & Nelson 1973): snout lifted, back arched, pectoral fins pressed down, a stiff, exaggerated
      // swim; with it the jaws gape and the gills billow.
      const on = ease(seg(x, 0, .7)) * (1 - ease(seg(x, 3.7, 4.6)));
      G.hp = .2 * on; G.arch = on; G.fins = on; G.gill = on * (.6 + .4 * Math.sin(x * 5)); G.hy = .1 * on * Math.sin(x * 4.2); G.ny = .5 * G.hy;
      G.jaw = on * .4 * (Math.pow(Math.max(0, Math.sin((x - .5) * 2.6)), 2)); G.snarl = .3 * G.jaw; G.root = [0, hh * .0, 0]; G.busy = on;
    } else if (P === 'whale' && K === 'bite') {
      const go = ease(seg(x, .05, .42)) * (1 - ease(seg(x, 1.2, 1.95))), snap = seg(x, .42, .49), hold = ease(seg(x, .52, .64)) * (1 - ease(seg(x, 1.0, 1.3)));
      G.jaw = .8 * ease(seg(x, .1, .36)) * (1 - snap) + .04 * hold; G.hp = .1 * ease(seg(x, .1, .3)) * (1 - ease(seg(x, .4, .55))) - .05 * hold; G.hy = .11 * hold * Math.sin((x - .52) * 20); G.ny = .5 * G.hy;
      G.root = [Lb * .065 * go, 0, 0]; G.squint = .5 * Math.max(snap * (1 - ease(seg(x, 1, 1.3))), hold); G.busy = Math.max(go, hold);
    } else if (P === 'whale') {
      // Open-mouth threat and jaw claps (dolphins and killer whales): the mouth is held open at the other animal, the head jerks,
      // and the jaws are clapped shut hard, several times; the body bows into an S.
      const on = ease(seg(x, 0, .5)) * (1 - ease(seg(x, 2.7, 3.4))), c = (x - .9) / .52, ph = c - Math.floor(c), clap = x > .9 && x < 2.46 ? (ph < .6 ? ease(ph / .6) : 1 - seg(ph, .6, .7)) * (ph > .7 ? 0 : 1) : 0;
      G.jaw = on * (x < .9 ? .5 * ease(seg(x, .15, .7)) : x < 2.46 ? .5 * clap : .5 * (1 - ease(seg(x, 2.46, 3.0)))) ; G.hp = .09 * on - .1 * on * (x > .9 && x < 2.46 ? seg(ph, .6, .7) * (1 - seg(ph, .72, 1)) : 0);
      G.arch = .6 * on; G.fins = .5 * on; G.squint = .3 * on; G.busy = on;
    } else if (P === 'fish' && K === 'bite') {
      // A suction strike: a dart forward, the mouth shot out into a tube and open within a few hundredths of a second, the gill
      // covers flaring a moment after it to draw the water through, and shut again.
      const go = ease(seg(x, .1, .26)) * (1 - ease(seg(x, .5, 1.05))), op = ease(seg(x, .16, .24)) * (1 - ease(seg(x, .3, .42)));
      G.jaw = .9 * op; G.snarl = ease(seg(x, .15, .23)) * (1 - ease(seg(x, .32, .5))); G.gill = ease(seg(x, .2, .3)) * (1 - ease(seg(x, .36, .6)));
      G.root = [Lb * .09 * go, 0, 0]; G.fins = .6 * go; G.busy = Math.max(go, op);
    } else if (P === 'fish') {
      // A frontal display of the kind many fish make (it is best known from fighting fish and cichlids, not recorded for carp in
      // particular): gill covers spread, mouth open, fins held out, the body quivering.
      const on = ease(seg(x, 0, .35)) * (1 - ease(seg(x, 2.5, 3.2)));
      G.gill = on; G.jaw = .55 * on; G.snarl = .5 * on; G.fins = -on; G.hy = .035 * on * Math.sin(x * 38); G.ny = G.hy; G.arch = .25 * on; G.busy = on;
    } else if (P === 'crab' && K === 'bite') {
      // The fast strike: from the raised threat position the claws are thrown forward and shut, the whole thing over in a
      // few hundredths of a second (Ellam 1978 measured 30 to 60 ms for the strike itself in the shore crab).
      const up = ease(seg(x, 0, .35)) * (1 - ease(seg(x, 1.0, 1.6))), hit = seg(x, .5, .55) * (1 - ease(seg(x, .75, 1.1)));
      G.claw = up * (1 - .2 * hit); G.spread = up * (1 - hit); G.pinch = up * (1 - seg(x, .5, .56)) ; G.strike = hit; G.root = [0, hh * .12 * up, 0]; G.busy = up;
    } else if (P === 'crab') {
      // The threat display: claws lifted, spread wide and held open, the body raised high on its legs.
      const on = ease(seg(x, 0, .5)) * (1 - ease(seg(x, 2.6, 3.4)));
      G.claw = on; G.spread = on * (.85 + .15 * Math.sin(x * 3)); G.pinch = on * (.7 + .3 * Math.sin(x * 6.5)); G.root = [0, hh * .22 * on, 0]; G.busy = on;
    } else if (P === 'octopus' && K === 'bite') {
      // It gathers itself, shoots forward and throws its arms and web open over the prey, then closes them round it.
      const draw = ease(seg(x, 0, .35)) * (1 - ease(seg(x, .35, .55))), go = ease(seg(x, .38, .6)) * (1 - ease(seg(x, 1.4, 2.2))), open = ease(seg(x, .4, .62)) * (1 - ease(seg(x, .72, .95)));
      G.spread = open; G.claw = -ease(seg(x, .72, .95)) * (1 - ease(seg(x, 1.5, 2.1))); G.root = [Lb * (-.04 * draw + .12 * go), 0, 0]; G.dark = .5 * go; G.busy = Math.max(draw, go);
    } else if (P === 'octopus') {
      // Standing tall: dark, the mantle raised, arms and web spread (Scheel, Godfrey-Smith & Lawrence 2016).
      const on = ease(seg(x, 0, .7)) * (1 - ease(seg(x, 2.9, 3.8)));
      G.spread = .8 * on; G.dark = on; G.arch = on; G.root = [0, Lb * .06 * on, 0]; G.busy = on;
    }
    return G; };
  // The mouth, 0 closed to 1 at full gape: shut most of the time, a wide yawn every so often, a pant when the animal is working hard,
  // whatever a gesture asks for, or an opening the user holds (M.jawSet).
  const gapeEnv = (x, up, hold, down) => x < 0 || x > up + hold + down ? 0 : x < up ? sstep(0, up, x) : x < up + hold ? 1 : 1 - sstep(up + hold, up + hold + down, x);
  M.mouth = function (t, hI) {
    if (M.jawSet != null) return clamp(M.jawSet, 0, 1);
    const G = M.gest(t, hI); let j = G.jaw; if (!mo.alive || G.busy > .02) return j;
    const F = faceOf(hI), idle = F ? F.idle : 'cat';
    if (idle === 'agape') return Math.max(j, .13 + .03 * Math.sin(t * .7 + (hI || 0)));   // a shark swims with its mouth a little open, to pass water over the gills
    if (idle === 'pump') { const pm = F.pump || [.07, .07, 5.2]; return Math.max(j, pm[0] + pm[1] * Math.sin(t * pm[2])); }               // a fish works its mouth and gill covers in turn, pumping water
    if (idle === 'shut') return j;
    const Y = 11, k = Math.floor(t / Y + (hI || 0) * .37), x = t + (hI || 0) * .37 * Y - k * Y - 2.5 - hsh(k + 4.2) * (Y - 6.5);
    j = Math.max(j, gapeEnv(x, 1.1, .9, 1) * .86);
    if (M.v && rig.hipH && M.v / Math.sqrt(9.81 / (rig.scale || 1) * rig.hipH) > .9) j = Math.max(j, .13 + .05 * Math.sin(t * 9));   // running hard: panting
    return j;
  };
  M.face = function (t, hI) {
    const Gs = M.gest(t, hI), expr = { jaw: M.mouth(t, hI), squint: Gs.squint, pupil: Gs.pupil, snarl: Gs.snarl, ears: Gs.ears, gill: Gs.gill, roll: Gs.roll, dark: Gs.dark };
    if (!mo.alive) return Object.assign({ yaw: 0, pitch: 0, blink: 0, head: [0, 0] }, expr);
    t += (hI || 0) * 1.7; const P = 2.3, n = Math.floor(t / P), u = t - n * P, tg = k => hsh(k) < .3 ? 0 : hsh(k + .5) * 2 - 1, a = tg(n - 1), b = tg(n), pa = hsh(n * 3.1 - 3.1) - .5, pb = hsh(n * 3.1) - .5;
    const sac = sstep(0, .07, u), fol = sstep(.12, .8, u), bl = x => x < 0 || x > .32 ? 0 : x < .07 ? sstep(0, .07, x) : x < .11 ? 1 : 1 - sstep(.11, .32, x);
    const Q = 3.7, m = Math.floor(t / Q); let blink = bl(t - m * Q - hsh(m + 9.3) * (Q - .6)); if (Math.abs(b - a) > .6) blink = Math.max(blink, bl(u + .03));
    const out = { yaw: (lerp(a, b, sac) - lerp(a, b, fol)) * .13, pitch: (lerp(pa, pb, sac) - lerp(pa, pb, fol)) * .08, blink, head: [lerp(a, b, fol) * .2, lerp(pa, pb, fol) * .08] }; { const q = 1 - .85 * Gs.busy; out.yaw *= q; out.pitch *= q; out.head = [out.head[0] * q, out.head[1] * q]; out.blink *= 1 - Gs.busy; Object.assign(out, expr); }   // an animal that is roaring or biting is not glancing about
    if (turrets) { // Turret eyes move one at a time, each scanning its own side in quick jumps through a huge arc while the head stays
      // still. Every so often both swing forward and lock on to the same point, as a chameleon does before it shoots its tongue.
      const C = 11, cu = (t % C) / C, conv = sstep(.6, .64, cu) * (1 - sstep(.84, .88, cu)); out.head = [out.head[0] * .25, out.head[1] * .25];
      out.each = rig.eyes.map((e, i) => { if (e.kind !== 'turret') return null; const s = e.dir[2] < 0 ? -1 : 1, Pe = 1.3 + 1.1 * hsh(i * 7.7 + 1), x = t / Pe + i * .37, k = Math.floor(x), q = sstep(0, .09 / Pe, x - k), tgt = m => [hsh(m * 1.3 + i * 11.1) * 2 - 1, hsh(m * 2.9 + i * 5.3) * 2 - 1], A = tgt(k - 1), B = tgt(k);
        return { yaw: s * lerp(lerp(A[0], B[0], q) * 1.05, 1.2, conv), pitch: lerp(lerp(A[1], B[1], q) * .55, .04, conv) }; }); }
    return out;
  };
  const turrets = rig.eyes.some(e => e.kind === 'turret');
  const look = (t, hI, head) => { const G = M.gest(t, hI), gy = G.ny + (head ? G.hy : 0), gp = G.np + (head ? G.hp : 0); if (!mo.alive) return [gy, gp]; const f = M.face(t, hI).head, q = 1 - .85 * G.busy; return [(.05 * Math.sin(t * .63 + hI * 2.1) + .025 * Math.sin(t * 1.7 + hI)) * q + f[0] + gy, .03 * Math.sin(t * .9 + hI * 1.3) * q + f[1] + gp]; };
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
      (u, hI, e) => nF(u, hI, e, t), (hI, e) => { const lk = look(t, hI, 1); return [e[0] * (1 - mo.stab) + lk[0], e[1] * (1 - mo.stab) + lk[1] + nod * (1 - mo.stab), e[2] * (1 - mo.stab)]; },
      (i, u, e) => { const s = stSig(stations[0], ph - tailLag * u); return [M.yawA * s.yaw * (1 + whip * u) + (mo.alive ? .1 * u * Math.sin(t * 1.3) : 0), e[1] * (1 - u) - mo.tail * M.bobA / h * s.bob * u * 2.2, 0]; });
  }
  function spineStill(ph, t, kind) {
    const tw = kind === 'contort', s1 = Math.sin(TAU * ph), c1 = Math.cos(TAU * ph), br = mo.alive ? Math.sin(t * 1.1) : 0;
    const postP = M.mode === 'fly' ? -(rig.pitch * (body.flyLevel ?? .75)) : 0, fb = M.mode === 'fly' ? rig.hipH * .1 * Math.sin(TAU * ph - .4) * (body.flyBob ?? 1) + M.alt : 0;
    fk([0, fb + (tw ? 0 : br * .004 * h), tw ? 0 : .006 * h * Math.sin(t * .5) * mo.alive],
      (j, u, c) => tw ? [.42 * Math.sin(TAU * (ph + c * .8)), .18 * Math.sin(TAU * (ph * 2 + c)), 2.1 * c * s1] : [0, postP + (M.mode === 'fly' ? .05 * c1 : 0), 0],
      (j, u, e) => tw ? [e[0] + .5 * c1, e[1] * .5, e[2] + .6 * s1] : [0, e[1] * .3, 0],
      (u, hI, e) => { const lk = look(t, hI); return tw ? [e[0] + 1.25 * u * c1, e[1] * (1 - u) + .25 * u * s1, e[2] * (1 - u) + 1.5 * u * c1] : [lk[0] * u, e[1] * (1 - u) + lk[1] * u + (M.mode === 'fly' ? -(body.neckFly ?? .0) * u : 0), 0]; },
      (hI, e) => { const lk = look(t, hI, 1); return tw ? [1.25 * c1, .25 * s1, 1.5 * c1] : [lk[0], lk[1], 0]; },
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
    // a gesture lays over the swimming: the head turns and lifts, and an arched back is a bend shared out along the trunk and tail
    const Gs = M.gest(t, 0), nTB = TB.length, plus = (a, y, p) => [a[0] + y, a[1] + p, a[2]], hump = .22 * Gs.arch;   // angles here are each bone's own turn from rest, not relative to its neighbour: the rear of the trunk tips up, the front tips down, the tail hangs
    fk([0, 0, 0], (j) => plus(e(TB[j]), Gs.ny * .4 * (j + .5) / nTB, hump * (1 - 2 * (j + .5) / nTB) + Gs.np * Math.pow((j + .5) / nTB, 2)), (j) => e(UB[j]), (u, hI) => { const nk = spine.necks[hI]; return plus(e(nk.bones[Math.min(nk.bones.length - 1, Math.floor(u * nk.bones.length))]), Gs.ny, Gs.np - hump); },
      hI => { const g = M.gest(t, hI); return plus(e(spine.necks[hI].head), g.ny + g.hy, g.np + g.hp - hump * .4); }, (i, u) => plus(e(spine.tail[i]), 0, hump * (.6 + .5 * (u || 0))));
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
      fk([0, 0, zz], (j, u, c) => [yw * (1 - c * 1.2), .03 * Math.sin(TAU * ph * 2), 0], (j, u, e) => [e[0] * .2, e[1], 0], (u, hI, e) => nF(u, hI, e, t), (hI) => { const lk = look(t, hI, 1); return [lk[0], lk[1], 0]; }, () => [0, 0, 0]);
      lead = Hd[r].slice();
    } else { const nose = bones[trail[0].b].tail; lead = [nose[0], nose[1], 0]; lead[2] = z(lead[0], 0); }
    let x = lead[0], y = lead[1], zc = slFrom > 0 ? lead[2] : z(x, 0), acc = 0; const off = slFrom > 0 ? lead[2] - z(x, 0) * 0 : 0;
    const zt = (xx, sg) => slFrom > 0 ? lead[2] * (1 - sstep(0, .12, sg)) + z(xx, sg) * sstep(0, .12, sg) : z(xx, sg);
    // A snake's threat and strike: the front quarter of the body lifts off the ground into a curve, and the whole animal slides forward along its own track.
    const gS = slFrom > 0 ? null : M.gest(t, 0), gH = gS ? Math.max(0, gS.np) * tl * .42 : 0, s0 = .3, offY = sg => sg < s0 ? gH * Math.pow(1 - sg / s0, 1.5) : 0; if (gS) x += gS.root[0];
    for (const c of trail) {
      const sg = (acc + c.len) / tl; let dx = c.len;
      for (let it = 0; it < 4; it++) { const dz = zt(x - dx, sg) - zc; dx = Math.sqrt(Math.max(1e-8, c.len * c.len - dz * dz)); }
      const nx = x - dx, nz = zt(nx, sg), yawA = Math.atan2(-(zc - nz), dx);
      const yF = offY(acc / tl), yB = offY(sg), pit = gS ? Math.atan2(yF - yB, dx) * (c.fwd ? 1 : -1) + (acc === 0 ? gS.hp : 0) : 0;
      D[c.b] = pit ? m3mul(RY(yawA), m3axis([0, 0, 1], pit)) : RY(yawA); E[c.b] = [yawA, 0, 0];
      const ry = rest(c.b)[1] - (slFrom > 0 ? 0 : 0);
      Hd[c.b] = c.fwd ? [nx, ry + yB, nz] : [x, ry + yF, zc];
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
      if (M._gLegs > 0 && M.rearN && l.station >= stations.length - M.rearN) { const up = M._gLegs * (l1 + l2) * (.5 - .12 * (stations.length - 1 - l.station)); ball = [ball[0] + up * .45, l.home[1] + up, ball[2] + l.side * up * .3]; st = { stance: false, u: .5, fx: 0, lift: 1 }; }   // the front legs, raised in a threat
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
      if (act === 'strike' && M.act && M.gestLen[M.act.kind] > 0 && t >= M.act.t0 && t <= M.act.t0 + M.gestLen[M.act.kind]) { const gg = M.gest(t, 0); k = Math.max(.55 * gg.claw * (1 - gg.strike), gg.strike); grip = gg.strike; }   /* in a threat the grasping arms are held up and half open; in the attack they are thrown out */
      else if (act === 'strike') { k = tau < .12 ? sstep(0, .12, tau) : tau < .32 ? 1 : 1 - sstep(.32, 1, tau); grip = sstep(.14, .26, tau) * (1 - sstep(.32, 1, tau)); k -= .1 * sstep(T - .5, T - .1, tau) * (1 - sstep(T - .1, T, tau)); }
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
    if (l.finger) { // a crab's claws: lifted and spread in a threat, thrown forward in a strike; the moving finger opens and shuts
      const g = M.gest(t, 0), s = l.side, up = g.claw || 0, sp = g.spread || 0, hit = g.strike || 0, open = clamp((g.pinch || 0) + (mo.alive && !g.busy ? .12 + .1 * Math.sin(t * 1.3 + s) : 0), 0, 1);
      D[l.bones[0]] = m3mul(A, m3mul(RX(-s * (.95 * up)), RY(-s * (.4 * sp - .5 * hit))));
      D[l.bones[1]] = m3mul(D[l.bones[0]], RY(-s * (.25 * sp - .75 * hit))); D[l.bones[2]] = m3mul(D[l.bones[1]], RY(s * .35 * hit));
      l.bones.forEach(attach); D[l.finger.b] = m3mul(D[l.bones[2]], m3axis(l.finger.ax, -s * 0 + (open - 1) * l.finger.open * .92)); attach(l.finger.b); return; }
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
      else if (an === 'arm') { const gg = M.gest(t, 0), pulse = Math.sin(TAU * (ph - u * .35)) * (1 - .8 * gg.busy), open = i === 0 ? (sp.open ?? .5) * (.55 - .6 * Math.cos(TAU * ph)) * (1 - gg.busy) + .95 * gg.spread + .55 * gg.claw : (.22 * gg.spread + .3 * gg.claw) * (i < n * .6 ? 1 : -1.2); R = m3mul(m3axis(axO, open + (i ? (sp.curlAmp ?? .2) * pulse * (M.mode === 'jet' ? 1 : .4) : 0)), m3axis(ax2, al * .09 * Math.sin(t * .8 + i * .6 + k))); }
      else if (an === 'trunk') R = m3mul(m3axis(l.ax, .09 * Math.sin(t * .9 + i * .45) * al + .05 * gs * u + TRK * M.gest(t, 0).trunk), m3axis(ax2, .1 * Math.sin(t * .55 + i * .4 + 1) * al + .04 * Math.sin(TAU * ph) * (M.mode === 'gait' ? 1 : 0)));
      else if (an === 'antenna') R = m3mul(m3axis(l.ax, .07 * Math.sin(t * 3.1 + k + i) * al), m3axis(ax2, .09 * Math.sin(t * 2.3 + k * 2 + i * .7) * al + .03 * gs));
      else if (an === 'stiff') R = m3id();
      else R = m3mul(m3axis(l.ax, .08 * Math.sin(t * 1.1 + i * .5 + k) * al), m3axis(ax2, .08 * Math.sin(t * .7 + i * .6 + k) * al + .05 * gs * u));
      Dp = m3mul(Dp, R); D[l.bones[i]] = Dp; attach(l.bones[i]);
    }
  }
  function poseSimple(l, ph, t) {
    const sd = l.side, b = l.bones[0];
    if (l.kind === 'fin') { const gf = M.gest(t, 0).fins;   // pressed down in a threat (gf > 0), or held out stiffly (gf < 0)
      D[b] = m3mul(D[l.attach], m3mul(RX(sd * ((.12 + .16 * Math.sin(TAU * ph + 1)) * (1 - Math.abs(gf)) + .62 * gf)), RY(sd * .1 * Math.sin(TAU * ph) * (1 - Math.abs(gf))))); }
    else { const ge = M.gest(t, 0); D[b] = m3mul(D[l.attach], RY(sd * (.18 + .22 * Math.sin(t * 1.2 + sd) * (mo.alive ? 1 : 0) * (1 - ge.busy) + .5 * ge.ears))); }   // an elephant spreads its ears wide in a threat
    attach(b);
  }
  M.pose = function (ph, t) {
    t = t || 0; const md = M.mode;
    { // a strike is thrown by the whole body: it rocks back, lunges and dips as the arms go out, then recovers
      const sa = M.striker; M.rootAdd = null; M._gRoot = M.gest(t, 0).root; M._gLegs = M.gest(t, 0).legs;
      if (sa && md !== 'contort') { const T = sa.spec.every || 5, tau = ((t % T) + T) % T, k = (tau < .12 ? sstep(0, .12, tau) : tau < .32 ? 1 : 1 - sstep(.32, 1.1, tau)) - .35 * sstep(T - .6, T - .12, tau) * (1 - sstep(T - .12, T, tau)); M.rootAdd = [k * rig.length * .05, -Math.max(0, k) * h * .05, 0]; } }
      { const g = M._gRoot; if (g && (g[0] || g[1] || g[2])) M.rootAdd = M.rootAdd ? add(M.rootAdd, g) : g.slice(); }
    if (md === 'gait') spineGait(ph, t); else if (md === 'swim') spineSwim(ph, t); else if (md === 'slither') spineSlither(ph, t);
    else if (md === 'jet') { const s = Math.sin(TAU * ph); fk([rig.length * .035 * s, mo.alive ? .03 * Math.sin(t * .7) : 0, 0], () => [0, .03 * s, 0], () => [0, 0, 0], () => [0, 0, 0], () => [0, 0, 0], (i, u) => [0, .06 * u * s, 0]); }
    else spineStill(ph, t, md);
    for (const l of limbs) {
      if (l.kind === 'leg') poseLeg(l, ph, md === 'gait' ? 'gait' : md === 'idle' ? 'stand' : md === 'contort' ? 'march' : 'tuck');
      else if (l.kind === 'arm') poseArm(l, ph, t); else if (l.kind === 'wing') poseWing(l, ph, t);
      else if (l.kind === 'tentacle') poseTent(l, ph, t); else poseSimple(l, ph, t);
    }
    for (const F of rig.faces || []) { const G = M.gest(t, F.hI), g = M.mouth(t, F.hI) * F.gape; D[F.jb] = m3mul(D[F.hb], m3axis(F.Z, F.open - g)); attach(F.jb);   // rest is open by F.open; shut is a turn the other way
      if (F.lb != null) { const mv = (F.moves && F.moves.lip) || [-.02, .05, .1];   // how the upper lip or upper jaw travels: forward, up, and its turn. A cat's lip rises and draws back; a shark's upper jaw goes forward and down
        D[F.lb] = m3mul(D[F.hb], m3axis(F.Z, G.snarl * mv[2])); attach(F.lb); Hd[F.lb] = add(Hd[F.lb], m3v(D[F.hb], add(mul(F.Y, G.snarl * F.L * mv[1]), mul(F.X, G.snarl * F.L * mv[0])))); }
      for (const g of F.gills || []) { const pump = F.idle === 'pump' && mo.alive ? .025 + .025 * Math.sin(t * 5.2 - 1.2) : 0;   // gill covers lift on a hinge at their front edge, a little with every breath and a little more in a display.
        D[g.b] = m3mul(D[F.hb], m3axis(F.Y, g.sd * (.09 * G.gill + pump * (1 - G.gill)))); attach(g.b); }   // Only a little: the cover is a thin plate lying on the head, and swung far out it tears. The red of the gills behind it is painted, and that carries the display.
      for (const e of F.ears || []) { const fl = mo.alive ? .25 * Math.pow(Math.max(0, Math.sin(t * .9 + e.sd * 1.9 + F.hI * 2.3)), 24) : 0;   // a flick now and then
        D[e.b] = m3mul(D[F.hb], m3mul(m3axis(F.Z, .95 * G.ears + fl), m3axis(F.X, e.sd * .4 * G.ears))); attach(e.b); } }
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
  M.rearN = M.plan !== 'body' || M.striker ? 0 : stations.length >= 8 ? 3 : stations.length >= 4 ? 2 : stations.length === 3 ? 1 : 0;   // how many pairs of front legs go up in a threat: a spider's two, an ant's one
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

// ── Do the gestures do what is expected of them, and in the expected order? Measured from the bones over time, and judged against
// the animal's own head length, so a house cat and a tiger are held to the same standard. Returns the rows for each gesture.
CH.gestCheck = function (rig, M) {
  if (M.plan && M.plan !== 'cat') return CH.gestCheckWater(rig, M);
  const F = rig.faces && rig.faces[0]; if (!F || !M.gest) return null;
  const keepA = M.act, keepL = M.mo.alive, keepJ = M.jawSet; M.mo.alive = 0; M.jawSet = null; M.act = null;
  const sc = rig.scale || 1, hi = rig.headInfo[0], HL = F.L * sc * 100, cm = v => v * sc * 100, hl = f => (f * HL).toFixed(1) + ' cm', d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], s3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const ang = (a, b) => Math.acos(clamp(d3(a, b) / Math.sqrt(d3(a, a) * d3(b, b)), -1, 1)) * 57.2958, posed = (b, p) => { const r = m3v(rig.D[b], s3(p, rig.bones[b].head)), H = rig.Hd[b]; return [H[0] + r[0], H[1] + r[1], H[2] + r[2]]; };
  const sample = t => { M.pose(0, t); const Dh = rig.D[F.hb], f = M.face(t, 0), e = F.ears && F.ears[0], up0 = e && s3(rig.bones[e.b].tail, rig.bones[e.b].head), lp = F.lb != null ? s3(rig.Hd[F.lb], posed(F.hb, rig.bones[F.lb].head)) : [0, 0, 0];
    return { t, gape: ang(m3v(Dh, F.nA), m3v(rig.D[F.jb], F.nB)), nose: posed(F.hb, hi.tip), lip: cm(Math.hypot(lp[0], lp[1], lp[2])), ear: e ? ang(m3v(rig.D[e.b], up0), m3v(Dh, up0)) : 0, squint: f.squint || 0, pupil: f.pupil || 0, pitch: Math.asin(clamp(m3v(Dh, F.X)[1], -1, 1)) * 57.2958, root: rig.Hd[rig.spine.torso[0]].slice() }; };
  const rest = sample(-1), run = kind => { M.act = { kind, t0: 0 }; const S = []; for (let t = 0; t <= M.gestLen[kind] + .2; t += 1 / 120) S.push(sample(t)); M.act = null; return S; };
  const out = { roar: [], bite: [], bad: 0 }, first = (S, f) => { const s = S.find(f); return s ? s.t : 9; }, max = (S, k) => S.reduce((a, s) => s[k] > a[k] ? s : a);
  { const rows = out.roar, chk = (what, val, ok, exp) => { rows.push({ what, val, ok: !!ok, exp }); if (!ok) out.bad++; };
    const S = run('roar'), pk = max(S, 'gape'), mL = max(S, 'lip').lip, mE = max(S, 'ear').ear, tOpen = first(S, s => s.gape > .9 * pk.gape), tLip = first(S, s => s.lip > .5 * mL), tJaw = first(S, s => s.gape > .5 * pk.gape), tEar = first(S, s => s.ear > .5 * mE);
    const held = S.filter(s => s.gape > .8 * pk.gape).length / 120, fwd = cm(Math.max(...S.map(s => s.nose[0])) - rest.nose[0]), end = S[S.length - 1], sq = max(S, 'squint').squint * .6, pu = max(S, 'pupil').pupil * .6;
    chk('mouth opens to', pk.gape.toFixed(0) + ' deg', pk.gape > 38 && pk.gape < 58, '38 to 58 deg (wide, short of full gape)'); chk('and holds above 80% of that for', held.toFixed(2) + ' s', held > 1.2, 'more than 1.2 s');
    chk('upper lip lifts off the canines by', mL.toFixed(1) + ' cm', mL > .026 * HL, 'more than ' + hl(.026)); chk('lips start before the jaw (half-way times)', tLip.toFixed(2) + ' / ' + tJaw.toFixed(2) + ' s', tLip <= tJaw, 'lip first');
    chk('ears flatten by', mE.toFixed(0) + ' deg', mE > 35, 'more than 35 deg'); chk('ears go back before the mouth is open', tEar.toFixed(2) + ' / ' + tOpen.toFixed(2) + ' s', tEar < tOpen, 'ears first');
    chk('eyes narrow by', (sq * 100).toFixed(0) + '%', sq > .25, 'more than 25% of the opening'); chk('pupils widen by', (pu * 100).toFixed(0) + '%', pu > .3, 'more than 30%');
    chk('nose pushes forward by', fwd.toFixed(0) + ' cm', fwd > .1 * HL, 'more than ' + hl(.1)); chk('head lifts during the roar by', (pk.pitch - rest.pitch).toFixed(0) + ' deg', pk.pitch - rest.pitch > 3, 'more than 3 deg');
    chk('everything is back at the end (gape, lip, ear)', end.gape.toFixed(1) + ' / ' + end.lip.toFixed(1) + ' / ' + end.ear.toFixed(1), end.gape < 1 && end.lip < .1 && end.ear < 1, 'all near zero');
    out.roarSum = 'opens ' + pk.gape.toFixed(0) + '\u00b0 for ' + held.toFixed(1) + ' s; lip up ' + mL.toFixed(1) + ' cm; ears back ' + mE.toFixed(0) + '\u00b0'; }
  { const rows = out.bite, chk = (what, val, ok, exp) => { rows.push({ what, val, ok: !!ok, exp }); if (!ok) out.bad++; };
    const S = run('bite'), far = S.reduce((a, s) => s.nose[0] > a.nose[0] ? s : a), reach = cm(far.nose[0] - rest.nose[0]), back = cm(rest.nose[0] - Math.min(...S.filter(s => s.t < far.t).map(s => s.nose[0]), rest.nose[0])), pk = max(S, 'gape');
    const tShut = first(S, s => s.t > pk.t && s.gape < 5), wide = [...S].reverse().find(s => s.t < tShut && s.gape > .9 * pk.gape), tWide = wide ? wide.t : 0, drop = cm(rest.nose[1] - Math.min(...S.map(s => s.nose[1]))), body = cm(Math.max(...S.map(s => s.root[0])) - rest.root[0]), end = S[S.length - 1];
    const atSnap = S.find(s => s.t >= tShut) || end, rSnap = cm(atSnap.nose[0] - rest.nose[0]);
    chk('rocks back first by', back.toFixed(0) + ' cm', back > .04 * HL, 'more than ' + hl(.04)); chk('then the nose travels forward by', reach.toFixed(0) + ' cm', reach > .42 * HL, 'more than ' + hl(.42) + ' (0.42 head lengths)');
    chk('of which the body itself moves', body.toFixed(0) + ' cm', body > .2 * HL, 'more than ' + hl(.2)); chk('mouth opens on the way in to', pk.gape.toFixed(0) + ' deg', pk.gape > 40, 'more than 40 deg');
    chk('mouth is widest before full reach', pk.t.toFixed(2) + ' / ' + far.t.toFixed(2) + ' s', pk.t <= far.t + .02, 'open first'); chk('jaw snaps from wide to shut in', ((tShut - tWide) * 1000).toFixed(0) + ' ms', tShut - tWide < .12, 'under 120 ms');
    chk('and shuts at full reach (reach at the snap)', rSnap.toFixed(0) + ' cm', rSnap > .85 * reach, 'within 15% of the furthest point'); chk('the head comes down with the bite by', drop.toFixed(0) + ' cm', drop > .13 * HL, 'more than ' + hl(.13));
    chk('everything is back at the end (gape, nose, ear)', end.gape.toFixed(1) + ' / ' + cm(Math.abs(end.nose[0] - rest.nose[0])).toFixed(1) + ' / ' + end.ear.toFixed(1), end.gape < 1 && cm(Math.abs(end.nose[0] - rest.nose[0])) < 1 && end.ear < 1, 'all near zero');
    out.biteSum = 'reaches ' + reach.toFixed(0) + ' cm; jaw shuts in ' + ((tShut - tWide) * 1000).toFixed(0) + ' ms at full reach'; }
  M.act = keepA; M.mo.alive = keepL; M.jawSet = keepJ; M.pose(0, 0); return out;
};

// The same question for the water animals, each held to what its own kind does: the order of a shark's bite, a whale's jaw claps,
// a fish's mouth shot out with the gill covers following, a crab's claws lifted and then struck, an octopus's arms thrown wide.
CH.gestCheckWater = function (rig, M) {
  if (!M.gest || !M.gestLen || !(M.gestLen.bite > 0)) return null;
  const F = rig.faces && rig.faces[0], P = M.plan, keepA = M.act, keepL = M.mo.alive, keepJ = M.jawSet; M.mo.alive = 0; M.jawSet = null; M.act = null;
  const sc = rig.scale || 1, HL = F ? F.L : rig.length * .2, cmv = v => v * sc * 100, d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], s3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const ang = (a, b) => Math.acos(clamp(d3(a, b) / Math.sqrt(d3(a, a) * d3(b, b)), -1, 1)) * 57.2958, turn = (b, p) => { const R = m3mul(m3t(rig.D[p]), rig.D[b]); return Math.acos(clamp((R[0] + R[4] + R[8] - 1) / 2, -1, 1)) * 57.2958; };
  const fin = rig.limbs.find(l => l.kind === 'fin'), claw = rig.limbs.find(l => l.finger), arm = rig.limbs.find(l => l.kind === 'tentacle'), root = rig.spine.torso[0], leg0 = rig.limbs.find(l => l.kind === 'leg' && l.station === rig.stations.length - 1), tipOf = b => { const B = rig.bones[b], r = m3v(rig.D[b], s3(B.tail, B.head)), H = rig.Hd[b]; return [H[0] + r[0], H[1] + r[1], H[2] + r[2]]; };
  const sample = t => { M.pose(0, t); const G = M.gest(t, 0), o = { t, G };
    if (F) { o.g = ang(m3v(rig.D[F.hb], F.nA), m3v(rig.D[F.jb], F.nB)); o.p = Math.asin(clamp(m3v(rig.D[F.hb], F.X)[1], -1, 1)) * 57.2958; o.nose = tipOf(F.hb)[0]; o.nz = tipOf(F.hb)[2];
      if (F.lb != null) { const B = rig.bones[F.lb], r = m3v(rig.D[F.hb], s3(B.head, rig.bones[F.hb].head)), H = rig.Hd[F.hb], q = s3(rig.Hd[F.lb], [H[0] + r[0], H[1] + r[1], H[2] + r[2]]); o.lip = Math.hypot(q[0], q[1], q[2]) / HL * 100; } else o.lip = 0;
      o.gill = F.gills && F.gills[0] ? turn(F.gills[0].b, F.hb) : 0; }
    o.fin = fin ? turn(fin.bones[0], fin.attach) : 0; o.x = rig.Hd[root][0]; o.y = rig.Hd[root][1]; o.leg = leg0 ? rig.Hd[leg0.bones[3]][1] : 0; if (M.striker) o.at = tipOf(M.striker.bones[M.striker.bones.length - 1]);
    if (claw) { o.cy = tipOf(claw.bones[2])[1]; o.cx = tipOf(claw.bones[2])[0]; o.pin = turn(claw.finger.b, claw.bones[2]); } if (arm) o.arm = turn(arm.bones[0], arm.attach);
    return o; };
  const rest = sample(-1), run = kind => { M.act = { kind, t0: 0 }; const S = []; for (let t = 0; t <= M.gestLen[kind] + .15; t += 1 / 240) S.push(sample(t)); M.act = null; return S; };
  const out = { roar: [], bite: [], bad: 0 }, mk = k => (what, val, ok, exp) => { out[k].push({ what, val, ok: !!ok, exp }); if (!ok) out.bad++; }, mx = (S, f) => S.reduce((a, s) => f(s) > f(a) ? s : a), half = (S, f) => { const m = f(mx(S, f)); const s = S.find(q => f(q) > .5 * m); return s ? s.t : 9; };
  const peaks = (S, f, lo, hi) => { let n = 0, up = false; for (const s of S) { const v = f(s); if (!up && v > hi) { up = true; n++; } else if (up && v < lo) up = false; } return n; }, back = (S, f, tol) => Math.abs(f(S[S.length - 1]) - f(rest)) < tol;
  const B = run('bite'), T = run('roar'), cb = mk('bite'), ct = mk('roar');
  if (F) { const gp = mx(B, s => s.g), reach = mx(B, s => s.nose), shut = B.find(s => s.t > gp.t && s.g < 4), wide = [...B].reverse().find(s => shut && s.t < shut.t && s.g > .9 * gp.g);
    const noJaw = F.act && F.act.bite && (F.act.bite.jaw ?? .85) < .5;   /* an elephant's charge or a giraffe's swing is not made with the mouth */
    if (!noJaw) cb('the mouth opens to', gp.g.toFixed(0) + ' deg', gp.g > Math.min(20, .7 * F.gape * 57.3), 'more than ' + Math.min(20, .7 * F.gape * 57.3).toFixed(0) + ' deg'); { const swing = noJaw && F.act.bite.side ? Math.max(...B.map(s => Math.abs(s.nz - rest.nz))) : 0; if (swing) cb('the head is swung sideways by', cmv(swing).toFixed(0) + ' cm', swing > .3 * HL, 'more than ' + cmv(.3 * HL).toFixed(0) + ' cm'); else cb('the animal drives forward by', cmv(reach.nose - rest.nose).toFixed(0) + ' cm', reach.nose - rest.nose > .1 * HL, 'more than ' + cmv(.1 * HL).toFixed(0) + ' cm'); }
    if (shut && wide && !noJaw) cb('the jaws shut in', ((shut.t - wide.t) * 1000).toFixed(0) + ' ms', shut.t - wide.t < .2, 'under 200 ms');
    if (P === 'shark') { const tL = half(B, s => s.p - rest.p), tJ = half(B, s => s.g), tO = half(B, s => s.lip), tR = half(B, s => s.G.roll), down = B.find(s => s.t > mx(B, q => q.p).t && s.p - rest.p < .5 * (mx(B, q => q.p).p - rest.p));
      cb('order: snout lifts, jaw drops, upper jaw comes out', tL.toFixed(2) + ' / ' + tJ.toFixed(2) + ' / ' + tO.toFixed(2) + ' s', tL < tJ && tJ < tO, 'in that order'); cb('the upper jaw travels', mx(B, s => s.lip).lip.toFixed(1) + '% of the head', mx(B, s => s.lip).lip > 3, 'more than 3%');
      cb('the jaws shut before the snout drops', (shut ? shut.t.toFixed(2) : '-') + ' / ' + (down ? down.t.toFixed(2) : '-') + ' s', shut && down && shut.t <= down.t + .02, 'jaws first'); cb('the eyes roll back before the jaws shut', tR.toFixed(2) + ' s', shut && tR < shut.t, 'before ' + (shut ? shut.t.toFixed(2) : '-') + ' s'); }
    if (P === 'fish') { const tJ = mx(B, s => s.g).t, tG = mx(B, s => s.gill).t, on = B.find(s => s.g > .1 * gp.g);
      cb('the upper jaw shoots forward by', mx(B, s => s.lip).lip.toFixed(1) + '% of the head', mx(B, s => s.lip).lip > 5, 'more than 5%'); cb('the gill covers flare after the mouth opens', tJ.toFixed(2) + ' / ' + tG.toFixed(2) + ' s', tG > tJ, 'mouth first');
      if (on && shut) cb('mouth open to mouth shut', ((shut.t - on.t) * 1000).toFixed(0) + ' ms', shut.t - on.t < .4, 'under 400 ms'); }
    cb('everything is back at the end (gape, nose)', B[B.length - 1].g.toFixed(1) + ' deg / ' + cmv(Math.abs(B[B.length - 1].nose - rest.nose)).toFixed(1) + ' cm', back(B, s => s.g, 1) && back(B, s => s.nose, .01 * HL), 'both near zero');
    const tg = mx(T, s => s.g);
    if (F.act) { const h = F.act.threat || {}, dp = mx(T, s => Math.abs(s.p - rest.p)); if ((h.jaw ?? .7) > .08) ct('the mouth is held open at', tg.g.toFixed(0) + ' deg', tg.g > 4, 'more than 4 deg'); if (h.up || h.neck || h.lift) ct('the head turns up or down by', Math.abs(dp.p - rest.p).toFixed(0) + ' deg', Math.abs(dp.p - rest.p) > 2, 'more than 2 deg');
      if (h.ears && F.ears.length) { const e0 = F.ears[0].b; M.pose(0, -1); const a0 = turn(e0, F.hb); M.act = { kind: 'roar', t0: 0 }; M.pose(0, M.gestLen.roar * .5); const a1 = turn(e0, F.hb); M.act = null; M.pose(0, -1); ct('the ears are laid back by', Math.abs(a1 - a0).toFixed(0) + ' deg', Math.abs(a1 - a0) > 8, 'more than 8 deg'); } }
    if (P === 'shark') { ct('the snout is held up by', (mx(T, s => s.p).p - rest.p).toFixed(0) + ' deg', mx(T, s => s.p).p - rest.p > 6, 'more than 6 deg'); if (fin) ct('the pectoral fins are pressed down by', (mx(T, s => s.fin).fin - rest.fin).toFixed(0) + ' deg', mx(T, s => s.fin).fin - rest.fin > 20, 'more than 20 deg');
      ct('the back is arched (the trunk bends by)', (2 * .22 * mx(T, s => s.G.arch).G.arch * 57.3).toFixed(0) + ' deg', mx(T, s => s.G.arch).G.arch > .8, 'more than 20 deg'); ct('the jaws gape', peaks(T, s => s.g, 4, 12) + ' times', peaks(T, s => s.g, 4, 12) >= 2, 'at least twice'); ct('the gills billow', (mx(T, s => s.G.gill).G.gill * 100).toFixed(0) + '%', mx(T, s => s.G.gill).G.gill > .6, 'more than 60%'); }
    if (P === 'whale') { ct('the mouth is held open at', tg.g.toFixed(0) + ' deg', tg.g > 12, 'more than 12 deg'); ct('the jaws are clapped shut', peaks(T, s => -s.g, -10, -3) + ' times', peaks(T, s => -s.g, -10, -3) >= 3, 'at least 3 times'); }
    if (P === 'fish') { const held = T.filter(s => s.G.gill > .8).length / 240; ct('the gill covers lift by', mx(T, s => s.gill).gill.toFixed(0) + ' deg', mx(T, s => s.gill).gill > 3, 'more than 3 deg'); ct('the red of the gills shows for', held.toFixed(1) + ' s', held > 1.5, 'more than 1.5 s'); ct('the mouth is open at', tg.g.toFixed(0) + ' deg', tg.g > 15, 'more than 15 deg'); }
    ct('everything is back at the end (gape, snout)', T[T.length - 1].g.toFixed(1) + ' / ' + (T[T.length - 1].p - rest.p).toFixed(1) + ' deg', back(T, s => s.g, 1) && back(T, s => s.p, 1), 'both near zero');
    out.biteSum = 'opens ' + gp.g.toFixed(0) + '\u00b0, drives ' + cmv(reach.nose - rest.nose).toFixed(0) + ' cm' + (shut && wide ? ', shuts in ' + ((shut.t - wide.t) * 1000).toFixed(0) + ' ms' : ''); out.roarSum = F.act ? ((F.act.threat || {}).jaw > .08 ? 'mouth open ' + tg.g.toFixed(0) + '\u00b0' : 'mouth shut') + ((F.act.threat || {}).snarl ? ', teeth bared' : '') + ((F.act.threat || {}).ears ? ', ears ' + (F.plan === 'elephant' ? 'spread' : 'back') : '') : P === 'shark' ? 'snout up, fins down, back arched, ' + peaks(T, s => s.g, 4, 12) + ' gapes' : P === 'whale' ? 'mouth open ' + tg.g.toFixed(0) + '\u00b0, ' + peaks(T, s => -s.g, -10, -3) + ' jaw claps' : 'gills shown, mouth open ' + tg.g.toFixed(0) + '\u00b0';
  } else if (P === 'crab' && claw) { const up = mx(B, s => s.cy), hit0 = B.find(s => s.G.strike > .02), hit1 = B.find(s => s.G.strike > .98), shutP = B.find(s => hit0 && s.t >= hit0.t && Math.abs(s.pin - rest.pin) < 3 && s.G.pinch < .05);
    cb('the claws are lifted first, by', cmv(up.cy - rest.cy).toFixed(1) + ' cm', up.cy - rest.cy > .02 * rig.length && hit0 && up.t <= hit0.t + .02, 'before the strike'); if (hit0 && hit1) cb('the strike takes', ((hit1.t - hit0.t) * 1000).toFixed(0) + ' ms', hit1.t - hit0.t <= .08, '30 to 60 ms in the shore crab (Ellam 1978)');
    { const op = hit0 ? Math.max(...B.filter(s => s.t < hit0.t).map(s => Math.abs(s.pin - rest.pin))) : 0, sh = hit1 ? Math.abs((B.find(s => s.t >= hit1.t + .03) || B[B.length - 1]).pin - rest.pin) : 99; cb('the pincers are open going in, by', op.toFixed(0) + ' deg', op > 20, 'more than 20 deg'); cb('and shut at the strike, to within', sh.toFixed(0) + ' deg', sh < 8, '8 deg of shut'); } cb('everything is back at the end', cmv(Math.abs(B[B.length - 1].cy - rest.cy)).toFixed(1) + ' cm', back(B, s => s.cy, .01 * rig.length), 'near zero');
    ct('the claws are raised by', cmv(mx(T, s => s.cy).cy - rest.cy).toFixed(1) + ' cm', mx(T, s => s.cy).cy - rest.cy > .03 * rig.length, 'more than ' + cmv(.03 * rig.length).toFixed(1) + ' cm'); { const op = Math.max(...T.map(s => Math.abs(s.pin - rest.pin))); ct('the pincers are held open by', op.toFixed(0) + ' deg', op > 20, 'more than 20 deg'); }
    ct('the body is raised on its legs by', cmv(mx(T, s => s.y).y - rest.y).toFixed(1) + ' cm', mx(T, s => s.y).y - rest.y > .01 * rig.length, 'more than ' + cmv(.01 * rig.length).toFixed(1) + ' cm'); ct('everything is back at the end', cmv(Math.abs(T[T.length - 1].cy - rest.cy)).toFixed(1) + ' cm', back(T, s => s.cy, .01 * rig.length), 'near zero');
    out.biteSum = 'claws up, strike in ' + (hit0 && hit1 ? ((hit1.t - hit0.t) * 1000).toFixed(0) : '-') + ' ms'; out.roarSum = 'claws raised ' + cmv(mx(T, s => s.cy).cy - rest.cy).toFixed(0) + ' cm, open, body up';
  } else if (P === 'octopus' && arm) { const far = mx(B, s => s.x), open = mx(B, s => s.arm);
    cb('it gathers, then shoots forward by', cmv(far.x - rest.x).toFixed(1) + ' cm', far.x - rest.x > .05 * rig.length, 'more than ' + cmv(.05 * rig.length).toFixed(1) + ' cm'); cb('the arms open on the way in, by', (open.arm - rest.arm).toFixed(0) + ' deg', open.arm - rest.arm > 25 && open.t <= far.t + .1, 'more than 25 deg, before it arrives');
    cb('then close round the prey', (mx(B.filter(s => s.t > open.t), s => -s.arm).arm - rest.arm).toFixed(0) + ' deg from rest', mx(B.filter(s => s.t > open.t), s => -s.arm).arm < rest.arm + 5, 'at or inside the resting spread'); cb('everything is back at the end', cmv(Math.abs(B[B.length - 1].x - rest.x)).toFixed(1) + ' cm', back(B, s => s.x, .01 * rig.length) && back(B, s => s.arm, 2), 'near zero');
    ct('the arms are spread by', (mx(T, s => s.arm).arm - rest.arm).toFixed(0) + ' deg', mx(T, s => s.arm).arm - rest.arm > 30, 'more than 30 deg'); ct('the skin darkens', (mx(T, s => s.G.dark).G.dark * 100).toFixed(0) + '%', mx(T, s => s.G.dark).G.dark > .7, 'more than 70%'); ct('it stands taller by', cmv(mx(T, s => s.y).y - rest.y).toFixed(1) + ' cm', mx(T, s => s.y).y - rest.y > .02 * rig.length, 'more than ' + cmv(.02 * rig.length).toFixed(1) + ' cm');
    ct('everything is back at the end', (T[T.length - 1].arm - rest.arm).toFixed(1) + ' deg', back(T, s => s.arm, 2), 'near zero');
    out.biteSum = 'shoots ' + cmv(far.x - rest.x).toFixed(0) + ' cm, arms open ' + (open.arm - rest.arm).toFixed(0) + '\u00b0 then close'; out.roarSum = 'arms spread ' + (mx(T, s => s.arm).arm - rest.arm).toFixed(0) + '\u00b0, dark, taller'; }
  else if (P === 'body') { const up = mx(T, s => s.y), lg = mx(T, s => s.leg), fw = mx(B, s => s.x), lb = mx(B, s => s.leg), hit = B.find(s => s.G.strike > .5);
    const arm0 = M.striker, aD = s => arm0 ? Math.hypot(...s3(s.at, rest.at)) : 0, am = arm0 ? mx(T, aD) : null;
    if (arm0) ct('the grasping arms are held out by', cmv(aD(am)).toFixed(1) + ' cm', aD(am) > .03 * rig.length, 'more than ' + cmv(.03 * rig.length).toFixed(1) + ' cm'); else ct('the body is lifted by', cmv(up.y - rest.y).toFixed(1) + ' cm', up.y - rest.y > .01 * rig.length, 'more than ' + cmv(.01 * rig.length).toFixed(1) + ' cm'); if (M.rearN) ct('the front legs are raised by', cmv(lg.leg - rest.leg).toFixed(1) + ' cm', lg.leg - rest.leg > .03 * rig.length, 'more than ' + cmv(.03 * rig.length).toFixed(1) + ' cm');
    ct('everything is back at the end', cmv(Math.abs(T[T.length - 1].y - rest.y)).toFixed(2) + ' cm', back(T, s => s.y, .003 * rig.length), 'near zero');
    cb('the animal drives forward by', cmv(fw.x - rest.x).toFixed(1) + ' cm', fw.x - rest.x > .04 * rig.length, 'more than ' + cmv(.04 * rig.length).toFixed(1) + ' cm'); if (M.rearN) cb('the front legs go up first, by', cmv(lb.leg - rest.leg).toFixed(1) + ' cm', lb.leg - rest.leg > .03 * rig.length && hit && lb.t <= hit.t + .02, 'before the strike');
    cb('everything is back at the end', cmv(Math.abs(B[B.length - 1].x - rest.x)).toFixed(2) + ' cm', back(B, s => s.x, .003 * rig.length), 'near zero');
    out.biteSum = (M.rearN ? 'front legs up, ' : M.striker ? 'arms thrown out, ' : '') + 'drives ' + cmv(fw.x - rest.x).toFixed(1) + ' cm'; out.roarSum = 'body lifted ' + cmv(up.y - rest.y).toFixed(1) + ' cm' + (M.rearN ? ', front legs raised' : M.striker ? ', arms held up' : ''); }
  M.act = keepA; M.mo.alive = keepL; M.jawSet = keepJ; M.pose(0, 0); return out;
};
