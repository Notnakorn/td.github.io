// ───────────────────────── designed creatures ─────────────────────────
// Creatures written in the designer grammar: the same JSON that Ask Claude returns. Each stands on its own;
// nothing is inherited from a built-in animal. Adding one here adds it to the bestiary and to the prompt reader.
BASES.crab.body.eyes.forEach(e => { e.kind = 'compound'; });                 // stalked faceted eyes, not a spider's beads
BASES.octopus.body.eyes.forEach(e => { e.pupil = 'bar'; });                   // the famous horizontal slot
BASES.orca.body.head.eye.kind = 'lidded';
// Which way eyes face, from measured orbit convergence: the angle between the plane of the socket's rim and the skull's midline plane
// (0 = facing sideways, 90 = facing straight ahead; look = its tangent). Wolf 46.0 degrees, tiger 55.0, lion 53.3, with the rim tilted
// 30 degrees upward as well (frontation 60.5 and 58.2; J. Anat. 234: 622, 2019, table 1; PMC6481418). Rabbit about 20, human 79.
// The earlier 70 for the wolf came from confusing the axis of the socket with its rim, and turned the eye into the side of the muzzle.
Object.assign(BASES.wolf.body.head.eye, { look: 1.04, tilt: 28, side: .52, fwd: .74, tall: .46, slant: 14 });
// ── The tiger's face, built on a skull. Fractions of head length (0.32 torso lengths = 38 cm, nose to the back of the skull).
// From skull measurements of adult males (Mazak 2010 and others, table in PMC4640610): condylobasal length 288 mm and up, width
// across the cheekbones 218 mm and up (about 0.68 of the greatest length), between the eye sockets 71 mm, nasal bones 105 mm,
// upper canine 56 mm; a tiger-like skull in PMC3189913 gives the lower jaw 0.64 of the skull's length and the lower canine 0.72 of
// the upper. From front-on photographs of tigers (AFHQ samples): eye centres 0.40 of the face width apart, each eye 0.12 of it
// wide, nose pad 0.24, the white muzzle 0.49, and the eye line 0.42 of the way from the crown to the chin.
BASES.tiger.body.neck.r = [.145, .1];
// The coat takes its level of detail from the face: fine bars on the forehead, and stripes that widen by steps from there to the trunk.
// So the body's stripes are half as far apart as they were, and some are broken, as a tiger's are.
Object.assign(BASES.tiger.skin, { scale: .5, broken: .2, warp: .65 });
BASES.tiger.body.head = { len: .32, r: .105, asp: 1, pitch: -8,
  skull: { cran: { x0: .2, x1: .46, y: .058, r: .262, asp: .8 }, cheek: { xb: .3, xf: .65, y: -.005, zb: .29, zf: .228, r: .082 },
    bridge: { x0: .46, y0: .15, x1: .9, y1: .045, r0: .105, r1: .076 }, brow: { x: .58, y: .172, z: .165, r: .054 },
    muzzle: { x0: .62, x1: .88, y: -.05, r0: .135, r1: .12, asp: .82, lip: { x0: .66, x1: .87, z: .12, r: .046 } }, pad: { x: .865, y: -.085, z: .078, r: .075 }, nose: { x: .955, y: .0, r: .062 },
    hinge: { x: .235, y: -.14, z: .21 }, seam: { x: .905, y: -.18 }, corner: .66, eyeX: .64,
    jaw: { x0: .31, y0: -.215, x1: .8, y1: -.236, r0: .122, r1: .11, asp: .62, chin: { x: .815, y: -.246, r: .072 }, ramus: .074, lip: { x0: .66, x1: .85, z: .108, r: .042 } }, open: 26, gape: 62,
    // teeth: [distance along the jaw, half-spacing, height, radius]; a cat has 3 incisors, 1 canine and 3 or 4 cheek teeth a side
    teeth: { upper: { incisors: [[.895, .014, .034, .012], [.89, .04, .036, .012], [.878, .064, .044, .014]], canine: [.83, .112, .147, .033], cheek: [[.72, .135, .044, .03], [.655, .15, .056, .04], [.6, .158, .046, .03]] },
      lower: { incisors: [[.875, .012, .028, .01], [.87, .034, .03, .01], [.86, .055, .034, .011]], canine: [.862, .088, .106, .028], cheek: [[.735, .118, .036, .026], [.675, .13, .046, .034], [.615, .138, .05, .036]] },
      tongue: [.36, .8, .085, .034] },
    paint: 'tiger', whiskers: { len: .42, brow: 3 } },
  eye: { r: .0138, fwd: .64, up: .21, side: .435, look: 1.43, tilt: 30, tall: .5, slant: 11 },
  ear: { type: 'round', len: .024, w: .034, out: .45, at: .25, up: .92, side: .74, back: .1 } };
// A horse's eye is the widest point of its head: it stands on a bony ring at the side of the skull. Opening, cornea and pupil are all
// horizontal ovals, the iris dark brown (Equine Ophthalmology, ch. 1).
Object.assign(BASES.horse.body.head.eye, { r: .017, pupil: 'bar', rim: 1, tall: .52, fwd: .74, up: .36 }); BASES.horse.skin.eye = BASES.horse.skin.eye || '#6b3d1a';
// ── Heads of the water animals. Each is a list of shapes with the mouth shut, in fractions of head length: x from the back of the
// head (0) to the tip of the snout (1), y up, z to the side; a y of { lip: d } is d above the line of the lips. "on" says what a
// shape rides on: the skull (default), the jaw, the upper-jaw bone ("lip"), a gill cover, or two of them.
//
// Where the mouth sits, how big it is and how far it opens are taken from measured animals, listed in ANATOMY below and checked
// by CH.mouthCheck against the built head.
//
// White shark. Measurements of a 5.83 m specimen (De Maddalena, Glaizot & Oliver 2003, the Lausanne mould), as % of total length:
// snout tip to eye 5.5, to nostril 3.8, to mouth 6.0, to first gill slit 20.9; mouth 5.15 long and 8.6 wide; gill slits 9.4 to
// 10.3 high, spanning 6.9; first dorsal fin starting at 37.7; upper front tooth crown 4.6 cm high, 4.3 wide. 26 teeth in the
// front row above and 24 below, flat serrated triangles, the third each side above markedly small, replacement rows behind.
// The upper jaw is not fixed to the skull and slides forward and down in a bite (Tricas & McCosker 1984).
BASES.shark.body.finSkin = 1; BASES.orca.body.finSkin = 1;
Object.assign(BASES.shark.body.dorsal[0], { at: .247, len: .27, h: .33 }); Object.assign(BASES.shark.body.limbs[0], { at: .72, len: .5, chord: .24 }); Object.assign(BASES.shark.body.tail.fin, { span: .55, len: .36 });
BASES.shark.body.head = { len: .59, r: .15, asp: 1, pitch: 0,
  skull: { kind: 'shark', idle: 'agape', upperOn: 'lip', lining: [.8, .6, .6], lipDark: 0, paint: 'shark', belly: [-.1, -.03], moves: { lip: [.03, -.05, -.1] }, gills: [-.135, .075, .26],
    hinge: { x: .3, y: -.205, z: .23 }, seam: { x: .675, y: -.155 }, corner: .396, open: 30, gape: 56,   /* the jaw joint lies just behind the corner of the mouth; the head is modelled open wide enough that the two lips are separate surfaces from the corner on */ lipFront: .02, chin: [.64, -.2],
    mouth: { hw: .29, hwIn: .235, past: .03 }, tip: { x: .998, y: -.004, r: .05 }, eyeX: .68, lip: { a: [.45, -.18], b: [.66, -.157] },
    parts: [
      { a: [-.06, .03, 0], b: [.3, .06, 0], r: [.29, .245], asp: 1.02 },                                         // back of the head, running into the trunk; above the lip line from the jaw joint forward
      { a: [.3, .04, 0], b: [.72, .0, 0], r: [.24, .16], asp: .95 },                                             // over the jaws: its underside is the line of the upper lip
      { a: [.7, .0, 0], b: [.932, -.004, 0], r: [.165, .066], asp: .95 },                                        // the snout: a fat, blunt cone
      { mir: 1, a: [.24, -.085, .16], b: [.6, -.06, .1], r: [.13, .09] },                                        // the head is broad and flat underneath: the sides, down to the lips
      { a: [.45, { lip: .03 }, 0], b: [.55, { lip: .03 }, 0], r: [.18, .12], asp: .2, fine: 1 },                 // roof of the mouth
      { on: 'lip', mir: 1, a: [.41, { lip: .03 }, .233], b: [.625, { lip: .03 }, .095], r: .034, fine: 1 },      // upper jaw, one side
      { on: 'lip', a: [.64, { lip: .03 }, -.095], b: [.64, { lip: .03 }, .095], r: .034, fine: 1 },              // and across the front
      { on: 'jaw', a: [.47, { lip: -.04 }, 0], b: [.55, { lip: -.036 }, 0], r: [.19, .12], asp: .2 },            // lower jaw: the floor of the mouth, broad and flat
      { on: 'jaw', mir: 1, a: [.41, { lip: -.02 }, .228], b: [.61, { lip: -.02 }, .09], r: .03, fine: 1 },       // its rim, which carries the teeth
      { on: 'jaw', a: [.63, { lip: -.02 }, -.085], b: [.63, { lip: -.02 }, .085], r: .03, fine: 1 },
      { on: 'skull+jaw', mir: 1, a: [.22, -.11, .2], b: [.37, { lip: -.05 }, .215], r: [.075, .05], fine: 1 },    // the fold of skin over the hinge
      { on: 'skull+jaw', a: [.05, -.22, 0], b: [.47, { lip: -.05 }, 0], r: [.1, .06], asp: .7 } ],                 // the throat, which stretches as the jaw drops
    spots: [[.796, -.1, .06, .012]],                                                                              // nostrils, under the snout
    teeth: { upper: { rows: [{ n: 13, rows: 2, x0: .42, x1: .645, z: .232, len: .043, w: .04, th: .011, shape: 2, tint: 1, sizes: [1, .96, .55, .92, .86, .78, .68, .58, .48, .4, .32, .26, .2], lean: .1, sink: -.016 }] },
      lower: { rows: [{ n: 12, rows: 2, x0: .42, x1: .635, z: .224, len: .036, w: .027, th: .011, shape: 2, tint: 1, sizes: [1, .95, .9, .82, .72, .62, .52, .44, .36, .3, .25, .2], lean: .08, sink: -.008 }] } } },
  eye: { r: .015, fwd: .68, up: .2, side: .95, look: .3, tilt: 0, kind: 'lidless' } };
// Killer whale. A stranded 4.95 m male measured (Visser & Fertl 2000), as % of length to the fluke notch: tip of the upper jaw to
// the corner of the mouth 12.5, to the eye 12.7, to the blowhole 11.1, to the flipper 21.2, to the front of the dorsal fin 53.9.
// So the mouth runs back almost to the eye, the blowhole sits ahead of the eye, and the dorsal fin stands at mid-body. 10 to 14
// teeth in each half of each jaw, big cones that interlock (Heyning & Dahlheim 1988); the lower jaw white to the lips; a white
// oval behind and above the eye.
// The body: stout, deepest just ahead of the dorsal fin, the tail stock tall and narrow right down to the flukes; flippers that are
// broad round paddles (16% of body length long, 10.5% wide on the measured animal); flukes 29% of body length across.
Object.assign(BASES.orca.body.torso, { r: [.2, .27, .27, .14], asp: [1.12, 1.05, 1.05, 1.05] });   // the trunk narrows inside the head, so that none of it lies in the mouth: the head's own shapes carry the outline there
Object.assign(BASES.orca.body.tail, { len: .85, segs: 10, r: [.2, .125, .055], asp: [1.12, 1.22, 1.35], fin: { type: 'h', span: .35, len: .22, notch: .5 } });   // only a little taller than wide: a whale bends its tail up and down, and a tall section pinches at every joint when it does
Object.assign(BASES.orca.body.dorsal[0], { at: .1, len: .24 }); Object.assign(BASES.orca.body.limbs[0], { at: .83, len: .37, chord: .245, sweep: .55, rise: -.55, paddle: .28 });
Object.assign(BASES.orca.skin, { bellyAt: .72 });
BASES.orca.body.head = { len: .46, r: .19, asp: 1, pitch: 0,
  skull: { kind: 'whale', idle: 'shut', lining: [.6, .28, .31], lipDark: 0, paint: 'orca', belly: [-.33, -.062], patch: [-.2, .16, .21, .075], flank: [.58, .84, .61, .72], blow: .42,
    hinge: { x: .15, y: -.29, z: .34 }, seam: { x: .97, y: -.07 }, corner: .34, open: 30, gape: 44, lipFront: .02, chin: [.93, -.14],   /* the jaw joint is at the back of the skull, well behind the corner of the mouth */
    mouth: { hw: .36, hwIn: .255, past: .03 }, tip: { x: .99, y: -.03, r: .08 }, eyeX: .33,
    parts: [
      { a: [-.35, .1, 0], b: [.28, .13, 0], r: [.48, .37], asp: 1 },                                             // back of the head, as thick as the body, but only down to the lip line: below that is jaw and throat, which move
      { a: [-.4, -.1, 0], b: [-.1, -.22, 0], r: [.46, .25], asp: 1 },                                            // the underside behind the jaw joint
      { a: [.3, .08, 0], b: [.68, .055, 0], r: [.41, .235], asp: .95 },                                          // the melon: the forehead slopes straight down to the snout
      { a: [.62, .01, 0], b: [.915, -.03, 0], r: [.25, .075], asp: .82 },                                        // the upper jaw: hardly a beak at all
      { mir: 1, a: [.05, -.08, .29], b: [.62, -.045, .13], r: [.21, .09] },                                      // the sides of the head, down to the lips and no lower: nothing of the skull may hang below the lip line where the jaw shuts against it
      { a: [.4, { lip: .03 }, 0], b: [.84, { lip: .03 }, 0], r: [.21, .09], asp: .22, fine: 1 },                 // roof of the mouth
      { mir: 1, a: [.36, { lip: .037 }, .262], b: [.9, { lip: .03 }, .07], r: [.045, .036], fine: 1 },           // upper lip: it and the lower one overlap by a hair, so they seal without burying each other
      { a: [.925, { lip: .03 }, -.06], b: [.925, { lip: .03 }, .06], r: .036, fine: 1 },
      { on: 'jaw', mir: 1, a: [.36, { lip: -.037 }, .26], b: [.895, { lip: -.03 }, .068], r: [.045, .036], fine: 1 },   // lower lip
      { on: 'jaw', a: [.92, { lip: -.03 }, -.058], b: [.92, { lip: -.03 }, .058], r: .036, fine: 1 },
      { on: 'jaw', a: [.4, { lip: -.115 }, 0], b: [.885, { lip: -.06 }, 0], r: [.25, .08], asp: .5 },            // lower jaw
      { on: 'skull+jaw', a: [-.05, -.3, 0], b: [.27, { lip: -.17 }, 0], r: [.2, .12], asp: .9 },                 // throat: it ends behind the corner of the mouth, so the mouth opens all the way back to it
      { on: 'skull+jaw', mir: 1, a: [.04, -.2, .34], b: [.24, { lip: -.08 }, .3], r: [.09, .055], fine: 1 } ],    // the fold behind the corner of the mouth
    spots: [[.42, .4, 0, .03]],                                                                                   // blowhole
    teeth: { upper: { rows: [{ n: 12, x0: .4, x1: .9, z0: .03, z: .205, arch: .75, len: .055, w: .03, th: .026, shape: 3, taper: .25, lean: .04, sink: -.03 }] },
      lower: { rows: [{ n: 12, x0: .42, x1: .875, z0: .03, z: .195, arch: .75, len: .05, w: .03, th: .026, shape: 3, taper: .25, lean: .02, sink: -.024 }] }, tongue: [.38, .8, .13, .035] } },
  eye: { r: .011, fwd: .33, up: -.24, side: .92, look: .35, tilt: 0, kind: 'lidded', tall: .55 } };
// Carp (a koi is a coloured carp). A deep head with a convex forehead, a third of the length of the fish without its tail fin
// (standard length 2.62 to 3.35 head lengths; total length 1.20 to 1.32 standard lengths: Mosad, mirror carp), the eye high on the
// head, a small mouth at the very front with no teeth in the jaws, shot forward into a tube to feed, two barbels at each side of
// it, the rear one the larger (Farag et al. 2014), and a bony gill cover that pumps water and can be flared.
BASES.fish = {
  body: { scale: .22, habitat: 'water', float: 1.1, finSkin: 1, swim: { c0: .12, p: 1.8, n: 1, amp: .34 }, torso: { len: 1, segs: 6, r: [.1, .19, .19], asp: [1.5, 1.6, 1.55], breath: 0 },
    head: { len: .71, r: .19, asp: 1.5, pitch: 0,
      skull: { kind: 'fish', idle: 'pump', lining: [.8, .55, .52], lipDark: 0, paint: 'fish', moves: { lip: [.075, -.02, -.12] }, gillEdge: [-.03, .3],
        hinge: { x: .78, y: -.13, z: .1 }, seam: { x: .985, y: -.055 }, corner: .86, open: 28, gape: 50, lipFront: .015, chin: [.94, -.11],
        mouth: { hw: .13, hwIn: .085, past: .02 }, tip: { x: .995, y: -.03, r: .06 }, eyeX: .62, lip: { a: [.8, .0], b: [.95, -.03] },
        gill: { x: .43, y: -.03, z: .225, len: .36 },
        parts: [
          { a: [-.05, .0, 0], b: [.4, .0, 0], r: [.27, .26], asp: 1.55 },                                         // the back of the head, as deep as the body
          { a: [.35, .02, 0], b: [.8, .02, 0], r: [.25, .1], asp: 1.4 },                                          // forehead and snout
          { on: 'lip', a: [.83, -.008, 0], b: [.94, -.025, 0], r: [.082, .055], asp: 1.05, fine: 1 },             // the upper jaw, which slides forward
          { on: 'jaw', a: [.82, { lip: -.06 }, 0], b: [.925, { lip: -.045 }, 0], r: [.095, .055], asp: .7, fine: 1 },   // lower jaw
          { on: 'skull+jaw', a: [.5, -.3, 0], b: [.83, { lip: -.075 }, 0], r: [.14, .07], asp: 1.1 },             // throat
          { on: 'gill', mir: 1, a: [.4, -.03, .245], b: [.14, -.05, .262], r: [.16, .19], asp: .16, u: 'side', fine: 1 } ],   // the gill cover: a plate hinged at its front edge
        spots: [[.8, .1, .085, .013]],                                                                            // nostrils
        barbels: [[.9, -.03, .08, .035, .008, 1], [.86, -.05, .1, .07, .011, 1]] },                               // x, y, z, length, thickness, rides on the skull?
      eye: { r: .04, fwd: .62, up: .42, side: .92, look: .12, tilt: 4, kind: 'lidless' } },
    tail: { len: .45, segs: 5, pitch: 0, r: [.1, .045], asp: [1.5, 1.7], fin: { type: 'v', span: .42, low: 1, len: .56, notch: .55 } },
    dorsal: [{ type: 'fin', at: .4, len: .64, h: .19, sweep: .6, th: .028 }],
    limbs: [{ kind: 'fin', at: .93, len: .3, chord: .15, sweep: .7, rise: -.55 }, { kind: 'fin', at: .45, len: .22, chord: .12, sweep: .8, rise: -.8, up: -.85 }] },
  skin: { surface: 'scales', pattern: 'none', base: '#8a6a34', belly: '#e6d9a8', pat: '#4a3a1c', counter: .8, sharp: .2, gloss: .6, eye: '#c9a13a', whisker: '#b08a5a' }, motion: { gait: 'swim' }, latin: ['Cyprinus', 'carpio'], tags: 'fish',
};
LEX.fish = P2('fish', { skin: 'koi', skinP: { eye: '#d9b44a', whisker: '#e3a58c' }, latin: ['Cyprinus', 'rubrofuscus'] }); LEX.koi = LEX.fish; LEX.carp = P2('fish'); LEX.goldfish = P2('fish', { mods: { size: .4 }, skinP: { base: '#f08a1c', belly: '#f6c25a', pattern: 'none', eye: '#e9c04a', whisker: '#f0a050' }, latin: ['Carassius', 'auratus'] });
// Bottlenose dolphin, from the killer whale's head: a short beak set off from the melon by a crease, the lower jaw reaching a little
// past the upper; 20 to 26 teeth each side above and 18 to 24 below, cones 12 to 17 mm tall; the mouth 319 mm long on a 2.9 m
// animal (Mammals of Texas). In feeding trials the jaws opened 25.5 degrees on average, give or take 8.5 (Bloodworth & Marshall 2005).
const DOLPHIN_HEAD = (() => { const H = JSON.parse(JSON.stringify(BASES.orca.body.head)), K = H.skull; K.ref = 'dolphin'; K.paint = 'dolphin'; K.patch = [0, 0, 0, 0]; K.belly = [-.33, -.075];
  Object.assign(K, { hinge: { x: .15, y: -.29, z: .3 }, seam: { x: .975, y: -.08 }, corner: .385, gape: 34, tip: { x: .99, y: -.055, r: .06 }, chin: [.97, -.13], eyeX: .33, blow: .34, mouth: { hw: .3, hwIn: .2, past: .03 } });
  K.parts = [
    { a: [-.35, .08, 0], b: [.28, .11, 0], r: [.42, .32], asp: 1 },
    { a: [-.4, -.1, 0], b: [-.1, -.2, 0], r: [.4, .22], asp: 1 },
    { a: [.3, .08, 0], b: [.63, .1, 0], r: [.33, .17], asp: .98 },                                                // the melon, ending in a crease
    { a: [.6, -.0, 0], b: [.93, -.055, 0], r: [.14, .06], asp: .75 },                                             // the beak
    { mir: 1, a: [.05, -.07, .23], b: [.6, -.05, .1], r: [.18, .08] },
    { a: [.42, { lip: .03 }, 0], b: [.88, { lip: .025 }, 0], r: [.16, .06], asp: .22, fine: 1 },
    { mir: 1, a: [.4, { lip: .034 }, .2], b: [.92, { lip: .026 }, .045], r: [.04, .03], fine: 1 },
    { on: 'jaw', mir: 1, a: [.4, { lip: -.034 }, .2], b: [.94, { lip: -.026 }, .045], r: [.04, .03], fine: 1 },
    { on: 'jaw', a: [.42, { lip: -.1 }, 0], b: [.93, { lip: -.045 }, 0], r: [.2, .058], asp: .5 },                // lower jaw: a touch longer than the upper
    { on: 'skull+jaw', a: [-.05, -.28, 0], b: [.3, { lip: -.15 }, 0], r: [.18, .11], asp: .9 } ];
  K.spots = [[.34, .43, 0, .028]];
  K.teeth = { upper: { rows: [{ n: 22, x0: .44, x1: .95, z0: .02, z: .15, arch: .8, len: .03, w: .015, th: .014, shape: 3, taper: .2, lean: .03, sink: -.016 }] },
    lower: { rows: [{ n: 21, x0: .45, x1: .96, z0: .02, z: .145, arch: .8, len: .03, w: .015, th: .014, shape: 3, taper: .2, lean: .02, sink: -.014 }] }, tongue: [.42, .86, .09, .03] };
  H.eye = { r: .012, fwd: .33, up: -.36, side: .92, look: .35, tilt: 0, kind: 'lidded', tall: .55 }; return H; })();
LEX.dolphin = P2('orca', { mods: { size: .45, girth: .85 }, body: { head: DOLPHIN_HEAD, dorsal: [{ type: 'fin', at: .22, len: .22, h: .2, sweep: .75 }] }, skinP: { base: '#47545f', belly: '#d9e0e3', sharp: .75, eyePatch: 0, gloss: .45, bellyAt: .7 }, latin: ['Tursiops', 'truncatus'] });
// A rorqual (the blue whale), from the same head: no teeth but a curtain of baleen plates hanging from the upper jaw, no melon,
// a broad flat upper jaw and a deeper, wider lower one. A minke whale's lower jaw was measured dropping about 40 degrees in a
// lunge, where older drawings showed 90 (Arnold, Birtles, Sobtzick, Matthews & Dunstan 2005).
const RORQUAL_HEAD = (() => { const H = JSON.parse(JSON.stringify(BASES.orca.body.head)), K = H.skull; K.ref = 'rorqual'; K.paint = 'whale'; K.patch = [0, 0, 0, 0]; K.flank = [0, 0, 0, 0]; K.belly = [-.36, -.1];
  Object.assign(K, { hinge: { x: .12, y: -.27, z: .34 }, seam: { x: .975, y: -.1 }, corner: .3, gape: 50, tip: { x: .99, y: -.07, r: .07 }, chin: [.97, -.2], eyeX: .29, blow: .3, lining: [.55, .3, .32], mouth: { hw: .4, hwIn: .3, past: .03 } });
  K.parts = [
    { a: [-.35, .1, 0], b: [.26, .12, 0], r: [.48, .36], asp: .95 },
    { a: [-.4, -.1, 0], b: [-.12, -.2, 0], r: [.46, .24], asp: 1 },
    { a: [.22, .06, 0], b: [.9, -.04, 0], r: [.36, .09], asp: .62 },                                              // the upper jaw: broad, flat, a shallow U from above
    { mir: 1, a: [.05, -.08, .3], b: [.6, -.06, .2], r: [.2, .09] },
    { a: [.36, { lip: .03 }, 0], b: [.86, { lip: .03 }, 0], r: [.26, .1], asp: .2, fine: 1 },
    { mir: 1, a: [.32, { lip: .034 }, .31], b: [.9, { lip: .03 }, .1], r: [.045, .036], fine: 1 },
    { a: [.93, { lip: .03 }, -.09], b: [.93, { lip: .03 }, .09], r: .036, fine: 1 },
    { on: 'jaw', mir: 1, a: [.32, { lip: -.034 }, .325], b: [.92, { lip: -.03 }, .11], r: [.05, .04], fine: 1 },      // the lower jaw bows out wider than the upper
    { on: 'jaw', a: [.95, { lip: -.03 }, -.1], b: [.95, { lip: -.03 }, .1], r: .04, fine: 1 },
    { on: 'jaw', a: [.42, { lip: -.14 }, 0], b: [.88, { lip: -.08 }, 0], r: [.32, .12], asp: .5 },                // and is deep: the throat pouch hangs from it
    { on: 'skull+jaw', a: [-.05, -.3, 0], b: [.27, { lip: -.2 }, 0], r: [.2, .14], asp: .9 },
    { on: 'skull+jaw', mir: 1, a: [.02, -.2, .34], b: [.22, { lip: -.08 }, .32], r: [.09, .055], fine: 1 } ];
  K.spots = [[.3, .42, 0, .03]];
  K.teeth = { upper: { rows: [{ n: 46, x0: .36, x1: .9, z0: .06, z: .27, arch: .8, len: .13, w: .016, th: .004, shape: 4, tint: 2, taper: .5, lean: -.12, sink: -.01 }] }, lower: { rows: [] }, tongue: [.36, .82, .2, .03] };
  H.eye = { r: .008, fwd: .29, up: -.3, side: .92, look: .3, tilt: 0, kind: 'lidded', tall: .55 }; return H; })();
LEX.whale = P2('orca', { mods: { size: 5 }, skinP: { base: '#3c4a57', belly: '#aab4b8', sharp: .75, eyePatch: 0, bellyAt: .72, gloss: .4 }, body: { head: RORQUAL_HEAD, dorsal: [{ type: 'fin', region: 'tail', at: .4, len: .1, h: .07, sweep: .7 }], limbs: [{ kind: 'fin', at: .83, len: .34, chord: .14, sweep: .7, rise: -.5, paddle: .42 }] }, latin: ['Balaenoptera', 'musculus'] });
// The built heads, by name, for any body that asks for one with head.plan.
CH.HEADS = { cat: BASES.tiger.body.head, shark: BASES.shark.body.head, whale: BASES.orca.body.head, dolphin: DOLPHIN_HEAD, rorqual: RORQUAL_HEAD, fish: BASES.fish.body.head };
// What the mouths are measured against. Lengths are % of body length: for a shark the total length with the tail lobe laid back
// (its natural length is 96.9% of that on the measured animal), for a whale the length to the notch of the flukes.
CH.ANATOMY = {
  shark: { name: 'white shark', src: 'De Maddalena et al. 2003 (5.83 m); Tricas & McCosker 1984',
    toMouth: 6.0, mouthLen: 5.15, mouthWide: 8.58, toEye: 5.49, toGill: 20.93, gillHigh: [9.43, 10.29], teeth: [26, 24], toothHigh: .79, toDorsal: 37.74, snoutLift: [30, 40], biteTime: [.75, 1.71], openTime: .14 },
  whale: { name: 'killer whale', src: 'Visser & Fertl 2000 (4.95 m male); Heyning & Dahlheim 1988',
    toCorner: 12.5, toEye: 12.7, toBlowhole: 11.1, toFlipper: 21.2, toDorsal: 53.9, teethPerHalf: [10, 14] },
  dolphin: { name: 'bottlenose dolphin', src: 'Mammals of Texas (2.9 m male); Bloodworth & Marshall 2005', toCorner: 11.0, teethUpperHalf: [20, 26], teethLowerHalf: [18, 24], toothHigh: [.41, .59], gape: [17, 34] },
  rorqual: { name: 'rorqual', src: 'Arnold et al. 2005 (minke whale lunges)', gape: [35, 45] },
  fish: { name: 'carp', src: 'Mosad (mirror carp); FishBase (wild carp); Farag et al. 2014',
    headInSL: [29.9, 38.2], tlOverSl: [1.2, 1.32], depthInSL: [20.8, 31.3], teeth: [0, 0], barbels: 4 } };
// The mouth of a built animal, measured the way the real one was: where it sits, how big it is, how many teeth and how tall, and
// from the bite itself how far the snout lifts and how long it takes. Each row is compared with the figure in ANATOMY.
CH.mouthCheck = function (rig, M) {
  const F = rig.faces && rig.faces[0], A = F && CH.ANATOMY[F.ref]; if (!A) return null;
  const hi = rig.headInfo[0], X = F.X, tip = hi.tip, fin = (rig.body.tail && rig.body.tail.fin) || {}, along = p => (tip[0] - p[0]) * X[0] + (tip[1] - p[1]) * X[1] + (tip[2] - p[2]) * X[2];
  const BL = F.ref === 'shark' ? (rig.length + (fin.len || 0)) / .9691 : rig.length + (fin.len || 0) * (fin.notch ?? .45), pc = v => v / BL * 100, rows = []; let bad = 0;
  const row = (what, got, want, tol, unit) => { const rng = Array.isArray(want), ok = rng ? got >= want[0] * (1 - tol) && got <= want[1] * (1 + tol) : Math.abs(got - want) <= Math.abs(want) * tol; rows.push({ what, got: (unit === '' ? (Number.isInteger(got) ? String(got) : (+got).toFixed(2)) : (+got).toFixed(got < 3 ? 2 : 1)) + (unit ?? '%'), want: (rng ? want.join(' to ') : want) + (unit ?? '%'), ok }); if (!ok) bad++; };
  const hb = rig.bones[F.hb], at = x => [F.O[0] + X[0] * x * F.L, F.O[1] + X[1] * x * F.L, F.O[2] + X[2] * x * F.L], eye = rig.eyes.find(e => e.bone === F.hb), up1 = rig.teeth.filter(t => !t.lower && !t.row), lo1 = rig.teeth.filter(t => t.lower && !t.row);
  if (A.headInSL) { const SL = rig.length, Tq = rig.body.torso, dep = Math.max(...[0, .25, .5, .75, 1].map(u => { const pr = (v, u) => Array.isArray(v) ? (u < .5 ? v[0] + (v[1] - v[0]) * u * 2 : v[1] + (v[2 % v.length] - v[1]) * (u - .5) * 2) : v; return 2 * pr(Tq.r, u) * pr(Tq.asp ?? 1, u); }));
    row('head, as a share of the length without the tail fin', F.L / SL * 100, A.headInSL, 0); row('length with the tail fin, over the length without', (SL + (fin.len || 0)) / SL, A.tlOverSl, 0, ''); row('depth of the body, as a share of that length', dep / SL * 100, A.depthInSL, 0); row('barbels', (F.hairs || []).length, A.barbels, 0, ''); }
  if (A.toMouth != null) row('snout tip to the mouth', pc(along(at(F.seamX))), A.toMouth, .12);
  if (A.toCorner != null) row('tip of the jaw to the corner of the mouth', pc(along(at(F.cornerX))), A.toCorner, .12);
  if (A.mouthLen != null) row('mouth, front to corner', pc((F.seamX - F.cornerX) * F.L), A.mouthLen, .12);
  if (A.mouthWide != null) row('mouth, corner to corner', pc(2 * F.arch[2]), A.mouthWide, .12);
  if (A.toEye != null && eye) row(F.ref === 'shark' ? 'snout tip to the front of the eye' : 'tip of the jaw to the eye', pc(along(eye.c) - (F.ref === 'shark' ? eye.r : 0)), A.toEye, .12);
  if (A.toBlowhole != null && F.blow != null) row('tip of the jaw to the blowhole', pc(along(at(F.blow))), A.toBlowhole, .12);
  if (A.toGill != null && F.gillsAt) { row('snout tip to the first gill slit', pc(along(at(F.gillsAt[0]))), A.toGill, .1); row('height of the gill slits', pc(2 * F.gillsAt[2] * F.L), A.gillHigh, .1); }
  const fl = rig.limbs.find(l => l.kind === 'fin'), dz = (rig.body.dorsal || [])[0], T = rig.body.torso;
  if (A.toFlipper != null && fl) row('tip of the jaw to the flipper', pc(along(rig.bones[fl.bones[0]].head) - (fl.spec.chord || 0) / 2), A.toFlipper, .12);
  if (A.toDorsal != null && dz) row('snout tip to the front of the dorsal fin', pc(F.L + T.len * (1 - dz.at) - dz.len / 2), A.toDorsal, .12);
  if (A.teeth) { row('teeth in the front row, upper jaw', up1.length, A.teeth[0], 0, ''); row('teeth in the front row, lower jaw', lo1.length, A.teeth[1], 0, ''); }
  if (A.teethUpperHalf) { row('teeth in each half of the upper jaw', up1.length / 2, A.teethUpperHalf, 0, ''); row('teeth in each half of the lower jaw', lo1.length / 2, A.teethLowerHalf, 0, ''); }
  if (A.teethPerHalf) { row('teeth in each half of the upper jaw', up1.length / 2, A.teethPerHalf, 0, ''); row('teeth in each half of the lower jaw', lo1.length / 2, A.teethPerHalf, 0, ''); }
  if (A.toothHigh != null && up1.length) row('height of the biggest upper tooth', pc(Math.max(...up1.map(t => t.len))), A.toothHigh, Array.isArray(A.toothHigh) ? .05 : .15);
  if (M && M.gestLen && M.gestLen.bite && (A.snoutLift || A.biteTime || A.gape)) { const keepA = M.act, keepL = M.mo.alive, keepJ = M.jawSet; M.mo.alive = 0; M.jawSet = null; M.act = null; M.pose(0, -1);
    const pit = () => Math.asin(Math.max(-1, Math.min(1, m3v(rig.D[F.hb], F.X)[1]))) * 57.2958, gp = () => { const a = m3v(rig.D[F.hb], F.nA), b = m3v(rig.D[F.jb], F.nB); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 57.2958; }, p0 = pit(), S = [];
    M.act = { kind: 'bite', t0: 0 }; for (let t = 0; t <= M.gestLen.bite; t += 1 / 240) { M.pose(0, t); S.push({ t, p: pit() - p0, g: gp() }); } M.act = keepA; M.mo.alive = keepL; M.jawSet = keepJ; M.pose(0, 0);
    const mp = S.reduce((a, s) => s.p > a.p ? s : a), mg = S.reduce((a, s) => s.g > a.g ? s : a), t10 = S.find(s => s.g > .1 * mg.g), t90 = S.find(s => s.g > .9 * mg.g), tOn = S.find(s => s.p > .08 * mp.p || s.g > .08 * mg.g), shutAt = S.find(s => s.t > mg.t && s.g < .08 * mg.g), tOff = S.find(s => shutAt && s.t > shutAt.t && s.p < .08 * mp.p);
    if (A.snoutLift) row('snout lift in the bite', mp.p, A.snoutLift, .05, ' deg'); if (A.gape) row('widest the jaws open in the bite', mg.g, A.gape, .05, ' deg');
    if (A.openTime != null && t10 && t90) row('time for the lower jaw to drop', t90.t - t10.t, A.openTime, .4, ' s'); if (A.gapeTime != null && t10 && t90) row('time for the jaws to open', t90.t - t10.t, A.gapeTime, .4, ' s');
    if (A.biteTime && tOn && tOff) row('the whole bite, snout up to snout down', tOff.t - tOn.t, A.biteTime, .05, ' s'); }
  return { name: A.name, src: A.src, rows, bad };
};
// Hawks and eagles carry the eye deep under a bony brow, the supraorbital ridge, which gives them their fierce look; owls have none.
Object.assign(BASES.eagle.body.head.eye, { look: 1.4, set: .55, tall: .85 });
BASES.ant.skin.eye = '#1c0f08'; BASES.crab.skin.eye = '#141010'; BASES.shark.skin.eye = '#0b1018'; BASES.orca.skin.eye = BASES.orca.skin.eye || '#1a1410';   // insect and crab eyes are dark, not amber                                     // a mammal: it has lids, though it lives among fish
const DESIGNS = CH.DESIGNS = {
  chameleon: {
    name: 'chameleon', latin: ['Chamaeleo', 'calyptratus'], like: 'lizard',
    notes: 'Tall narrow body, casqued head, coiled grasping tail and slow rocking walk; each eye sits in a scaly turret with a pinhole and swivels on its own.',
    body: {
      scale: .12,
      torso: { len: 1, segs: 4, r: [.15, .23, .19], asp: [1.45, 1.6, 1.4], pitch: 3, breath: .35 },
      neck: { len: .1, segs: 1, pitch: 8, r: [.15, .14], asp: 1.3 },
      head: { len: .4, r: .15, asp: 1.2, pitch: -6, jaw: true, snout: { len: .2, r0: .13, r1: .07, drop: .1, asp: .9, mouth: 1.1 }, crest: { from: 0, to: .7, h: .2 },
        eye: { kind: 'turret', r: .07, fwd: .5, up: .2, side: .95, look: .12 } },
      tail: { len: 1.25, segs: 12, r: [.1, .018], asp: 1.15, pitch: 14, curl: -150 },
      dorsal: [{ type: 'spines', region: 'torso', from: .04, to: .96, n: 14, h: .03 }],
      limbs: [
        { kind: 'leg', at: .86, segs: [.3, .3, .1, .08], r: [.05, .04, .034, .034, .03], stance: 'sprawl', sprawl: .5, yaw: 68, foot: 'pad', hipW: .7, drop: .35, ext: .82 },
        { kind: 'leg', at: .12, segs: [.3, .3, .1, .08], r: [.05, .04, .034, .034, .03], stance: 'sprawl', sprawl: .5, yaw: 112, foot: 'pad', hipW: .7, drop: .35, ext: .82 },
      ],
    },
    skin: { surface: 'scales', pattern: 'bands', base: '#5fae3a', belly: '#b9d65c', pat: '#2c7a55', eye: '#d0a030', keratin: '#6d8f3c', gloss: .25 },
    motion: { gait: 'crawl', pace: 0, cadence: .45, sway: 2.2 },
  },
  mantis: {
    name: 'praying mantis', latin: ['Mantis', 'religiosa'], like: 'ant',
    notes: 'Long raised prothorax carrying a triangular head and two folded raptorial forelegs; walks on the four rear legs; long abdomen under folded wings.',
    body: {
      scale: .011,
      torso: { len: 1, segs: 2, r: [.17, .2, .17], asp: .85, pitch: 6, breath: 0 },
      upper: { len: 1.9, segs: 2, pitch: 36, r: [.15, .11, .1, .13], asp: .78 },
      neck: { len: .12, segs: 1, pitch: 25, r: [.07, .07] },
      head: { len: .3, r: .23, asp: .7, pitch: -58, taper: .8, jaw: false, eye: { r: .11, fwd: .5, up: .3, side: .95, look: .6, compound: true } },
      tail: { len: 3.1, segs: 4, pitch: -4, r: [.18, .3, .25, .07], asp: .72 },
      dorsal: [{ type: 'shell', region: 'tail', from: 0, to: .9, w: 1.12, h: .3, asp: .42, n: 4 }],   // the folded wing cases lying over the abdomen
      limbs: [
        { kind: 'arm', region: 'upper', at: .86, segs: [.85, 1.05, .9], r: [.06, .1, .055, .02], dirs: [[.72, -.68, .18], [.5, .85, .12], [.45, -.9, .02]], up: -.3, hipW: .9, act: 'strike', every: 5, tuck: .85, spines: 5 },
        { kind: 'leg', at: .8, segs: [1.05, 1.15, .55, .15], r: [.05, .035, .028, .022, .018], stance: 'arthro', yaw: 72, sprawl: 1.05, a: 45, foot: 'tip', hipW: .85, drop: .2 },
        { kind: 'leg', at: .15, segs: [1.25, 1.4, .6, .15], r: [.05, .035, .028, .022, .018], stance: 'arthro', yaw: 128, sprawl: 1.05, a: 45, foot: 'tip', hipW: .85, drop: .2 },
        { kind: 'tentacle', region: 'head', at: .8, off: [.3, .7, .3], yaw: 22, pitch: 55, n: 5, len: 1.2, r0: .02, r1: .01, curl: -25, anim: 'antenna' },
      ],
    },
    skin: { surface: 'chitin', pattern: 'none', base: '#6c9c38', belly: '#a3c468', pat: '#496f28', eye: '#cfdc8c', keratin: '#55772a', gloss: .45 },
    motion: { gait: 'crawl', pace: 0, cadence: .5, sway: 1.6 },
  },
  frog: {
    name: 'frog', latin: ['Rana', 'temporaria'], like: 'lizard',
    notes: 'Squat body sitting nose-up, no neck or tail, wide flat head with eyes on top; short forelegs, very long folded hind legs; moves in bounds.',
    body: {
      scale: .04,
      torso: { len: 1, segs: 3, r: [.3, .42, .36], asp: [.75, .8, .78], pitch: 20, breath: .5 },
      neck: { len: .08, segs: 1, pitch: 8, r: [.3, .3] },
      head: { len: .4, r: .34, asp: .62, pitch: -16, jaw: true, snout: { len: .2, r0: .28, r1: .18, drop: .12, asp: .5, mouth: 1.2, nostril: true }, eye: { kind: 'lidded', pupil: 'bar', set: -.55, r: .1, fwd: .4, up: .55, side: .78, look: .25 } },
      limbs: [
        { kind: 'leg', at: .9, segs: [.36, .36, .16, .12], r: [.09, .065, .05, .045, .04], stance: 'sprawl', yaw: 50, foot: 'pad', hipW: .8, drop: .35, ext: .85 },
        { kind: 'leg', at: .08, segs: [.52, .55, .3, .24], r: [.17, .1, .06, .05, .04], stance: 'sprawl', yaw: 100, foot: 'pad', hipW: .85, drop: .3, ext: .32 },
      ],
    },
    skin: { surface: 'slick', pattern: 'blotch', base: '#5f9a3c', belly: '#e4e2ae', pat: '#2f5a22', eye: '#d8a020', gloss: .85, counter: .8 },
    motion: { gait: 'bound', bounce: 1.4 },
  },
  turtle: {
    name: 'turtle', latin: ['Testudo', 'graeca'], like: 'lizard',
    notes: 'Low body under a domed keratin shell; short sprawled legs, small beaked head on a retractable neck, stub tail; slow walk.',
    body: {
      scale: .28,
      torso: { len: 1, segs: 2, r: [.3, .4, .34], asp: .55, breath: .1 },
      dorsal: [{ type: 'shell', from: .02, to: .98, w: 1.2, h: .12, asp: .78, n: 4 }],
      neck: { len: .3, segs: 2, pitch: 14, r: [.1, .085] },
      head: { len: .2, r: .105, asp: .9, pitch: -8, jaw: true, snout: { len: .09, r0: .085, r1: .055, drop: .2, asp: .8, beak: true }, eye: { r: .024, fwd: .6, up: .3, side: .8 } },
      tail: { len: .25, segs: 2, pitch: -18, r: [.06, .02] },
      limbs: [
        { kind: 'leg', at: .84, segs: [.22, .2, .1, .08], r: [.095, .085, .075, .07, .06], stance: 'sprawl', yaw: 58, foot: 'pad', claws: .03, hipW: .85, drop: .5 },
        { kind: 'leg', at: .14, segs: [.22, .2, .1, .08], r: [.095, .085, .075, .07, .06], stance: 'sprawl', yaw: 122, foot: 'pad', claws: .03, hipW: .85, drop: .5 },
      ],
    },
    skin: { surface: 'scales', pattern: 'patches', base: '#77733f', belly: '#c9b676', pat: '#3f3d24', keratin: '#5a4f2a', eye: '#20180c', gloss: .3 },
    motion: { gait: 'crawl', pace: .12 },
  },
};
for (const k in DESIGNS) { LEX[k] = { design: k }; CH.presets.push(k); }
// Register a new design under a name: it becomes a bestiary entry and a word the prompt reader knows.
// Built-in names are never replaced: a designed "emperor scorpion" is filed beside the built-in scorpion, not over it.
CH.locked = new Set(Object.keys(LEX));
CH.learn = function (name, design) {
  const w = String(name).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean); if (!w.length) return null;
  CH.vetDesign(design); let key = w[w.length - 1]; if (CH.locked.has(key)) key = w.join(''); if (CH.locked.has(key)) key += '2';
  DESIGNS[key] = design; LEX[key] = { design: key }; if (!CH.presets.includes(key)) CH.presets.push(key);
  return key;
};

// ───────────────────────── asking a language model for a design ─────────────────────────
const GRAMMAR = `HOW A CREATURE IS DESCRIBED
Lengths are in units of the torso's length (torso.len is normally 1). body.scale is metres per unit, so it sets real size. Axes: x forward, y up, z out to the side. Angles are degrees. Everything is listed once and mirrored left/right.
The spine runs tail <- torso -> upper (optional) -> neck -> head. Leave a part out if the animal has none (no tail, no neck).
"r" is always a radius profile along the part, half-widths from its start to its end (2 to 6 numbers). "asp" is height/width (1 round, below 1 flattened, above 1 deep and narrow).

body.torso {len, segs (bones, 2-20), r (rear -> front), asp, pitch (0 horizontal, 40 kangaroo, 85 upright like a human), breath 0-1}
body.upper {len, segs, pitch, r (base -> top), asp}: a second trunk section rising from the front of the torso: a centaur's human torso, a mantis' long raised prothorax. Limbs with region "upper" grow from it.
body.neck {len, segs, pitch (angle above horizontal the neck points), pitch0 (same at its base), curve, r, asp}
body.head {len, r, asp, pitch (negative = nose down), taper, jaw (false = no lower jaw),
  plan: cat | shark | whale | dolphin | rorqual | fish. A ready-built head with a jaw that opens, teeth, and a bite and threat display to match: cat (big cats: fangs, lips, whiskers, roar), shark (underslung jaws, rows of triangular teeth, gill slits), whale (killer whale: cone teeth, melon, blowhole), dolphin (beak, many small teeth), rorqual (baleen), fish (carp: small protrusible mouth, gill covers, barbels). When plan is given, len is the whole head and snout, jaw and eye are taken from the plan. Use it for any animal that should bite: it is far better than a snout.
  eye {kind, pupil, set, r, fwd (0 back -> 1 front of the head; beyond 1 it lies out along the snout, as a shark's does), up, side (0 centre -> 1 on the cheek), look, tilt, tall, slant, rim, rows},
    kind: lidded (mammals, birds, frogs, most reptiles: an eyeball behind lids that blink) | lidless (fish, snakes, geckos, octopus: a round unblinking eye flush with the head) | compound (insects, crabs, shrimps: a faceted dome) | simple (spiders, scorpions, centipedes: small glossy beads, several pairs) | turret (chameleons: a scaly cone with a pinhole, each eye swivelling on its own)
    pupil: round (most animals) | slit (vertical: small cats, foxes, crocodiles, vipers, geckos) | bar (horizontal: horses, goats, sheep, deer, toads, octopus)
    look: how far forward the eyes face = the tangent of the orbit convergence angle (0 degrees: facing sideways, 90: straight ahead). Measured on skulls: rabbit 20 degrees (look 0.36), ferret 35 (0.7), wolf 46 (1.04), lion 53 (1.33), tiger 55 (1.43), domestic cat 66 (2.3), human 79 (5). Hunters face forward and carry the eyes on the front of the face (smaller side); grazers, most fish, lizards and small birds face sideways (look 0.3 to 0.5, side near 1).
    tilt: degrees the eyes face upward as well. 7 when left out; 25 to 32 in dogs, cats and bears, whose sockets lie back along a sloping forehead; 40 or more for crocodiles and hippos, whose eyes look up out of the top of the head.
    The opening between the lids always lies in the skin, so the head has to face the way the eye does: put a forward-facing eye where the face turns forward (at the root of the muzzle, either side of the nose), not out on the flat of the cheek. The builder turns the skull a little to help and reports the facing it reached.
    tall: height of the opening as a fraction of its length. 0.5 when left out; 0.45 the narrow eye of a wolf or fox; 0.6 cats and horses; 0.85 the round eye of a bird, lizard or frog.
    slant: degrees the outer corner sits above the inner one. 0 for most; 8 big cats; 12 to 16 wolves and foxes.
    rim: 0 to 1, how far the eye stands out from the side of the head on a bony ring. 0 for most; 0.7 to 1 for horses, deer, antelopes, rabbits, whose eyes are the widest point of the head.
    set: how deep a lidded eye sits. -0.6 bulging above the head (frogs), 0.1 nearly flush and prominent (horses, rabbits, deer), 0.3 set in a socket (cats, dogs, people), 0.55 deep under a brow ridge (eagles, hawks; owls have no ridge: 0.2). Left out, it follows look.
    r is the visible eye, half the length of the opening between the lids; the eyeball behind it is only a little larger. Normally 0.1 to 0.3 of head.r, larger in night animals, owls and frogs.
    rows: for more than one pair give [fwd, up, side, r] per pair instead of r/fwd/up/side (side 0 = one eye on the midline). A spider has four pairs.
  snout {len, r0 (base), r1 (tip), drop, asp, beak (true = keratin beak), hook, nostril}, ear {type point|round|flap, len, w, out}, horn {n 1|2|4, len, r, at, out, back, curl}, tusk {len, r, curl, down, fwd}, crest {from, to, h}}
body.tail {len, segs, r (base -> tip), asp, pitch (negative droops, positive raised), curl (bend along its length, positive curls up: pitch 40 + curl 180 arches forward over the back like a scorpion), fin {type "v" fish | "h" whale, len, span, notch}, club (radius), sting (length), fur}
  For insects, spiders and crustaceans the abdomen is the tail and the thorax (where the legs attach) is the torso.
body.dorsal: list of {type "spines", from, to, n, h, flat (true = plates), pair} | {type "sail", from, to, n, h} | {type "fin", at, len, h, sweep} | {type "shell", from, to, w (width, x body width), h, asp} | {type "hump", at, len, r}, each with region torso|tail|neck
body.heads (2-5 for many-headed creatures), body.habitat "water" (lives swimming), body.gait "fly" for fliers, "hop" for bipedal hoppers, "sidle" for crabs, "jet" for octopus and squid

body.limbs: a list. Each limb has kind, region (torso by default, or upper | tail | head) and "at", its position along that part: 0 = rear end (hips), 1 = front end (shoulders).
 leg: a limb the animal WALKS on. {kind "leg", at, segs [thigh, shank, foot, toe], r [5 radii hip -> toe], stance, foot hoof|paw|pad|talon|tip, yaw, ext, hipW (0-1 how far out on the body), drop (0-1 how low on the flank), claws}
   stance: ungu (hoofed, on tiptoe) | digi (dog, cat, bird: on the toes) | planti (flat-footed: bear, human) | column (elephant) | sprawl (lizard, frog, turtle: thighs out sideways) | arthro (insect, spider, crab: arched out to the side)
   yaw, for sprawl and arthro only: where the leg points, 0 forward, 90 straight out, 180 backward. ext: how straight the leg is when standing, 0.3 folded tight like a sitting frog, 0.9 nearly straight.
   The legs decide how high the body is carried: a leg too short to reach the ground is lengthened, so keep front and rear leg lengths consistent with torso.pitch.
 arm: a limb the animal does NOT walk on: grasping, striking or just carried. {kind "arm", at, segs [3 lengths], r [4 radii], up (shoulder height, -0.5 low to 0.5 high), hipW, dirs, act, tuck, every, claw (pincer length), spines (0-8 teeth along the inner edge), bend, swing}
   dirs: three [x, y, z] directions, one per segment, giving the pose it is modelled in; without it the arm hangs down. Never fold a joint tighter than about 60 degrees in dirs: model it half open and use tuck (0-1) to carry it folded.
   act: swing (swings with the stride, like human arms) | hold (carried still) | strike (carried folded, lashes straight out and snaps back every "every" seconds: mantis, mantis shrimp) | reach (slowly reaches and pinches, sides alternating: crab, scorpion, lobster)
 wing: {kind "wing", at, type feather|membrane, segs [upper arm, forearm, hand], chord, r [4]}
 tentacle: any flexible chain: octopus arms, trunks, antennae, whiskers, barbels. {kind "tentacle", region, at, off [forward, up, out] (attachment, in body radii), yaw, pitch, n (2-10 segments), len, r0, r1, curl, anim sway|stiff|antenna|trunk|arm, side "mid" for a single one on the midline}
 fin: {kind "fin", at, len, chord, sweep, rise}

skin {surface fur|hide|scales|feathers|chitin|slick|stone, pattern none|stripes|spots|rosettes|patches|bands|speckle|marble|dapple|blotch|diamonds, base, belly, pat (pattern colour), eye, keratin (claws, horns, shells, beaks): "#rrggbb", gloss 0-1, furLen 0-1, counter 0-1 (how far the belly colour comes up the flanks), scale (pattern size, 1 normal), glow 0-1 with glowC}
motion {gait, pace 0 (slow) - 1 (fast), cadence (step rate: 1 normal, 0.5 slow deliberate steps), sway, bounce, twist (1 = normal)}
  gait must suit the walking legs: one pair -> walk | run | hop; two pairs -> walk | amble | pace | trot | gallop | bound | pronk | crawl (crawl = the sprawling walk of lizards, turtles and slow insects; bound = frogs, rabbits); three or more pairs -> tripod | wave | sidle; no legs -> swim | slither; wings -> fly; or "auto".`;
const exampleOf = k => { const b = BASES[k]; return JSON.stringify(DESIGNS[k] ? CH.vetDesign(DESIGNS[k]) : Object.assign(CH.vetDesign({ name: k, latin: b.latin, body: b.body, skin: b.skin, motion: b.motion }), { like: k, notes: undefined })); };
CH.designPrompt = function (text, prev, problems) {
  const names = Object.keys(BASES).join(', ');
  let p = `You are a comparative anatomist designing a creature for a procedural 3D engine. The engine builds a rigged, skinned, animated animal from one JSON object. Design the creature described at the end FROM SCRATCH so that it is recognisable: the right body regions, the right number of limbs with the right jobs, its real posture and proportions, its covering and colours, and the way it really moves. For an imaginary creature, design a plausible animal. Do not approximate with a different animal.

Think first, silently: what are its body regions? How many limbs, and which does it walk on, which does it grasp, strike or fly with? How is the body carried? What makes its silhouette unmistakable? How does it move?

Reply with ONE JSON object and nothing else:
{"name": common name, "latin": ["Genus", "species"], "like": the nearest of [${names}], "notes": one or two sentences on the anatomy and movement you modelled, "body": {...}, "skin": {...}, "motion": {...}}

${GRAMMAR}

EXAMPLES (complete, valid designs)
${['mantis', 'raptor', 'horse', 'eagle', 'turtle', 'shark', 'chameleon'].map(exampleOf).join('\n')}

DESCRIPTION: ${JSON.stringify(String(text).slice(0, 600))}`;
  if (prev) p += `\n\nYOUR PREVIOUS DESIGN:\n${JSON.stringify(prev)}\n\nTHE ENGINE BUILT IT AND REPORTED:\n- ${problems.join('\n- ')}\n\nReturn the complete corrected JSON object.`;
  return p;
};
// pull the JSON object out of a reply
CH.readDesign = function (txt) {
  txt = String(txt || ''); const a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('The reply contained no JSON object.');
  let o; try { o = JSON.parse(txt.slice(a, b + 1)); } catch (e) { throw new Error('The reply was not valid JSON (' + e.message.slice(0, 80) + ').'); }
  if (o && o.design && !o.body) o = o.design; CH.vetDesign(o); return o;
};
// build a design as far as its skeleton and gait, and say in words what the engine made of it
CH.checkDesign = function (d) {
  const out = { ok: false, problems: [], facts: [] };
  try {
    const v = CH.vetDesign(d), rig = CH.buildRig(clone(v.body)), sc = rig.scale, legs = rig.limbs.filter(l => l.kind === 'leg'), gaits = CH.gaitsFor(rig);
    const want = (d.body.limbs || []).filter(l => l && l.kind === 'leg'), lost = (Array.isArray(d.body.limbs) ? d.body.limbs.length : 0) - v.body.limbs.length;
    if (lost > 0) out.problems.push(lost + ' limb(s) were dropped because they were incomplete (a leg needs segs[4] and r[5]; an arm or wing needs segs[3] and r[4]; a tentacle needs len and r0; a limb on region "upper", "tail" or "head" needs that part to exist).');
    for (const l of legs) { if (l.side < 0) continue; const o = want.find(q => Math.abs((q.at || 0) - l.spec.at) < 1e-6); if (!o || !o.segs) continue; const k = (l.spec.segs[0] + l.spec.segs[1]) / (+o.segs[0] + +o.segs[1]); if (k > 1.3) out.problems.push(`The legs at ${o.at} were too short to reach the ground and had to be lengthened ${k.toFixed(1)}x. The body is carried higher there than those legs allow: lengthen them, shorten the other legs, lower their ext, or change torso.pitch.`); }
    const M = CH.makeMotion(rig, Object.assign({}, v.motion)), g = v.motion.gait;
    if (g && g !== 'auto' && !gaits.includes(g)) out.problems.push(`Gait "${g}" is not possible for this body (${rig.stations.length} pair(s) of walking legs). Possible: ${gaits.filter(x => x !== 'idle' && x !== 'contort').join(', ')}.`);
    let x0 = 1e9, x1 = -1e9, y1 = -1e9; for (const b of rig.bones) for (const q of [b.head, b.tail]) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    const L = (x1 - x0) * sc, H = y1 * sc, f = x => x >= 1 ? x.toFixed(1) + ' m' : x >= .01 ? (x * 100).toFixed(0) + ' cm' : (x * 1000).toFixed(1) + ' mm';
    out.facts.push(`${f(L)} long, ${f(H)} tall`, `${legs.length} walking legs, ${rig.limbs.filter(l => l.kind === 'arm').length} arms, ${rig.limbs.filter(l => l.kind === 'wing').length} wings`, `${M.name}${M.v ? ' at ' + (M.v * sc >= .1 ? (M.v * sc).toFixed(2) + ' m/s' : (M.v * sc * 100).toFixed(1) + ' cm/s') : ''}`);
    { // the eyes, checked like any other anatomy: present, visible, a sensible size, not on top of each other, the right kind for the animal
      const E = rig.eyes.filter(e => e.up), hd = v.body.head && !v.body.head.none ? v.body.head : null, PUP = ['round', 'vertical slit', 'faceted', 'horizontal bar'];
      if (hd && !E.length) out.problems.push('The head has no eyes. Give head.eye (kind, r, fwd, up, side, look), or body.eyes for eyes carried on the body.');
      if (E.length) { const e0 = E[0], rel = e0.r / (hd ? hd.r : v.body.torso.r[0]), kinds = [...new Set(E.map(e => e.kind))], iris = e0.kind === 'lidded' || e0.kind === 'lidless' || e0.kind === 'turret';
        // which way the first eye ended up facing, in the head's own frame, against what was asked for
        const ax = e0.fwdAx, face = d => { if (!ax) return 90 - Math.acos(clamp(d[0], -1, 1)) * 57.3; const f = dot(d, ax), u = dot(d, e0.up); return Math.atan2(f, Math.sqrt(Math.max(1e-9, 1 - f * f - u * u))) * 57.3; }, got = Math.round(face(e0.dir)), asked = Math.round(face(e0.want || e0.dir));
        out.facts.push(`${E.length} ${kinds.join(' and ')} eye${E.length > 1 ? 's' : ''}${iris ? ', ' + PUP[e0.slit] + ' pupil' : ''}, ${(rel * 100).toFixed(0)}% of the head's half-width, facing ${got} degrees forward of sideways (measured: rabbit 20, wolf 46, tiger 55, human 79)${e0.kind === 'lidded' ? ', ' + (e0.set < -.05 ? 'bulging' : e0.set < .2 ? 'nearly flush' : e0.set < .45 ? 'set in a socket' : 'deep under a brow') : ''}`);
        if (hd && /^lid/.test(e0.kind) && asked >= 35 && asked - got > 20) out.problems.push(`The eyes are asked to face ${asked} degrees forward, but the head faces only ${got} degrees forward where they sit, and an eye cannot look out through the side of the skull. Move them to where the face turns forward: at the root of the muzzle (fwd about 0.75), nearer the midline (side 0.45 to 0.55), or give the head a narrower snout (snout.r0) so there is a front to the face; or lower look.`);
        if (hd && rel > .6) out.problems.push(`The eyes are ${(rel * 100).toFixed(0)}% of the head's half-width, which is too large. Most animals are at 10 to 30%; frogs, owls and tarsiers reach about 45%. Lower eye.r.`);
        if (hd && rel < .05) out.problems.push(`The eyes are ${(rel * 100).toFixed(0)}% of the head's half-width, too small to be seen. Most animals are at 10 to 30%. Raise eye.r.`);
        let hit = false, deep = 0; for (let i = 0; i < E.length; i++) { deep = Math.max(deep, vlen(sub(E[i].c, E[i].spec)) / E[i].r); for (let j = i + 1; j < E.length; j++) if (vlen(sub(E[i].c, E[j].c)) < (E[i].r + E[j].r) * .95) hit = true; }
        if (hit) out.problems.push('Two eyes overlap. Move them apart (side, or the entries in rows) or make them smaller.');
        if (deep > 4) out.problems.push(`An eye was placed deep inside the head and had to be moved ${deep.toFixed(0)} eye-radii to reach the skin, so it may not be where you meant. Put it on the surface: side near 1 for eyes on the flanks of the head, or a larger look with a smaller side for eyes on the front of the face.`);
        if (e0.given && legs.some(l => l.spec.stance === 'arthro') && iris) out.problems.push(`Eye kind "${e0.kind}" does not belong on an arthropod: they have no eyeballs or lids. Use kind "compound" (insects, crabs) or "simple" (spiders, scorpions, centipedes).`);
        if (e0.kind === 'simple' && E.length <= 2 && legs.length === 8) out.problems.push('An eight-legged arachnid carries several pairs of simple eyes. List them with eye.rows (a spider has four pairs, a scorpion one pair on top and a few small ones at the sides).');
      } }
    out.ok = true; out.rig = rig; out.design = v;
  } catch (e) { out.problems.unshift('It could not be built: ' + (e && e.message || e)); }
  return out;
};
