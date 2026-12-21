// ───────────────────────── interface ─────────────────────────
CH.startApp = function (saved) {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const el = (tag, at, ...kids) => { const e = document.createElement(tag); for (const k in at || {}) { if (k === 'class') e.className = at[k]; else if (k === 'text') e.textContent = at[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]); else if (at[k] != null) e.setAttribute(k, at[k]); } for (const c of kids) if (c != null) e.append(c); return e; };
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const small = Math.min(window.innerWidth, window.innerHeight) < 620 || (navigator.maxTouchPoints > 1 && window.innerWidth < 1000);
  // Crash guard. A boot counter is written before anything heavy runs and cleared once frames are flowing.
  // If the last load never got that far, this one starts lighter: 1 = light (no fur or shadows, small shaders), 2 = safe (plain skinning too).
  if (!CH._boot) {
    const hash = (location.hash || '').slice(1), fails = +(store.get('chimera.boot') || 0), kept = +(store.get('chimera.level') || 0);
    CH._boot = { level: hash === 'safe' ? 2 : hash === 'light' ? 1 : hash === 'full' && !fails ? 0 : Math.min(2, kept + fails), fails, forced: hash === 'safe' || hash === 'light' };
    store.set('chimera.boot', String(fails + 1)); setTimeout(() => CH.startApp(saved), 160); return;
  }
  const level = CH._boot.level, canvas = $('#view'); let R = null;
  const relaunch = lv => { store.set('chimera.level', String(lv)); store.set('chimera.boot', '0'); location.reload(); };
  try { R = CH.createRenderer(canvas, { level, aa: level === 0, shadow: small || level ? 512 : 1024, dpr: level ? 1.25 : 1.5, cpuNoise: /cpunoise/.test(location.hash) }); }
  catch (e) { console.error(e); if (level < 2) { relaunch(level + 1); return; } $('#busy').hidden = false; $('#busy b').textContent = 'The graphics driver on this device rejected the shaders, even in safe mode'; return; }
  if (!R) { $('#busy').hidden = false; $('#busy b').textContent = 'This browser has no WebGL 2, which the engine needs to run'; return; }
  const Q = level ? { nodes: 4.5e5, verts: 10000 } : small ? { nodes: 7e5, verts: 16000 } : { nodes: 1.4e6, verts: 32000 };
  const shellsMax = level ? 0 : small ? 6 : 10; R.shells = 0; if (small && !level) R.scale = .8; if (level) { R.shadows = 0; $('#x-shadow').checked = false; }
  if (level) { $('#mode').hidden = false; $('#mode span').textContent = (level === 2 ? 'Safe mode: plain skinning, no fur, shadows or fine grain' : 'Light mode: fur, shadows and some surface detail are off') + (CH._boot.forced ? '.' : ', because the last load did not finish.'); $('#mode button').onclick = () => relaunch(0); }
  const S = { spec: { base: 'tiger' }, g: null, rig: null, geo: null, M: null, lab: null, phase: 0, time: 0, playing: true, speed: 0, hold: { body: false, skin: false, motion: false }, bodyKey: '', note: null, splice: { a: 'tiger', b: 'eagle', picks: { head: 'B', neck: 'B', body: 'A', legs: 'A', tail: 'A', wings: 'B', skin: 'A' } }, seed: 1 };
  if (saved && saved.spec) S.spec = saved.spec; else { try { const s = JSON.parse(localStorage.getItem('chimera.spec') || 'null'); if (s && typeof s === 'object') S.spec = s; } catch (e) { } }
  let sampleFn = null, downloads = null, buildToken = 0, labTimer = 0, cap = shellsMax, scaleCap = 1; const standalone = !(window.claude && window.claude.use);
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  const busy = t => { $('#busy').hidden = !t; if (t) $('#busy b').textContent = t; };
  const toast = (t, ms) => { const o = $('#toast'); o.textContent = t; o.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => o.hidden = true, ms || 3200); };
  const fmtMass = m => m >= 1000 ? (m / 1000).toFixed(1) + ' t' : m >= 1 ? m.toFixed(m < 10 ? 1 : 0) + ' kg' : m >= .001 ? (m * 1000).toFixed(m < .01 ? 1 : 0) + ' g' : (m * 1e6).toFixed(1) + ' mg';
  const fmtLen = m => m >= 1 ? m.toFixed(2) + ' m' : m >= .01 ? (m * 100).toFixed(1) + ' cm' : (m * 1000).toFixed(1) + ' mm';

  // ── apply a spec: rebuild only what changed
  async function apply(reason) {
    const tok = ++buildToken; let g;
    try { g = CH.resolve(S.spec); } catch (e) { toast('That combination could not be resolved: ' + e.message); return; }
    const key = JSON.stringify(g.body);
    if (key !== S.bodyKey) {
      busy('Growing the skeleton'); await nextFrame(); if (tok !== buildToken) return;
      try {
        const t0 = performance.now(), rig = CH.buildRig(g.body); rig.density = CH.density(g.skin); CH.fit(rig, Q.nodes, Q.verts);
        busy('Condensing flesh on the bones'); await nextFrame(); if (tok !== buildToken) return;
        let m = CH.mesh(rig.P, rig.nP, rig.K0, rig.h);
        if (m.pos.length / 3 > Q.verts * 1.3) { CH.thicken(rig, rig.h * Math.sqrt(m.pos.length / 3 / (Q.verts * 1.05))); m = CH.mesh(rig.P, rig.nP, rig.K0, rig.h); }
        busy('Knitting skin to bone'); await nextFrame(); if (tok !== buildToken) return;
        const geo = CH.skin(rig, m); rig.stats = { verts: geo.V, tris: geo.idx.length / 3, bones: rig.bones.length, prims: rig.nP, ms: Math.round(performance.now() - t0) };
        S.rig = rig; S.geo = geo; S.bodyKey = key; R.setCreature(rig, geo); S.frameKey = '';
      } catch (e) { busy(''); toast('This body could not be built: ' + e.message); console.error(e); return; }
    }
    S.g = g; const rig = S.rig; rig.density = CH.density(g.skin); rig.massKg = Math.abs(rig.volume) * Math.pow(rig.scale, 3) * 1000 * rig.density; rig.breathT = clamp(1.5 * Math.pow(rig.massKg, .26), .45, 7);
    R.setSkin(g.skin, rig);
    const mKey = key + JSON.stringify(g.motion) + (g.motion.gait === 'fly' || g.body.gait === 'fly' ? rig.density : ''), moved = mKey !== S.motionKey;
    if (moved) { S.motionKey = mKey; S.M = CH.makeMotion(rig, Object.assign({}, g.motion)); }
    { const gn = (S.M && S.M.gestName) || {}, has = S.M && S.M.gestLen && S.M.gestLen.bite > 0;   // the two gestures, named for what this animal does: a cat roars, a shark threatens, a crab pinches
      $('#mouth-row').hidden = !has; $('#roar').textContent = gn.roar || 'Roar'; $('#bite').textContent = gn.bite || 'Bite'; if ($('#jaw-row')) $('#jaw-row').hidden = !(rig.faces && rig.faces.length); }
    R.env = (S.M.mode === 'swim' || S.M.mode === 'jet') && g.body.habitat ? 'water' : g.body.habitat === 'water' ? 'water' : 'land';
    const unit = [1e-3, 1e-2, .1, 1, 10].map(u => u / rig.scale), gsz = unit.find(u => u > R.skin.Girth * 1.2) || unit[4]; R.grid = gsz; S.gridM = gsz * rig.scale;
    if (moved) { R.feet = []; S.prevContact = []; }
    if (S.frameKey !== key + S.M.mode) { S.frameKey = key + S.M.mode; const b = CH.posedBounds(rig, S.M); R.bounds(b.lo, b.hi); R.fit(canvas.clientWidth / Math.max(1, canvas.clientHeight)); S.zoom0 = R.cam.dist; }
    busy(''); try { localStorage.setItem('chimera.spec', JSON.stringify(S.spec)); } catch (e) { }
    paint(); if (moved || !S.lab) { clearTimeout(labTimer); labTimer = setTimeout(runLab, 80); }
  }
  function runLab() { if (!S.rig) return; try { S.lab = CH.lab(S.rig, S.M, S.geo); } catch (e) { console.error(e); S.lab = null; }
    // and one check that is about looks, not motion: does the head wear the same coat as the body?
    try { const C = S.lab && R.coherence && R.coherence({ phase: S.phase, time: S.time, face: S.M.face ? S.M.face(S.time, 0) : null, redraw: 1 });
      if (C && C.zones.length > 1) { const z = C.zones.slice().reverse(), cmf = v => (v * 100).toFixed(v < .1 ? 1 : 0), sp = z.filter(q => q.spacing).map(q => cmf(q.spacing)).join(' > '), fur = z.map(q => cmf(q.fur)).join(' > ');
        S.lab.rows.push({ k: 'coat, trunk to face', note: C.problems[0] || (C.notes[0] ? 'by design: ' + C.notes[0] : 'marks, ground colour and fur change by steps'), v: (sp ? 'marks every ' + sp + ' cm' : 'no marks to compare') + (S.g.skin.furLen > 0 ? '; fur ' + fur + ' cm' : ''), exp: 'steps, not jumps', ok: C.problems.length ? 'warn' : 'ok' }); } } catch (e) { console.error(e); }
    // and the gestures of an animal with a face: do a roar and a bite happen in the right order, at the right size?
    // the mouth against the real animal: where it sits, how big it is, the teeth, how the bite goes
    try { const A = S.lab && CH.mouthCheck && CH.mouthCheck(S.rig, S.M); if (A) { const off = A.rows.filter(r => !r.ok); S.lab.rows.push({ k: 'mouth, against a ' + A.name, note: off.length ? off[0].what + ': ' + off[0].got + ', measured ' + off[0].want : A.rows.length + ' measurements within tolerance (' + A.src + ')', v: A.rows.slice(0, 3).map(r => r.got).join(', '), exp: A.rows.slice(0, 3).map(r => r.want).join(', '), ok: off.length ? 'warn' : 'ok' }); } } catch (e) { console.error(e); }
    try { const G = S.lab && CH.gestCheck && CH.gestCheck(S.rig, S.M); if (G) for (const k of ['roar', 'bite']) { const off = G[k].filter(r => !r.ok); S.lab.rows.push({ k, note: off.length ? off[0].what + ' ' + off[0].val + ', expected ' + off[0].exp : G[k].length + ' timing and size checks pass', v: G[k + 'Sum'], exp: k === 'roar' ? 'lips and ears lead, wide, held' : 'back, lunge, snap at full reach', ok: off.length ? 'warn' : 'ok' }); } } catch (e) { console.error(e); }
    paintLab(); }

  // ── summon from words
  function mergeSpec(p) {
    const cur = S.spec, n = {};
    if (S.hold.body) { for (const k of ['base', 'design', 'splice', 'picks', 'grafts', 'mods', 'add', 'body', 'centaur', 'naga', 'bodyP', 'latin']) if (cur[k] != null) n[k] = cur[k]; }
    else { for (const k of ['base', 'splice', 'picks', 'grafts', 'centaur', 'naga']) if (p[k] != null) n[k] = p[k]; n.mods = p.mods || {}; n.add = p.add || {}; if (!n.base && !n.splice) { n.base = cur.base; if (cur.splice) { n.splice = cur.splice; n.picks = cur.picks; } } }
    if (S.hold.skin) { for (const k of ['skinDonor', 'skinP']) if (cur[k] != null) n[k] = cur[k]; if (!cur.skinDonor && !S.hold.body && S.g) { n.skinP = Object.assign({}, S.g.skin); } } else { if (p.skinDonor) n.skinDonor = p.skinDonor; n.skinP = p.skinP || {}; }
    if (S.hold.motion) { for (const k of ['motionDonor', 'motion']) if (cur[k] != null) n[k] = cur[k]; if (!S.hold.body && S.g) n.motion = Object.assign({}, S.g.motion); } else { if (p.motionDonor) n.motionDonor = p.motionDonor; n.motion = p.motion || {}; }
    return n;
  }
  function summon(text) {
    const p = CH.parse(text);
    if (!p.hits) { toast('No creature, skin or gait recognised in that. Try "a six-legged zebra-striped wolf that gallops".'); return false; }
    S.note = p.note; S.spec = mergeSpec(p); apply(); return true;
  }
  // Ask Claude designs the whole animal: body regions, limbs and their jobs, posture, skin and gait. The page then builds
  // the skeleton, tells Claude in words what came out wrong (legs that cannot reach the ground, an impossible gait) and lets it correct once.
  async function askClaude(text) {
    if (!sampleFn || askClaude.busy) return;
    const btn = $('#ask'), say = t => { btn.textContent = t; }; askClaude.busy = true; btn.disabled = true;
    const ask = async (prompt, label) => { say(label); const r = await sampleFn(prompt, { modelTier: 'default', cache: false, onText: o => { const n = o && o.text ? o.text.length : 0; if (n > 40) say(label.replace('…', '') + ' ' + Math.min(99, Math.round(n / 24)) + '%'); } }); return (r && r.text) || ''; };
    try {
      let d = null, chk = null, err = null;
      try { d = CH.readDesign(await ask(CH.designPrompt(text), 'Studying anatomy…')); chk = CH.checkDesign(d); } catch (e) { if (e && e.code) throw e; err = e; }
      if (err || chk.problems.length) { // one correction round, with the engine's own findings
        const problems = err ? [String(err.message || err)] : chk.problems;
        try { const d2 = CH.readDesign(await ask(CH.designPrompt(text, d || { note: 'no usable design' }, problems), 'Correcting…')), c2 = CH.checkDesign(d2); if (c2.ok && (!chk || !chk.ok || c2.problems.length <= chk.problems.length)) { d = d2; chk = c2; } } catch (e) { if (e && e.code) throw e; }
      }
      if (!d || !chk || !chk.ok) throw new Error('no usable design');
      say('Growing…'); const v = chk.design;
      S.note = { body: [v.name].concat(chk.facts.slice(0, 2)), skin: [v.skin.surface, v.skin.pattern !== 'none' && v.skin.pattern].filter(Boolean), motion: [chk.facts[2]].filter(Boolean), via: 'Claude' };
      S.spec = { design: d }; await apply(); remember(d);
      if (v.notes) toast(v.notes, 9000);
    } catch (e) {
      if (e && e.code === 'not_granted') { sampleFn = null; btn.hidden = true; }
      toast(e && e.code === 'rate_limited' ? 'Claude is busy. Try again in a moment.' : 'Claude could not design that. The built-in reader will try instead.'); if (!(e && e.code === 'rate_limited')) summon(text);
    }
    askClaude.busy = false; btn.disabled = false; btn.textContent = 'Ask Claude';
  }
  // creatures Claude designed stay in this browser's bestiary, and the prompt reader knows their names
  const BUILTIN = new Set(CH.presets), learned = [];
  const beastBtn = n => el('button', { class: 'beast', 'data-n': n, onclick: () => { S.note = null; S.spec = BUILTIN.has(n) ? { base: n } : { design: JSON.parse(JSON.stringify(CH.DESIGNS[n])) }; if (S.hold.skin && S.g) S.spec.skinP = Object.assign({}, S.g.skin); if (S.hold.motion && S.g) S.spec.motion = Object.assign({}, S.g.motion); apply(); } }, el('i', { text: (CH.LEX[n].latin || (CH.DESIGNS[CH.LEX[n].design] || {}).latin || (CH.BASES[n] || {}).latin || ['', ''])[0] }), el('b', { text: BUILTIN.has(n) ? n : String((CH.DESIGNS[n] || {}).name || n).slice(0, 24) }));
  function remember(d) {
    try {
      const had = Object.keys(CH.DESIGNS), key = CH.learn(d.name, d); if (!key) return;
      const i = learned.findIndex(q => q.key === key); if (i >= 0) learned.splice(i, 1); learned.push({ key, d }); while (learned.length > 24) learned.shift();
      store.set('chimera.learned', JSON.stringify(learned.map(q => q.d)));
      if (!had.includes(key) && $('#bestiary').children.length) { $('#bestiary').append(beastBtn(key)); for (const id of ['#sp-a', '#sp-b']) $(id).append(el('option', { value: key, text: key })); }
    } catch (e) { }
  }
  try { for (const d of JSON.parse(store.get('chimera.learned') || '[]')) { try { const key = CH.learn(d.name, d); if (key) learned.push({ key, d }); } catch (e) { } } } catch (e) { }

  // ── painting the panels
  const chip = (t, cls) => el('span', { class: 'chip ' + (cls || ''), text: t });
  function paint() {
    const g = S.g, rig = S.rig, M = S.M;
    $('#latin').textContent = g.latin.join(' '); $('#common').textContent = g.name + ' · ' + fmtMass(rig.massKg) + ' · ' + fmtLen(rig.length * rig.scale) + ' long';
    const note = S.note || { body: [g.name], skin: [], motion: [] }, lanes = { body: note.body.length ? note.body : [g.name], skin: note.skin.length ? note.skin : [g.skin.surface + (g.skin.pattern !== 'none' ? ', ' + g.skin.pattern : '')], motion: note.motion.length ? note.motion : [M.G && M.mode === 'gait' ? M.G.label : M.mode] };
    for (const k of ['body', 'skin', 'motion']) { const c = $('#lane-' + k + ' .chips'); c.replaceChildren(...lanes[k].map(t => chip(t)), !(S.note && S.note[k].length) && k !== 'body' ? chip('follows the body', 'ghost') : ''); $('#lane-' + k + ' button').setAttribute('aria-pressed', S.hold[k]); $('#lane-' + k + ' button').textContent = S.hold[k] ? 'held' : 'linked'; }
    // body controls
    const m = S.spec.mods || {}; for (const [k] of BODY) { const i = $('#b-' + k); if (i) { const v = k === 'flesh' ? (m.flesh ?? g.body.flesh ?? .3) : (m[k] ?? 1); i.value = k === 'size' ? Math.log(v) : v; i.nextElementSibling.textContent = k === 'size' ? fmtLen(rig.length * rig.scale) : v.toFixed(2); } }
    const legs = rig.limbs.filter(l => l.kind === 'leg').length; $('#n-legs').textContent = legs; $('#n-heads').textContent = g.body.heads || 1;
    const has = { wings: rig.limbs.some(l => l.kind === 'wing') ? (rig.limbs.find(l => l.kind === 'wing').spec.type) : '', horns: g.body.head && g.body.head.horn ? g.body.head.horn.n : 0, spines: (g.body.dorsal || []).some(d => d.type === 'spines'), sail: (g.body.dorsal || []).some(d => d.type === 'sail'), tusks: !!(g.body.head && g.body.head.tusk), mane: !!(g.body.neck && g.body.neck.mane > 2), arms: rig.limbs.some(l => l.kind === 'arm') };
    $$('#toggles button').forEach(b => { const k = b.dataset.k, v = has[k]; b.setAttribute('aria-pressed', !!v); b.textContent = k === 'wings' ? (v ? v + ' wings' : 'wings') : k === 'horns' ? (v ? v + (v > 1 ? ' horns' : ' horn') : 'horns') : k; });
    // skin controls
    const sk = g.skin; $('#s-surface').value = sk.surface; $('#s-pattern').value = sk.pattern || 'none';
    for (const k of ['base', 'belly', 'pat', 'eye', 'keratin', 'glowC']) $('#c-' + k).value = sk[k] || ({ belly: sk.base, pat: '#111111', eye: '#c8922e', keratin: '#3a342c', glowC: sk.pat || '#ffffff' })[k];
    for (const [k, , a, b, d] of SKIN) { const i = $('#s-' + k); i.value = sk[k] ?? d; i.nextElementSibling.textContent = (+i.value).toFixed(2); }
    // motion controls
    const gs = $('#m-gait'); gs.replaceChildren(...M.valid.map(n => el('option', { value: n, text: CH.GAITS[n] ? CH.GAITS[n].label : { swim: 'swim', slither: 'slither', fly: 'flapping flight', jet: 'jet propulsion', idle: 'stand and breathe', contort: 'torture test' }[n] }))); gs.value = M.name;
    for (const [k, , a, b, d] of MOTION) { const i = $('#m-' + k); i.value = g.motion[k] ?? d; i.nextElementSibling.textContent = (+i.value).toFixed(2); }
    $('#stats').textContent = `${rig.stats.verts.toLocaleString()} vertices · ${rig.stats.bones} bones · ${rig.stats.prims} flesh primitives · grown in ${rig.stats.ms} ms`;
    $('#dna').value = JSON.stringify(S.spec);
  }
  function paintLab() {
    const L = S.lab, box = $('#lab-rows'); if (!L) { box.replaceChildren(el('p', { class: 'hint', text: 'The lab could not measure this motion.' })); return; }
    box.replaceChildren(...L.rows.map(r => el('div', { class: 'row ' + r.ok }, el('div', { class: 'k' }, el('b', { text: r.k }), el('small', { text: r.note })), el('div', { class: 'v' }, el('span', { class: 'val', text: r.v }), r.exp ? el('small', { text: 'expected ' + r.exp }) : null), el('i', { class: 'mark', title: r.ok, text: r.ok === 'ok' ? 'pass' : r.ok === 'warn' ? 'off' : '' }))));
    const warn = L.rows.filter(r => r.ok === 'warn').length, ok = L.rows.filter(r => r.ok === 'ok').length;
    $('#verdict').textContent = L.rows.some(r => r.ok !== 'info') ? (warn ? `${ok} checks pass, ${warn} off the expected range` : `All ${ok} checks pass`) : 'No pass/fail checks for this mode'; $('#verdict').className = warn ? 'warn' : 'ok';
    // Hildebrand footfall diagram
    const hd = $('#hild'); if (!L.feet.length) { hd.hidden = true; return; } hd.hidden = false;
    const feet = L.feet.slice().sort((a, b) => (a.side - b.side) || (a.station - b.station)).slice(0, 16), W = 320, rh = feet.length > 8 ? 8 : 13, H = feet.length * rh + 16, ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Footfall diagram: bars show when each foot is on the ground across one stride');
    const mk = (n, a) => { const e = document.createElementNS(ns, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    for (let q = 0; q <= 4; q++) svg.append(mk('line', { x1: 34 + q * (W - 40) / 4, x2: 34 + q * (W - 40) / 4, y1: 0, y2: H - 12, class: 'grid' }));
    feet.forEach((f, i) => { const t = mk('text', { x: 0, y: i * rh + rh * .8, class: 'lab' }); t.textContent = f.name; svg.append(t); const n = f.c.length; let st = -1; for (let k = 0; k <= n; k++) { const on = k < n && f.c[k]; if (on && st < 0) st = k; if (!on && st >= 0) { svg.append(mk('rect', { x: 34 + st / n * (W - 40), y: i * rh + 1.5, width: Math.max(1, (k - st) / n * (W - 40)), height: rh - 3, rx: 1.5, class: f.side < 0 ? 'fl' : f.side > 0 ? 'fr' : 'fm' })); st = -1; } } });
    ['0', '25', '50', '75', '100% of stride'].forEach((s, q) => { const t = mk('text', { x: q === 4 ? W : 34 + q * (W - 40) / 4, y: H - 2, class: 'ax', 'text-anchor': q === 4 ? 'end' : q ? 'middle' : 'start' }); t.textContent = q === 3 ? '' : s; svg.append(t); });
    hd.replaceChildren(svg);
  }

  // ── controls
  const BODY = [['size', 'Size'], ['neck', 'Neck'], ['legs', 'Legs'], ['tail', 'Tail'], ['girth', 'Girth'], ['head', 'Head'], ['flesh', 'Flesh softness']];
  const SKIN = [['scale', 'Pattern size', .3, 3, 1], ['contrast', 'Pattern strength', 0, 1, 1], ['counter', 'Pale belly', 0, 1, .5], ['sharp', 'Belly edge', 0, 1, .25], ['points', 'Dark points', 0, 1, 0], ['furLen', 'Fur length', 0, 1, .15], ['gloss', 'Gloss', 0, 1, .4], ['bump', 'Relief', 0, 1.5, .7], ['wrinkle', 'Wrinkles at joints', 0, 1, .5], ['irid', 'Iridescence', 0, 1, 0], ['glow', 'Glow', 0, 1, 0], ['pulse', 'Glow pulses with stride', 0, 1, 0]];
  const MOTION = [['pace', 'Pace', 0, 1, .35], ['bounce', 'Bounce', 0, 2.5, 1], ['sway', 'Sway', 0, 2.5, 1], ['twist', 'Spine swing', 0, 2.5, 1], ['flex', 'Spine flex', 0, 2.5, 1], ['lift', 'Step height', .3, 2.5, 1], ['cadence', 'Cadence', .5, 2, 1], ['stab', 'Head steadiness', 0, 1, .85], ['tail', 'Tail follow', 0, 2.5, 1]];
  const slider = (id, label, a, b, step, on) => el('label', { class: 'sl' }, el('span', { text: label }), el('input', { type: 'range', id, min: a, max: b, step, oninput: e => { e.target.nextElementSibling.textContent = (+e.target.value).toFixed(2); on(+e.target.value); } }), el('output', { text: '' }));
  let deb = 0; const later = (ms) => { clearTimeout(deb); deb = setTimeout(apply, ms); };
  const setMod = (k, v) => { S.spec.mods = S.spec.mods || {}; S.spec.mods[k] = v; later(380); };
  $('#body-sliders').append(...BODY.map(([k, label]) => slider('b-' + k, label, k === 'size' ? Math.log(.1) : k === 'flesh' ? .12 : k === 'tail' ? .05 : .45, k === 'size' ? Math.log(8) : k === 'flesh' ? .5 : 2.4, .01, v => setMod(k, k === 'size' ? Math.exp(v) : v))));
  $('#skin-sliders').append(...SKIN.map(([k, label, a, b]) => slider('s-' + k, label, a, b, .01, v => { S.spec.skinP = S.spec.skinP || {}; S.spec.skinP[k] = v; later(0); })));
  $('#motion-sliders').append(...MOTION.map(([k, label, a, b]) => slider('m-' + k, label, a, b, .01, v => { S.spec.motion = S.spec.motion || {}; S.spec.motion[k] = v; later(60); })));
  $('#s-surface').append(...CH.SURFACES.map(s => el('option', { value: s, text: s }))); $('#s-pattern').append(...CH.PATTERNS.map(s => el('option', { value: s, text: s })));
  const setSkin = (k, v) => { S.spec.skinP = S.spec.skinP || {}; S.spec.skinP[k] = v; if (k === 'surface' && v === 'fur' && !(S.g.skin.furLen > 0)) S.spec.skinP.furLen = .2; later(0); };
  $('#s-surface').onchange = e => setSkin('surface', e.target.value); $('#s-pattern').onchange = e => setSkin('pattern', e.target.value);
  for (const k of ['base', 'belly', 'pat', 'eye', 'keratin', 'glowC']) $('#c-' + k).oninput = e => setSkin(k, e.target.value);
  $('#m-gait').onchange = e => { S.spec.motion = S.spec.motion || {}; S.spec.motion.gait = e.target.value; apply(); };
  { const jr = slider('m-jaw', 'Hold mouth open', 0, 1, .01, v => { S.jawSet = v > .01 ? v : null; }); jr.id = 'jaw-row'; $('#mouth-row').append(jr); } $('#m-jaw').value = 0;
  const act = kind => () => { S.jawSet = null; $('#m-jaw').value = 0; $('#m-jaw').nextElementSibling.textContent = ''; S.act = { kind, t0: S.time + .05 }; if (!S.playing) $('#play').click(); };
  $('#roar').onclick = act('roar'); $('#bite').onclick = act('bite');
  $('#torture').onclick = () => { S.spec.motion = Object.assign({}, S.spec.motion, { gait: S.M.name === 'contort' ? 'auto' : 'contort' }); apply(); };
  $$('#steppers button').forEach(b => b.onclick = () => { const k = b.dataset.k, d = +b.dataset.d; S.spec.add = S.spec.add || {}; if (k === 'legs') { const n = S.rig.limbs.filter(l => l.kind === 'leg').length; S.spec.add.legs = clamp((Math.round(n / 2) + d) * 2, 2, 44); } else S.spec.add.heads = clamp((S.g.body.heads || 1) + d, 1, 5); later(150); });
  $$('#toggles button').forEach(b => b.onclick = () => { const k = b.dataset.k, a = S.spec.add = S.spec.add || {}, on = b.getAttribute('aria-pressed') === 'true';
    if (k === 'wings') { const cur = S.rig.limbs.find(l => l.kind === 'wing'); a.wings = !cur ? 'feather' : cur.spec.type === 'feather' ? 'membrane' : 'none'; if (a.wings === 'none' && S.spec.motion && S.spec.motion.gait === 'fly') delete S.spec.motion.gait; }
    else if (k === 'horns') { const n = S.g.body.head && S.g.body.head.horn ? S.g.body.head.horn.n : 0; a.horns = n === 0 ? 1 : n === 1 ? 2 : n === 2 ? 4 : 0; }
    else a[k] = on ? 0 : 1; apply(); });
  $$('#lanes button').forEach(b => b.onclick = () => { const k = b.dataset.k; S.hold[k] = !S.hold[k]; paint(); });
  const go = () => { const t = $('#prompt').value.trim(); if (t) summon(t); };
  $('#summon').onclick = go; $('#prompt').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
  $('#ask').onclick = () => { const t = $('#prompt').value.trim(); if (t) askClaude(t); };
  const IDEAS = ['a three-headed wolf with bat wings', 'zebra-striped spider that moves like a crab', 'giant glowing blue centipede', 'tiny elephant with huge ears that trots', 'horse with a dragon tail and eagle wings', 'eight-legged giraffe', 'half shark half tiger', 'albino naga with a sail', 'six-legged leopard-spotted raptor, running fast', 'iridescent green beetle'];
  $('#ideas').append(...IDEAS.map(t => el('button', { class: 'idea', text: t, onclick: () => { $('#prompt').value = t; summon(t); } })));
  $('#bestiary').append(...CH.presets.map(beastBtn));
  $('#mutate').onclick = () => { S.spec = CH.mutate(S.spec, (S.seed = (S.seed * 16807 + 11) % 2147483647), 1); S.note = null; apply(); };
  // splice bench
  const opts = () => CH.presets.map(n => el('option', { value: n, text: n }));
  $('#sp-a').append(...opts()); $('#sp-b').append(...opts()); $('#sp-a').value = S.splice.a; $('#sp-b').value = S.splice.b;
  $('#sp-parts').append(...['head', 'neck', 'body', 'legs', 'tail', 'wings', 'skin'].map(k => el('button', { 'data-k': k, 'aria-pressed': S.splice.picks[k] === 'B', text: k, onclick: e => { S.splice.picks[k] = S.splice.picks[k] === 'B' ? 'A' : 'B'; e.target.setAttribute('aria-pressed', S.splice.picks[k] === 'B'); } })));
  $('#splice').onclick = () => { S.note = null; S.spec = { splice: [$('#sp-a').value, $('#sp-b').value], picks: Object.assign({}, S.splice.picks) }; apply(); };
  // tabs, view modes, switches
  $$('#tabs button').forEach(b => b.onclick = () => { $$('#tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); $$('.pane').forEach(p => p.hidden = p.id !== 'pane-' + b.dataset.t); $('#panel').classList.remove('shut'); });
  $('#grip').onclick = () => { $('#panel').classList.toggle('shut'); setTimeout(() => R.resize(), 260); };
  $$('#views button').forEach(b => b.onclick = () => { R.view = b.dataset.v; $$('#views button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#legend').textContent = { skin: '', clay: 'The bare flesh field, no texture.', bones: 'The generated skeleton. Colours mark spine, legs, wings and tentacles.', strain: 'Skin area versus rest: blue is compressed, green neutral, red stretched.', grain: 'Test card for the fine grain. Squares stay square because each bone carries its own rigid copy.', coords: 'Body coordinates: hue runs nose to tail and down each limb. Patterns are written in these.', weights: 'Bone slots. Each colour is one rigid texture frame.' }[R.view]; });
  const sw = (id, fn) => $(id).onchange = e => fn(e.target.checked);
  sw('#x-field', v => { R.project = v ? 1 : 0; }); sw('#x-grain', v => { R.grain = v ? 1 : 0; }); sw('#x-wire', v => { R.wire = v ? 1 : 0; }); sw('#x-shadow', v => { R.shadows = v ? 1 : 0; });
  $('#play').onclick = () => { S.playing = !S.playing; $('#play').textContent = S.playing ? 'Pause' : 'Play'; };
  $('#speed').onchange = e => { S.speed = +e.target.value; };
  $('#dna-apply').onclick = () => { try { const o = JSON.parse($('#dna').value); if (!o || typeof o !== 'object') throw 0; S.spec = o; S.note = null; apply(); } catch (e) { toast('That is not a valid genome. It should be the JSON this box showed.'); } };
  $('#dna-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#dna').value); toast('Genome copied.'); } catch (e) { $('#dna').select(); toast('Select the text and copy it.'); } };
  $('#export').onclick = async () => {
    if (!downloads && !standalone) return; const b = $('#export'); b.disabled = true;
    try { const col = R.bake(), nm = S.g.latin.join('_').replace(/[^A-Za-z_]/g, '') || 'creature', glb = CH.exportGLB(S.rig, S.geo, S.M, col, nm);
      if (downloads) { const zip = CH.zip([{ name: nm + '.glb', data: glb }, { name: nm + '.genome.json', data: JSON.stringify(S.spec, null, 1) }]); await downloads.save({ filename: nm + '.zip', data: new Blob([zip]) }); toast('Saved. The zip holds a rigged, animated .glb and the genome.'); }
      else { const u = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' })), a = el('a', { href: u, download: nm + '.glb' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Saved ' + nm + '.glb: rigged, weighted and animated.'); }
    } catch (e) { if (!e || e.code !== 'declined') toast(e && e.code === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser to export.' : 'The export could not be saved.'); }
    b.disabled = false;
  };
  if (standalone) { $('#export').hidden = false; $('#export-note').hidden = true; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; store.set('chimera.level', String(Math.min(2, level + 1))); store.set('chimera.boot', '0'); $('#mode').hidden = false; $('#mode span').textContent = 'The device dropped the 3D context' + (level < 2 ? '. A lighter mode is ready.' : '.'); $('#mode button').textContent = 'Reload'; $('#mode button').onclick = () => location.reload(); });

  // ── camera
  const ptr = new Map(); let pinch = 0, lastTap = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const p = [...ptr.values()]; pinch = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); } const now = performance.now(); if (ptr.size === 1 && now - lastTap < 300) { R.cam.yaw = .62; R.cam.pitch = .16; R.cam.dist = S.zoom0; } lastTap = now; S.orbit = 0; });
  canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { R.cam.yaw -= dx * .0075; R.cam.pitch = clamp(R.cam.pitch + dy * .006, -.25, 1.45); if (Math.abs(dx) + Math.abs(dy) > 3) lastTap = 0; }
    else if (ptr.size === 2) { const q = [...ptr.values()], d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (pinch > 0) R.cam.dist = clamp(R.cam.dist * pinch / d, S.zoom0 * .25, S.zoom0 * 3); pinch = d; } });
  const up = e => { ptr.delete(e.pointerId); pinch = 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); R.cam.dist = clamp(R.cam.dist * Math.exp(e.deltaY * .0012), S.zoom0 * .25, S.zoom0 * 3); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') R.cam.yaw += .12; else if (k === 'ArrowRight') R.cam.yaw -= .12; else if (k === 'ArrowUp') R.cam.pitch = clamp(R.cam.pitch + .08, -.25, 1.45); else if (k === 'ArrowDown') R.cam.pitch = clamp(R.cam.pitch - .08, -.25, 1.45); else if (k === '+' || k === '=') R.cam.dist *= .9; else if (k === '-') R.cam.dist *= 1.1; else return; e.preventDefault(); });
  new ResizeObserver(() => { if (S.rig) { const z = S.zoom0 ? R.cam.dist / S.zoom0 : 1; R.fit(canvas.clientWidth / Math.max(1, canvas.clientHeight)); S.zoom0 = R.cam.dist; R.cam.dist *= z; } }).observe(canvas);

  // ── the loop
  // While someone is typing on a slow machine, the picture drops to a slow tick so every keystroke lands at once.
  let typing = 0, lastDraw = 0, hudText = '', rampAt = 0;
  addEventListener('keydown', e => { const t = e.target; if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/range|color|checkbox|radio|button/.test(t.type)))) typing = performance.now() + 450; }, true);
  let last = performance.now(), frames = 0, ema = 16; if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { S.playing = false; $('#play').textContent = 'Play'; }
  function tick(now) {
    requestAnimationFrame(tick);
    if (now < typing && ema > 22 && now - lastDraw < Math.min(400, ema * 4)) return;   // only a machine that is already struggling gives frames up
    const typed = now < typing || now - typing < 200; lastDraw = now;
    const dt = Math.min(typed ? .13 : .05, (now - last) / 1000); last = now; if (!S.rig || !S.M || document.hidden || S.lost) return;
    const M = S.M, auto = Math.min(1, 2.2 * M.T), ts = (S.speed || auto) * (S.playing ? 1 : 0);
    S.phase = frac(S.phase + dt * ts / M.T); S.time += dt * (S.playing ? Math.max(ts, .35) : 0);
    M.jawSet = S.jawSet; M.act = S.act;   // the mouth is the user's to hold open; a roar or a bite is thrown with S.act
    M.pose(S.phase, S.time);
    R.off[0] += M.dir[0] * M.v * dt * ts; R.off[1] += M.dir[2] * M.v * dt * ts;
    const legs = S.rig.limbs; let li = 0;
    if (M.mode === 'gait') for (const l of legs) { if (l.kind !== 'leg') continue; const c = l.cur.contact; if (c && S.prevContact[li] === false) { R.feet.push([l.cur.ball[0] + R.off[0], l.cur.ball[2] + R.off[1], Math.max(l.spec.r[3] * 1.7, R.skin.Girth * .12), 1]); if (R.feet.length > 96) R.feet.splice(0, 48); } S.prevContact[li++] = c; }
    const st = { phase: S.phase, time: S.time, face: M.face ? M.face(S.time, 0) : null };
    if (M.mode === 'slither') { const hb = S.rig.spine.necks[0].head; st.track = [M.A, TAU / M.lamX, TAU * S.phase - TAU / M.lamX * R.off[0], R.skin.Girth * .9]; st.headX = S.rig.Hd[hb][0]; }
    try { R.frame(st); } catch (e) { console.error(e); }
    const ht = (ts < .98 && S.playing ? 'slowed to ' + (ts >= .1 ? ts.toFixed(2) : ts.toFixed(3)) + '× · ' : '') + 'floor grid ' + fmtLen(S.gridM) + (M.v ? ' · ' + (M.v * S.rig.scale >= .1 ? (M.v * S.rig.scale).toFixed(2) + ' m/s' : (M.v * S.rig.scale * 100).toFixed(1) + ' cm/s') : ''); if (ht !== hudText) $('#hud').textContent = hudText = ht;
    // start cheap and climb: quality rises only while frames stay fast, and steps back down if they do not
    const ft = now - (tick.t || now); tick.t = now; frames++; if (typed) return;
    if (ft > 3 * ema + 30 && !tick.out) tick.out = 1; else { tick.out = 0; ema = ema * .85 + Math.min(ft, 250) * .15; }   // one long frame (a rebuild, a shader compile) is not a trend
    if (frames === 90) { store.set('chimera.boot', '0'); store.set('chimera.level', String(level)); }
    // judged by the clock, not by frame count: a slow machine is corrected within a second instead of a minute
    if (now - rampAt > (ema > 34 ? 450 : 900)) { rampAt = now;
      if (ema > 34) { const hard = ema > 70; if (R.shells > 0) { R.shells = hard ? 0 : Math.max(0, R.shells - 2); cap = R.shells; } else if (R.scale > .5) { R.scale = Math.max(.5, R.scale - (hard ? .2 : .1)); scaleCap = R.scale; } ema = Math.min(ema, 40); }
      else if (ema < 20) { if (R.scale < scaleCap) R.scale = Math.min(scaleCap, R.scale + .1); else if (R.shells < cap) R.shells += 2; }
    }
  }
  // ── capabilities arrive later, if at all
  if (window.claude && window.claude.use) {
    window.claude.use('sample').then(s => { if (s) { sampleFn = s; $('#ask').hidden = false; } }).catch(() => { });
    window.claude.use('downloads').then(d => { if (d) { downloads = d; $('#export').hidden = false; $('#export-note').hidden = true; } }).catch(() => { });
  }
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ spec: S.spec }));
  CH.app = { S, R, apply, summon, runLab };
  apply().then(() => requestAnimationFrame(tick));
};
