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

Eyes are modelled, not painted, and built from looked-up anatomy rather than one recipe for every animal.

| kind | who | what is built |
| --- | --- | --- |
| `lidded` | mammals, birds, frogs, most reptiles | a globe in a socket; the lids are the animal's own skin with an almond cut between them, and the upper lid comes down in a blink |
| `lidless` | fish, snakes, geckos, octopus | a bare, unblinking eye flush with the head |
| `simple` | spiders, scorpions, centipedes | glossy dark beads, as many pairs as the animal has (`rows`) |
| `compound` | insects, crabs | a faceted dome with a pseudopupil |
| `turret` | chameleons | a scaly cone with a pinhole that swivels with the eye; the two eyes move independently |

What the lidded eye takes from the literature:

- **Sockets.** The eye sits in an orbit, a cavity in the skull. Here the socket is a dimple pressed into the flesh field itself (`CH.setDimples`, and the same term in the vertex shader), so the skin flows into it and the lids carry the animal's own pattern and fur. `set` gives the depth: about 0.1 for grazers with prominent eyes, 0.3 for cats and dogs, 0.55 for hawks and eagles, whose bony supraorbital ridge shades the eye (owls have none). Frogs use a negative value and carry the eye above the skull under a lid dome.
- **Facing.** `look` is the tangent of the orbit convergence angle. Measured values: cat 66.3 degrees, human 79.3, ferret 35.3, rabbit 20 (table in PMC6632579); a dog's orbital axis lies about 20 degrees off the midline (Gelatt). The tiger and wolf were at 42 and 39 degrees and have been corrected.
- **Size.** `r` is half the opening between the lids, and the globe behind it is only a little larger (a horse's globe is about 38 mm long). Animals show almost no white, so what lies beyond the iris is dark.
- **Pupils.** `round`, `slit` (vertical, ambush hunters) or `bar` (horizontal, grazers with lateral eyes), after Banks et al. 2015 (PMC4643806).

Other notes:

- Every eye is first seated: walked out along its gaze, or to the nearest skin when the gaze would leave the head far away, until it lies just under the surface.
- `M.face(t)` gives gaze and blink as a pure function of time; the eyes jump first and the head follows.
- Eyes are part of the anatomy check on every designed creature (`CH.checkDesign`): count, kind, pupil, size, facing and depth are reported, and missing, oversized, tiny, overlapping, buried or wrong-kind eyes are sent back for correction.
- Not looked up: where along the skull each animal carries its eyes, and eye size per species beyond the horse. Those still come from the original designs.
- The exported GLB still carries painted eyes in its vertex colours; sockets are in its geometry, the modelled eyes are not.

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
- Faces are crude and humanoid torsos are mannequin-level.
- Folded wings are thin bundles; membrane wings can show stray vertices mid-flap.
- Skin strain at bending joints is real and visible in the Strain view. Only the grain is stretch-free.
