# Chimera creature engine

Procedural 3D creatures in one HTML page. Type a prompt or pick from the bestiary and the page grows a skeleton, condenses flesh around it, knits a skin, writes a texture and plans a gait, then plays it in WebGL 2. No dependencies and no assets.

`index.html` at the repo root is the built page. Serve it with GitHub Pages (branch `main`, folder `/`) or open it from any static host.

## How it works

| Stage | What happens | Source |
| --- | --- | --- |
| Body plan | A spine with limb stations. Legs decide how the torso sits, so any leg or head count still stands. | `src/02_rig.js`, `src/05_genome.js` |
| Flesh | Capsules and sheets ride rigidly on bones. Their union is an implicit field: hard min inside a chain, radius-relative soft union across parts. | `src/01_field.js` |
| Skin | Block-sparse surface nets mesh the rest field once. Each frame the vertex shader does linear-blend skinning, then projects every vertex back onto the posed field. | `src/04_build.js`, `src/10_gl.js` |
| Texture | No UV maps. Patterns are written in body coordinates (nose to tail, down each limb). Fine grain is evaluated in a rigid frame per bone slot and cross-faded at joints. | `src/10_gl.js` |
| Motion | One stride phase drives every joint. Speed and stride come from the Froude number for the hip height; the planner self-tests each gait and crouches or shortens the stride until no planted foot is out of reach. | `src/03_motion.js` |
| Lab | Measures the motion that was produced: duty factor, stride length, foot slip, static stability, Strouhal number, wing-beat rate against mass, skin drift. | `src/04_build.js` |
| Export | Rigged, weighted, animated `.glb` with baked vertex colours. | `src/12_export.js` |

## Build and test

```sh
node build.js            # concatenates src/ into index.html
node test/sweep.js       # every creature × every gait it supports, lab checks tallied
node test/prompts.js     # prompt reader → build → motion → lab for 41 prompts
node test/export.js      # writes .glb files into out/ and checks their structure
node test/gesture.js     # each animal's bite (or strike) and threat display: order, size and timing
node test/anatomy.js     # mouths against measured animals: position, size, teeth, how the bite goes
```

`test/motion.js` is described under Motion lab. `test/flow.js`, `test/sheet.js`, `test/perf.js` and `test/ask.js` drive the page in a headless browser and need Playwright (`npm i playwright`; set `CHROME` to use an installed Chrome).

## Quality modes

The page writes a boot counter before anything heavy runs and clears it once frames are flowing. If a load never gets that far, the next one starts lighter.

| Mode | Force with | What changes |
| --- | --- | --- |
| Full | `#full` | Everything on. Every device starts without fur and climbs while frames stay fast; phones also start at 0.8× resolution. |
| Light | `#light` | No fur shells or shadows, smaller shaders, two projection steps, about 10k vertices. |
| Safe | `#safe` | Light, plus plain skinning with no field code in the vertex shader. |

## Designed creatures and Ask Claude

A creature can also be written as one self-contained design: body plan, skin and motion as plain JSON, with nothing inherited from a built-in animal. `src/06_designs.js` holds the built-in ones (mantis, frog, turtle) and the grammar. Adding a design there adds it to the bestiary and to the prompt reader's vocabulary on every copy of the page.

Inside Claude, the Ask Claude button asks a model for such a design. The prompt carries the whole grammar and six worked examples and asks for anatomy first: body regions, which limbs walk and which grasp or strike, posture, covering, gait. The page then builds the skeleton and, if legs cannot reach the ground, limbs were incomplete or the gait is impossible for that leg count, sends those findings back for one correction. Every value in a reply is checked against a schema: unknown keys are dropped and numbers are clamped. A creature designed this way is kept in that browser's bestiary, and its genome (Lab tab) is self-contained, so it can be pasted into any other copy of the page.

Limbs that are not walked on are arms with a behaviour: `swing`, `hold`, `strike` (carried folded, lashes out and snaps back) or `reach` (pincers). Arms are modelled half open and carried folded with `tuck`, because segments that touch in the modelled pose would be skinned as one lump.

`test/ask.js` drives the Ask Claude path with scripted replies standing in for the model. The live model path is not exercised by any test here.

## The head stage: eyes

Eyes are built per kind, from looked-up anatomy rather than one recipe for every animal.

| kind | who | what is built |
| --- | --- | --- |
| `lidded` | mammals, birds, frogs, most reptiles | an eye that lives in the animal's own skin: the lids are that skin, the opening between them is an almond with a dark bare margin, and the front of the eyeball shows through it; the upper lid comes down in a blink |
| `lidless` | fish, snakes, geckos, sharks, octopus | the same, with a round window that never closes |
| `simple` | spiders, scorpions, centipedes | glossy dark beads, as many pairs as the animal has (`rows`) |
| `compound` | insects, crabs | a faceted dome with a pseudopupil |
| `turret` | chameleons | a scaly cone with a pinhole that swivels with the eye; the two eyes move independently |

How the lidded and lidless eye is made:

- **In the skin, not on it.** Earlier versions drew a separate ball in a hole cut through the mesh. On an eye two voxels wide that gave balls poking out of heads, gaps you could see through, and lids the mesh could not model. Now the body's own fragment shader draws the eye: inside the opening it shades the front cap of an eyeball (iris, pupil, cornea highlight, a little sky), outside it darkens the lid margin. Nothing is cut, nothing sticks out, and it holds at any mesh density. Gaze moves the iris inside the opening; a blink closes the opening.
- **The opening lies in the skin.** An eye cannot face forward out of a wall that faces sideways. So the skull is turned to suit: where the eye is asked to face further forward than the head does there, the flesh is built up behind it and cut away in front (the cheekbone and the root of the muzzle), using the same field terms as the socket. What is left over is limited to 17 degrees, and the anatomy check reports the facing that was reached.
- **Facing.** `look` is the tangent of the orbit convergence angle (0 = sideways, 90 = straight ahead) and `tilt` the upward lean. Measured on skulls: wolf 46.0 degrees, tiger 55.0, lion 53.3, each tilted about 30 degrees upward ("Taking a look into the orbit of mammalian carnivorans", J. Anat. 234: 622, 2019, table 1; PMC6481418); domestic cat 66.3, human 79.3, ferret 35.3, rabbit 20 (table in PMC6632579). The previous build had the wolf at 70 degrees, from confusing the axis of the socket with its rim. That put the eye into the side of the muzzle.
- **Sockets and rims.** `set` presses a socket into the flesh field: about 0.1 for grazers, 0.3 for cats and dogs, 0.55 under the bony brow of hawks and eagles (owls have none). `rim` raises the bony ring that carries a horse's or deer's eye out from the side of the head. Frogs use a negative `set` and carry the eye above the skull under a lid dome.
- **Shape.** `tall` is the height of the opening against its length, `slant` how much higher the outer corner sits. A horse's opening, cornea and pupil are horizontal ovals and its iris dark brown (Equine Ophthalmology, ch. 1); a wolf's pale iris stands against dark lids (PLoS ONE 9: e98217, 2014; PMC4053341).
- **Size.** `r` is half the opening between the lids. Animals show almost no white, so what lies beyond the iris is dark.
- **Pupils.** `round`, `slit` (vertical, ambush hunters) or `bar` (horizontal, grazers with lateral eyes), after Banks et al. 2015 (PMC4643806).
- **Shark.** Short, blunt, conical snout; mouth under the head; a round lidless eye that looks solid black (the iris is a very dark blue) above the front of the mouth. The earlier head was a long spear with the eye halfway down it.

Other notes:

- Every eye is first seated: brought to the skin along its gaze from inside or outside, or to the nearest skin when the gaze would leave the head far away.
- The skin round an eye is bound to one bone, so it is not pulled apart as neighbouring bones move.
- Where an eye is smaller than about two voxels, mesh vertices are drawn in around it before skinning, so the socket has something to be modelled with.
- `M.face(t)` gives gaze and blink as a pure function of time; the eyes jump first and the head follows.
- Eyes are part of the anatomy check on every designed creature (`CH.checkDesign`): count, kind, pupil, size, facing and depth are reported, and missing, oversized, tiny, overlapping, buried, wrong-kind or wrongly-facing eyes are sent back for correction.
- Not looked up, so still by eye: how far along the head each animal carries its eyes, and eye size per species. The shark's proportions (eye about 1% of body length, a little over 6% of it back from the snout tip) are from memory of published body measurements, not from a source read for this work.
- Photographs could not be used as references: image search returns titles to the builder, not pictures. The comparison was against written anatomy and measurements only.
- The exported GLB still carries painted eyes in its vertex colours; sockets and rims are in its geometry, the living eye is not.
- A flesh primitive with a sharp blend (k below about 0.5) makes the surface projection overshoot. Eye mounds therefore use a soft one; the knobs under bead and facet eyes still use 0.32 and are hidden by the eye that sits on them.

## The head stage: a face built on a skull

The cats (tiger, lion, leopard, jaguar, cheetah, panther, cat) no longer have a capsule for a head. `head.skull` describes a skull, with every length a fraction of head length, and the builder turns it into flesh:

- **Upper skull, on the head bone:** braincase, cheekbones (the widest part of the face), brows, the forehead running into the bridge of the nose, upper jaw, whisker pads, a bare nose, the roof of the mouth, and a roll of lip along each side.
- **Lower jaw, on a bone of its own:** hinged where a real jaw is, below and in front of the ear. Jaw body, chin, the rising branches, lips. A chewing muscle is strung from cheekbone to jaw and stretches as the mouth opens (a capsule whose two ends ride on different bones).
- **Modelled with the mouth open.** The rest pose has the jaw 26 degrees down, so the mesh has a real inside to the mouth. Shutting it is a turn the other way until the two lip planes meet; the two jaws then overlap and hide each other. Inside the mouth every vertex listens only to its own jaw's flesh, or the roof would be dragged across the gap when the jaw moves.
- **Lips and lining** are painted from the two lip planes: a dark band along each edge, wet pink between them, darker toward the throat. No fur grows there.
- **Teeth and tongue** are separate rigid pieces carried by the skull or the jaw: 3 incisors, a canine and 3 cheek teeth a side, above and below, as in a cat. Anything that has passed the opposite lip is clipped, so nothing shows through a closed mouth.
- **Paint** follows the skull but the coat is the body's own (see Coat coherence below): white whisker pads, chin, cheeks and brow patches; the body's stripes, bent round the nose, kept off the bridge, the eyes and the muzzle; rows of whisker spots; a trapezoid nose pad with a dark rim; pale ears with a dark edge.
- **Whiskers** are strands of their own, riding on the head bone: one from every painted spot on the whisker pads (the same grid the paint uses, so each grows out of its spot), the rear ones longest, and a few over each eye. Each is a ribbon that turns to face the camera and tapers to its tip. It is never drawn thinner than about a pixel; where it would be, it fades instead, so whiskers stay fine close up and do not turn to wire from far away.
- **Motion.** `M.mouth(t)` gives the opening from 0 to 1: shut most of the time, a yawn every eleven seconds or so, a pant when running hard. The Motion tab has a Roar button and a slider that holds the mouth open.

Where the tiger's numbers come from:

- Skull: adult males have a condylobasal length of 288 mm or more, 218 mm or more across the cheekbones, 71 mm between the eye sockets, nasal bones of 105 mm and an upper canine of 56 mm (table 2 in PMC4640610). A tiger-like skull described in PMC3189913 has a lower jaw 0.64 of the skull's length and a lower canine 0.72 of the upper.
- Face, measured on front-on photographs of tigers in the AFHQ sample set (public on GitHub in clovaai/stargan-v2): eye centres 0.40 of the face width apart, each eye 0.12 of it wide, nose pad 0.24, the white muzzle 0.49.
- Gape: 62 degrees at full stretch is from memory of the felid gape literature, not from a source read for this work.

Limits:

- This section describes the cat plan. The other heads are covered in the two sections on water animals and on every other animal; the designer grammar asks for them by name with `head.plan`.
- No snarl, lip curl or nose wrinkle: the mouth only opens and shuts. Whiskers tremble a little but do not sweep forward or back.
- The mesh is about 1.7 cm per cell on a tiger, so lips and nose are soft shapes; the crisp parts are painted.
- The roof of the mouth bulges down where a real palate arches up, which shows only from below.
- With several heads, only the first gets lips and face paint; all get teeth.
- The exported GLB carries the jaw bone and its animation, and the face paint in its vertex colours, but not the teeth, tongue or whiskers.
- All checked on stills from a software renderer. Not seen on a real phone or in motion.

### Three ways a detail gets in

- **Shape, in the mesh:** anything a few mesh cells across or more (about 2 cm on a tiger): skull, jaw, muscles.
- **Paint, in the shader:** anything flat. It is computed per pixel in the animal's own coordinates, so it is sharp at any zoom whatever the mesh: stripes, whisker spots, lips, the nose pad, the eye between its lids.
- **A piece of its own, riding on a bone:** anything thin or hard that the mesh cannot hold: teeth, tongue, whiskers. Claws, quills, antennae and eyelashes would go the same way.

## Heads of the water animals

A cat's head is given as named parts. Any other head is a plain list of shapes (`skull.parts`), with the mouth shut, in fractions of head length, each saying what it rides on: the skull, the jaw, the upper-jaw bone (`lip`), a gill cover, or two of them. Everything after the shapes is shared with the cats: hinge, lip planes, the mouth's inside, teeth, and what gestures move.

| head | built for | what it has |
|---|---|---|
| `shark` | white shark | conical snout, underslung U-shaped mouth, an upper jaw that slides forward and down, 26 + 24 flat triangular teeth with replacement rows, five long gill slits, a lidless eye that rolls back, snout pores |
| `whale` | killer whale, bottlenose dolphin, blue whale | melon, long mouth to the eye, cone teeth that interlock (or baleen plates), tongue, blowhole, lips that seal; the killer whale's eye patch, flank patch and saddle |
| `fish` | carp, koi, goldfish | small mouth at the front with no teeth, an upper jaw that shoots forward, gill covers on hinges, two barbels a side |

Three rules came out of getting these to work, and they apply to any head added later:

- **Nothing of the skull or the trunk may lie below the lip line where the mouth is.** What is there has to ride on the jaw, or it stays behind as a wall when the mouth opens.
- **The jaw joint goes where it really is**, not at the corner of the mouth. On a killer whale it is at the back of the skull; the corner of the mouth is soft tissue far ahead of it.
- **The head is modelled open wide enough (about 30 degrees) that the two lips are separate surfaces from the corner forward**, and the lips overlap by a hair, not more, so they seal without burying each other.

Octopus, squid and crab have no skull. The crab's pincer has a moving finger with its own bone; the octopus's arms spread and close; both have their own gestures (below).

## Mouths measured against real animals

`CH.ANATOMY` holds published measurements and `CH.mouthCheck(rig, M)` reads the same quantities off the built creature: where the mouth sits, how long and wide it is, where the eye and blowhole are, tooth count and height, and from the bite itself how far the snout lifts, how long the jaw takes to drop and how long the whole bite lasts. `node test/anatomy.js` prints every row; the Lab tab shows the result as one row.

| animal | measured against | what is compared |
|---|---|---|
| white shark | a 5.83 m specimen (De Maddalena, Glaizot & Oliver 2003); Tricas & McCosker 1984 for the bite | snout to mouth 6.0% of length, mouth 5.15% long and 8.6% wide, snout to eye 5.5%, first gill slit at 20.9%, gill slits 9.4 to 10.3% high, dorsal fin at 37.7%, 26 and 24 teeth, tooth height 0.79%; snout lift 30 to 40 degrees, jaw drop 0.14 s, whole bite 0.75 to 1.71 s |
| killer whale | a 4.95 m male (Visser & Fertl 2000); Heyning & Dahlheim 1988 | tip of jaw to corner of mouth 12.5%, to eye 12.7%, to blowhole 11.1%, to flipper 21.2%, to dorsal fin 53.9%; 10 to 14 teeth per half jaw |
| bottlenose dolphin | a 2.9 m male (Mammals of Texas); Bloodworth & Marshall 2005 | mouth 11.0% of length, 20 to 26 and 18 to 24 teeth per half jaw, tooth height, jaws opening 17 to 34 degrees |
| blue whale | minke whale lunges (Arnold et al. 2005) | lower jaw drops 35 to 45 degrees |
| carp | Mosad (mirror carp); FishBase; Farag et al. 2014 | head 30 to 38% of standard length, total over standard length 1.20 to 1.32, body depth, no jaw teeth, four barbels |

Lengths are percentages of body length measured the way the source measured it: a shark's with the tail lobe laid back, a whale's to the notch of the flukes. No measured figure was found for how far a killer whale opens its jaws or for a carp's mouth size, so those are judgment and are not checked.

## Gestures: roar and bite

A gesture is something the animal does once, when asked, laid over whatever else it is doing. It is written as a set of channels over time, and none of them knows what animal this is:

| channel | what moves | how |
|---|---|---|
| jaw | the lower jaw | the jaw bone turns about the hinge |
| snarl | upper lip, whisker pads, tip of the nose | a lip bone slides up and back; the teeth stay on the skull, so lifting the lip bares them. The whiskers on the pads ride on it. Creases are painted across the bridge of the nose |
| ears | each ear | a bone per ear turns back and down |
| squint, pupil | the eyes | the lid opening narrows and the pupil widens, both in the eye's paint |
| neck, head | neck and head bones | added to the pitch and yaw the gaze code already drives |
| root | the whole body | a shift forward, back and down; the feet stay planted |

**Roar** follows the cat "defence threat" face (Schaller 1967: mouth open with its corners drawn back, canines bared, ears flattened, pupils large). A breath in with the head dipping, then the lips and ears lead and the jaw follows, the head lifts and pushes forward, it is held for about a second and a half with a tremor, and on the way out the jaw shuts before the lips let go.

**Bite** is a rock back, a lunge with the neck reaching out and down and the mouth opening on the way, the jaw snapping shut in about 50 ms at full reach, a hold with a short tug, and the way back.

Both are in the Motion tab for any creature that has gestures; the buttons are named for what the animal does. `M.act = { kind, t0 }` starts one; `M.gest(t, headIndex)` returns the channels. A new gesture is one more branch there. Another animal gets both the moment it is given a skull, lip bone and ear bones by `buildSkull`, with nothing to write per animal.

`CH.gestCheck(rig, M)` measures them from the bones over time (20 checks: gape, how long it is held, lip lift, lips before jaw, ears before the mouth is open, eyes, pupils, head travel, rock back, reach, snap time, snap at full reach, and that everything returns to rest). Sizes are judged in head lengths, so a house cat and a tiger are held to the same standard. The Lab tab shows the result as two rows, and `node test/gesture.js` prints every line.

### The water animals' own two

Which set an animal plays is decided by how its head is built, or for an animal with no skull by its body. The channels are the same idea with a few more: `gill` (slits billow, covers flare), `roll` (the eye rolls back), `fins`, `arch`, and for claws and arms `claw`, `spread`, `pinch`.

| animal | bite or strike | threat display |
|---|---|---|
| shark | Tricas & McCosker's five parts in order: snout lifts, lower jaw drops, upper jaw is thrust out, jaws shut, snout drops; the eyes roll back; then a head shake | the agonistic display (Johnson & Nelson 1973): snout up, back arched, pectoral fins pressed down, jaws gaping, gills billowing |
| whales | lunge, snap, shake; slower the bigger the animal | open-mouth threat with jaw claps and a head jerk |
| carp | a suction strike: a dart, the mouth shot out and open, the gill covers lifting a moment after | gill covers lifted so the red of the gills shows, mouth open, fins out, quivering. This is the frontal display many fish make (best known from fighting fish and cichlids); it is not recorded for carp in particular |
| crab | claws lifted, then thrown forward and shut in about 50 ms (30 to 60 ms measured in the shore crab, Ellam 1978) | claws raised and held open, body high on its legs |
| octopus, squid | gathers, shoots forward, throws its arms open and closes them | dark, standing tall, arms and web spread (Scheel et al. 2016) |

`CH.gestCheck` measures each against its own list: the order of the shark's five parts, the number of jaw claps, the gill covers following the mouth, the crab's strike time, and that everything returns to rest.

The exported `.glb` carries each animal's two gestures as extra animation clips next to the gait, named for what they are (`roar`, `threat`, `bite`, `pinch`, `grab`). What a gesture does to the eyes and the nose creases is paint, so those are not in the file, and neither are the teeth, tongue and whiskers.

## Heads of every other animal

After the cats and the water animals, every creature in the viewer has a built head with a jaw that opens, or, where it has no skull, a threat and an attack made with its body.

**One recipe for land vertebrates.** `mkHead` in `src/06_designs.js` takes measurements in head lengths (braincase, upper jaw, lower jaw, jaw joint, corner of the mouth, lips, chewing muscle) and lays the shapes so the rules of a working mouth hold. From it:

| Head | Used by | Measured against |
|---|---|---|
| dog | wolf, cerberus, bat | 42 teeth; big dogs open 134 mm between the incisors on average, 180 at most (Gracis & Zini 2016), about 41 to 56 degrees on a wolf-sized jaw |
| horse | horse, pegasus, giraffe, kangaroo | 36 to 44 teeth. Proportions and the 26 degree gape are from general anatomy, not a measured skull |
| lizard, raptor | lizard, chameleon; raptor, dragon, hydra | not measured this round |
| snake | snake | not measured; 62 degrees is a judgment |
| eagle, bird | eagle, griffin; ostrich, turtle | birds usually open 25 to 35 degrees, a buzzard 43 to 50 at most (Lautenschlager 2015) |
| elephant | elephant | not measured |
| human | centaur, naga, golem | not measured; the crudest of the set |
| frog | frog | not measured |

**Two hand-built ones**, like the water heads:

- **Crocodile.** Head a seventh of the length (Crocodile Specialist Group Newsletter); snout tip to the eye 72% of the skull on a 70.7 cm skull from Can Tho; 64 to 68 teeth (Northern Territory Government), standing in the jaw rims so they show with the mouth shut; gape held under the 45 to 50 degrees a caiman reaches (quoted in Lautenschlager 2015).
- **Moray eel**, replacing the old eel. Fifteen *Gymnothorax kidako* (given beside the description of *G. pseudokidako*, 2021): head 12 to 14% of the length, upper jaw 39.5 to 49.8% of the head, snout 18.5 to 22.2%, eye 7.1 to 9.4%, body 6.8 to 10% of the length deep. It works its mouth to breathe.

`node test/anatomy.js` checks crocodile, eel, wolf, horse and eagle beside the water animals. The eel's eye position came out of that check: placed by eye it was 28% of the head from the snout, against a measured 18.5 to 22.2.

**Gestures.** A head now brings its own two as numbers (`skull.act`): how wide, how far the lunge, how much of the opening is the head lifting instead of the jaw dropping (a crocodile), ears, lips, a sideways strike. Names follow the animal: Snarl and Bite (wolf), Threat and Bite (horse: ears pinned, neck low), Threat and Neck swing (giraffe), Threat and Charge (elephant: ears spread and trunk up, then head down), Hiss and Strike (snake: the front of the body lifts and the animal slides forward on its track), Screech and Strike (birds), Gape and Snap (crocodile), Gape and Strike (eel).

**Animals without a skull** (spider, ant, centipede, mantis, strider) get Threat and Strike from the body: the front legs go up (two pairs on a spider, one on an ant), the body lifts, then it drives forward. A mantis holds its grasping arms out and throws them.

Limits:

- Only the crocodile, eel, wolf and birds were held to measured figures this round, and the wolf and birds only for teeth and gape. Horse, lizards, snake, elephant, frog and the human head are from general anatomy.
- The human head is crude. The snake's head carries one large pale mark where a python has a dark arrowhead, which the coat check flags.
- Insects and spiders have no new head shape and no moving mandibles or fangs: only the body moves.
- The elephant's ear flaps look ragged when spread. The giraffe's swing and the elephant's charge are head and neck only; the legs do not run.
- Checked on stills and by measurement of the skeleton. Not watched in motion, not run on a real phone.

## Coat coherence: does the head belong to the body?

A face built separately can end up looking stuck on: its own stripes, its own fur length, a seam where the two meet. Two things guard against that.

**One coat, and the face sets its level of detail.** The face has no stripe generator of its own. On the head, neck and chest the body's stripe coordinate is measured from the tip of the nose instead of along the spine, so the same bands that ring the trunk bend round the face. The coordinate is compressed toward the nose, so marks sit about five times closer at the brow than on the trunk and get there by steps, and near the face they are broken into short marks. The body was changed to suit the face, not the other way round: the tiger's stripes are half as far apart as they were (`scale` 0.5), some are broken (`broken` 0.2, a new skin setting) and they wander less (`warp` 0.65). What the skull adds is only where marks may not go (the bridge of the nose, round the eyes, the muzzle), and the white, the whisker spots and the nose. Fur shortens in steps from the neck over the back of the skull to the muzzle.

**A check that measures it, for any creature.** `R.coherence()` renders two flat pictures from the side, one of the paint and one saying for every pixel where on the body it lies (body coordinate, region, up-ness, fur length), and `CH.coatCheck` reads them back. It knows nothing about tigers or skulls. The animal is cut into zones by body coordinate: trunk, chest, neck, back of the head, face. For each zone it measures how much is covered by marks, how far apart they are, the ground colour between them, and the fur length. Neighbouring zones may differ by a step but not a leap: mark spacing by at most 1.9 times (2.3 onto the face), mark cover by 22 points, ground colour by a difference of 14, fur by 2 times (3 onto the face). A difference the design asked for is listed as a note, not a fault: a mane, a head given its own colour, a skin split into two surfaces, fur set per part.

- In the app it is a row in the Lab tab for whatever creature is on screen.
- `node test/coherence.js [names]` runs it over the bestiary and prints the profile, for example for the tiger: marks every 3.0, 4.7, 7.0, 7.6 cm from the back of the head to the trunk, fur 0.6, 1.3, 2.2, 2.4, 2.5 cm from face to trunk.
- Across the 32 built-in creatures it passes 26. Flagged: giraffe (the head is mostly dark patch), raptor, centipede, chameleon, frog and turtle. Some of those are real breaks in the old heads; some are things the check cannot know are meant, such as a turtle's shell against its skin. Of the seven cats six pass; the jaguar is flagged because its rosettes cover far more of the chest than of the trunk, which is in the body's own pattern and not at the head.
- It is not yet wired into Ask Claude's correction round.
- Limits: it sees one side, in one pose; spacing is not reported where a zone is too small to show a whole mark and gap; the thresholds are judgment, not measured from animals.

## Motion lab

`node test/motion.js` samples one stride and measures what the body does: how far withers, croup and head travel, when in a leg's stance they peak, hoof clearance, back flexion and bending, stride time and duty factor. For the horse it sets these beside measurements of real horses and reports which fall outside tolerance:

- Rhodin et al. 2022, *Timing of Vertical Head, Withers and Pelvis Movements Relative to the Footfalls in Different Equine Gaits and Breeds* (Animals 12:21): vertical travel and its timing at walk and trot, stride time, duty factor.
- Jobst, Zsoldos & Licka, *Trunk kinematics and limb movement of horses walking backwards and forwards in hand and lifting a single limb*: hoof clearance, back flexion and lateral bending at a walk.

Before this lab existed the horse passed 9 of 20 checks: the croup travelled 1.8% of withers height against a measured 4.9%, the head 1.5% against 7.2% and in the wrong phase, and hooves were lifted 10% against 4.3%. It now passes 20 of 20. What changed in the engine to get there:

- Croup and withers have their own vertical travel, and the head is calibrated per creature to nod against the withers at a walk and ride with the trunk at a trot.
- Forelegs hang from a shoulder blade that pivots high on the chest and swings with the limb, and stand behind the shoulder joint rather than under it, so the forearm drops straight instead of zig-zagging and the leg no longer has to fold deeply to cover a stride.
- Walking step height comes from measured clearance; the back flexes at a walk; forelegs default to elbow-back.

Limits: the open motion-capture recordings (PFERD and others) could not be downloaded into the build environment, so the references are published summary figures, not curves. Millimetre figures are converted with an assumed withers height of 1.62 m. Only the horse has references. Other quadrupeds use the horse's relations with a smaller, assumed head nod; bipeds only received larger vertical travel and pelvic roll. Pillar-legged walkers (elephant) are deliberately left as they were.

## Where the frame time goes

- The skin deformation (blend, then projection onto the posed field) runs once per frame into a transform-feedback buffer. The shadow, colour and fur passes all read that buffer instead of repeating the work. Safe mode keeps the old in-shader path.
- Value noise is one filtered lookup in a 64³ tiling volume baked at start-up. Cell noise looks up which four neighbour cells can matter and hashes only those, instead of all 27.
- Fur shells have their own short fragment program and draw outward faces only.
- The quality ramp is clocked in time, not frames, so a slow machine is corrected within a second or two. A single long frame (a rebuild, a shader compile) is ignored.
- While someone types on a machine that is already slow, drawing drops to a slow tick.

`node test/perf.js [W H] [creature]` times frames with the app loop stopped (`FILE=…` points it at another build for comparison).

## Known limits

- Developed against a software renderer. Frame rate and stability on real phone GPUs are not verified.
- Faces other than the cats' are crude, and humanoid torsos are mannequin-level.
- Every creature in the viewer now has a moving jaw or a body-made threat and attack; see "Heads of every other animal" for which are measured and which are not. The corners of the mouth do not pull back, there are no cheek or brow muscles, and no sound.
- A fish's gill cover only lifts a few degrees; swung further out the thin plate tears, so the display is carried by the painted red of the gills.
- Faint rings show along the trunk and tail of the grey whales where the body segments meet.
- The carp is the roughest of the new ones: its forehead is lumpy and its dorsal fin is a plain triangle. The blue whale has no throat pleats.
- A web of skin can show at the corner of a wide-open mouth, and a shut lip line is slightly stepped at mesh resolution.
- Folded wings are thin bundles; membrane wings can show stray vertices mid-flap.
- Skin strain at bending joints is real and visible in the Strain view. Only the grain is stretch-free.
