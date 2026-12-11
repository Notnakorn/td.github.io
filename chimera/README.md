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

`test/flow.js` and `test/sheet.js` drive the page in a headless browser and need Playwright (`npm i playwright`; set `CHROME` to use an installed Chrome).

## Quality modes

The page writes a boot counter before anything heavy runs and clears it once frames are flowing. If a load never gets that far, the next one starts lighter.

| Mode | Force with | What changes |
| --- | --- | --- |
| Full | `#full` | Everything on. Phones start without fur at 0.8× resolution and climb while frames stay fast. |
| Light | `#light` | No fur shells or shadows, smaller shaders, two projection steps, about 10k vertices. |
| Safe | `#safe` | Light, plus plain skinning with no field code in the vertex shader. |

## Known limits

- Developed against a software renderer. Frame rate and stability on real phone GPUs are not verified.
- Faces are crude and humanoid torsos are mannequin-level.
- Folded wings are thin bundles; membrane wings can show stray vertices mid-flap.
- Skin strain at bending joints is real and visible in the Strain view. Only the grain is stretch-free.
