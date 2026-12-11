// Motion lab: measures what a gait actually does over one stride and sets it beside measurements of real animals.
// usage: node test/motion.js [creature gait ...]   (no arguments: the reference set, then the liveliness table)
//
// Reference values
//   R22  Rhodin et al. 2022, "Timing of Vertical Head, Withers and Pelvis Movements Relative to the Footfalls in
//        Different Equine Gaits and Breeds", Animals 12(21). Warmblood horses in hand, body-mounted sensors.
//   J22  Jobst, Zsoldos & Licka, "Trunk kinematics and limb movement of horses walking backwards and forwards in
//        hand and lifting a single limb" (forward walk; hoof height as % of withers height).
// Lengths are given as a share of withers height. R22 reports millimetres; a withers height of 1.62 m is ASSUMED here
// for a Warmblood, so those shares carry that assumption.
const CH = require('./load')();
const HW = 1620, REF = {
  'horse walk': { withers: [33.4 / HW, 'R22'], pelvis: [78.8 / HW, 'R22'], head: [117.1 / HW, 'R22'], withersMaxAt: [[.42, .48], 'R22'], pelvisMaxAt: [[.51, .57], 'R22'], headMinAt: [[.46, .48], 'R22'], headMaxAt: [[.86, .88], 'R22'],
    hoofFore: [.0426, 'J22'], hoofHind: [.0375, 'J22'], backFlex: [5.6, 'J22'], backBend: [5.8, 'J22'], stride: [1.3, 'R22'], duty: [[.57, .65], 'R22'] },
  'horse trot': { withers: [92.2 / HW, 'R22'], pelvis: [89.1 / HW, 'R22'], head: [78.1 / HW, 'R22'], withersMinAt: [[.39, .42], 'R22'], pelvisMinAt: [[.37, .45], 'R22'], headMinAt: [[.39, .46], 'R22'], stride: [.78, 'R22'] },
};
const N = 120, rng = a => Math.max(...a) - Math.min(...a), argmax = a => a.indexOf(Math.max(...a)), argmin = a => a.indexOf(Math.min(...a)), frac = x => x - Math.floor(x);
function measure(name, gait) {
  const g = CH.resolve({ base: name }), rig = CH.buildRig(g.body), M = CH.makeMotion(rig, Object.assign({}, g.motion, gait ? { gait } : {}, { alive: 0 })), sp = rig.spine, B = rig.bones;
  const pel = sp.torso[0], che = sp.torso[sp.torso.length - 1], mid = sp.torso[Math.floor(sp.torso.length / 2)], hd = sp.necks[0] ? sp.necks[0].head : che, tl = sp.tail || [];
  const tip = i => { const b = B[i], r = [b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]], d = rig.D[i], p = rig.Hd[i]; return [p[0] + d[0] * r[0] + d[3] * r[1] + d[6] * r[2], p[1] + d[1] * r[0] + d[4] * r[1] + d[7] * r[2], p[2] + d[2] * r[0] + d[5] * r[1] + d[8] * r[2]]; };
  const T = rig.body.torso, rF = Array.isArray(T.r) ? T.r[T.r.length - 1] : T.r, hw = B[che].tail[1] + rF * (Array.isArray(T.asp) ? T.asp[T.asp.length - 1] : T.asp || 1);
  const legs = rig.limbs.filter(l => l.kind === 'leg'), nSt = rig.stations.length, fore = legs.find(l => l.station === nSt - 1 && l.side < 0) || legs[0], hind = legs.find(l => l.station === 0 && l.side < 0) || legs[0];
  const S = { wY: [], pY: [], hY: [], pZ: [], hRel: [], flex: [], bend: [], fore: [], hind: [], tail: tl.map(() => []), knee: [], ankle: [] };
  const ang = (a, b, c, i, j) => { const u = [a[i] - b[i], a[j] - b[j]], v = [c[i] - b[i], c[j] - b[j]]; const a2 = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 57.2958; return ((a2 + 360) % 360) - 180; };   // deviation from a straight back
  const ang3 = (a, b, c) => { const u = [0, 1, 2].map(k => a[k] - b[k]), v = [0, 1, 2].map(k => c[k] - b[k]); return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)))) * 57.2958; };
  for (let i = 0; i < N; i++) {
    M.pose(i / N, 0); const p = rig.Hd[pel].slice(), w = tip(che), m = rig.Hd[mid].slice(), H = tip(hd);
    S.pY.push(p[1]); S.wY.push(w[1]); S.hY.push(H[1]); S.pZ.push(p[2]); S.hRel.push(H[1] - w[1]); S.flex.push(ang(p, m, w, 0, 1)); S.bend.push(ang(p, m, w, 0, 2));
    S.fore.push(fore && fore.cur ? fore.cur.ball[1] - fore.home[1] : 0); S.hind.push(hind && hind.cur ? hind.cur.ball[1] - hind.home[1] : 0);
    if (hind && hind.bones) { const J = hind.bones.map(b => rig.Hd[b]).concat([tip(hind.bones[3])]); S.knee.push(ang3(J[0], J[1], J[2])); S.ankle.push(ang3(J[1], J[2], J[3])); }
    tl.forEach((b, j) => S.tail[j].push(Math.atan2(rig.D[b][2], rig.D[b][0])));
  }
  const inStance = (l, i) => legs.filter(q => q.station === l.station).map(q => frac(i / N + q.off) / M.beta).filter(u => u <= 1.0001);   // position in the stance of whichever leg of that pair is on the ground
  const phaseOf = a => { let c = 0, s = 0; const m = a.reduce((x, y) => x + y, 0) / N; let best = [0, 0]; for (let k = 1; k <= 3; k++) { c = 0; s = 0; for (let i = 0; i < N; i++) { c += (a[i] - m) * Math.cos(2 * Math.PI * k * i / N); s += (a[i] - m) * Math.sin(2 * Math.PI * k * i / N); } if (c * c + s * s > best[0]) best = [c * c + s * s, Math.atan2(s, c) / (2 * Math.PI * k)]; } return best[1]; };
  let lag = null; if (tl.length > 3 && rng(S.tail[0]) > 1e-4 && rng(S.tail[tl.length - 1]) > 1e-4) { lag = frac(phaseOf(S.tail[tl.length - 1]) - phaseOf(S.tail[0]) + .5) - .5; }
  return { name, gait: M.name, hw, sc: rig.scale, M,
    withers: rng(S.wY) / hw, pelvis: rng(S.pY) / hw, head: rng(S.hY) / hw, sideways: rng(S.pZ) / hw, headRel: rng(S.hRel) / hw,
    withersMaxAt: inStance(fore, argmax(S.wY)), withersMinAt: inStance(fore, argmin(S.wY)), pelvisMaxAt: inStance(hind, argmax(S.pY)), pelvisMinAt: inStance(hind, argmin(S.pY)), headMinAt: inStance(fore, argmin(S.hY)), headMaxAt: inStance(fore, argmax(S.hY)),
    hoofFore: Math.max(...S.fore) / hw, hoofHind: Math.max(...S.hind) / hw, backFlex: rng(S.flex), backBend: rng(S.bend), stride: M.T, duty: M.beta, tailLag: lag, knee: S.knee.length ? rng(S.knee) : 0, ankle: S.ankle.length ? rng(S.ankle) : 0 };
}
const pct = x => (x * 100).toFixed(1) + '%', fmt = (k, v) => /At$|duty/.test(k) ? v.toFixed(2) : /back/.test(k) ? v.toFixed(1) + '°' : k === 'stride' ? v.toFixed(2) + ' s' : pct(v);
function compare(key) {
  const [name, gait] = key.split(' '), m = measure(name, gait), ref = REF[key]; let pass = 0, n = 0;
  console.log(`\n${key}   (speed ${(m.M.v * m.sc).toFixed(2)} m/s)`);
  for (const k in ref) { const [r, src] = ref[k], band = Array.isArray(r); let v = m[k], ok;
    if (Array.isArray(v)) { const c = (r[0] + r[1]) / 2; v = v.length ? v.reduce((a, b) => Math.abs(b - c) < Math.abs(a - c) ? b : a) : NaN; }   // an event can fall in two overlapping stances: take the one the paper counts from
    if (band) { const pad = /At$/.test(k) ? .08 : .02; ok = v >= r[0] - pad && v <= r[1] + pad; } else ok = Math.abs(v - r) <= Math.abs(r) * (k === 'stride' ? .2 : .3);
    n++; if (ok) pass++;
    console.log(`  ${ok ? 'ok ' : 'OFF'} ${k.padEnd(13)} real ${(band ? r.map(x => fmt(k, x)).join('–') : fmt(k, r)).padEnd(13)} engine ${fmt(k, v).padEnd(8)} ${src}`); }
  return [pass, n];
}
const args = process.argv.slice(2);
if (args.length) { for (let i = 0; i < args.length; i += 2) { const m = measure(args[i], args[i + 1]); delete m.M; console.log(JSON.stringify(m, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v)); } }
else {
  let P = 0, T = 0; for (const k in REF) { const [p, n] = compare(k); P += p; T += n; }
  console.log(`\nreference checks: ${P}/${T} within tolerance (lengths ±30%, timing ±0.08 of a stance)\n`);
  console.log('liveliness (no direct reference; shares of withers height)');
  for (const [n, g] of [['horse', 'walk'], ['wolf', 'walk'], ['tiger', 'walk'], ['elephant', 'walk'], ['giraffe', 'walk'], ['wolf', 'trot'], ['raptor', 'walk'], ['ostrich', 'walk'], ['golem', 'walk']]) { const m = measure(n, g);
    console.log(`  ${(n + ' ' + m.gait).padEnd(15)} withers ${pct(m.withers).padStart(5)} pelvis ${pct(m.pelvis).padStart(5)} head ${pct(m.head).padStart(5)} head-vs-withers ${pct(m.headRel).padStart(5)} sideways ${pct(m.sideways).padStart(5)} step ${pct(m.hoofFore).padStart(5)} back ${m.backFlex.toFixed(1).padStart(4)}°/${m.backBend.toFixed(1).padStart(4)}° knee ${m.knee.toFixed(0).padStart(3)}° hock ${m.ankle.toFixed(0).padStart(3)}° tail lag ${m.tailLag == null ? '  -' : m.tailLag.toFixed(2)}`); }
}
