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
BASES.tiger.body.neck.r = [.142, .104];
// A tiger is muscle under a short coat: deep chest, tucked waist, heavy forelimbs and haunches. The earlier body was a barrel in long fur.
Object.assign(BASES.tiger.body.torso, { r: [.136, .138, .152, .17, .158], asp: [1.1, 1.05, 1.14, 1.3, 1.24] });   // haunch, flank, ribs, chest, shoulders
Object.assign(BASES.tiger.body.limbs[0], { r: [.13, .074, .049, .052, .045], aspT: .7, muscle: 1.05, mass: 1.02, calf: 1.12 }); Object.assign(BASES.tiger.body.limbs[1], { r: [.118, .075, .052, .055, .046], aspT: .74, muscle: 1.0, mass: 1.08, calf: 1.14 });
Object.assign(BASES.tiger.skin, { furLen: .06, gloss: .52 });
BASES.tiger.body.head = { len: .32, r: .105, asp: 1, pitch: -8, fur: .3,
  skull: { cran: { x0: .2, x1: .46, y: .068, r: .25, asp: .87 }, cheek: { xb: .3, xf: .65, y: -.03, zb: .285, zf: .225, r: .094 },
    bridge: { x0: .46, y0: .15, x1: .9, y1: .045, r0: .115, r1: .078 }, brow: { x: .58, y: .172, z: .16, r: .05 },
    muzzle: { x0: .62, x1: .88, y: -.05, r0: .135, r1: .12, asp: .82, lip: { x0: .66, x1: .87, z: .12, r: .046 } }, pad: { x: .865, y: -.085, z: .08, r: .081 }, nose: { x: .955, y: .0, r: .062 },
    hinge: { x: .235, y: -.14, z: .21 }, seam: { x: .905, y: -.18 }, corner: .66, eyeX: .64,
    jaw: { x0: .31, y0: -.215, x1: .8, y1: -.236, r0: .13, r1: .112, asp: .6, chin: { x: .815, y: -.248, r: .08 }, ramus: .085, lip: { x0: .66, x1: .85, z: .108, r: .042 } }, open: 26, gape: 62,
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
// A white shark has a short, blunt, conical snout, the mouth slung under the head, and a round eye that looks solid black (the iris is
// a very dark blue), without lids, set level with the skin above the front of the mouth.
Object.assign(BASES.shark.body.head, { len: .34, r: .15, taper: .85 });
Object.assign(BASES.shark.body.head.snout, { len: .25, r0: .135, r1: .055, mouth: .7, gape: .74 });
Object.assign(BASES.shark.body.head.eye, { r: .013, fwd: 1.22, up: .22, side: .9, look: .3, tilt: 0 });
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
