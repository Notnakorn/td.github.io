// ───────────────────────── bestiary: body plans, skins, motions ─────────────────────────
const clone = o => JSON.parse(JSON.stringify(o));
const merge = (a, b) => { if (b == null) return a; if (Array.isArray(b) || typeof b !== 'object' || a == null || typeof a !== 'object' || Array.isArray(a)) return clone(b); const o = Object.assign({}, a); for (const k in b) o[k] = b[k] === null ? undefined : merge(a[k], b[k]); return o; };
const leg = (at, segs, r, o) => Object.assign({ kind: 'leg', at, segs, r }, o);
const tent = o => Object.assign({ kind: 'tentacle' }, o);
const arthLegs = (ats, yaws, segs, r, o) => ats.map((at, i) => leg(at, segs.map(s => s * (o && o.len ? o.len[i] : 1)), r, Object.assign({ stance: 'arthro', yaw: yaws[i], foot: 'tip', hipW: .8, drop: .15 }, o && o.x)));
const EYE = (r, fwd, up, side, look) => ({ r, fwd, up, side, look: look ?? .45 });

const BASES = CH.BASES = {
  horse: {
    body: { scale: 1.5, torso: { len: 1, segs: 5, r: [.15, .185, .165], asp: [1.2, 1.3, 1.4], arch: -4 }, neck: { len: .66, segs: 4, pitch: 48, pitch0: 30, r: [.165, .092], asp: [1.75, 1.35], mane: 2.2 },
      head: { len: .22, r: .083, asp: 1.25, pitch: -42, snout: { len: .27, r0: .072, r1: .052, asp: 1.05, drop: .25 }, eye: EYE(.018, .62, .35, .9), ear: { type: 'point', len: .1, w: .032, out: .25 } },
      tail: { len: .6, segs: 5, pitch: -60, curl: -20, r: [.045, .022], fur: 3.2 },
      limbs: [leg(.04, [.33, .4, .3, .1], [.145, .068, .041, .041, .05], { stance: 'ungu', pole: 'fwd', foot: 'hoof', hipW: .62, drop: .3, aspT: .8 }), leg(.93, [.3, .4, .27, .1], [.12, .062, .039, .039, .05], { stance: 'ungu', pole: 'back', a: 86, foot: 'hoof', hipW: .6, drop: .35 })] },
    skin: { surface: 'fur', pattern: 'none', base: '#6b3a1f', belly: '#7b4a2b', pat: '#15100d', points: .9, furLen: .08, gloss: .55, eye: '#2b1a10', counter: .25 }, motion: { gait: 'walk' }, latin: ['Equus', 'caballus'], tags: 'ungulate',
  },
  tiger: {
    body: { scale: 1.2, tailLag: .3, torso: { len: 1, segs: 5, r: [.145, .165, .16], asp: [1.1, 1.15, 1.28], arch: 6 }, neck: { len: .28, segs: 2, pitch: 22, r: [.15, .13], asp: 1.15 },
      head: { len: .22, r: .115, asp: .95, pitch: -8, snout: { len: .11, r0: .085, r1: .066, asp: .85, drop: .25 }, eye: EYE(.017, .72, .3, .62, .9), ear: { type: 'round', len: .06, w: .045, out: .6 } },
      tail: { len: .85, segs: 8, pitch: -38, curl: 62, r: [.045, .03] },
      limbs: [leg(.05, [.3, .3, .2, .09], [.125, .07, .048, .052, .045], { stance: 'digi', pole: 'fwd', foot: 'paw', hipW: .6, drop: .3 }), leg(.92, [.27, .28, .14, .09], [.11, .068, .05, .055, .045], { stance: 'digi', pole: 'back', a: 75, foot: 'paw', hipW: .62, drop: .35 })] },
    skin: { surface: 'fur', pattern: 'stripes', base: '#d7772a', belly: '#f4e8d4', pat: '#130e0b', counter: .85, scale: 1, furLen: .13, gloss: .45, tailRings: 1, eye: '#c9a227' }, motion: { gait: 'walk', flex: 1.3 }, latin: ['Panthera', 'tigris'], tags: 'cat',
  },
  wolf: {
    body: { scale: .8, torso: { len: 1, segs: 5, r: [.105, .125, .13], asp: [1.15, 1.25, 1.45], arch: 3 }, neck: { len: .3, segs: 2, pitch: 30, r: [.125, .105], asp: 1.2, mane: .5 },
      head: { len: .2, r: .095, asp: .95, pitch: -10, snout: { len: .17, r0: .062, r1: .044, asp: .85, drop: .3 }, eye: EYE(.013, .7, .32, .68, .8), ear: { type: 'point', len: .09, w: .04, out: .3 } },
      tail: { len: .5, segs: 5, pitch: -50, curl: 25, r: [.05, .035], fur: 1.8 },
      limbs: [leg(.05, [.33, .34, .24, .09], [.105, .055, .036, .04, .034], { stance: 'digi', pole: 'fwd', foot: 'paw', hipW: .6, drop: .3 }), leg(.93, [.3, .33, .16, .09], [.09, .052, .036, .04, .034], { stance: 'digi', pole: 'back', a: 78, foot: 'paw', hipW: .6, drop: .35 })] },
    skin: { surface: 'fur', pattern: 'dapple', base: '#7d7a74', belly: '#d8d3c8', pat: '#3b3936', counter: .7, furLen: .2, gloss: .3, scale: 1.6, contrast: .5, eye: '#c9a227' }, motion: { gait: 'trot' }, latin: ['Canis', 'lupus'], tags: 'dog',
  },
  elephant: {
    body: { scale: 2.2, tailLag: .1, torso: { len: 1, segs: 4, r: [.25, .29, .27], asp: [1.15, 1.2, 1.25], arch: -8 }, neck: { len: .22, segs: 1, pitch: 22, pitch0: 22, r: [.2, .17], asp: 1.15 },
      head: { len: .3, r: .17, asp: 1.3, pitch: -38, jaw: false, snout: { len: .12, r0: .11, r1: .09, asp: 1, drop: .35, nostril: false, mouth: 1.2 }, eye: EYE(.014, .62, .1, .95), ear: { type: 'flap', len: .36, w: .32, th: .018, at: .2 }, tusk: { len: .42, r: .032, curl: 28, fwd: .75, down: .65, at: .95 } },
      tail: { len: .42, segs: 4, pitch: -80, r: [.035, .016], fur: 0, tuft: 0 },
      limbs: [leg(.08, [.42, .4, .12, .08], [.17, .12, .1, .105, .1], { stance: 'column', pole: 'fwd', foot: 'pad', hipW: .6, drop: .5 }), leg(.9, [.45, .42, .1, .08], [.15, .115, .1, .105, .1], { stance: 'column', pole: 'back', a: 85, foot: 'pad', hipW: .6, drop: .55 }),
        tent({ region: 'head', at: 1.36, side: 'mid', off: [0, -.1, 0], dir: [.05, -1, 0], n: 9, len: .74, r0: .088, r1: .036, curl: 26, anim: 'trunk' })] },
    skin: { surface: 'hide', pattern: 'none', base: '#77706a', belly: '#6c6660', pat: '#4d4844', wrinkle: 1, bump: 1, furLen: 0, gloss: .25, keratin: '#e9e0c9' }, motion: { gait: 'walk', sway: 1.5, stab: .7 }, latin: ['Loxodonta', 'africana'], tags: 'ungulate',
  },
  giraffe: {
    body: { scale: 1.5, torso: { len: 1, segs: 4, r: [.19, .23, .21], asp: [1.3, 1.4, 1.55] }, neck: { len: 1.5, segs: 7, pitch: 62, pitch0: 50, r: [.17, .075], asp: [1.5, 1.15], mane: .8 },
      head: { len: .2, r: .07, asp: 1.1, pitch: -22, snout: { len: .22, r0: .058, r1: .042, asp: .95, drop: .2 }, eye: EYE(.016, .6, .3, .9), ear: { type: 'point', len: .1, w: .035, out: .9 }, horn: { n: 2, len: .09, r: .017, out: .15, back: .1, at: .3 } },
      tail: { len: .6, segs: 5, pitch: -78, r: [.035, .015], fur: 2.4 },
      limbs: [leg(.06, [.5, .6, .5, .1], [.15, .065, .04, .04, .05], { stance: 'ungu', foot: 'hoof', hipW: .6, drop: .3 }), leg(.93, [.56, .72, .54, .1], [.13, .06, .04, .04, .05], { stance: 'ungu', pole: 'back', a: 86, foot: 'hoof', hipW: .6, drop: .4 })] },
    skin: { surface: 'fur', pattern: 'patches', base: '#eadbb2', belly: '#efe4c6', pat: '#a25e23', scale: 1.15, furLen: .05, gloss: .3 }, motion: { gait: 'pace', nod: 1.6 }, latin: ['Giraffa', 'camelopardalis'], tags: 'ungulate',
  },
  lizard: {
    body: { scale: 1.1, tailLag: .28, tailWhip: 1.6, torso: { len: 1, segs: 6, r: [.15, .18, .15], asp: [.72, .75, .8] }, neck: { len: .3, segs: 2, pitch: 8, r: [.11, .09], asp: .85 },
      head: { len: .16, r: .075, asp: .7, pitch: -4, snout: { len: .2, r0: .062, r1: .04, asp: .6, drop: .1 }, eye: EYE(.012, .75, .55, .85) },
      tail: { len: 1.25, segs: 10, pitch: -7, curl: -4, r: [.12, .016], asp: [.9, 1.3] },
      limbs: [leg(.06, [.22, .2, .09, .08], [.07, .045, .032, .035, .03], { stance: 'sprawl', foot: 'paw', claws: .035, hipW: .85, drop: .1 }), leg(.9, [.2, .19, .07, .08], [.06, .04, .03, .033, .028], { stance: 'sprawl', foot: 'paw', claws: .03, hipW: .85, drop: .1 })] },
    skin: { surface: 'scales', pattern: 'speckle', base: '#5e5b47', belly: '#8d876a', pat: '#2f2d25', counter: .6, scale: 1, gloss: .35 }, motion: { gait: 'crawl' }, latin: ['Varanus', 'komodoensis'], tags: 'reptile',
  },
  raptor: {
    body: { scale: .9, tailLag: .1, tailWhip: .3, torso: { len: 1, segs: 5, pitch: 4, r: [.15, .17, .13], asp: [1.25, 1.3, 1.2] }, neck: { len: .5, segs: 4, pitch: 62, pitch0: 35, r: [.1, .065], asp: 1.2, curve: 14 },
      head: { len: .16, r: .07, asp: 1.05, pitch: -12, snout: { len: .24, r0: .06, r1: .04, asp: .95, drop: .15 }, eye: EYE(.014, .7, .4, .85) },
      tail: { len: 1.5, segs: 10, pitch: 4, curl: -6, r: [.11, .013], asp: 1.15 },
      limbs: [leg(.14, [.42, .5, .3, .16], [.14, .06, .035, .04, .03], { stance: 'digi', foot: 'talon', hipW: .75, drop: .2, homeX: .1 }), { kind: 'arm', at: .92, segs: [.18, .16, .1], r: [.04, .03, .025, .02], claw: .06, bend: .9, swing: .3, hipW: .8, up: -.3 }] },
    skin: { surface: 'scales', pattern: 'stripes', base: '#6a7a3d', belly: '#d4c990', pat: '#2c3518', counter: .8, scale: 1.4, gloss: .4 }, motion: { gait: 'walk' }, latin: ['Deinonychus', 'antirrhopus'], tags: 'reptile biped',
  },
  ostrich: {
    body: { scale: .8, tailLag: .05, torso: { len: 1, segs: 4, pitch: 12, r: [.2, .26, .2], asp: [1.05, 1.1, 1.05], fur: 2.2 }, neck: { len: 1.25, segs: 7, pitch: 80, pitch0: 55, r: [.07, .042], curve: 10, fur: .2 },
      head: { len: .11, r: .05, asp: .9, pitch: -5, fur: .2, snout: { len: .13, r0: .04, r1: .022, asp: .55, drop: .2, beak: true }, eye: EYE(.017, .6, .2, .85) },
      tail: { len: .3, segs: 2, pitch: -20, r: [.12, .06], fur: 3 },
      limbs: [leg(.3, [.3, .62, .56, .18], [.13, .05, .03, .035, .03], { stance: 'digi', a: 72, foot: 'talon', hipW: .6, drop: .3, homeX: .16, fur: 0 })] },
    skin: { surface: 'feathers', pattern: 'none', base: '#1c1a19', belly: '#2a2725', pat: '#efece6', bare: '#c9a49a', furLen: .5, gloss: .3, keratin: '#b9a184' }, motion: { gait: 'walk', headBob: 1 }, latin: ['Struthio', 'camelus'], tags: 'bird biped',
  },
  eagle: {
    body: { scale: .4, gait: 'fly', flapAmp: 34, flyLevel: .8, torso: { len: 1, segs: 3, pitch: 28, r: [.14, .19, .16], asp: [1, 1.05, 1] }, neck: { len: .3, segs: 2, pitch: 50, r: [.15, .12] },
      head: { len: .2, r: .12, pitch: -5, snout: { len: .2, r0: .07, r1: .04, asp: .9, drop: .2, beak: true, hook: .07 }, eye: EYE(.024, .7, .3, .8, .8) },
      tail: { len: .7, segs: 3, pitch: -18, r: [.12, .2], asp: [.5, .14], k: .6 },
      limbs: [leg(.25, [.28, .34, .2, .14], [.1, .045, .03, .035, .03], { stance: 'digi', foot: 'talon', hipW: .6, homeX: .15, tuckX: .5, tuckY: .2 }), { kind: 'wing', at: .72, type: 'feather', segs: [.55, .7, .95], chord: .6, r: [.06, .05, .035, .02] }] },
    skin: { surface: 'feathers', pattern: 'none', base: '#4a3524', belly: '#3f2d1f', pat: '#2c2017', head: '#f2eee5', tailC: '#f2eee5', keratin: '#e3b02e', eye: '#e7c64a', gloss: .35, furLen: 0 }, motion: { gait: 'fly' }, latin: ['Haliaeetus', 'leucocephalus'], tags: 'bird',
  },
  bat: {
    body: { scale: .09, gait: 'fly', flapAmp: 44, flyLevel: .5, torso: { len: 1, segs: 3, pitch: 15, r: [.17, .22, .2] }, neck: { len: .12, segs: 1, pitch: 30, r: [.14, .13] },
      head: { len: .24, r: .15, pitch: -5, snout: { len: .14, r0: .09, r1: .06, asp: .8, drop: .2 }, eye: EYE(.022, .7, .3, .7), ear: { type: 'point', len: .3, w: .12, out: .5 } },
      tail: { len: .25, segs: 2, pitch: -10, r: [.08, .03] },
      limbs: [leg(.1, [.2, .22, .08, .06], [.06, .035, .025, .03, .02], { stance: 'digi', foot: 'paw', hipW: .6 }), { kind: 'wing', at: .8, type: 'membrane', segs: [.55, .9, 1.2], chord: .5, r: [.05, .04, .028, .014] }] },
    skin: { surface: 'fur', pattern: 'none', base: '#3b2a22', belly: '#5a4336', pat: '#1c1512', furLen: .3, gloss: .2 }, motion: { gait: 'fly' }, latin: ['Pteropus', 'vampyrus'], tags: 'flier',
  },
  dragon: {
    body: { scale: 2.2, flapAmp: 36, tailLag: .25, torso: { len: 1, segs: 5, r: [.17, .21, .19], asp: [1.1, 1.15, 1.25], arch: 4 }, neck: { len: .95, segs: 6, pitch: 55, pitch0: 30, r: [.15, .085], asp: 1.15, curve: 12 },
      head: { len: .2, r: .09, asp: .95, pitch: -14, snout: { len: .3, r0: .075, r1: .05, asp: .8, drop: .12 }, eye: EYE(.016, .72, .5, .8), horn: { n: 2, len: .3, r: .03, out: .25, back: 1.2, curl: -25, at: .25 } },
      tail: { len: 1.6, segs: 10, pitch: -14, curl: 10, r: [.13, .016], asp: 1.1, fin: { type: 'h', span: .12, len: .2, notch: .15 } },
      dorsal: [{ type: 'spines', region: 'torso', from: .05, to: .95, n: 7, h: .09 }, { type: 'spines', region: 'tail', from: .02, to: .7, n: 9, h: .07 }, { type: 'spines', region: 'neck', from: .1, to: .9, n: 5, h: .07 }],
      limbs: [leg(.06, [.3, .32, .2, .1], [.12, .065, .045, .05, .04], { stance: 'digi', foot: 'paw', claws: .05, hipW: .7, drop: .3 }), leg(.9, [.28, .3, .14, .1], [.1, .06, .045, .05, .04], { stance: 'digi', pole: 'back', a: 76, foot: 'paw', claws: .05, hipW: .7, drop: .35 }),
        { kind: 'wing', at: .78, type: 'membrane', segs: [.55, .75, 1.15], chord: .5, r: [.055, .045, .03, .014], up: .7 }] },
    skin: { surface: 'scales', pattern: 'speckle', base: '#8c2016', belly: '#d8a23f', pat: '#3a0e09', counter: .8, gloss: .6, keratin: '#262220', eye: '#ffb12b', scale: .9 }, motion: { gait: 'walk' }, latin: ['Draco', 'ignifer'], tags: 'reptile mythic',
  },
  snake: {
    body: { scale: .5, float: .08, torso: { len: 2.2, segs: 14, r: [.075, .085, .07], asp: .9 }, neck: { len: .4, segs: 3, pitch: 0, r: [.065, .055] },
      head: { len: .12, r: .06, asp: .7, pitch: 0, snout: { len: .12, r0: .055, r1: .035, asp: .6 }, eye: EYE(.012, .8, .5, .8) }, tail: { len: 2.2, segs: 14, pitch: 0, r: [.07, .012] }, limbs: [] },
    skin: { surface: 'scales', pattern: 'diamonds', base: '#b08d4c', belly: '#e6dcb9', pat: '#3d2a14', counter: .7, scale: 1, gloss: .55 }, motion: { gait: 'slither' }, latin: ['Python', 'reticulatus'], tags: 'reptile',
  },
  shark: {
    body: { scale: 1.3, habitat: 'water', float: 1.1, swim: { c0: .06, p: 2.2, n: .85, amp: .36 }, torso: { len: 1, segs: 6, r: [.13, .19, .17], asp: [1.25, 1.2, 1.1], breath: 0 },
      head: { len: .3, r: .14, asp: .95, pitch: 0, taper: .8, jaw: false, snout: { len: .35, r0: .12, r1: .035, asp: .8, drop: .1, mouth: .9, gape: .3, nostril: false }, eye: EYE(.014, .95, .15, .85) },
      tail: { len: 1.15, segs: 9, pitch: 0, r: [.13, .03], asp: [1.25, 1.3], fin: { type: 'v', span: .42, low: .6, len: .28, notch: .35 } },
      dorsal: [{ type: 'fin', at: .55, len: .3, h: .3, sweep: .7 }, { type: 'fin', region: 'tail', at: .45, len: .12, h: .1, sweep: .7 }],
      limbs: [{ kind: 'fin', at: .8, len: .42, chord: .2, sweep: .75, rise: -.35 }, { kind: 'fin', at: .1, len: .15, chord: .1, sweep: .8, rise: -.5 }] },
    skin: { surface: 'slick', pattern: 'none', base: '#5b6871', belly: '#eef0ee', pat: '#3c464d', counter: 1, sharp: .85, gloss: .7 }, motion: { gait: 'swim' }, latin: ['Carcharodon', 'carcharias'], tags: 'fish',
  },
  orca: {
    body: { scale: 2.4, habitat: 'water', float: 1.1, swim: { c0: .05, p: 2.4, n: .8, amp: .3, plane: 'v' }, torso: { len: 1, segs: 6, r: [.16, .24, .22], asp: [1.1, 1.1, 1.05] },
      head: { len: .3, r: .19, asp: 1, pitch: 0, taper: .85, snout: { len: .16, r0: .15, r1: .08, asp: .9, drop: .25, mouth: .6, gape: .4, nostril: false }, eye: EYE(.013, .9, -.05, .92) },
      tail: { len: 1, segs: 8, pitch: 0, r: [.15, .035], asp: [1.1, .8], fin: { type: 'h', span: .4, len: .22, notch: .5 } },
      dorsal: [{ type: 'fin', at: .6, len: .3, h: .42, sweep: .3 }], limbs: [{ kind: 'fin', at: .85, len: .36, chord: .24, sweep: .5, rise: -.5 }] },
    skin: { surface: 'slick', pattern: 'none', base: '#101214', belly: '#f3f3f0', pat: '#f3f3f0', counter: 1, sharp: 1, gloss: .85, eyePatch: 1 }, motion: { gait: 'swim' }, latin: ['Orcinus', 'orca'], tags: 'whale',
  },
  spider: {
    body: { scale: .03, torso: { len: 1, segs: 2, r: [.4, .48, .38], asp: [.6, .62, .6], breath: 0 },
      head: { len: .15, r: .3, asp: .6, pitch: 0, jaw: false, eye: { rows: [[.95, .5, .22, .05], [1.05, .3, .1, .06], [.8, .55, .5, .04], [.65, .7, .36, .04]], look: 2 } },
      tail: { len: 1.3, segs: 3, pitch: -4, r: [.3, .62, .25], asp: [.9, .95, .9], up: .15, fur: 1.4 },
      limbs: arthLegs([.2, .42, .64, .86], [140, 105, 75, 42], [.8, .95, .5, .22], [.11, .085, .065, .05, .03], { x: { sprawl: 1.25, a: 35, fur: 1.2 }, len: [1.1, .9, .9, 1.05] }).concat([
        tent({ region: 'head', at: 1.1, off: [0, -.6, .35], pitch: -75, n: 2, len: .34, r0: .12, r1: .03, anim: 'stiff', mat: 1, k: .6 }), tent({ region: 'head', at: .8, off: [0, -.2, .8], yaw: 25, pitch: -25, n: 3, len: .7, r0: .09, r1: .06, curl: -40, anim: 'antenna', fur: 1 })]) },
    skin: { surface: 'fur', pattern: 'bands', base: '#27201b', belly: '#1d1815', pat: '#d5672a', limbOnly: 1, scale: 1, furLen: .45, gloss: .2, eye: '#0a0a0a', keratin: '#1a1512' }, motion: { gait: 'tripod' }, latin: ['Brachypelma', 'hamorii'], tags: 'arthropod',
  },
  ant: {
    body: { scale: .0025, torso: { len: 1, segs: 2, r: [.2, .24, .2], asp: .9, breath: 0 }, neck: { len: .15, segs: 1, pitch: 0, r: [.09, .09] },
      head: { len: .45, r: .26, asp: .85, pitch: -25, jaw: false, eye: EYE(.07, .5, .2, .85) },
      tail: { len: 1.5, segs: 3, pitch: -12, r: [.08, .42, .1], asp: 1 },
      limbs: arthLegs([.15, .5, .85], [130, 95, 55], [.7, .8, .6, .2], [.07, .05, .04, .03, .02], { x: { sprawl: 1.1, a: 45 }, len: [1.15, .95, .9] }).concat([
        tent({ region: 'head', at: 1, off: [0, -.25, .45], yaw: 20, pitch: -10, n: 2, len: .3, r0: .07, r1: .02, curl: -60, anim: 'stiff', mat: 1, k: .6 }), tent({ region: 'head', at: .8, off: [0, .5, .4], yaw: 35, pitch: 35, n: 5, len: 1.1, r0: .035, r1: .025, curl: -100, anim: 'antenna' })]) },
    skin: { surface: 'chitin', pattern: 'none', base: '#5a1d12', belly: '#3a120c', pat: '#1a0d0a', gloss: .9, keratin: '#2a100b' }, motion: { gait: 'tripod' }, latin: ['Formica', 'rufa'], tags: 'arthropod',
  },
  centipede: {
    body: { scale: .02, torso: { len: 6, segs: 20, r: [.14, .16, .13], asp: .6, breath: 0 }, head: { len: .3, r: .17, asp: .6, pitch: 0, jaw: false, eye: EYE(.03, .7, .5, .8) },
      tail: { len: .25, segs: 1, pitch: 0, r: [.12, .07], asp: .6 },
      limbs: Array.from({ length: 20 }, (_, i) => leg((i + .5) / 20, [.3, .35, .25, .08], [.05, .04, .03, .025, .015], { stance: 'arthro', sprawl: 1.1, a: 40, foot: 'tip', hipW: .9, drop: .1 })).concat([
        tent({ region: 'head', at: .9, off: [0, .3, .5], yaw: 40, pitch: 12, n: 6, len: 1.4, r0: .035, r1: .02, curl: 40, anim: 'antenna' }), tent({ region: 'head', at: 1, off: [0, -.5, .5], yaw: 15, pitch: -20, n: 2, len: .28, r0: .06, r1: .02, curl: -70, anim: 'stiff', mat: 1, k: .6 }),
        tent({ region: 'tail', at: 1, off: [0, 0, .5], yaw: 160, pitch: 5, n: 4, len: .9, r0: .04, r1: .02, anim: 'sway' })]) },
    skin: { surface: 'chitin', pattern: 'bands', base: '#7a2f14', belly: '#c9903f', pat: '#2a1009', bare: '#d9a23c', scale: 2.2, gloss: .85, counter: .5 }, motion: { gait: 'wave', twist: 1.4 }, latin: ['Scolopendra', 'gigantea'], tags: 'arthropod',
  },
  crab: {
    body: { scale: .12, gait: 'sidle', torso: { len: .6, segs: 2, r: [.5, .62, .55], asp: [.32, .36, .32], breath: 0 }, head: { none: true, len: .02, r: .02 },
      eyes: [{ at: .97, up: 1.05, side: .28, r: .05, look: 1 }],
      limbs: arthLegs([.12, .36, .6, .82], [122, 102, 84, 64], [.5, .6, .42, .12], [.07, .055, .04, .03, .018], { x: { sprawl: 1.05, a: 55, hipW: .9 }, len: [.9, 1, 1, .9] }).concat([
        { kind: 'arm', at: .95, segs: [.4, .34, .3], r: [.09, .08, .11, .1], dirs: [[.5, -.25, .8], [.85, .05, -.45], [1, 0, -.25]], claw: .26, hipW: .85, up: -.2, swing: 0, bend: 0 }]) },
    skin: { surface: 'chitin', pattern: 'speckle', base: '#c4431f', belly: '#ecd9b4', pat: '#7d1f0e', counter: .9, sharp: .5, gloss: .75, keratin: '#e8c9a2', scale: .8 }, motion: { gait: 'sidle' }, latin: ['Cancer', 'pagurus'], tags: 'arthropod',
  },
  octopus: {
    body: { scale: .25, habitat: 'water', float: 1.2, jet: true, gait: 'jet', torso: { len: 1, segs: 4, pitch: 6, r: [.2, .36, .22], asp: [1, 1.05, 1] }, head: { none: true, len: .02, r: .02 },
      eyes: [{ at: .16, up: .75, side: .8, r: .05, look: -.3, slit: 1 }],
      limbs: [22, 67, 113, 158].map(az => tent({ at: 0, dir: [-Math.cos(24 * DEG), Math.sin(24 * DEG) * Math.cos(az * DEG), Math.sin(24 * DEG) * Math.sin(az * DEG)], off: [-.3, .5 * Math.cos(az * DEG), .5 * Math.sin(az * DEG)], n: 9, len: 1.9, r0: .085, r1: .013, anim: 'arm', open: .42, curlAmp: .16 })) },
    skin: { surface: 'slick', pattern: 'dapple', base: '#b3472e', belly: '#e9c9b0', pat: '#6e1f14', counter: .5, gloss: .8, scale: .7, pulse: .7, glowC: '#ffd9a0' }, motion: { gait: 'jet' }, latin: ['Octopus', 'vulgaris'], tags: 'mollusc',
  },
  kangaroo: {
    body: { scale: .75, gait: 'hop', tailLag: .12, tailWhip: .4, torso: { len: 1, segs: 4, pitch: 42, r: [.2, .18, .13], asp: [1.1, 1.1, 1.05] }, neck: { len: .25, segs: 2, pitch: 65, r: [.085, .07] },
      head: { len: .16, r: .07, pitch: -5, snout: { len: .17, r0: .055, r1: .035, asp: .9, drop: .2 }, eye: EYE(.014, .65, .3, .85), ear: { type: 'point', len: .16, w: .045, out: .3 } },
      tail: { len: 1.3, segs: 8, pitch: -30, curl: 24, r: [.13, .025] },
      limbs: [leg(.08, [.38, .62, .42, .2], [.15, .06, .035, .04, .03], { stance: 'digi', a: 30, off: 40, foot: 'paw', hipW: .7, drop: .2, homeX: .22 }), { kind: 'arm', at: .9, segs: [.2, .2, .08], r: [.04, .03, .025, .02], bend: 1.1, swing: .2, hipW: .8, up: -.2 }] },
    skin: { surface: 'fur', pattern: 'none', base: '#b08a62', belly: '#e6d6bd', pat: '#5b4532', counter: .8, furLen: .14, gloss: .3 }, motion: { gait: 'hop' }, latin: ['Macropus', 'rufus'], tags: 'biped',
  },
  golem: {
    body: { scale: .9, torso: { len: 1, segs: 5, pitch: 86, r: [.29, .25, .36, .15], asp: [.7, .7, .6, .95] }, neck: { len: .16, segs: 1, pitch: 82, pitch0: 84, r: [.12, .11] },
      head: { len: .28, r: .145, asp: 1.1, pitch: 0, taper: 1, snout: { len: .05, r0: .1, r1: .08, asp: 1.1, drop: .5, nostril: false }, eye: EYE(.022, .8, .15, .5, 3) },
      limbs: [leg(0, [.7, .65, .22, .14], [.2, .14, .11, .12, .1], { stance: 'planti', foot: 'paw', hipW: .55, drop: .15 }), { kind: 'arm', at: .7, segs: [.62, .6, .26], r: [.14, .11, .12, .11], hipW: 1.0, up: 0, out: .5, bend: .3 }] },
    skin: { surface: 'stone', pattern: 'marble', base: '#6f6a60', belly: '#5d584f', pat: '#3f3b35', glowC: '#ff7b1f', glow: .35, cracks: .6, gloss: .15, bump: 1, eye: '#ffb347', scale: 1.2 }, motion: { gait: 'walk', bounce: .8, sway: 1.6, arms: .7 }, latin: ['Lithanthropus', 'gravis'], tags: 'biped mythic',
  },
  strider: {
    body: { scale: 1.1, radial: true, radialTurns: 1, torso: { len: .75, segs: 2, pitch: 88, r: [.26, .36, .2], asp: 1, breath: .6 }, head: { none: true, len: .02, r: .02 },
      eyes: [{ at: .62, up: -.95, side: 0, r: .1, look: 1 }],
      limbs: [leg(.12, [.85, 1.15, .45, .12], [.07, .05, .035, .03, .02], { stance: 'arthro', sprawl: .9, a: 60, yaw: 60, foot: 'tip', hipW: .7, drop: 0 }), leg(.12, [.85, 1.15, .45, .12], [.07, .05, .035, .03, .02], { stance: 'arthro', sprawl: .9, a: 60, side: 'mid', yaw: 180, foot: 'tip', hipW: .7, drop: 0 }),
        tent({ at: .05, side: 'pair', dir: [.3, -1, .5], off: [.3, 0, .5], n: 5, len: .6, r0: .035, r1: .012, anim: 'sway' })] },
    skin: { surface: 'slick', pattern: 'spots', base: '#124e58', belly: '#0c2f3a', pat: '#7ff3e0', glowC: '#7ff3e0', glow: .9, pulse: 1, irid: .6, gloss: .9, scale: .8, eye: '#ffe27a' }, motion: { gait: 'ring' }, latin: ['Tripus', 'peregrinus'], tags: 'alien',
  },
};

// Named skins a prompt can borrow ("zebra-striped", "leopard spots", "poison-dart colours" …)
const SKINS = CH.SKINS = {
  zebra: { surface: 'fur', pattern: 'stripes', base: '#f1ede4', belly: '#f6f3ec', pat: '#141211', scale: 1.5, counter: .2, points: 0, furLen: .08 },
  leopard: { surface: 'fur', pattern: 'rosettes', base: '#d9a85a', belly: '#f3e9d6', pat: '#1a130d', scale: 1, counter: .8, furLen: .14 },
  cheetah: { surface: 'fur', pattern: 'spots', base: '#d8ab62', belly: '#f4ead6', pat: '#17110c', scale: .7, counter: .8, furLen: .1 },
  lion: { surface: 'fur', pattern: 'none', base: '#c79a58', belly: '#e9d7b3', pat: '#6b4423', counter: .6, furLen: .12 },
  cow: { surface: 'fur', pattern: 'blotch', base: '#f2efe9', belly: '#f2efe9', pat: '#1b1816', scale: 2.2, furLen: .06 },
  dalmatian: { surface: 'fur', pattern: 'spots', base: '#f4f2ee', belly: '#f4f2ee', pat: '#141312', scale: .8, furLen: .05 },
  panda: { surface: 'fur', pattern: 'none', base: '#f1eee8', belly: '#f1eee8', pat: '#151413', points: 1, furLen: .35 },
  coral: { surface: 'scales', pattern: 'bands', base: '#c8231b', belly: '#e9d36a', pat: '#141210', pat2: '#f0d24a', scale: 1.4, gloss: .7 },
  dartfrog: { surface: 'slick', pattern: 'blotch', base: '#1463c9', belly: '#0c2f73', pat: '#0b0d12', scale: 1.1, gloss: .9 },
  bee: { surface: 'fur', pattern: 'bands', base: '#e7b21c', belly: '#d59c12', pat: '#17130d', scale: 1.6, furLen: .2 },
  ladybird: { surface: 'chitin', pattern: 'spots', base: '#c8201a', belly: '#1a1512', pat: '#121010', scale: 1.4, gloss: .95 },
  koi: { surface: 'scales', pattern: 'blotch', base: '#f3efe6', belly: '#f6f2ea', pat: '#e2571b', scale: 1.8, gloss: .7, counter: .2 },
  arctic: { surface: 'fur', pattern: 'none', base: '#eeeeea', belly: '#f6f6f3', pat: '#cfcfc8', furLen: .4, counter: .2 },
  obsidian: { surface: 'stone', pattern: 'marble', base: '#191a1f', belly: '#111216', pat: '#3b2d57', gloss: .8, glowC: '#a06bff', glow: .5, cracks: 1 },
  ember: { surface: 'scales', pattern: 'speckle', base: '#2a1512', belly: '#56201a', pat: '#ff7a1c', glowC: '#ff7a1c', glow: .8, pulse: .6, gloss: .5 },
  abyss: { surface: 'slick', pattern: 'spots', base: '#0b1626', belly: '#060c16', pat: '#5cf2ff', glowC: '#5cf2ff', glow: 1, pulse: 1, gloss: .9, scale: .7 },
  moss: { surface: 'stone', pattern: 'blotch', base: '#5a5d4c', belly: '#4a4d3f', pat: '#3f6b2b', scale: 1.4, bump: 1 },
  peacock: { surface: 'feathers', pattern: 'spots', base: '#0f5a6b', belly: '#0c3f4d', pat: '#c9a227', irid: .8, gloss: .7, scale: 1.2 },
};

// Creatures the prompt reader knows: a base body plus a patch.
const P2 = (base, o) => Object.assign({ base }, o);
const LEX = CH.LEX = {
  horse: P2('horse'), pony: P2('horse', { mods: { size: .7, legs: .85, girth: 1.12 } }), stallion: P2('horse'), mare: P2('horse'),
  zebra: P2('horse', { skin: 'zebra', mods: { size: .88 }, latin: ['Equus', 'quagga'] }), donkey: P2('horse', { mods: { size: .75 }, body: { head: { ear: { len: .2 } } }, skinP: { base: '#7c756c', belly: '#d9d2c4' } }),
  unicorn: P2('horse', { add: { horns: 1 }, skinP: { base: '#f2f0ec', belly: '#f7f5f1', pat: '#d9d4c7', points: .3, keratin: '#e9d9a6' }, latin: ['Equus', 'monoceros'] }),
  pegasus: P2('horse', { add: { wings: 'feather' }, skinP: { base: '#efede8', belly: '#f6f4ef', pat: '#cfc9bc', points: .2 }, latin: ['Equus', 'pterippus'] }),
  deer: P2('horse', { mods: { size: .6, girth: .82, neck: .85 }, add: { horns: 2 }, body: { head: { horn: { n: 2, len: .34, r: .02, out: .7, back: .5, curl: 38, axis: 'side', at: .3 } }, tail: { len: .15, fur: 1 }, neck: { mane: 0 } }, skinP: { base: '#9a6a3f', belly: '#eadcc5', points: 0, counter: .8 }, latin: ['Cervus', 'elaphus'] }),
  cow: P2('horse', { mods: { girth: 1.3, legs: .82, neck: .7, size: .95 }, skin: 'cow', add: { horns: 2 }, body: { neck: { mane: 0, pitch: 18 }, tail: { fur: .6, tuft: 3 } }, latin: ['Bos', 'taurus'] }),
  bull: P2('horse', { mods: { girth: 1.4, legs: .8, neck: .7 }, add: { horns: 2 }, body: { neck: { mane: 0, pitch: 15 } }, skinP: { base: '#2a2320', belly: '#3a302b', points: 0 }, latin: ['Bos', 'taurus'] }),
  rhino: P2('elephant', { mods: { size: .75, legs: .8 }, body: { head: { ear: { type: 'point', len: .1, w: .05, out: .6 }, tusk: null, horn: { n: 1, len: .3, r: .05, back: -.2, curl: -20, onSnout: .9, at: .9 }, snout: { len: .3 } }, limbs: { 2: null } }, latin: ['Ceratotherium', 'simum'] }),
  elephant: P2('elephant'), mammoth: P2('elephant', { skinP: { surface: 'fur', base: '#5b3d26', belly: '#4a321f', furLen: .7 }, body: { head: { tusk: { len: .75, curl: 70 }, ear: { len: .2, w: .16 } } }, latin: ['Mammuthus', 'primigenius'] }),
  giraffe: P2('giraffe'), camel: P2('giraffe', { mods: { neck: .6, legs: .82, size: .9 }, body: { head: { horn: null }, dorsal: [{ type: 'hump', at: .5, r: .19, len: .3, asp: 1.2 }] }, skinP: { pattern: 'none', base: '#c6a273', belly: '#d9bd92' }, latin: ['Camelus', 'dromedarius'] }),
  tiger: P2('tiger'), cat: P2('tiger', { mods: { size: .25, head: 1.15 }, skinP: { base: '#8d8a84', pat: '#2c2a27', belly: '#e9e6df' }, latin: ['Felis', 'catus'] }),
  lion: P2('tiger', { skin: 'lion', body: { neck: { mane: 5, fur: 2 }, tail: { tuft: 4 } }, latin: ['Panthera', 'leo'] }), leopard: P2('tiger', { skin: 'leopard', mods: { size: .8 }, latin: ['Panthera', 'pardus'] }), jaguar: P2('tiger', { skin: 'leopard', mods: { girth: 1.1 }, latin: ['Panthera', 'onca'] }),
  cheetah: P2('tiger', { skin: 'cheetah', mods: { girth: .78, legs: 1.2, head: .85, size: .9 }, motion: { gait: 'gallop', flex: 1.6 }, body: { rotary: 1 }, latin: ['Acinonyx', 'jubatus'] }), panther: P2('tiger', { skinP: { pattern: 'none', base: '#141416', belly: '#1c1c20', counter: .2 }, latin: ['Panthera', 'pardus'] }),
  wolf: P2('wolf'), dog: P2('wolf', { skinP: { base: '#a8794a', belly: '#e9d9bf', pattern: 'none' }, latin: ['Canis', 'familiaris'] }), fox: P2('wolf', { mods: { size: .5, tail: 1.4, legs: .85 }, skinP: { pattern: 'none', base: '#c8581e', belly: '#f1ebe1', pat: '#1c1614', points: .8 }, latin: ['Vulpes', 'vulpes'] }), hound: P2('wolf'),
  bear: P2('wolf', { mods: { girth: 1.45, legs: .85, tail: .15, head: 1.15, size: 1.6 }, body: { head: { ear: { type: 'round', len: .05, w: .04 } }, limbs: { 0: { stance: 'planti', a: 14, ext: .9, off: 46, fold: 8, gam: .35 }, 1: { stance: 'planti', a: 60, ext: .9, off: 20, fold: 20, gam: .6 } } }, skinP: { pattern: 'none', base: '#4a3020', belly: '#553a28', furLen: .5 }, motion: { gait: 'walk', sway: 1.6 }, latin: ['Ursus', 'arctos'] }),
  lizard: P2('lizard'), komodo: P2('lizard'), monitor: P2('lizard'), gecko: P2('lizard', { mods: { size: .12, head: 1.2 }, skinP: { base: '#7fae4a', belly: '#e3e7c4', pat: '#d0622b', pattern: 'spots' } }),
  crocodile: P2('lizard', { mods: { size: 1.7, girth: 1.1 }, body: { habitat: 'both', head: { snout: { len: .42, r0: .07, r1: .05 } }, tail: { asp: [1, 1.7], r: [.14, .02] }, dorsal: [{ type: 'spines', region: 'tail', from: .1, to: .9, n: 10, h: .05, flat: 1, pair: 0 }, { type: 'spines', region: 'torso', from: .1, to: .9, n: 7, h: .03, flat: 1, pair: 1, out: 1 }] }, skinP: { base: '#4d5536', belly: '#c9c392', pat: '#262b1b', pattern: 'blotch' }, latin: ['Crocodylus', 'niloticus'] }), alligator: P2('lizard', { mods: { size: 1.5 }, body: { head: { snout: { len: .34, r0: .08, r1: .065 } }, tail: { asp: [1, 1.7] } }, skinP: { base: '#33382a', belly: '#b9b58c' } }),
  salamander: P2('lizard', { mods: { size: .14 }, skin: 'dartfrog', skinP: { base: '#141210', pat: '#f2c21b', pattern: 'blotch' }, latin: ['Salamandra', 'salamandra'] }),
  raptor: P2('raptor'), velociraptor: P2('raptor', { mods: { size: .55 } }), dinosaur: P2('raptor'),
  trex: P2('raptor', { mods: { size: 4.2, head: 1.9, girth: 1.25, neck: .7 }, body: { limbs: { 1: { segs: [.1, .09, .05], r: [.03, .025, .02, .015] } } }, skinP: { base: '#5d5136', belly: '#b9a877', pat: '#2e2718', pattern: 'blotch' }, motion: { gait: 'walk', bounce: .8 }, latin: ['Tyrannosaurus', 'rex'] }), tyrannosaurus: 'trex', rex: 'trex',
  ostrich: P2('ostrich'), emu: P2('ostrich', { mods: { size: .8, neck: .8 }, skinP: { base: '#4d4034' } }), chicken: P2('ostrich', { mods: { size: .22, neck: .32, legs: .5, head: 1.5 }, skinP: { base: '#c96a22', belly: '#d98a3c', bare: '#d9a441', pat: '#7a2c12' }, latin: ['Gallus', 'domesticus'] }), flamingo: P2('ostrich', { mods: { size: .6, girth: .7, legs: 1.25 }, skinP: { base: '#f08a8f', belly: '#f6a6a8', bare: '#e5707a' }, latin: ['Phoenicopterus', 'roseus'] }),
  eagle: P2('eagle'), hawk: P2('eagle', { mods: { size: .6 }, skinP: { head: null, tailC: null, base: '#6b4a2f', belly: '#d9c7a6' } }), bird: P2('eagle', { mods: { size: .5 } }), raven: P2('eagle', { mods: { size: .55 }, skinP: { head: null, tailC: null, base: '#131316', belly: '#17171b', irid: .5, keratin: '#18181b', eye: '#2a2a2a' }, latin: ['Corvus', 'corax'] }), owl: P2('eagle', { mods: { size: .6, head: 1.35, neck: .5 }, skinP: { head: null, tailC: null, base: '#8a6f4d', belly: '#d9c9a8', pattern: 'speckle', pat: '#3d2f1f' } }),
  phoenix: P2('eagle', { mods: { size: 1.6, tail: 1.6 }, skin: 'ember', skinP: { surface: 'feathers', base: '#c8341a', belly: '#f0a11f', pat: '#ffd24a', head: null, tailC: '#ffb52b', glow: .6 }, latin: ['Phoenix', 'immortalis'] }),
  bat: P2('bat'), dragon: P2('dragon'), wyvern: P2('dragon', { body: { limbs: { 1: null, 0: { at: .16, homeX: .16 } }, torso: { pitch: 16 } }, latin: ['Draco', 'bipes'] }), drake: P2('dragon', { body: { limbs: { 2: null } } }),
  snake: P2('snake'), python: P2('snake'), serpent: P2('snake'), cobra: P2('snake', { skinP: { pattern: 'bands', base: '#3a3327', pat: '#c9b98a' } }), viper: P2('snake', { skinP: { base: '#6f7d3b', pat: '#2c3518' } }),
  eel: P2('snake', { body: { habitat: 'water', float: .9, swim: { c0: .35, p: 1, n: 1.5, amp: .3 }, tail: { asp: [1, 2.2] } }, skinP: { surface: 'slick', pattern: 'none', base: '#3d4a35', belly: '#b9b98a' }, motion: { gait: 'swim' }, latin: ['Anguilla', 'anguilla'] }), worm: P2('snake', { skinP: { surface: 'slick', pattern: 'bands', base: '#b5766c', pat: '#9c5f57', scale: 3 }, body: { head: { eye: { r: .001 } } } }),
  shark: P2('shark'), fish: P2('shark', { mods: { size: .12, girth: 1.25 }, skin: 'koi', body: { swim: { c0: .12, p: 1.8, n: 1, amp: .34 }, head: { snout: { len: .2, r1: .06, mouth: .45 } }, torso: { asp: [1.5, 1.6, 1.4] }, tail: { fin: { low: 1, span: .36 } } }, latin: ['Cyprinus', 'rubrofuscus'] }), koi: 'fish',
  orca: P2('orca'), whale: P2('orca', { mods: { size: 5 }, skinP: { base: '#3c4a57', belly: '#aab4b8', sharp: .3, eyePatch: 0 }, body: { dorsal: [{ type: 'fin', at: .25, len: .12, h: .08, sweep: .6 }] }, latin: ['Balaenoptera', 'musculus'] }), dolphin: P2('orca', { mods: { size: .45, girth: .85 }, body: { head: { snout: { len: .3, r0: .1, r1: .04 } }, dorsal: [{ type: 'fin', at: .55, len: .22, h: .22, sweep: .7 }] }, skinP: { base: '#5d6b78', belly: '#e6e9ea', sharp: .4, eyePatch: 0 }, latin: ['Tursiops', 'truncatus'] }),
  spider: P2('spider'), tarantula: P2('spider'), ant: P2('ant'), beetle: P2('ant', { mods: { size: 6, girth: 1.5 }, body: { dorsal: [{ type: 'shell', len: 2.3, r: .5, asp: .6 }], head: { horn: { n: 1, len: .6, r: .07, back: -.6, curl: -50, at: .7 } }, tail: { len: 1.2 } }, skin: 'ladybird', skinP: { pattern: 'none', base: '#1c2a1e', irid: .8 }, latin: ['Dynastes', 'hercules'] }), insect: P2('ant'),
  scorpion: P2('crab', { body: { gait: 'tripod', torso: { len: 1, r: [.3, .34, .3], asp: [.45, .5, .45] }, tail: { len: 1.9, segs: 6, pitch: 35, curl: 150, r: [.13, .1], sting: .34, k: .7 } }, skinP: { base: '#3a2a16', belly: '#6b5327', pat: '#1c140a', pattern: 'none' }, motion: { gait: 'tripod' }, latin: ['Pandinus', 'imperator'] }),
  centipede: P2('centipede'), millipede: P2('centipede', { skinP: { base: '#2a2624', pat: '#5b3a24' } }), crab: P2('crab'), octopus: P2('octopus'), squid: P2('octopus', { mods: { girth: .7 }, skinP: { base: '#d9d2d0', pat: '#b3564a' } }), kraken: P2('octopus', { mods: { size: 30 }, skinP: { base: '#3a1f2a', belly: '#6b3a4a', pat: '#12080c' }, latin: ['Architeuthis', 'rex'] }),
  kangaroo: P2('kangaroo'), wallaby: P2('kangaroo', { mods: { size: .5 } }), rabbit: P2('kangaroo', { mods: { size: .16, tail: .08, head: 1.3 }, body: { torso: { pitch: 20 }, head: { ear: { len: .3 } } }, skinP: { base: '#9b8b78', belly: '#efe8dc' }, latin: ['Oryctolagus', 'cuniculus'] }),
  golem: P2('golem'), giant: P2('golem', { mods: { size: 3 }, skinP: { surface: 'hide', pattern: 'none', base: '#a07a5c', belly: '#b08a6a', glow: 0, cracks: 0, eye: '#3a2a1a' } }), troll: P2('golem', { skin: 'moss', skinP: { glow: 0, cracks: 0 }, mods: { size: 1.8 } }), ogre: 'giant', human: P2('golem', { mods: { girth: .62, size: .62, head: 1.15 }, skinP: { surface: 'hide', pattern: 'none', base: '#b58a6a', belly: '#c09674', glow: 0, cracks: 0, eye: '#3a2a1a', wrinkle: .2 }, motion: { gait: 'walk', arms: 1 }, latin: ['Homo', 'sapiens'] }), humanoid: 'human', man: 'human',
  strider: P2('strider'), tripod: P2('strider'), alien: P2('strider'),
  griffin: { splice: ['tiger', 'eagle'], picks: { head: 'B', neck: 'B', wings: 'B', skinFront: 'B' }, body: { limbs: { 1: { foot: 'talon', fur: 0 } }, tail: { tuft: 4 } }, skinP: { base: '#b07f3a', belly: '#d9bf8a', pattern: 'none', counter: .4, tailRings: 0, surface: 'fur', surface2: 'feathers', base2: '#f0ece2', split: 'chest', keratin: '#e3b02e', eye: '#e7c64a' }, mods: { headK: 1.2 }, motion: { gait: 'walk' }, latin: ['Gryphus', 'aquilinus'] }, gryphon: 'griffin',
  hippogriff: { splice: ['horse', 'eagle'], picks: { head: 'B', neck: 'B', wings: 'B' }, skinP: { surface2: 'feathers', base2: '#8a6a4a', split: 'chest', keratin: '#e3b02e' }, mods: { headK: 1.15 }, motion: { gait: 'walk' }, latin: ['Hippogryphus', 'volans'] },
  centaur: P2('horse', { centaur: 1, latin: ['Centaurus', 'sagittarius'] }), hydra: P2('dragon', { add: { heads: 3 }, body: { headFan: 38, limbs: { 2: null }, neck: { len: 1.15, segs: 7, r: [.12, .07] }, torso: { r: [.2, .25, .25] }, head: { horn: { len: .14 } } }, skinP: { base: '#2f5a3a', belly: '#b9c77a', pat: '#142a1a' }, latin: ['Hydra', 'lernaea'] }),
  cerberus: P2('wolf', { add: { heads: 3 }, mods: { size: 2, girth: 1.2 }, body: { headFan: 26 }, skinP: { pattern: 'none', base: '#1a1718', belly: '#221d1e', eye: '#ff5a1f', glowC: '#ff5a1f', glow: .35, furLen: .28 }, latin: ['Canis', 'triceps'] }),
  naga: P2('snake', { naga: 1, latin: ['Naga', 'anthropophis'] }), lamia: 'naga', chimera: { splice: ['tiger', 'dragon'], picks: { tail: 'B', wings: 'B' }, add: { horns: 2 }, skin: 'lion', motion: { gait: 'walk' }, latin: ['Chimaera', 'tricorpor'] },
  minotaur: P2('golem', { mods: { size: 1.3 }, add: { horns: 2 }, body: { head: { len: .3, snout: { len: .22, r0: .12, r1: .09, drop: .4 }, horn: { n: 2, len: .4, r: .045, out: 1.2, back: .1, curl: 60, axis: 'fwd', at: .35 } } }, skinP: { surface: 'fur', pattern: 'none', base: '#3a2a20', belly: '#4a372a', glow: 0, cracks: 0, furLen: .25, eye: '#2a1a12' }, latin: ['Minotaurus', 'cretensis'] }),
};
for (const k in LEX) if (typeof LEX[k] === 'string') LEX[k] = LEX[LEX[k]];

const HEX = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const toHex = c => '#' + c.map(x => Math.round(clamp(x, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
CH.HEX = HEX; CH.toHex = toHex;
const COLORS = { red: '#b3261e', crimson: '#9c1322', scarlet: '#d32a1c', orange: '#d9741c', amber: '#d99a1c', yellow: '#e3c22b', gold: '#c9a227', golden: '#c9a227', green: '#3f8a3a', emerald: '#1f8a5a', lime: '#8ac43a', olive: '#6b7a3a', teal: '#1f7f84', cyan: '#2cc3d6', turquoise: '#2ab5a5', blue: '#2458b8', azure: '#2f7fd6', navy: '#16254f', indigo: '#3a2f8a', purple: '#6a2fa0', violet: '#7a4fc0', magenta: '#b82a8a', pink: '#e08aa5', white: '#f1efea', ivory: '#ece4cf', cream: '#eadfc4', grey: '#7c7c7a', gray: '#7c7c7a', silver: '#b9bcc0', black: '#151413', charcoal: '#2a2a2c', brown: '#6b4426', tan: '#b08a5c', beige: '#cdb894', copper: '#b5652e', bronze: '#8a6a2e', rust: '#9a4a1c', sand: '#cdb27f', sandy: '#cdb27f' };
const NUM = { one: 1, a: 1, single: 1, two: 2, twin: 2, double: 2, three: 3, triple: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, hundred: 24, many: 12 };
const num = w => NUM[w] ?? (/^\d+$/.test(w) ? +w : null);
const SURF = { furry: 'fur', fur: 'fur', fluffy: 'fur', hairy: 'fur', woolly: 'fur', shaggy: 'fur', fuzzy: 'fur', scaly: 'scales', scales: 'scales', scaled: 'scales', feathered: 'feathers', feathers: 'feathers', feathery: 'feathers', armored: 'chitin', armoured: 'chitin', chitin: 'chitin', chitinous: 'chitin', shelled: 'chitin', glossy: 'chitin', slimy: 'slick', wet: 'slick', slick: 'slick', smooth: 'slick', rubbery: 'slick', rocky: 'stone', stone: 'stone', stony: 'stone', rock: 'stone', granite: 'stone', bark: 'stone', wooden: 'stone', leathery: 'hide', wrinkly: 'hide', wrinkled: 'hide', hide: 'hide', skin: 'hide', bald: 'hide', hairless: 'hide' };
const PATT = { striped: 'stripes', stripes: 'stripes', stripe: 'stripes', spotted: 'spots', spots: 'spots', spotty: 'spots', dotted: 'spots', rosettes: 'rosettes', rosette: 'rosettes', patched: 'patches', patches: 'patches', patchwork: 'patches', reticulated: 'patches', banded: 'bands', bands: 'bands', ringed: 'bands', rings: 'bands', speckled: 'speckle', speckles: 'speckle', freckled: 'speckle', marbled: 'marble', marble: 'marble', veined: 'marble', dappled: 'dapple', mottled: 'dapple', blotched: 'blotch', blotchy: 'blotch', piebald: 'blotch', diamonds: 'diamonds', diamond: 'diamonds', plain: 'none', solid: 'none' };
const MOVE = { walk: 'walk', walks: 'walk', walking: 'walk', strolls: 'walk', strolling: 'walk', ambles: 'amble', amble: 'amble', ambling: 'amble', paces: 'pace', pacing: 'pace', pace: 'pace', trot: 'trot', trots: 'trot', trotting: 'trot', gallop: 'gallop', gallops: 'gallop', galloping: 'gallop', sprint: 'gallop', sprints: 'gallop', sprinting: 'gallop', canter: 'gallop', canters: 'gallop', bound: 'bound', bounds: 'bound', bounding: 'bound', pronk: 'pronk', pronks: 'pronk', pronking: 'pronk', stotting: 'pronk', run: 'run', runs: 'run', running: 'run', jog: 'run', jogs: 'run', jogging: 'run', hop: 'hop', hops: 'hop', hopping: 'hop', leaps: 'hop', leaping: 'hop', crawl: 'crawl', crawls: 'crawl', crawling: 'crawl', creeps: 'crawl', creeping: 'crawl', scuttles: 'tripod', scuttling: 'tripod', scurries: 'tripod', skitters: 'tripod', sidles: 'sidle', sideways: 'sidle', slither: 'slither', slithers: 'slither', slithering: 'slither', swim: 'swim', swims: 'swim', swimming: 'swim', fly: 'fly', flies: 'fly', flying: 'fly', flaps: 'fly', flapping: 'fly', soars: 'fly', soaring: 'fly', idle: 'idle', standing: 'idle', stands: 'idle', still: 'idle', resting: 'idle', contort: 'contort', contorts: 'contort', writhes: 'contort', writhing: 'contort', twists: 'contort' };
const STYLE = { slowly: { pace: .08 }, slow: { pace: .08 }, leisurely: { pace: .12 }, fast: { pace: .8 }, quickly: { pace: .8 }, quick: { pace: .8 }, rapidly: { pace: .9 }, 'full-speed': { pace: 1 }, heavy: { bounce: .7, sway: 1.7, cadence: .9 }, heavily: { bounce: .7, sway: 1.7, cadence: .9 }, lumbering: { bounce: .7, sway: 1.9, pace: .15 }, lumbers: { bounce: .7, sway: 1.9, pace: .15 }, bouncy: { bounce: 1.9 }, springy: { bounce: 1.8, lift: 1.3 }, prancing: { lift: 1.9, bounce: 1.4 }, prances: { lift: 1.9, bounce: 1.4 }, proud: { lift: 1.5, nod: .4 }, sneaky: { pace: .1, bounce: .4, lift: .7 }, stalking: { pace: .08, bounce: .3, lift: .7, stab: 1 }, prowling: { pace: .12, bounce: .4, stab: 1 }, swaggering: { sway: 2.2, twist: 1.6 }, waddling: { sway: 2.6, twist: 1.5 }, waddles: { sway: 2.6, twist: 1.5 }, stiff: { flex: 0, twist: .3 }, nervous: { cadence: 1.25, lift: .8 }, graceful: { bounce: .7, stab: 1 }, sinuous: { twist: 1.8, wave: 1.4 } };

// ───────────────────────── prompt → spec ─────────────────────────
CH.parse = function (text, only) {
  const raw = ' ' + text.toLowerCase().replace(/[^a-z0-9\-\s']/g, ' ').replace(/\s+/g, ' ') + ' ';
  const spec = { mods: {}, add: {}, skinP: {}, motion: {} }, note = { body: [], skin: [], motion: [] };
  let work = raw; const isC = w => LEX[w] || LEX[w.replace(/s$/, '')] || LEX[w.replace(/es$/, '')]; const cn = w => LEX[w] ? w : LEX[w.replace(/s$/, '')] ? w.replace(/s$/, '') : w.replace(/es$/, '');
  // how it moves, borrowed from another animal
  work = work.replace(/(?:moves?|moving|walks?|walking|runs?|running|gait|locomotion)\s+(?:just\s+)?like\s+(?:an?\s+|the\s+)?([a-z]+)/g, (m, w) => { if (isC(w)) { spec.motionDonor = cn(w); note.motion.push('moves like a ' + cn(w)); return ' '; } return m; });
  // skins borrowed from another animal
  const donor = (m, w, k) => { if (SKINS[w] || isC(w)) { spec.skinDonor = SKINS[w] ? w : cn(w); note.skin.push(spec.skinDonor + ' ' + k); return ' '; } return m; };
  work = work.replace(/([a-z]+)-(striped|spotted|skinned|patterned|furred|scaled|coated|colou?red|print)/g, donor);
  work = work.replace(/([a-z]+)[\s-](stripes|spots|skin|pattern|print|fur|scales|coat|colou?rs|hide|markings)(?![a-z])/g, donor);
  work = work.replace(/(?:skin|coat|fur|pattern|markings|colou?rs?)\s+of\s+(?:an?\s+|the\s+)?([a-z]+)/g, (m, w) => { if (SKINS[w] || isC(w)) { spec.skinDonor = SKINS[w] ? w : cn(w); note.skin.push('skin of a ' + spec.skinDonor); return ' '; } return m; });
  const tk = work.trim().split(/[\s]+/).flatMap(w => w.includes('-') && !STYLE[w] ? w.split('-') : [w]).filter(Boolean);
  const creatures = [];
  for (let i = 0; i < tk.length; i++) {
    const w = tk[i], p = tk[i - 1] || '', p2 = tk[i - 2] || '', nx = tk[i + 1] || '', n = num(p) ?? num(p2);
    if (isC(w) && /^(wings?|winged|heads?|headed|tails?|tailed|legs|legged|necks?|necked|body|bodied)$/.test(nx) && !num(w)) { const part = nx.replace(/(ed|s)$/, '').replace('legg', 'leg').replace('bodi', 'body').replace(/^leg$/, 'legs').replace(/^wing$/, 'wings'); (spec.grafts = spec.grafts || {})[part] = cn(w); note.body.push(cn(w) + ' ' + part); i++; continue; }
    if (isC(w) && !/^(like)$/.test(p)) { creatures.push(cn(w)); continue; }
    if (SKINS[w]) { spec.skinDonor = w; note.skin.push(w); continue; }
    if (/^legs$/.test(w) && !n && /^(with|has|having|on|grows?)$/.test(p)) { spec.add.legs = 4; note.body.push('legs'); }
    else if (/^heads?$|^headed$/.test(w) && n) { spec.add.heads = clamp(n, 1, 5); note.body.push(n + ' heads'); }
    else if (/^legs?$|^legged$|^limbed$/.test(w) && n) { spec.add.legs = clamp(n, 2, 48); note.body.push(n + ' legs'); }
    else if (/^(wings?|winged)$/.test(w)) { spec.add.wings = /bat|leather|membrane|dragon|demon/.test(p + p2) ? 'membrane' : /feather|bird|angel|eagle/.test(p + p2) ? 'feather' : 'auto'; note.body.push('wings'); }
    else if (/^(horns?|horned|antlers?)$/.test(w)) { spec.add.horns = n === 1 || /uni|one|single/.test(p) ? 1 : n >= 4 ? 4 : 2; note.body.push(spec.add.horns + ' horn' + (spec.add.horns > 1 ? 's' : '')); }
    else if (/^(tusks?|tusked)$/.test(w)) { spec.add.tusks = 1; note.body.push('tusks'); }
    else if (/^(trunk)$/.test(w)) { spec.add.trunk = 1; note.body.push('trunk'); }
    else if (/^(spines?|spiky|spiked|spikes|spiny)$/.test(w)) { spec.add.spines = 1; note.body.push('spines'); }
    else if (/^(sail|sailback|finback)$/.test(w)) { spec.add.sail = 1; note.body.push('sail'); }
    else if (/^(mane|maned)$/.test(w)) { spec.add.mane = 1; note.body.push('mane'); }
    else if (/^(stinger|sting)$/.test(w)) { spec.add.sting = 1; note.body.push('stinger'); }
    else if (/^(club|clubbed)$/.test(w) && /tail/.test(nx + p)) { spec.add.club = 1; note.body.push('tail club'); }
    else if (/^(arms|armed)$/.test(w)) { spec.add.arms = 1; note.body.push('arms'); }
    else if (/^(cyclops|cyclopean)$/.test(w) || (/^(eye|eyed)$/.test(w) && n === 1)) { spec.add.eyes = 1; note.body.push('one eye'); }
    else if (/^(eyes|eyed)$/.test(w) && n > 2) { spec.add.eyes = Math.min(8, n); note.body.push(n + ' eyes'); }
    else if (/^(tailless)$/.test(w) || (w === 'tail' && /^no$/.test(p))) { spec.mods.tail = .02; note.body.push('no tail'); }
    else if (/^(neck|necked|legs|legged|tail|tailed|head|headed|ears|eared|body|bodied|snout|snouted|wingspan)$/.test(w)) {
      const k = /long|tall|lanky|huge|big|giant|large|enormous/.test(p) ? (/very|extra|super/.test(p2) ? 1.9 : 1.5) : /short|small|stubby|tiny|little|stumpy/.test(p) ? (/very|extra|super/.test(p2) ? .45 : .65) : /thick|fat|stout/.test(p) ? -1.4 : /thin|slender|skinny/.test(p) ? -.7 : 0;
      const key = w.replace(/(ed|s)$/, '').replace(/^leg+$/, 'legs').replace('tail', 'tail').replace('bodi', 'girth').replace('body', 'girth');
      if (k > 0) { spec.mods[key === 'legg' ? 'legs' : key === 'ear' ? 'ears' : key] = k; note.body.push((k > 1 ? 'long ' : 'short ') + w); } else if (k < 0 && /tail|neck|leg/.test(key)) { spec.mods[key + 'R'] = -k; note.body.push((k < -1 ? 'thick ' : 'thin ') + w); }
    }
    else if (/^(giant|huge|colossal|enormous|gigantic|massive|titanic)$/.test(w) && !/^(head|tail|neck|legs|ears|wings?)/.test(nx)) { spec.mods.size = (spec.mods.size || 1) * 2.5; note.body.push('giant'); }
    else if (/^(big|large)$/.test(w) && !/^(head|tail|neck|legs|ears|wings?|eyes?)/.test(nx)) { spec.mods.size = (spec.mods.size || 1) * 1.5; note.body.push('large'); }
    else if (/^(tiny|miniature|mini|pocket|micro)$/.test(w) && !/^(head|tail|neck|legs|ears|wings?)/.test(nx)) { spec.mods.size = (spec.mods.size || 1) * .25; note.body.push('tiny'); }
    else if (/^(small|little|baby|dwarf)$/.test(w) && !/^(head|tail|neck|legs|ears|wings?)/.test(nx)) { spec.mods.size = (spec.mods.size || 1) * .5; if (w === 'baby') spec.mods.head = 1.35; note.body.push(w); }
    else if (/^(fat|chubby|bulky|stocky|stout|heavyset|rotund|plump|thick)$/.test(w) && !/^(tail|neck|legs)/.test(nx)) { spec.mods.girth = 1.3; note.body.push(w); }
    else if (/^(muscular|buff|brawny|beefy)$/.test(w)) { spec.mods.girth = 1.12; spec.mods.muscle = 1.35; note.body.push(w); }
    else if (/^(slender|slim|skinny|thin|lean|lithe|gaunt|sleek)$/.test(w) && !/^(tail|neck|legs)/.test(nx)) { spec.mods.girth = .78; note.body.push(w); }
    else if (/^(lanky|leggy|stilted)$/.test(w)) { spec.mods.legs = 1.35; note.body.push(w); }
    else if (SURF[w] && !(w === 'fur' && /short|long/.test(p)) && w !== 'skin') { spec.skinP.surface = SURF[w]; note.skin.push(w); if (/fluffy|shaggy|woolly/.test(w)) spec.skinP.furLen = .7; }
    else if (PATT[w]) { spec.skinP.pattern = PATT[w]; if (COLORS[p]) spec.skinP.pat = COLORS[p]; note.skin.push((COLORS[p] ? p + ' ' : '') + w); }
    else if (COLORS[w]) {
      if (PATT[nx]) continue;
      if (/^(belly|bellied|underside|underbelly|chest)$/.test(nx)) { spec.skinP.belly = COLORS[w]; note.skin.push(w + ' belly'); }
      else if (/^(eyes?|eyed)$/.test(nx)) { spec.skinP.eye = COLORS[w]; note.skin.push(w + ' eyes'); }
      else if (/^(glow|glowing|light|lights)$/.test(nx)) { spec.skinP.glowC = COLORS[w]; spec.skinP.glow = .9; }
      else if (/^(horns?|claws?|beak|hooves|tusks?)$/.test(nx)) { spec.skinP.keratin = COLORS[w]; note.skin.push(w + ' ' + nx); }
      else if (/^(mane|points|socks|legs|tail)$/.test(nx)) { spec.skinP.pat = COLORS[w]; spec.skinP.points = 1; note.skin.push(w + ' ' + nx); }
      else if (spec.skinP.base && !spec.skinP._c2) { spec.skinP.pat = COLORS[w]; spec.skinP._c2 = 1; note.skin.push(w); }
      else { spec.skinP.base = COLORS[w]; spec.skinP._b = 1; note.skin.push(w); }
    }
    else if (/^(glowing|bioluminescent|luminous|glows|neon|radiant)$/.test(w)) { spec.skinP.glow = .9; note.skin.push('glowing'); }
    else if (/^(pulsing|pulsating|shimmering|flickering)$/.test(w)) { spec.skinP.glow = Math.max(spec.skinP.glow || 0, .7); spec.skinP.pulse = 1; note.skin.push(w); }
    else if (/^(iridescent|metallic|pearlescent|chrome|opalescent)$/.test(w)) { spec.skinP.irid = .9; spec.skinP.gloss = .9; note.skin.push(w); }
    else if (/^(albino)$/.test(w)) { Object.assign(spec.skinP, { base: '#f3f0ea', belly: '#f7f5f0', pat: '#e6ded2', eye: '#c9324a' }); note.skin.push('albino'); }
    else if (/^(melanistic)$/.test(w)) { Object.assign(spec.skinP, { base: '#141416', belly: '#1b1b1f', pat: '#0b0b0d' }); note.skin.push('melanistic'); }
    else if (MOVE[w] && !(w === 'still' && nx) && !(w === 'bound' && nx === 'to')) { spec.motion.gait = MOVE[w]; note.motion.push(MOVE[w]); }
    else if (STYLE[w]) { Object.assign(spec.motion, STYLE[w]); note.motion.push(w); }
    else if (/^(centaur|taur)$/.test(w)) { spec.centaur = 1; }
  }
  if (creatures.length > 1 && creatures.some(c => c !== 'giant')) { const n0 = creatures.length; for (let i = creatures.length - 1; i >= 0; i--) if (creatures[i] === 'giant') creatures.splice(i, 1); if (creatures.length < n0) { spec.mods.size = (spec.mods.size || 1) * 2.5; note.body.push('giant'); } }
  if (/half\s|hybrid|cross(ed)?\s+(between|with)|mixed?\s+with|fused|splice|chimera of|meets/.test(raw) && creatures.length >= 2) { spec.splice = [creatures[0], creatures[1]]; note.body.push(creatures[0] + ' × ' + creatures[1]); }
  else if (creatures.length) { spec.base = creatures[0]; note.body.unshift(spec.base); }
  if (spec.skinP._b && spec.skinP.pattern == null && spec.skinP.pat == null) spec.skinP._tint = 1;
  delete spec.skinP._c2; spec.note = note; spec.hits = note.body.length + note.skin.length + note.motion.length;
  return spec;
};

// ───────────────────────── spec → genome ─────────────────────────
const SYL = ['ar', 'be', 'cor', 'dra', 'el', 'fen', 'gor', 'hal', 'ix', 'jor', 'kra', 'lum', 'mor', 'ny', 'or', 'pha', 'qua', 'rho', 'syl', 'tor', 'ur', 'vex', 'wyr', 'xan', 'yth', 'zel'];
function latinName(root, spec, body, skin) {
  const L = (spec.latin || (BASES[root] && BASES[root].latin) || ['Bestia', 'ignota']).slice(), ep = [];
  const us = spec._user || { add: spec.add || {}, mods: spec.mods || {}, skin: !!(spec.skinDonor || (spec.skinP && (spec.skinP.pattern || spec.skinP.base || spec.skinP.surface || spec.skinP.glow))) }, a = us.add, m = us.mods;
  if (a.heads > 1) ep.push(['', '', 'biceps', 'triceps', 'quadriceps', 'quinqueceps'][a.heads] || 'multiceps');
  if (a.legs) ep.push({ 2: 'bipes', 4: 'quadrupes', 6: 'hexapus', 8: 'octopes' }[a.legs] || 'multipes');
  if (a.wings && a.wings !== 'none') ep.push('alatus'); if (a.horns) ep.push(a.horns === 1 ? 'monoceros' : 'cornutus'); if (a.spines) ep.push('spinosus'); if (a.sail) ep.push('velifer');
  if (m.size > 2) ep.push('giganteus'); else if (m.size < .4) ep.push('minimus'); if (m.neck > 1.3) ep.push('longicollis'); if (m.legs > 1.3) ep.push('longipes'); if (m.tail > 1.3) ep.push('macrourus');
  if (us.skin) { const p = skin.pattern; ep.push(skin.glow > .5 ? 'lucifer' : p === 'stripes' ? 'striatus' : p === 'spots' || p === 'rosettes' ? 'maculatus' : p === 'bands' ? 'annulatus' : p === 'patches' ? 'reticulatus' : skin.surface === 'fur' ? 'villosus' : skin.surface === 'scales' ? 'squamatus' : 'pictus'); }
  if (ep.length) L[1] = ep.slice(0, 2).join(' ');
  return L;
}
function applyMods(b, m, a) {
  const T = b.torso, N = b.neck, H = b.head, TL = b.tail, legs = (b.limbs || []).filter(l => l && l.kind === 'leg');
  if (m.size) b.scale *= m.size;
  if (m.neck && N && N.len) { N.len *= m.neck; N.segs = clamp(Math.round((N.segs || 3) * Math.sqrt(m.neck)), 1, 9); }
  if (m.neckR && N) N.r = [].concat(N.r).map(x => x * m.neckR);
  if (m.legs) for (const l of b.limbs) if (l.kind === 'leg') l.segs = l.segs.map((s, i) => i < 3 ? s * m.legs : s);
  if (m.legsR) for (const l of legs) l.r = l.r.map(x => x * m.legsR);
  if (m.tail && TL) { TL.len *= m.tail; TL.segs = clamp(Math.round((TL.segs || 5) * Math.sqrt(m.tail)), 1, 16); if (TL.len < .06) delete b.tail; }
  if (m.tailR && TL) TL.r = [].concat(TL.r).map(x => x * m.tailR);
  if (m.girth) { const g = m.girth, s = Math.sqrt(g); T.r = [].concat(T.r).map(x => x * g); if (N && N.r) N.r = [].concat(N.r).map(x => x * s); for (const l of legs) l.r = l.r.map(x => x * s); if (TL) TL.r = [].concat(TL.r).map((x, i) => x * (i ? 1 : s)); if (b.upper) b.upper.r = [].concat(b.upper.r).map(x => x * s); }
  if (m.muscle) for (const l of legs) { l.r[0] *= m.muscle; l.r[1] *= Math.sqrt(m.muscle); l.muscle = 1.25; }
  const hk = (m.head || 1) * (m.headK || 1);
  if (hk !== 1 && H && !H.none) { H.len *= hk; H.r *= hk; if (H.snout) { H.snout.len *= hk; H.snout.r0 *= hk; H.snout.r1 *= hk; if (H.snout.hook) H.snout.hook *= hk; } if (H.eye && H.eye.r) H.eye.r *= Math.sqrt(hk); if (H.ear) { H.ear.len *= hk; H.ear.w *= hk; } if (H.horn) { H.horn.len *= hk; H.horn.r *= hk; } }
  if (m.ears && H && H.ear) { H.ear.len *= m.ears; H.ear.w *= Math.sqrt(m.ears); }
  if (m.snout && H && H.snout) H.snout.len *= m.snout;
  if (m.flesh) b.flesh = m.flesh;
  if (a.heads) { b.heads = a.heads; if (!N || !N.len) b.neck = { len: .4, segs: 3, pitch: 30, r: [H.r * .9, H.r * .7] }; else if (a.heads > 1 && b.neck.len < .45) { b.neck.len = .45; b.neck.segs = Math.max(3, b.neck.segs || 3); } }
  if (a.legs && !legs.length && !b.radial) { // a limbless body grows legs sized to its girth
    const g = prof(T.r, .5), n = Math.max(1, Math.round(a.legs / 2)), sp = prof(T.asp ?? 1, .5) < .95 || b.slither || !b.habitat;
    for (let i = 0; i < n; i++) b.limbs.push(leg(n === 1 ? .3 : lerp(.08, .92, i / (n - 1)), [g * 1.9, g * 1.9, g * .8, g * .55], [g * .5, g * .34, g * .26, g * .28, g * .22], { stance: sp ? 'sprawl' : 'digi', pole: sp ? 'up' : i >= n / 2 ? 'back' : 'fwd', foot: 'paw', claws: g * .25, hipW: .8, drop: sp ? .1 : .3 }));
    delete b.float; delete b.slither; if (b.habitat === 'water') b.habitat = 'both'; if (b.gait === 'jet') delete b.gait;
  }
  if (a.legs && legs.length) {
    const n = Math.max(1, Math.round(a.legs / 2)), ats = [...new Set(legs.map(l => l.at))].sort((x, y) => x - y), cur = ats.length;
    if (n !== cur && !b.radial) {
      const hind = legs.find(l => l.at === ats[0]), front = legs.find(l => l.at === ats[ats.length - 1]), rest = b.limbs.filter(l => l.kind !== 'leg'), out = [];
      if (n === 1) { const l = clone(hind); l.at = .2; l.homeX = (l.homeX || 0) + .2; out.push(l); if (T.pitch == null) T.pitch = 22; }
      else {
        if (n > 2 && cur <= 2) { const grow = 1 + .26 * (n - 2); T.len *= grow; T.segs = clamp(Math.round((T.segs || 4) * grow), 2, 24); }
        if (cur === 1 && T.pitch != null && T.pitch < 60) delete T.pitch;
        for (let i = 0; i < n; i++) { const f = i / (n - 1), src = clone(f > .5 && cur > 1 ? front : hind); if (cur > 1) { src.segs = hind.segs.map((x, q) => lerp(x, front.segs[q], f)); src.r = hind.r.map((x, q) => lerp(x, front.r[q] ?? x, f)); } src.at = n === 2 && cur === 2 ? ats[i ? ats.length - 1 : 0] : lerp(.06, .93, f); delete src.homeX; if (src.stance !== 'arthro' && src.stance !== 'sprawl' && src.sprawl == null && i > 0) src.pole = i >= n / 2 ? 'back' : 'fwd'; out.push(src); }
      }
      b.limbs = out.concat(rest);
    }
  }
  if (a.wings === 'none') { b.limbs = b.limbs.filter(l => l.kind !== 'wing'); if (b.gait === 'fly') delete b.gait; }
  else if (a.wings && b.limbs.some(l => l.kind === 'wing') && a.wings !== 'auto') { for (const l of b.limbs) if (l.kind === 'wing') l.type = a.wings; }
  if (a.horns === 0 && H) delete H.horn; if (a.tusks === 0 && H) delete H.tusk; if (a.spines === 0 && b.dorsal) b.dorsal = b.dorsal.filter(d => d.type !== 'spines'); if (a.sail === 0 && b.dorsal) b.dorsal = b.dorsal.filter(d => d.type !== 'sail');
  if (a.mane === 0 && N) { N.mane = 0; } if (a.arms === 0) b.limbs = b.limbs.filter(l => l.kind !== 'arm');
  if (a.wings && a.wings !== 'none' && !b.limbs.some(l => l.kind === 'wing')) { const type = a.wings === 'auto' ? (/scales|slick|chitin|stone/.test(a._surf || '') ? 'membrane' : 'feather') : a.wings, up = T.pitch > 60; b.limbs.push({ kind: 'wing', at: up ? .8 : .74, type, segs: [.55, .72, 1.05].map(x => x * (a.wingK || 1)), chord: .52, r: [.055, .045, .03, .016], up: .6 }); b.flapAmp = b.flapAmp || 34; }
  if (a.horns && H && !H.none) H.horn = a.horns === 1 ? { n: 1, len: H.len * 1.6, r: H.r * .22, back: -.5, out: 0, curl: 0, at: .62, up: .9 } : Object.assign({ n: a.horns, len: H.len * 1.3, r: H.r * .26, out: .5, back: .6, curl: -30, at: .3 }, H.horn && H.horn.n >= 2 ? H.horn : {}, { n: a.horns });
  if (a.tusks && H && H.snout) H.tusk = H.tusk || { len: H.snout.len * 1.2 + .1, r: H.snout.r1 * .45, curl: 35, fwd: .6, down: .6 };
  if (a.trunk && H && !b.limbs.some(l => l.anim === 'trunk')) b.limbs.push(tent({ region: 'head', at: 1 + (H.snout ? H.snout.len / H.len : 0), side: 'mid', off: [0, -.3, 0], pitch: -70, n: 8, len: T.len * .6, r0: (H.snout ? H.snout.r1 : H.r * .5) * 1.05, r1: (H.snout ? H.snout.r1 : H.r * .5) * .5, curl: -30, anim: 'trunk' }));
  if (a.spines) { b.dorsal = (b.dorsal || []).filter(d => d.type !== 'spines').concat([{ type: 'spines', region: 'torso', from: .05, to: .95, n: clamp(Math.round(T.len * 7), 4, 16), h: prof(T.r, .5) * .55 }]); if (TL && TL.len > .3) b.dorsal.push({ type: 'spines', region: 'tail', from: .03, to: .7, n: 7, h: prof(T.r, .5) * .4 }); if (N && N.len > .3) b.dorsal.push({ type: 'spines', region: 'neck', from: .1, to: .9, n: 4, h: prof(T.r, .5) * .4 }); }
  if (a.sail) b.dorsal = (b.dorsal || []).concat([{ type: 'sail', from: .08, to: .95, n: 6, h: prof(T.r, .5) * 2.4 }]);
  if (a.mane && N) { N.mane = 4.5; N.fur = Math.max(N.fur || 1, 1.6); }
  if (a.sting && TL) { TL.sting = prof(TL.r, 0) * 2; TL.pitch = 35; TL.curl = 150; TL.segs = Math.max(6, TL.segs || 5); }
  if (a.club && TL) TL.club = prof(TL.r, 0) * 1.6;
  if (a.arms && !b.limbs.some(l => l.kind === 'arm')) b.limbs.push({ kind: 'arm', at: .9, segs: [.28, .26, .1], r: [.05, .04, .032, .028], hipW: .95, up: .1, bend: .4 });
  if (a.eyes && H && !H.none) { const r = (H.eye && H.eye.r) || .02; H.eye = a.eyes === 1 ? { rows: [[.82, .3, 0, r * 2]], look: 3 } : { rows: Array.from({ length: Math.ceil(a.eyes / 2) }, (_, i) => [.8 - i * .14, .2 + i * .22, .78 - i * .12, r * (1 - i * .12)]), look: .6 }; }
  return b;
}
function centaurize(b) {
  const T = b.torso, rc = prof(T.r, 1);
  b.upper = { len: .62, segs: 4, pitch: 84, r: [rc * .66, rc * .6, rc * .98, rc * .36], asp: [.9, .78, .52, .95], fur: 0 };
  b.neck = { len: .16, segs: 1, pitch: 84, pitch0: 84, r: [.052, .046], fur: 0 };
  b.head = { len: .2, r: .072, asp: 1.2, pitch: 0, taper: 1, fur: 0, snout: { len: .03, r0: .05, r1: .036, asp: 1.2, drop: .7, nostril: false }, eye: { r: .012, fwd: .84, up: .1, side: .5, look: 3 }, ear: { type: 'round', len: .028, w: .02, out: 1.2, at: .5 } };
  b.limbs.push({ kind: 'arm', region: 'upper', at: .7, segs: [.3, .27, .1], r: [.056, .046, .037, .03], hipW: .95, up: 0, out: .42, bend: .35, fur: 0 }); return b;
}
function nagaize(b) {
  const r = prof(b.torso.r, .5) * 1.9;
  b.tail = { len: 5, segs: 26, pitch: 0, r: [r, r * .12] }; b.float = r; b.slither = { from: 'tail' }; b.waves = 1.5;
  b.torso = { len: .5, segs: 2, pitch: 76, r: [r, r * .82, r * .8], asp: [1, .85, .78] };
  b.upper = { len: .6, segs: 4, pitch: 86, r: [r * .8, r * .74, r * 1.1, r * .4], asp: [.8, .7, .52, .95] };
  b.neck = { len: .14, segs: 1, pitch: 86, pitch0: 86, r: [.06, .055] };
  b.head = { len: .24, r: .09, asp: 1.15, pitch: 0, taper: 1, snout: { len: .04, r0: .06, r1: .045, asp: 1.15, drop: .6, nostril: false }, eye: { r: .014, fwd: .82, up: .08, side: .52, look: 3 } };
  b.limbs = [{ kind: 'arm', region: 'upper', at: .7, segs: [.32, .29, .1], r: [.06, .048, .036, .03], hipW: .95, up: 0, out: .42, bend: .5 }]; return b;
}
function patchBody(b, p) { if (!p) return b; const lp = p.limbs && !Array.isArray(p.limbs) ? p.limbs : null, q = Object.assign({}, p); if (lp) delete q.limbs; b = merge(b, q); if (lp) { for (const k in lp) { if (lp[k] === null) b.limbs[k] = null; else b.limbs[k] = merge(b.limbs[k], lp[k]); } b.limbs = b.limbs.filter(Boolean); } for (const k in b) if (b[k] === undefined) delete b[k]; if (b.head) for (const k in b.head) if (b.head[k] === undefined) delete b.head[k]; return b; }
const partsOf = b => ({ head: { head: b.head, heads: b.heads, headFan: b.headFan, hl: (b.limbs || []).filter(l => l.region === 'head') }, neck: { neck: b.neck }, body: { torso: b.torso, upper: b.upper, dorsal: b.dorsal, eyes: b.eyes, float: b.float, habitat: b.habitat, swim: b.swim, radial: b.radial, jet: b.jet, slither: b.slither, flesh: b.flesh, scale: b.scale, ul: (b.limbs || []).filter(l => l.region === 'upper') }, legs: { ll: (b.limbs || []).filter(l => (l.kind === 'leg' || l.kind === 'arm' || l.kind === 'fin') && l.region !== 'upper' && l.region !== 'head') }, tail: { tail: b.tail, tl: (b.limbs || []).filter(l => l.region === 'tail'), tailLag: b.tailLag, tailWhip: b.tailWhip }, wings: { wl: (b.limbs || []).filter(l => l.kind === 'wing'), flapAmp: b.flapAmp, flyLevel: b.flyLevel }, other: { ol: (b.limbs || []).filter(l => l.kind === 'tentacle' && (!l.region || l.region === 'torso')) } });
CH.spliceBodies = function (A, B, picks) {
  const pa = partsOf(A), pb = partsOf(B), g = k => (picks[k] === 'B' ? pb : pa)[k], o = {};
  Object.assign(o, clone(g('body'))); Object.assign(o, clone(g('head'))); Object.assign(o, clone(g('neck'))); Object.assign(o, clone(g('tail'))); Object.assign(o, clone(g('wings')));
  o.limbs = [].concat(clone(g('legs').ll), o.ul || [], o.hl || [], o.tl || [], o.wl || [], clone((picks.body === 'B' ? pb : pa).other.ol));
  delete o.ul; delete o.hl; delete o.tl; delete o.wl; for (const k in o) if (o[k] === undefined) delete o[k];
  // a head from a much bigger or smaller animal is rescaled to the body it lands on
  const bodySrc = picks.body === 'B' ? B : A, headSrc = picks.head === 'B' ? B : A;
  if (headSrc !== bodySrc && o.head && !o.head.none) { const want = prof(bodySrc.torso.r, .8) * .62, have = Math.max(o.head.r, .01), k = clamp(want / have, .4, 3.2); if (Math.abs(k - 1) > .15) applyMods(o, { headK: k }, {}); }
  if (!o.limbs.some(l => l.kind === 'leg') && !o.float) o.float = prof(o.torso.r, .5) * (o.habitat === 'water' ? 6 : 1);
  if (o.limbs.some(l => l.kind === 'leg')) { delete o.float; if (o.habitat === 'water') o.habitat = 'both'; }
  return o;
};
// ───────────────────────── designer grammar ─────────────────────────
// A whole creature as plain data: body plan, skin and motion, with nothing inherited from a built-in animal.
// This is what Ask Claude returns, so every value is checked: unknown keys are dropped and numbers are clamped.
const vN = (lo, hi, int) => ['n', lo, hi, int], vA = (lo, hi, n0, n1) => ['a', lo, hi, n0, n1], vNA = (lo, hi, n0, n1) => ['na', lo, hi, n0, n1], vE = (...v) => ['e', v], vB = ['b'], vO = f => ['o', f], vL = (item, max) => ['l', item, max], vHex = ['h'], v3 = vA(-1.5, 1.5, 3, 3);
const vet = (v, s) => {
  if (v == null) return undefined; const t = s[0];
  if (t === 'n') { if (typeof v === 'boolean') v = v ? 1 : 0; v = +v; if (!isFinite(v)) return undefined; v = clamp(v, s[1], s[2]); return s[3] ? Math.round(v) : +v.toFixed(4); }
  if (t === 'b') return !!v;
  if (t === 'e') return s[1].includes(v) ? v : undefined;
  if (t === 'h') return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
  if (t === 'a') { if (!Array.isArray(v)) return undefined; const o = v.map(Number).filter(isFinite).map(x => +clamp(x, s[1], s[2]).toFixed(4)); return o.length < s[3] ? undefined : o.slice(0, s[4]); }
  if (t === 'na') return Array.isArray(v) ? vet(v, ['a', s[1], s[2], s[3], s[4]]) : vet(v, ['n', s[1], s[2]]);
  if (t === 'o') { if (typeof v !== 'object' || Array.isArray(v)) return undefined; const o = {}; for (const k in s[1]) { const x = vet(v[k], s[1][k]); if (x !== undefined) o[k] = x; } return o; }
  if (t === 'l') return Array.isArray(v) ? v.slice(0, s[2]).map(x => vet(x, s[1])).filter(x => x !== undefined) : undefined;
};
const LIMB_COMMON = { region: vE('torso', 'upper', 'tail', 'head'), at: vN(0, 1.5), side: vE('pair', 'mid'), hipW: vN(0, 1.3), fur: vN(0, 3) };
const LIMB_S = {
  leg: { segs: vA(.03, 3, 4, 4), r: vA(.008, .5, 5, 5), stance: vE('ungu', 'digi', 'planti', 'column', 'sprawl', 'arthro'), foot: vE('hoof', 'paw', 'pad', 'talon', 'tip'), yaw: vN(0, 180), drop: vN(-.2, 1), a: vN(5, 89), sprawl: vN(0, 1.4), claws: vN(0, .15), homeX: vN(-.5, .5), splay: vN(-.5, .5), pole: vE('fwd', 'back', 'up'), ext: vN(.3, .95) },
  arm: { segs: vA(.03, 2.5, 3, 3), r: vA(.008, .4, 4, 4), dirs: vL(v3, 3), claw: vN(0, .6), bend: vN(-.5, 2), swing: vN(0, 1.5), lift: vN(-1, 1), up: vN(-1, 1), out: vN(-.5, 1.5), fwd: vN(-1, 1), act: vE('swing', 'hold', 'strike', 'reach'), every: vN(.8, 20), tuck: vN(0, 1), spines: vN(0, 8, 1), asp: vN(.4, 1.5) },
  wing: { type: vE('feather', 'membrane'), segs: vA(.1, 3, 3, 3), chord: vN(.1, 1.5), r: vA(.005, .2, 4, 4), up: vN(0, 1) },
  tentacle: { off: v3, yaw: vN(-180, 180), pitch: vN(-90, 90), dir: v3, n: vN(2, 10, 1), len: vN(.05, 3), r0: vN(.008, .3), r1: vN(.004, .2), curl: vN(-180, 180), curlAmp: vN(0, .5), anim: vE('sway', 'stiff', 'antenna', 'trunk', 'arm'), mat: vN(0, 1, 1), k: vN(.3, 1.5), open: vN(0, 1) },
  fin: { len: vN(.05, 1), chord: vN(.05, .6), sweep: vN(0, 1.2), rise: vN(-1, .5), th: vN(.005, .04), up: vN(-1, 1) },
};
const BODY_S = vO({
  scale: vN(.0004, 40), flesh: vN(.15, .5), float: vN(0, 3), habitat: vE('water'), gait: vE('fly', 'sidle', 'jet', 'hop'), flapAmp: vN(10, 70), flyLevel: vN(0, 1.5), tailLag: vN(0, .6), tailWhip: vN(0, 3), radial: vB, jet: vB, heads: vN(1, 5, 1), headFan: vN(0, 80),
  swim: vO({ amp: vN(.05, .8), c0: vN(0, .3), n: vN(.3, 2), p: vN(1, 4), plane: vE('v') }),
  torso: vO({ len: vN(.4, 8), segs: vN(2, 20, 1), r: vA(.03, 1.2, 2, 6), asp: vNA(.25, 2, 2, 6), pitch: vN(-20, 90), arch: vN(-15, 15), breath: vN(0, 1), fur: vN(0, 3.5), mane: vN(0, 5) }),
  upper: vO({ len: vN(.1, 3), segs: vN(1, 6, 1), pitch: vN(0, 90), r: vA(.03, 1, 2, 6), asp: vNA(.25, 2, 2, 6), fur: vN(0, 3) }),
  neck: vO({ len: vN(.02, 3), segs: vN(1, 8, 1), pitch: vN(-30, 90), pitch0: vN(-30, 90), curve: vN(-30, 30), r: vA(.02, .6, 2, 4), asp: vNA(.4, 2, 2, 4), fur: vN(0, 3), mane: vN(0, 5) }),
  head: vO({ len: vN(.02, 1.2), r: vN(.02, .8), asp: vN(.4, 1.6), pitch: vN(-80, 30), taper: vN(.5, 1.2), jaw: vB, fur: vN(0, 3), none: vB,
    eye: vO({ r: vN(.005, .25), fwd: vN(0, 2.2), up: vN(-.5, 1), side: vN(0, 1.1), look: vN(-1, 3), tilt: vN(-20, 60), tall: vN(.25, 1), slant: vN(-10, 30), rim: vN(0, 1), slit: vN(0, 1, 1), compound: vB, kind: vE('lidded', 'lidless', 'simple', 'compound', 'turret'), pupil: vE('round', 'slit', 'bar'), set: vN(-1, 1), rows: vL(vA(-1, 1.4, 4, 4), 6) }),
    snout: vO({ len: vN(.02, 1.2), r0: vN(.02, .5), r1: vN(.01, .4), drop: vN(-.3, .8), asp: vN(.3, 1.6), beak: vB, hook: vN(0, .3), gape: vN(0, .8), mouth: vN(.2, 1.5), nostril: vB }),
    ear: vO({ type: vE('point', 'round', 'flap'), len: vN(.02, .8), w: vN(.02, .6), out: vN(0, 1.2), at: vN(0, 1), th: vN(.005, .06) }),
    horn: vO({ n: vN(1, 4, 1), len: vN(.03, 1.2), r: vN(.008, .08), at: vN(0, 1), out: vN(0, 1), back: vN(-.5, 1.5), curl: vN(-90, 90) }),
    tusk: vO({ len: vN(.05, 1), r: vN(.01, .08), at: vN(.3, 1), down: vN(0, 1), fwd: vN(0, 1), curl: vN(-60, 60) }),
    crest: vO({ from: vN(0, 1), to: vN(0, 1.2), h: vN(.02, .6) }) }),
  tail: vO({ len: vN(.05, 4), segs: vN(1, 14, 1), pitch: vN(-90, 90), curl: vN(-220, 220), up: vN(-.5, .5), r: vA(.008, .8, 2, 4), asp: vNA(.1, 2, 2, 4), fur: vN(0, 3.5), tuft: vN(0, 3), k: vN(.3, 1.5), club: vN(.03, .5), sting: vN(.05, .8),
    fin: vO({ type: vE('h', 'v'), len: vN(.05, .6), span: vN(.05, .8), notch: vN(0, .8), low: vN(0, 1) }) }),
  dorsal: vL(vO({ type: vE('spines', 'fin', 'sail', 'shell', 'hump'), flat: vB, pair: vB, even: vB, back: vN(-1, 1.5), out: vN(0, 1.5), r: vN(.01, .6), asp: vN(.3, 2), region: vE('torso', 'tail', 'neck'), from: vN(0, 1), to: vN(0, 1), at: vN(0, 1), h: vN(.02, 2.5), len: vN(.05, .8), n: vN(1, 16, 1), sweep: vN(0, 1), w: vN(.3, 1.6) }), 6),
  eyes: vL(vO({ at: vN(0, 1), r: vN(.01, .2), side: vN(0, 1), up: vN(-1, 1.1), look: vN(-1, 1), slit: vN(0, 1, 1), compound: vB, kind: vE('lidded', 'lidless', 'simple', 'compound', 'turret'), pupil: vE('round', 'slit', 'bar') }), 8),
});
const SKIN_S = vO({ surface: vE('fur', 'hide', 'scales', 'feathers', 'chitin', 'slick', 'stone'), pattern: vE('none', 'stripes', 'spots', 'rosettes', 'patches', 'bands', 'speckle', 'marble', 'dapple', 'blotch', 'diamonds'),
  base: vHex, belly: vHex, pat: vHex, pat2: vHex, eye: vHex, keratin: vHex, glowC: vHex, head: vHex, tailC: vHex, bare: vHex,
  glow: vN(0, 1), pulse: vN(0, 1), irid: vN(0, 1), gloss: vN(0, 1), counter: vN(0, 1), sharp: vN(0, 1), points: vN(0, 1), furLen: vN(0, 1), wrinkle: vN(0, 1), bump: vN(0, 1.5), scale: vN(.3, 4), contrast: vN(0, 1.5), broken: vN(0, 1), warp: vN(0, 2), limbOnly: vN(0, 1), tailRings: vN(0, 1) });
const MOTION_S = vO({ gait: vE('auto', 'walk', 'amble', 'pace', 'trot', 'gallop', 'bound', 'pronk', 'crawl', 'run', 'hop', 'tripod', 'wave', 'sidle', 'ring', 'fly', 'swim', 'slither', 'jet'), pace: vN(0, 1), arms: vN(0, 2), bounce: vN(0, 3), sway: vN(0, 3), twist: vN(0, 3), flex: vN(0, 3), lift: vN(0, 3), cadence: vN(.3, 3), tail: vN(0, 3), nod: vN(0, 3), headBob: vN(0, 1) });
const word = (v, n, re) => typeof v === 'string' ? v.replace(re, '').trim().slice(0, n) : '';
CH.vetDesign = function (d) {
  if (!d || typeof d !== 'object') throw new Error('The design is not an object.');
  const body = vet(d.body, BODY_S); if (!body || !body.torso || !body.torso.r) throw new Error('The design has no body.torso with a radius profile r.');
  if (!body.torso.len) body.torso.len = 1; if (!body.torso.segs) body.torso.segs = 3; if (!body.scale) body.scale = .3;
  if (body.head && !body.head.none) { if (!body.head.len) body.head.len = .3; if (!body.head.r) body.head.r = .2; }
  for (const k of ['upper', 'neck', 'tail']) if (body[k] && !(body[k].len && body[k].r)) delete body[k];
  if (body.neck && !body.neck.segs) body.neck.segs = 2; if (body.tail && !body.tail.segs) body.tail.segs = 4; if (body.upper && !body.upper.segs) body.upper.segs = 2;
  if (body.dorsal) body.dorsal = body.dorsal.filter(q => q.type && q.h);
  const limbs = [];
  for (const l of Array.isArray(d.body.limbs) ? d.body.limbs.slice(0, 40) : []) {
    const S = l && LIMB_S[l.kind]; if (!S) continue; const o = vet(l, vO(Object.assign({}, LIMB_COMMON, S))); o.kind = l.kind;
    if (o.region === 'torso') delete o.region; if (o.region && !body[o.region]) continue;
    if ((o.kind === 'leg' || o.kind === 'arm' || o.kind === 'wing') && !(o.segs && o.r)) continue;
    if (o.kind === 'tentacle' && !(o.len && o.r0)) continue; if (o.kind === 'tentacle' && !o.r1) o.r1 = o.r0 * .5; if (o.kind === 'fin' && !(o.len && o.chord)) continue;
    if (o.kind === 'leg' && !o.stance) o.stance = 'digi'; if (o.kind === 'leg' && !o.foot) o.foot = 'paw'; if (o.dirs && o.dirs.length !== 3) delete o.dirs;
    if (o.dirs) { // segments that touch in the modelled pose would be skinned as one lump: keep every joint at least 55 degrees open (tuck folds it tighter in motion)
      o.dirs = o.dirs.map(q => vlen(q) > .05 ? norm(q) : [0, -1, 0]);
      for (let i = 0; i < 2; i++) for (let n = 0; n < 40 && dot(o.dirs[i], o.dirs[i + 1]) < -.57; n++) o.dirs[i + 1] = norm(madd(o.dirs[i + 1], o.dirs[i], .08).map((x, j) => x + (j === 0 ? .02 : 0)));
      o.dirs = o.dirs.map(q => q.map(x => +x.toFixed(3))); }
    limbs.push(o);
  }
  body.limbs = limbs;
  const skin = vet(d.skin, SKIN_S) || {}; if (!skin.surface) skin.surface = 'hide'; if (!skin.pattern) skin.pattern = 'none'; if (!skin.base) skin.base = '#8a7a66';
  const motion = vet(d.motion, MOTION_S) || {}; if (!motion.gait) motion.gait = 'auto';
  const latin = Array.isArray(d.latin) ? d.latin.slice(0, 2).map(w => word(w, 24, /[^A-Za-z-]/g)).filter(Boolean) : [];
  return { name: word(d.name, 40, /[^A-Za-z0-9 '-]/g) || 'creature', latin: latin.length === 2 ? latin : null, like: typeof d.like === 'string' && BASES[d.like] ? d.like : null, notes: word(d.notes, 400, /[<>]/g), body, skin, motion };
};
CH.resolve = function (spec) {
  spec = spec || {}; let body, skin, motion, baseName, rootName, dz = null;
  const sub = n => CH.resolve(typeof n === 'string' ? (LEX[n] ? Object.assign({ base: n }, {}) : { base: 'horse' }) : n);
  const lex = spec.base && LEX[spec.base] && LEX[spec.base] !== spec ? LEX[spec.base] : null;
  if (lex && (lex.design || lex.splice || lex.base !== spec.base || lex.body || lex.skin || lex.skinP || lex.mods || lex.add || lex.centaur || lex.naga || lex.motion)) {
    // a named creature is itself a spec; layer the caller's spec over it
    const m = { base: lex.base, design: lex.design, splice: lex.splice, picks: lex.picks, grafts: spec.grafts, body: lex.body, centaur: lex.centaur || spec.centaur, naga: lex.naga, latin: spec.latin || lex.latin, skinDonor: spec.skinDonor || (typeof lex.skin === 'string' ? lex.skin : undefined), skinP: Object.assign({}, spec.skinDonor ? null : lex.skinP, spec.skinP), _user: spec._user || { add: spec.add || {}, mods: spec.mods || {}, skin: !!(spec.skinDonor || (spec.skinP && (spec.skinP.pattern || spec.skinP.base || spec.skinP.surface || spec.skinP.glow))) }, mods: Object.assign({}, lex.mods), add: Object.assign({}, lex.add, spec.add), motion: Object.assign({}, lex.motion, spec.motion), motionDonor: spec.motionDonor, bodyP: spec.bodyP, _name: spec.base };
    for (const k in spec.mods || {}) m.mods[k] = (m.mods[k] && k !== 'flesh' ? m.mods[k] : 1) * spec.mods[k];
    if (lex.base === spec.base) { delete m.base; m._root = spec.base; }
    const g = CH.resolve(m); g.spec = spec; return g;
  }
  if (spec.splice) {
    const a = sub(spec.splice[0]), b = sub(spec.splice[1]), picks = spec.picks || { head: 'B', neck: 'B' };
    body = CH.spliceBodies(a.body, b.body, picks); baseName = spec._name || (a.name + '–' + b.name); rootName = a.root;
    skin = clone(picks.skin === 'B' ? b.skin : a.skin); motion = clone(picks.motion === 'B' ? b.motion : a.motion); if (picks.motion !== 'A' && picks.motion !== 'B') motion.gait = 'auto';
    if (picks.skinFront === 'B') { skin.surface2 = b.skin.surface; skin.base2 = b.skin.head || b.skin.base; skin.split = 'chest'; }
  } else if (spec.design) {
    // a designed creature stands on its own: nothing is inherited from a built-in animal
    dz = CH.vetDesign(typeof spec.design === 'string' ? (CH.DESIGNS || {})[spec.design] : spec.design);
    body = dz.body; skin = dz.skin; motion = dz.motion; baseName = spec._name || dz.name; rootName = dz.like || 'horse';
  } else {
    const root = BASES[spec._root || spec.base] ? (spec._root || spec.base) : 'horse', B0 = BASES[root]; baseName = spec._name || root; rootName = root;
    body = clone(B0.body); skin = clone(B0.skin); motion = clone(B0.motion);
  }
  for (const part in spec.grafts || {}) { const d = sub(spec.grafts[part]); if (part === 'wings' && !d.body.limbs.some(l => l.kind === 'wing')) continue; body = CH.spliceBodies(body, d.body, { [part]: 'B' }); }
  body = patchBody(body, spec.body);
  if (spec.centaur) { body = centaurize(body); skin.surface2 = 'hide'; skin.base2 = '#b58a6a'; skin.split = 'upper'; }
  if (spec.naga) { body = nagaize(body); skin.surface2 = 'hide'; skin.base2 = '#b08a72'; skin.split = 'upper'; skin.pattern = 'bands'; }
  if (spec.skinDonor) { const d = SKINS[spec.skinDonor] || (LEX[spec.skinDonor] ? CH.resolve({ base: spec.skinDonor }).skin : null); if (d) { const keep = { surface2: skin.surface2, base2: skin.base2, split: skin.split, keratin: skin.keratin }; skin = Object.assign({ gloss: skin.gloss }, clone(d)); for (const k in keep) if (keep[k] != null && skin[k] == null) skin[k] = keep[k]; } }
  const sp = Object.assign({}, spec.skinP);
  if (sp._tint) { const c = HEX(sp.base); sp.belly = toHex(c.map(x => lerp(x, 1, .35))); if (!spec.skinDonor) sp.pat = toHex(c.map(x => x * .35)); delete skin.head; delete skin.tailC; delete skin.bare; }
  delete sp._tint; delete sp._b; for (const k in sp) if (sp[k] === null) { delete skin[k]; delete sp[k]; }
  Object.assign(skin, sp);
  const add = Object.assign({}, spec.add); add._surf = skin.surface;
  body = applyMods(body, spec.mods || {}, add); body = patchBody(body, spec.bodyP);
  if (spec.motionDonor) { const d = CH.resolve({ base: spec.motionDonor }); motion = Object.assign({}, d.motion); }
  Object.assign(motion, spec.motion);
  if (add.wings && spec.motion && !spec.motion.gait && /^(fly)$/.test(motion.gait)) motion.gait = 'auto';
  const lat = latinName(rootName, dz && dz.latin && !spec.latin ? Object.assign({}, spec, { latin: dz.latin }) : spec, body, skin);
  if (spec.splice && !spec.latin) { const a = sub(spec.splice[0]), b = sub(spec.splice[1]); lat[0] = a.latin[0]; lat[1] = b.latin[0].toLowerCase().replace(/(us|a|is|o|on|um|es|e)$/, '') + 'oides'; }
  return { name: baseName, root: rootName, latin: lat, body, skin, motion, spec, notes: dz ? dz.notes : '' };
};
CH.mutate = function (spec, seed, amt) {
  const r = rng(seed), s = clone(spec), j = (v, a) => (v || 1) * Math.exp((r() - .5) * 2 * a * amt); s.mods = s.mods || {}; s.skinP = s.skinP || {};
  for (const k of ['neck', 'legs', 'tail', 'girth', 'head']) if (r() < .75) s.mods[k] = clamp(j(s.mods[k], .35), .4, 2.4);
  if (r() < .5) s.mods.size = clamp(j(s.mods.size, .5), .1, 8);
  const g = CH.resolve(s), hs = (c, dh, ds, dv) => { let [R, G, B] = HEX(c); const mx = Math.max(R, G, B), mn = Math.min(R, G, B), v = mx, d = mx - mn, sat = mx ? d / mx : 0; let h = 0; if (d) { h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h /= 6; } h = frac(h + dh); const S = clamp(sat * ds + (ds > 1 ? .08 : 0), 0, 1), V = clamp(v * dv, .04, 1), f = (n) => { const k = (n + h * 6) % 6; return V - V * S * Math.max(0, Math.min(k, 4 - k, 1)); }; return toHex([f(5), f(3), f(1)]); };
  const dh = (r() - .5) * .5 * amt, ds = 1 + (r() - .3) * .6 * amt;
  for (const k of ['base', 'belly', 'pat']) if (g.skin[k]) s.skinP[k] = hs(g.skin[k], dh + (k === 'pat' ? (r() - .5) * .2 * amt : 0), ds, 1 + (r() - .5) * .3 * amt);
  if (r() < .3 * amt) s.skinP.pattern = ['stripes', 'spots', 'rosettes', 'patches', 'bands', 'speckle', 'marble', 'dapple', 'blotch'][Math.floor(r() * 9)];
  if (r() < .5) s.skinP.scale = clamp(j(g.skin.scale, .4), .4, 3);
  return s;
};
CH.presets = ['horse', 'tiger', 'giraffe', 'elephant', 'wolf', 'lizard', 'raptor', 'ostrich', 'kangaroo', 'eagle', 'bat', 'snake', 'shark', 'orca', 'spider', 'ant', 'centipede', 'crab', 'octopus', 'dragon', 'griffin', 'centaur', 'hydra', 'cerberus', 'naga', 'pegasus', 'golem', 'strider'];
CH.SURFACES = ['fur', 'hide', 'scales', 'feathers', 'chitin', 'slick', 'stone']; CH.PATTERNS = ['none', 'stripes', 'spots', 'rosettes', 'patches', 'bands', 'speckle', 'marble', 'dapple', 'blotch', 'diamonds'];

CH.density = skin => ({ fur: .85, feathers: .42, hide: 1, scales: 1, chitin: .9, slick: 1, stone: 2.4 })[skin.surface] || 1;
