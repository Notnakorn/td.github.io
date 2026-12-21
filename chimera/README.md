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
node test/gesture.js     # roar and bite on every animal with a skull-built face: order, size and timing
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

- Only the cats have this. Every other animal still has the old capsule head with a painted mouth line. The designer grammar cannot describe a skull yet.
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

Both are in the Motion tab (Roar, Bite) for any creature with a skull-built face, which today is the cats. `M.act = { kind, t0 }` starts one; `M.gest(t, headIndex)` returns the channels. A new gesture is one more branch there. Another animal gets both the moment it is given a skull, lip bone and ear bones by `buildSkull`, with nothing to write per animal.

`CH.gestCheck(rig, M)` measures them from the bones over time (20 checks: gape, how long it is held, lip lift, lips before jaw, ears before the mouth is open, eyes, pupils, head travel, rock back, reach, snap time, snap at full reach, and that everything returns to rest). Sizes are judged in head lengths, so a house cat and a tiger are held to the same standard. The Lab tab shows the result as two rows, and `node test/gesture.js` prints every line.

The exported `.glb` carries `roar` and `bite` as extra animation clips next to the gait. What a gesture does to the eyes and the nose creases is paint, so those are not in the file, and neither are the teeth, tongue and whiskers.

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
- Roar and bite exist only for the cats so far, because only they have a moving jaw. The corners of the mouth do not pull back, there are no cheek or brow muscles, and no sound.
- Folded wings are thin bundles; membrane wings can show stray vertices mid-flap.
- Skin strain at bending joints is real and visible in the Strain view. Only the grain is stretch-free.
