// ───────────────────────── renderer: field-projected skinning on the GPU ─────────────────────────
const DEFORM = `
layout(location=0) in vec3 aRest; layout(location=1) in uvec4 aBone; layout(location=2) in vec4 aWgt;
layout(location=3) in uvec4 aPrA; layout(location=4) in uvec4 aPrB; layout(location=6) in vec4 aFlow; layout(location=8) in vec3 aNrm;
uniform sampler2D uBones, uPrims; uniform float uK0, uProject, uAoR, uMaxStep; uniform vec4 uDim[8]; uniform float uDimA[8]; uniform int uNDim;
#ifndef PLAIN
vec4 P0[8], P1[8], P2[8], P3[8], P4[8]; int np;
void prim(int i, vec3 p, out float d, out float k, out vec3 g) {
  vec4 a = P0[i], b = P1[i], c = P2[i], m = P3[i];
  if (m.w < .5) {
    vec3 ab = b.xyz - a.xyz, pa = p - a.xyz;
    float h = clamp(dot(pa, ab) / max(dot(ab, ab), 1e-12), 0., 1.);
    vec3 v = pa - ab * h; float r = mix(a.w, b.w, h), asp = mix(c.w, m.x, h);
    vec3 U = normalize(mix(c.xyz, P4[i].xyz, h)); float vu = dot(v, U); vec3 w = v - vu * U;
    float qx = vu / asp, ql = sqrt(qx * qx + dot(w, w));
    vec3 gg = (qx / asp) * U + w; float gl = length(gg);
    if (gl < 1e-9) { d = -r * min(1., asp); g = U; } else { d = (ql - r) * ql / gl; g = gg / gl; }
    k = uK0 * m.z * r * min(asp, 1.);
  } else {
    vec3 A = a.xyz, ab = b.xyz - A, ac = c.xyz - A, ap = p - A, bp = p - b.xyz, cp = p - c.xyz;
    float d1 = dot(ab, ap), d2 = dot(ac, ap), d3 = dot(ab, bp), d4 = dot(ac, bp), d5 = dot(ab, cp), d6 = dot(ac, cp), u = 0., v = 0.;
    float vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d1 <= 0. && d2 <= 0.) { }
    else if (d3 >= 0. && d4 <= d3) { u = 1.; }
    else if (vc <= 0. && d1 >= 0. && d3 <= 0.) { u = d1 / (d1 - d3); }
    else if (d6 >= 0. && d5 <= d6) { v = 1.; }
    else if (vb <= 0. && d2 >= 0. && d6 <= 0.) { v = d2 / (d2 - d6); }
    else if (va <= 0. && (d4 - d3) >= 0. && (d5 - d6) >= 0.) { v = (d4 - d3) / ((d4 - d3) + (d5 - d6)); u = 1. - v; }
    else { float dn = 1. / (va + vb + vc); u = vb * dn; v = vc * dn; }
    float r = a.w + (b.w - a.w) * u + (c.w - a.w) * v;
    vec3 gg = p - (A + ab * u + ac * v); float gl = length(gg);
    if (gl < 1e-9) { g = normalize(cross(ab, ac)); d = -r; } else { g = gg / gl; d = gl - r; }
    k = uK0 * m.z * r;
  }
}
// radius-relative soft union: hard min inside a part, log-sum-exp across parts
void field(vec3 p, out float D, out vec3 G) {
  float sum = 0., ks = 0., cur = -1., bd = 1e9, bk = 1.; vec3 gs = vec3(0.), bg = vec3(0., 1., 0.);
  for (int i = 0; i < 8; i++) {
    if (i >= np) break;
    float part = P3[i].y;
    if (part != cur) { if (cur >= 0.) { float e = exp(-bd / bk); sum += e; ks += e * bk; gs += bg * (e / bk); } cur = part; bd = 1e9; }
    float d, k; vec3 g; prim(i, p, d, k, g);
    if (d < bd) { bd = d; bk = k; bg = g; }
  }
  if (cur >= 0.) { float e = exp(-bd / bk); sum += e; ks += e * bk; gs += bg * (e / bk); }
  if (sum < 1e-30) { D = 0.; G = vec3(0., 1., 0.); return; }
  D = -log(sum) * (ks / sum); G = dot(gs, gs) > 1e-24 ? normalize(gs) : bg;
  for (int i = 0; i < 8; i++) { if (i >= uNDim) break; vec3 dv = p - uDim[i].xyz; float q = dot(dv, dv) * uDim[i].w; if (q < 9.) { float e = uDimA[i] * exp(-q); D += e; G = normalize(G - dv * (2. * e * uDim[i].w)); } }   // eye sockets pressed into the skin
}
#endif
// Skin one vertex: linear blend, then pull it back onto the posed flesh field. Also returns one rigid texture frame per bone slot.
void deform(out vec4 PA, out vec4 NF, out vec3 g0, out vec3 g1, out vec3 g2, out vec3 g3, out vec3 fl) {
#ifndef PLAIN
  np = 0;
  for (int i = 0; i < 8; i++) {
    uint id = i < 4 ? aPrA[i] : aPrB[i - 4]; if (id == 65535u) break;
    int x = int(id % 64u) * 5, y = int(id / 64u);
    P0[np] = texelFetch(uPrims, ivec2(x, y), 0); P1[np] = texelFetch(uPrims, ivec2(x + 1, y), 0); P2[np] = texelFetch(uPrims, ivec2(x + 2, y), 0); P3[np] = texelFetch(uPrims, ivec2(x + 3, y), 0); P4[np] = texelFetch(uPrims, ivec2(x + 4, y), 0); np++;
  }
#endif
  vec4 B0[4], B1[4], B2[4], r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  for (int i = 0; i < 4; i++) {
    int x = int(aBone[i]) * 3; float w = aWgt[i];
    B0[i] = texelFetch(uBones, ivec2(x, 0), 0); B1[i] = texelFetch(uBones, ivec2(x + 1, 0), 0); B2[i] = texelFetch(uBones, ivec2(x + 2, 0), 0);
    r0 += w * B0[i]; r1 += w * B1[i]; r2 += w * B2[i];
  }
  vec4 rp = vec4(aRest, 1.);
  vec3 p = vec3(dot(r0, rp), dot(r1, rp), dot(r2, rp));                       // plain linear-blend skinning
  fl = vec3(dot(r0.xyz, aFlow.xyz), dot(r1.xyz, aFlow.xyz), dot(r2.xyz, aFlow.xyz));
  vec3 nL = normalize(vec3(dot(r0.xyz, aNrm), dot(r1.xyz, aNrm), dot(r2.xyz, aNrm)));
  float flex = 1. - determinant(mat3(r0.xyz, r1.xyz, r2.xyz));                // blended rotations lose volume where joints bend
  float D; vec3 G = nL; float ao = 1.;
#ifndef PLAIN
  if (uProject > .5) {
#ifdef LITE
    for (int it = 0; it < 2; it++) { field(p, D, G); p -= clamp(D, -uMaxStep, uMaxStep) * G; }
#else
    for (int it = 0; it < 3; it++) { field(p, D, G); p -= clamp(D, -uMaxStep, uMaxStep) * G; }   // …so pull the vertex back onto the posed flesh
    field(p, D, G); { float Da; vec3 Ga; field(p + G * uAoR, Da, Ga); ao = clamp(Da / uAoR, 0., 1.); }
#endif
  }
#endif
  // one rigid texture frame per bone slot: the fine grain of the skin never stretches, it cross-fades
  vec3 q0 = p - vec3(B0[0].w, B1[0].w, B2[0].w), q1 = p - vec3(B0[1].w, B1[1].w, B2[1].w), q2 = p - vec3(B0[2].w, B1[2].w, B2[2].w), q3 = p - vec3(B0[3].w, B1[3].w, B2[3].w);
  g0 = B0[0].xyz * q0.x + B1[0].xyz * q0.y + B2[0].xyz * q0.z; g1 = B0[1].xyz * q1.x + B1[1].xyz * q1.y + B2[1].xyz * q1.z;
  g2 = B0[2].xyz * q2.x + B1[2].xyz * q2.y + B2[2].xyz * q2.z; g3 = B0[3].xyz * q3.x + B1[3].xyz * q3.y + B2[3].xyz * q3.z;
  PA = vec4(p, ao); NF = vec4(G, flex);
}`;
// The heavy work runs once per frame into a buffer; every pass (shadow, colour, each fur shell) then reads it back cheaply.
const VS_DEFORM = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
${DEFORM}
out vec4 tPA, tNF; out vec3 tG0, tG1, tG2, tG3, tFl;
void main() { deform(tPA, tNF, tG0, tG1, tG2, tG3, tFl); gl_Position = vec4(0., 0., 0., 1.); }`;
const VS_BODY = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#ifdef DIRECT
${DEFORM}
#else
layout(location=0) in vec3 aRest; layout(location=2) in vec4 aWgt; layout(location=6) in vec4 aFlow;
layout(location=9) in vec4 dPA; layout(location=10) in vec4 dNF; layout(location=11) in vec3 dG0; layout(location=12) in vec3 dG1; layout(location=13) in vec3 dG2; layout(location=14) in vec3 dG3; layout(location=15) in vec3 dFl;
#endif
layout(location=5) in vec4 aBody; layout(location=7) in vec4 aMisc;
uniform mat4 uVP; uniform float uShell, uFurLen, uFurSag, uBake; uniform vec2 uBakeRes;
out vec4 vWA, vNF, vBody, vMisc, vWg, vFlow; out vec3 vR, vFR, vG0, vG1, vG2, vG3;
void main() {
  vec4 PA, NF; vec3 fl;
#ifdef DIRECT
  deform(PA, NF, vG0, vG1, vG2, vG3, fl);
#else
  PA = dPA; NF = dNF; vG0 = dG0; vG1 = dG1; vG2 = dG2; vG3 = dG3; fl = dFl;
#endif
  vec3 p = PA.xyz;
  if (uShell > 0.) { vec3 dir = normalize(NF.xyz + fl * .55 + vec3(0., -uFurSag * uShell, 0.)); p += dir * (uFurLen * min(aFlow.w, 3.2) * uShell); }
  vWA = vec4(p, PA.w); vNF = NF; vR = aRest; vFR = aFlow.xyz; vFlow = vec4(fl, aFlow.w); vBody = aBody; vMisc = aMisc; vWg = aWgt;
  gl_Position = uVP * vec4(p, 1.);
  if (uBake > .5) { int id = gl_VertexID, bw = int(uBakeRes.x); gl_Position = vec4((float(id % bw) + .5) / uBakeRes.x * 2. - 1., (float(id / bw) + .5) / uBakeRes.y * 2. - 1., 0., 1.); gl_PointSize = 1.; }
}`;
const FS_DEPTH = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.); }`;
const HASH = `
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 h3(ivec3 p) { return vec3(pcg(uvec3(p + 32768))) * (1. / 4294967296.); }
`;
// Every pixel used to hash its own noise (hundreds of integer hashes). Now the noise is baked once, at start-up,
// into two small tiling volumes and each lookup is a single filtered fetch. The rotation hides the tiling.
const NOISE = `${HASH}
uniform highp sampler3D uN3, uV3;
const mat3 NR = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
float vnoise(vec3 p) { return textureLod(uN3, NR * p * .0625, 0.).r; }
float fbm(vec3 p) { vec3 r = NR * p; return (textureLod(uN3, r * .0625, 0.).g * .75 + textureLod(uN3, r * .25 + .37, 0.).g * .25) * .9375; }
// cell noise: a full search visits 27 neighbour cells. Here a small volume remembers, for every eighth of a cell, which four
// neighbours can matter; only those four are hashed, and the distances come out exact, so borders stay crisp at any zoom.
vec2 voro(vec3 p, out vec3 id) { vec3 r = NR * p; ivec3 T = ivec3(floor(r * 8.)), I = T >> 3; vec3 f = r - vec3(I);
  ivec4 k = ivec4(texelFetch(uV3, T & 63, 0) * 255. + .5); float d1 = 9., d2 = 9.; id = vec3(0.);
  for (int i = 0; i < 4; i++) { int j = k[i]; ivec3 q = ivec3(j % 3, (j / 3) % 3, j / 9) - 1; vec3 h = h3((I + q) & 7), d = vec3(q) + h - f; float dd = dot(d, d); if (dd < d1) { d2 = d1; d1 = dd; id = h; } else if (dd < d2) d2 = dd; }
  return sqrt(vec2(d1, d2)); }
`;
// ───────── eyeballs: small spheres behind the lids, turned by the gaze
const VS_EYE = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec4 uC; out vec3 vN, vW;
void main() { vN = aP; vW = uC.xyz + aP * uC.w; gl_Position = uVP * vec4(vW, 1.); }`;
const FS_EYE = `#version 300 es
precision highp float; precision highp int; in vec3 vN, vW; out vec4 o;
uniform vec3 uCam, uSun, uSunC, uSkyC, uGndC, uG, uU, uIris, uL2, uA; uniform vec4 uK, uL, uM, uB;
// uK: pupil (0 round, 1 vertical slit, 3 horizontal bar), glow, cos of the iris half-angle, lid opening 0-1
// uL: shell colour and pass (0 the eyeball itself, 1 eyelids, 2 a chameleon's turret); uL2: second skin colour
// uM: kind (0 lidded, 1 lidless, 2 simple bead, 3 compound, 4 inside a turret), sine of the visible half-angle, lid opening scale, cornea steepness
${NOISE}
vec3 tone(vec3 x) { x *= 1.05; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
vec3 shade(vec3 c, vec3 N, float k) { return c * (uSunC * max(dot(N, uSun), 0.) * .85 + mix(uGndC, uSkyC, .5 + .5 * N.y) * .7) * k; }
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vW), g = normalize(uG), rt = normalize(cross(uU, g)), up = cross(g, rt), H = normalize(uSun + V);
  float ca = dot(N, g), ex = dot(N, rt), ey = dot(N, up), nv = max(dot(N, V), 0.);
  if (uL.w > 2.5) { // The socket: the inside of a sphere carved into the head, with the eye lying at the bottom of it.
    float z = dot(vW - uB.xyz, uA); if (z > uB.w) discard;                          // only the part of the sphere that is inside the head
    float t = clamp((uK.y - z) / max(uK.x, 1e-6), 0., 1.), brow = smoothstep(-.2, .7, dot(normalize(vW - uB.xyz), uU));   // 0 at the rim, 1 on the floor; brow: under the upper rim
    o = vec4(tone(shade(uL.rgb * mix(1., .5, t) * (1. - .45 * brow * uK.z), -N, 1.)), 1.); return; }
  if (uL.w > 1.5) { // A chameleon's turret: the lids are fused into one scaly cone that swivels with the eye, leaving a pinhole.
    if (ca > .966) discard;
    float th = acos(clamp(ca, -1., 1.)), ring = floor(th / .14), nC = max(6., floor(6.2832 * sin(th) / .14)), a = atan(ey, ex) / 6.2832 + .5, cell = floor(a * nC + ring * .37);
    vec2 uv = vec2(fract(a * nC + ring * .37), fract(th / .14)) - .5; float hs = fract(sin(ring * 12.9898 + cell * 78.233) * 43758.5453), bump = smoothstep(.6, .25, length(uv));   // scales in rings round the opening
    vec3 c = mix(uL.rgb, uL2, step(.7, hs) * .75) * (.75 + .4 * hs) * (.5 + .5 * bump);
    c = mix(c, uL.rgb * 1.3 + .04, (1. - smoothstep(.3, .42, th)) * .55) * (.45 + .55 * smoothstep(.262, .3, th));   // the pale lip of the pinhole, dark at its very edge
    o = vec4(tone(shade(c, N, 1.) + uSunC * pow(max(dot(N, H), 0.), 40.) * .18 * bump), 1.); return; }
  if (uL.w > .5) { // Eyelids: a shell of skin around the ball with an almond cut out of it. In a blink the upper edge comes down to meet the lower.
    float fx = ex / uM.z, fy = ey / uM.z, q = min(1., fx * fx / .46), bot = -.3 * (1. - q), top = mix(bot, .42 * (1. - q), uK.w), dd = min(top - fy, fy - bot);
    if (ca > .1 && dd > 0.) discard;
    float rim = ca > .1 ? 1. - smoothstep(0., .09, -dd) : 0.;
    o = vec4(tone(shade(mix(uL.rgb, vec3(.02, .015, .012), rim * .7), N, .93)), 1.); return; }
  if (uM.x > 1.5 && uM.x < 2.5) { // A simple eye (spider, scorpion): a glossy dark bead with no iris and nothing that moves.
    vec3 Rf = reflect(-V, N), lit = shade(vec3(.012) + uIris * .05, N, 1.);
    lit += uSunC * pow(max(dot(N, H), 0.), 110.) * 3. + uSkyC * (.4 * smoothstep(0., .8, Rf.y) + .45 * pow(1. - nv, 3.));
    o = vec4(tone(lit), 1.); return; }
  if (uM.x > 2.5 && uM.x < 3.5) { // A compound eye: facets, and the dark pseudopupil, the patch of facets pointing straight at whoever is looking.
    vec3 id; vec2 f = voro(N * 26., id); float fa = smoothstep(0., .22, f.y - f.x);
    vec3 c = mix(uIris * (.5 + .5 * fa) * (.8 + .3 * id.x), vec3(.01), smoothstep(.9, .985, nv) * .92);
    o = vec4(tone(shade(c, N, 1.) + uSunC * pow(max(dot(N, H), 0.), 30.) * .5 * (.4 + .6 * fa) + uSkyC * .25 * pow(1. - nv, 3.)), 1.); return; }
  // An eyeball with an iris and pupil: behind lids, bare (fish, snake) or inside a turret.
  float P = uM.y, rr = length(vec2(ex, ey));
  float pup = uK.x > 2.5 ? (1. - smoothstep(.17 * P, .23 * P, abs(ey))) * (1. - smoothstep(.5 * P, .6 * P, abs(ex)))        // horizontal bar: horse, goat, deer, octopus
            : uK.x > .5 ? (1. - smoothstep(.08 * P, .14 * P, abs(ex))) * (1. - smoothstep(.5 * P, .6 * P, abs(ey)))         // vertical slit: cat, crocodile, viper
            : 1. - smoothstep(.31 * P, .35 * P, rr);                                                                         // round
  pup *= step(.3, ca);
  vec3 iris = uIris * (.5 + .75 * vnoise(N * 24.)) * (.5 + .5 * smoothstep(uK.z, 1., ca));
  iris *= .35 + .65 * smoothstep(uK.z, mix(uK.z, 1., .45), ca);                                              // the dark ring where iris meets white
  if (uM.x > .5 && uM.x < 1.5) iris += uIris * .8 * (1. - smoothstep(.36 * P, .52 * P, rr));         // the bright ring round a fish's pupil
  vec3 col = mix(vec3(.11, .09, .08), iris, smoothstep(uK.z - .03, uK.z + .02, ca)); col = mix(col, vec3(.008), pup);   // animals show almost no white: what lies beyond the iris is dark
  float lidSh = uM.x < .5 ? 1. - .6 * smoothstep(-.01, (.42 * uK.w + .04) * uM.z * 1.06, ey) : 1.;   // the upper lid shades the top of the eye
  vec3 lit = shade(col, N, lidSh);
  // The cornea bulges more sharply than the globe it sits on. Highlights use that steeper surface, or a big eyeball seen through
  // a small opening would be nearly flat and never catch the light.
  vec3 Nc = normalize(g + (N - g * ca) * uM.w), Rf = reflect(-V, Nc); lit += uSunC * pow(max(dot(Nc, normalize(uSun + V)), 0.), 160.) * 2.4;
  lit += uSkyC * (.1 * smoothstep(.35, .95, Rf.y) + .12 * pow(1. - max(dot(Nc, V), 0.), 4.));   // a faint sky in the cornea: a strong one reads as a cartoon white
  lit += iris * uK.y * 2.2 * (1. - pup);
  o = vec4(tone(lit), 1.);
}`;
// How each kind of eye is built, in units of the eye's own radius: ball and shell radii, how far the centre sits behind the seat
// (the seat is a quarter radius under the skin), the hole left in the skin, iris size, shader kind, visible size, cornea steepness.
const EYE_KIND = {
  simple:   { ball: 1.15, lid: 0,   back: .3,   hole: .9,   iris: 0,   mode: 2, P: 1,    cn: 1, uO: 1 },
  compound: { ball: 1.6,  lid: 0,   back: 1.0,  hole: .95,  iris: 0,   mode: 3, P: 1,    cn: 1, uO: 1 },
  turret:   { ball: 1.5,  lid: 1.7, back: .45,  hole: 1.45, iris: .93, mode: 4, P: .27,  cn: 3, uO: 1 },
};
// A lidded eye follows vertebrate anatomy. The globe is only a little larger than the opening between the lids (a horse's is 38 mm
// long), the lids lie on it, and the whole sits in a socket: flush in grazers, deep under a brow in hawks, raised above the skull in frogs.
const eyeGeom = e => {
  if (!e.up) return null; if (e.kind === 'lidless') return { ball: 2.2, lid: 0, back: 0, hole: 1.3, iris: .74, mode: 1, P: e.slit === 1 ? .9 : .6, cn: 1.8, uO: 1, cut: true, round: true };   // flush with the head, barely domed
  if (e.kind !== 'lidded') return EYE_KIND[e.kind] || null;
  const set = e.set ?? .15, Rl = 1.22, G = { ball: 1.15, lid: Rl, iris: .72, mode: 0, P: .85, cn: 1.3, uO: 1.2, set };
  if (set < 0) { const rise = Math.min(-set, 1), lat = Math.sqrt(Math.max(.01, Rl * Rl - (Rl - rise) * (Rl - rise))); return Object.assign(G, { back: Rl - rise - .25, hole: lat * .95 }); }   // raised above the skull under its own lids
  // otherwise the lids are the skin itself (cut in the body shader) and only the globe is drawn, just behind them
  return { ball: 1.3, lid: 0, back: (e.dip || 0) / e.r - .25 + .1 + 1.3, hole: 2.2, iris: .74, mode: 0, P: e.slit === 3 ? .95 : .6, cn: 1.8, uO: .875, set, cut: true };
};
// Teeth and tongue: rigid pieces, each carried by the skull (0) or the jaw (1).
const VS_TOOTH = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aM;
uniform mat4 uVP; uniform mat3 uTD[2]; uniform vec3 uTH[2], uTh[2]; out vec3 vW, vN, vRs, vM;
void main() { int b = aM.x > .5 ? 1 : 0; vRs = aP; vM = aM; vW = uTH[b] + uTD[b] * (aP - uTh[b]); vN = uTD[b] * aN; gl_Position = uVP * vec4(vW, 1.); }`;
const FS_TOOTH = `#version 300 es
precision highp float; in vec3 vW, vN, vRs, vM; out vec4 o;
uniform vec3 uCam, uSun, uSunC, uSkyC, uGndC, uJ, uCa, uCb; uniform vec4 uPl;   // uCa: the lower lip plane as the skull sees it; uCb: the upper one as the jaw sees it; uPl.x: how much light gets in
vec3 tone(vec3 x) { x *= 1.05; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
void main() {
  vec3 d = vRs - uJ; if (uPl.y < .03 || (vM.x < .5 ? dot(d, uCa) < uPl.z : dot(d, uCb) > -uPl.z)) discard;   // whatever has passed the other lip is hidden behind it
  vec3 N = normalize(vN), V = normalize(uCam - vW); if (dot(N, V) < 0.) N = -N;
  bool tongue = vM.y > .5 && vM.y < 1.5;
  vec3 c = tongue ? vec3(.7, .29, .32) * (.82 + .18 * smoothstep(.0, .5, vM.z)) : mix(vec3(.55, .25, .26), mix(vec3(.8, .72, .5), vec3(.9, .87, .76), smoothstep(.15, .8, vM.z)), smoothstep(.05, .16, vM.z));   // gum at the root, ivory above, whiter toward the tip
  if (vM.y > 2.5) c = mix(vec3(.1, .09, .08), vec3(.42, .38, .3), smoothstep(.55, 1., vM.z) * .7);   // baleen: dark horn, fraying paler at the hanging edge
  else if (vM.y > 1.5) c = mix(vec3(.78, .6, .58), vec3(.93, .93, .9), smoothstep(.02, .14, vM.z));   // a shark's teeth: white from a pale gum
  float sh = uPl.x;
  vec3 lit = c * (uSunC * max(dot(N, uSun), 0.) * .85 * sh + mix(uGndC, uSkyC, .5 + .5 * N.y) * (.3 + .45 * sh));
  lit += uSunC * pow(max(dot(N, normalize(uSun + V)), 0.), tongue ? 30. : 70.) * (tongue ? .2 : .45) * sh;
  o = vec4(tone(lit), 1.);
}`;
// Whiskers: each a ribbon that always faces the camera, tapering to its tip. It is never drawn thinner than about a pixel; when it
// would be, it fades instead, so whiskers stay fine close up and do not turn into wire from far away.
const VS_HAIR = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aT; layout(location=2) in vec4 aS;   // aS: side, distance along 0-1, a random phase, radius
uniform mat4 uVP; uniform mat3 uHD[2]; uniform vec3 uHH[2], uHh[2]; uniform vec4 uVw;   // two carriers: the skull (0) and the upper lip (1). uVw: viewport in pixels, time, pixels per unit at distance 1
out vec3 vK;
void main() { float u = aS.y, ph = fract(aS.z); int b = aS.z > 1.5 ? 1 : 0; vec3 w = uHH[b] + uHD[b] * (aP - uHh[b]), t = uHD[b] * aT;
  w += uHD[b] * vec3(0., 1., 0.) * (sin(uVw.z * 1.9 + ph * 6.28) * .5 + sin(uVw.z * 6.3 + ph * 40.) * .2) * u * u * aS.w * 6.;   // the tips tremble a little
  vec4 c0 = uVP * vec4(w, 1.), c1 = uVP * vec4(w + t * .002, 1.); vec2 dir = (c1.xy / c1.w - c0.xy / c0.w) * uVw.xy; dir = normalize(dir + vec2(1e-6, 0.)); vec2 nr = vec2(-dir.y, dir.x);
  float tp = 1. - .85 * u * u, px = aS.w * tp * uVw.w / max(c0.w, 1e-4), wpx = max(px, .7 * (.55 + .45 * tp));
  c0.xy += nr * aS.x * wpx / uVw.xy * 2. * c0.w; gl_Position = c0; vK = vec3(aS.x, u, clamp(px / wpx, .0, 1.)); }`;
const FS_HAIR = `#version 300 es
precision highp float; in vec3 vK; out vec4 o; uniform vec3 uSunC, uSkyC, uHC;
void main() { float a = (1. - smoothstep(.55, 1., abs(vK.x))) * (1. - smoothstep(.93, 1., vK.y)) * mix(.5, 1., vK.z);
  vec3 c = mix(uHC * .25, uHC, smoothstep(.0, .12, vK.y)) * (uSunC * .55 + uSkyC * .75); c = c / (c + .55) * 1.45;
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), a); }`;
const hairMesh = rig => { const V = [], I = [], ranges = [];
  (rig.faces || []).forEach(F => { const i0 = I.length;
    for (const h of F.hairs || []) { const n = 10, v0 = V.length / 10; let prev = h.p;
      for (let i = 0; i <= n; i++) { const u = i / n, b = h.curl * h.len * u * u, p = [h.p[0] + h.d[0] * h.len * u + h.bend[0] * b, h.p[1] + h.d[1] * h.len * u + h.bend[1] * b, h.p[2] + h.d[2] * h.len * u + h.bend[2] * b];
        const t = [h.d[0] + h.bend[0] * 2 * h.curl * u, h.d[1] + h.bend[1] * 2 * h.curl * u, h.d[2] + h.bend[2] * 2 * h.curl * u];
        for (const sd of [-1, 1]) V.push(p[0], p[1], p[2], t[0], t[1], t[2], sd, u, Math.min(.999, h.ph) + (h.lip ? 2 : 0), h.r); }
      for (let i = 0; i < n; i++) { const a = v0 + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    ranges.push([i0, I.length - i0]); });
  return { V: new Float32Array(V), I: new Uint16Array(I), ranges }; };
// The mesh for them, in rest space: each tooth a tapered, slightly curved peg with an oval section; the tongue a low dome on the jaw's floor.
const toothMesh = rig => {
  const V = [], I = [], ranges = [], TAU = Math.PI * 2, n3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const put = (p, jaw, kind, u) => { V.push(p[0], p[1], p[2], 0, 0, 0, jaw, kind, u); return V.length / 9 - 1; };
  (rig.faces || []).forEach(F => { const i0 = I.length;
    for (const t of rig.teeth) { if (t.hI !== F.hI) continue; const d = t.d; let a = [t.fw[0] - d[0] * (t.fw[0] * d[0] + t.fw[1] * d[1] + t.fw[2] * d[2]), t.fw[1] - d[1] * (t.fw[0] * d[0] + t.fw[1] * d[1] + t.fw[2] * d[2]), t.fw[2] - d[2] * (t.fw[0] * d[0] + t.fw[1] * d[1] + t.fw[2] * d[2])]; a = n3(a); const b = cr(d, a), nr = 7, ns = 8, v0 = V.length / 9;
      const sh = t.shape || 0, kd = t.tint === 1 ? 2 : t.tint === 2 ? 3 : 0;   // shape: 2 a flat triangle (shark), 3 a blunt peg (whale), 4 a hanging plate (baleen); tint: 1 white, 2 dark horn
      for (let i = 0; i <= nr; i++) { const u = i / nr, pf = sh === 2 ? Math.pow(1 - u, .85) * (1 + .12 * Math.sin(u * 3.1)) : sh === 3 ? Math.pow(1 - Math.pow(u, 2.2), .75) : sh === 4 ? 1 - .2 * u * u : t.blade ? Math.pow(1 - Math.pow(u, 2.2), .9) * (1 - .25 * u) : Math.pow(1 - Math.pow(u, 1.5), .8), pz = sh === 2 ? (1 - .75 * u) : sh === 4 ? 1 - .5 * u : pf, bend = t.curve * t.len * u * u;
        for (let j = 0; j < ns; j++) { const an = j / ns * TAU, ca = Math.cos(an) * t.rx * pf, cb = Math.sin(an) * t.rz * pz + (sh ? bend : 0), h = t.len * u; put([t.p[0] + d[0] * h + a[0] * (ca + (sh ? 0 : bend)) + b[0] * cb, t.p[1] + d[1] * h + a[1] * (ca + (sh ? 0 : bend)) + b[1] * cb, t.p[2] + d[2] * h + a[2] * (ca + (sh ? 0 : bend)) + b[2] * cb], t.lower, kd, u); } }
      for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) { const A = v0 + i * ns + j, B = v0 + i * ns + (j + 1) % ns, C = A + ns, D = B + ns; I.push(A, B, C, B, D, C); } }
    if (F.tongue) { const T = F.tongue, nu = 14, nv = 9, v0 = V.length / 9;
      for (let i = 0; i <= nu; i++) { const u = i / nu, f = T.from + (T.to - T.from) * u, tipK = u > .7 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .7) / .3, 2))) : 1, w = T.w * (.8 + .2 * Math.min(1, u * 3)) * Math.max(.04, tipK), th = T.lift * (.75 + .25 * Math.sin(u * 2.4)) * (.35 + .65 * Math.max(.05, tipK));
        for (let j = 0; j <= nv; j++) { const v = j / nv * 2 - 1, y = th * (Math.sqrt(Math.max(0, 1 - v * v)) - .22 * Math.exp(-v * v * 14)) - F.L * .012, z = v * w; put([F.J[0] + F.fB[0] * f + F.nB[0] * y + F.Z[0] * z, F.J[1] + F.fB[1] * f + F.nB[1] * y + F.Z[1] * z, F.J[2] + F.fB[2] * f + F.nB[2] * y + F.Z[2] * z], 1, 1, u); } }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = v0 + i * (nv + 1) + j, B = A + 1, C = A + nv + 1, D = C + 1; I.push(A, C, B, B, C, D); } }
    ranges.push([i0, I.length - i0]); });
  for (let k = 0; k < I.length; k += 3) { const A = I[k] * 9, B = I[k + 1] * 9, C = I[k + 2] * 9, n = cr([V[B] - V[A], V[B + 1] - V[A + 1], V[B + 2] - V[A + 2]], [V[C] - V[A], V[C + 1] - V[A + 1], V[C + 2] - V[A + 2]]); for (const q of [A, B, C]) { V[q + 3] += n[0]; V[q + 4] += n[1]; V[q + 5] += n[2]; } }
  for (let q = 0; q < V.length; q += 9) { const n = n3([V[q + 3], V[q + 4], V[q + 5]]); V[q + 3] = n[0]; V[q + 4] = n[1]; V[q + 5] = n[2]; }
  return { V: new Float32Array(V), I: new Uint16Array(I), ranges };
};
const FS_GEN = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform float uZ, uN; uniform int uKind;
${HASH}
float lat(ivec3 c) { return h3(c & 15).x; }
float vnP(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); ivec3 I = ivec3(i);
  return mix(mix(mix(lat(I), lat(I + ivec3(1, 0, 0)), f.x), mix(lat(I + ivec3(0, 1, 0)), lat(I + ivec3(1, 1, 0)), f.x), f.y), mix(mix(lat(I + ivec3(0, 0, 1)), lat(I + ivec3(1, 0, 1)), f.x), mix(lat(I + ivec3(0, 1, 1)), lat(I + ivec3(1, 1, 1)), f.x), f.y), f.z); }
void main() {
  if (uKind == 0) { vec3 p = vec3(gl_FragCoord.xy, uZ + .5) / uN * 16.; o = vec4(vnP(p), .667 * vnP(p + vec3(5.2, 1.3, 8.1)) + .333 * vnP(p * 2. + vec3(3.7, 9.2, 2.4)), vnP(p + vec3(11.5, 4.1, 6.7)), 1.); }
  else { vec3 p = vec3(gl_FragCoord.xy, uZ + .5) / uN * 8.; ivec3 I = ivec3(floor(p)); vec3 f = p - floor(p); vec4 dm = vec4(1e9), km = vec4(13.);
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 q = ivec3(x, y, z); vec3 d = vec3(q) + h3((I + q) & 7) - f; float dd = dot(d, d), kk = float((x + 1) + 3 * (y + 1) + 9 * (z + 1));
      for (int i = 0; i < 4; i++) if (dd < dm[i]) { float t = dm[i]; dm[i] = dd; dd = t; t = km[i]; km[i] = kk; kk = t; } }
    o = km / 255.; }
}`;
const FS_BODY = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec4 vWA, vNF, vBody, vMisc, vWg, vFlow; in vec3 vR, vFR, vG0, vG1, vG2, vG3;
out vec4 o;
uniform vec3 uCam, uSun, uSunC, uSkyC, uGndC, uFogC;
uniform mat4 uLVP; uniform sampler2DShadow uShadow;
uniform vec4 uC0, uC1, uC2, uC3, uCk, uCe, uCg, uC0b, uCh, uCt, uCb;
uniform int uSurf, uSurf2, uPat, uDebug, uNEye, uNSpot, uNMou, uGrain, uWater;
uniform float uPBreak, uSnarl, uBellyAt; uniform float uSplit, uPScale, uPCon, uPWarp, uCounter, uSharp, uPoints, uLimbOnly, uTailRings, uGloss, uBump, uWrinkle, uIrid, uGlow, uPulse, uCracks;
uniform float uPhase, uTime, uShell, uGirth, uBodyN, uLimbN, uSH, uST, uSeg, uFurDen, uEyeGlow, uAlpha, uShadowOn, uWaveN;
uniform vec4 uEyeC[8], uEyeD[8], uEyeU[8], uEyeS[8], uSpot[8], uMouP[4], uMouN[4], uMouA[4];
uniform vec4 uMthJ, uMthA, uMthB, uMthF, uMthG, uMthP, uMthR; uniform vec3 uMthZ;
uniform vec3 uFaceO, uFaceX, uFaceY, uHeadO, uHeadX, uHeadY; uniform vec4 uFaceK, uFaceE, uNoseP, uPadP, uHeadP, uHeadE, uHeadQ, uMthC, uOrca; uniform float uGillF, uDark;   /* uOrca: where along the body the flank patch starts and ends, and the same for the grey saddle */   /* uHeadP: head length, plan (1 cat, 2 shark, 3 whale, 4 fish), and the height of the line between back and belly at the back and at the tip of the head; uHeadE: where the eye is; uMthC: colour of the mouth's lining, and how dark the lips are */   // a painted face: its frame, head length, where the eye, ear, nose and whisker pad are   // a mouth: hinge + head length, the two lip planes, its corner, reach and width
uniform vec4 uEyeG[8], uEyeT[8]; uniform vec3 uEyeI; uniform mat3 uEyeM[8];   // the living eye: gaze + ball radius, lid shape, iris colour, head rotation
${NOISE}
float gBreak = 0.;   // how far stripes are broken into shorter marks here: set before pattern() is called
float pattern(vec3 q, float ax, float dv, out float m2) {
  m2 = 0.; float sc = uPScale;
  if (uPat == 1) { float w = fbm(q * .55 / sc) - .47, a = ax * 1.15 / sc + w * 2.4 * uPWarp + (vnoise(q * 1.7 / sc) - .5) * .5;
    float st = abs(fract(a) - .5) * 2., wd = .36 + .24 * vnoise(q * .4 + 11.) - .3 * smoothstep(.1, -.7, dv), mm = 1. - smoothstep(wd - .09, wd + .09, st);
    if (gBreak > 0.) mm *= mix(1., smoothstep(.3, .46, vnoise(q * (2.2 / sc) + floor(a) * 7.31)), gBreak);   // each stripe has its own gaps
    return mm; }
  if (uPat >= 2 && uPat <= 4) { vec3 id; vec2 f = voro(uPat == 4 ? q * .62 / sc + (fbm(q * .9) - .5) * .5 : q * 1.25 / sc, id);
    if (uPat == 4) { m2 = id.y * .35; return smoothstep(.07, .16, f.y - f.x); }
    float r = .2 + .16 * id.x;
    if (uPat == 2) return 1. - smoothstep(r - .05, r + .05, f.x);
    m2 = (1. - smoothstep(r - .1, r - .02, f.x)) * .55; return smoothstep(r + .2, r + .12, f.x) * smoothstep(r - .08, r, f.x) * step(.28, vnoise(q * 3.3 / sc + id * 9.)); }
  if (uPat == 5) { float a = ax * .8 / sc + (vnoise(q * .8) - .5) * .12, fr = fract(a); m2 = step(.5, fract(a * .5)); return smoothstep(.44, .5, fr) - smoothstep(.94, 1., fr); }
  if (uPat == 6) return clamp(smoothstep(.62, .72, vnoise(q * 5. / sc)) * .9 + smoothstep(.7, .8, vnoise(q * 11. / sc + 5.)) * .5, 0., 1.);
  if (uPat == 7) return 1. - smoothstep(.012, .06, abs(fbm(q * .9 / sc) - .47));
  if (uPat == 8) return smoothstep(.4, .58, fbm(q * .55 / sc));
  if (uPat == 9) return smoothstep(.5, .54, vnoise(q * .42 / sc + 3.) + .35 * (vnoise(q * 1.3 / sc) - .5));
  if (uPat == 10) { float a = ax * .55 / sc, fr = abs(fract(a) - .5) * 2., lat = 1. - smoothstep(-.2, 1., dv), dm = fr + lat * 1.5; m2 = smoothstep(.6, .5, dm); return smoothstep(.8, .72, dm); }
  return 0.;
}
// fine surface grain in one rigid frame: returns height (x) and tint (y)
vec2 micro(vec3 c, int surf) {
  vec3 fr = vFR;
  if (surf == 0) { vec3 cs = c - fr * dot(c, fr) * .86; float h = vnoise(cs * 46.) * .6 + vnoise(cs * 110.) * .4; return vec2(h, .86 + .28 * h); }
  if (surf == 1) { vec3 cw = c + fr * dot(c, fr) * 1.8; float rd = 1. - abs(2. * vnoise(cw * 7.) - 1.), fine = 1. - abs(2. * vnoise(cw * 19. + 3.) - 1.); float h = rd * rd * (.35 + uWrinkle * (.35 + 2.2 * clamp(vNF.w * 6., 0., 1.))) + fine * .25 + vnoise(c * 70.) * .12; return vec2(1. - h, .97 - .12 * rd * uWrinkle); }
  if (surf == 2 || surf == 6) { vec3 id; vec2 f = voro(surf == 2 ? (c - fr * dot(c, fr) * .35) * 13. : c * 5., id);
    if (surf == 2) { float e = smoothstep(0., .16, f.y - f.x); return vec2(e * (1. - .55 * f.x), (.78 + .34 * id.x) * (.55 + .45 * e)); }
    float cr = smoothstep(0., .07, f.y - f.x), h = fbm(c * 9.) * .7 + .3 * cr; return vec2(h, (.7 + .4 * fbm(c * 4. + 2.)) * (.45 + .55 * cr)); }
  if (surf == 3) { float u = dot(c, fr); vec3 cp = c - fr * u; float row = fract(u * 7. + vnoise(cp * 9.) * 1.3); float barb = vnoise((cp + fr * u * .1) * 90.); return vec2(row * .8 + barb * .2, .78 + .26 * row + .1 * barb); }
  if (surf == 4) { float h = vnoise(c * 26.) * .12 + vnoise(c * 80.) * .05; return vec2(.8 + h, .94 + .1 * h); }
  float h5 = vnoise(c * 22.) * .2 + vnoise(c * 60.) * .08; return vec2(.7 + h5, .95 + .08 * h5); }
float strand(vec3 c, float den) { vec3 q = c * den; ivec3 I = ivec3(floor(q)); vec3 r = h3(I); float d = length(fract(q) - .5 - (r - .5) * .5); return (1. - smoothstep(0., .5, d)) * (.45 + .55 * r.z); }
float shadowAt(vec3 w, vec3 n) { vec4 s = uLVP * vec4(w + n * .012 * uGirth, 1.); vec3 c = s.xyz * .5 + .5; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; float t = 1. / 1024., a = 0.; c.z -= .0015;
#ifdef FUR
  return mix(1., texture(uShadow, c), uShadowOn); }
#else
  a += texture(uShadow, c + vec3(-t, -t, 0.)); a += texture(uShadow, c + vec3(t, -t, 0.)); a += texture(uShadow, c + vec3(-t, t, 0.)); a += texture(uShadow, c + vec3(t, t, 0.)); return mix(1., a * .25, uShadowOn); }
#endif
vec3 heat(float x) { x = clamp(x, 0., 1.); return clamp(vec3(1.5 * x - .2, 1.4 - abs(x - .5) * 2.8, 1.2 - 1.6 * x), 0., 1.); }
vec3 tone(vec3 x) { x *= 1.05; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
void main() {
  vec3 W = vWA.xyz, N = normalize(vNF.xyz), V = normalize(uCam - W);
  if (!gl_FrontFacing) N = -N;
  float s = vBody.x, t = vBody.y, dv = vBody.z, reg = vBody.w, furL = vFlow.w;
  // grain frames: one rigid copy per bone slot (or plain rest space when that is switched off)
  vec3 Gs[4]; vec4 wg = vec4(1., 0., 0., 0.); Gs[0] = vR; Gs[1] = vR; Gs[2] = vR; Gs[3] = vR;
#ifndef LITE
  if (uGrain == 1) { Gs[0] = vG0; Gs[1] = vG1; Gs[2] = vG2; Gs[3] = vG3; wg = vWg * vWg; wg *= step(vec4(.03), wg); wg /= (wg.x + wg.y + wg.z + wg.w); }
#endif
  float front = uSplit > 0. ? 1. - smoothstep(uSplit - .012, uSplit + .012, s + (vnoise(vR / uGirth * 3.) - .5) * .03) : 0.;
  int surf = front > .5 ? uSurf2 : uSurf;
  // ── fur shells: decide strand coverage first, most fragments die here
  if (uShell > 0.) {
    // never let a strand get thinner than ~2 pixels: step the density down in octaves with distance
    float px = length(fwidth(vR / uGirth)), den = uFurDen * exp2(-max(0., ceil(log2(uFurDen * 1.15 * px))));
    float n = 0.; for (int i = 0; i < 4; i++) if (wg[i] > 0.) n += wg[i] * strand(Gs[i] / uGirth, den);
    if ((surf != 0 && surf != 3) || n < uShell * .92 + .04 || vMisc.x + vMisc.w > .35 || furL < .05) discard;
  }
  vec3 q = vR / uGirth; float ax = s * uBodyN + t * uLimbN;
  // ── debug views
#ifndef FUR
  if (uDebug == 8) { o = vec4(clamp(s * 1.6, 0., 1.), (clamp(floor(reg + .5), 0., 7.) + clamp(dv * .5 + .5, 0., .96)) / 8., clamp(furL * .5, 0., 1.), 1.); return; }   // for the coat check: body coordinate, region and up-ness, fur
  if (uDebug == 2) { float ar = length(cross(dFdx(vR), dFdy(vR))), aw = length(cross(dFdx(W), dFdy(W))); float e = log2(max(aw, 1e-12) / max(ar, 1e-12)); o = vec4(tone(heat(.5 + e * .9) * (.35 + .65 * max(dot(N, uSun), 0.) + .25)), 1.); return; }
  if (uDebug == 3) { vec3 c = vec3(.92, .3, .22) * vWg.x + vec3(.2, .62, .9) * vWg.y + vec3(.95, .78, .2) * vWg.z + vec3(.35, .8, .45) * vWg.w; o = vec4(tone(c * (.4 + .7 * max(dot(N, uSun), 0.))), 1.); return; }
  if (uDebug == 4) { vec3 c = .5 + .5 * cos(6.2832 * (ax * .25 + vec3(0., .33, .67))); c = mix(c, vec3(1.), .35 * step(.5, fract(ax * 2.))); c *= .55 + .45 * smoothstep(-.6, .6, dv); o = vec4(tone(c * (.4 + .7 * max(dot(N, uSun), 0.))), 1.); return; }
  if (uDebug == 5) { // grain test card: squares stay square when the frames are rigid
    float ck = 0.; for (int i = 0; i < 4; i++) { vec3 c = floor(Gs[i] / uGirth * 5.); ck += wg[i] * mod(c.x + c.y + c.z, 2.); }
    o = vec4(tone(mix(vec3(.12, .13, .15), vec3(.93, .9, .84), ck) * (.35 + .75 * max(dot(N, uSun), 0.))), 1.); return; }
#endif
  // ── colour: large pattern lives in body coordinates and stretches with the skin, as on a real animal
  // One coat for body and head. On the neck and head the stripe coordinate is measured from the tip of the nose instead of along the
  // spine, so the very bands that ring the neck bend round the face, and they pack closer as they near it. Far from the nose the two
  // measures agree, so there is no join to hide.
  float axP = ax; gBreak = uPBreak;
  if (uFaceK.y > 0. && reg < 2.5) { float Lh = uFaceK.y, rh = length(vR - uNoseP.xyz), r1 = Lh * .75, pk = 7.3 * exp(-rh / r1), wf = 1. - smoothstep(Lh * 2.4, Lh * 4., rh);
    axP = mix(ax, (rh - r1 * pk) / uGirth, wf); gBreak = mix(uPBreak, max(uPBreak, .85), smoothstep(1., 3.2, pk)); }   // marks sit five times closer at the brow than on the trunk, and get there by steps down the neck and chest
  float m2, m = pattern(q, axP, dv, m2);
  float limb = smoothstep(.03, .14, t);
  m *= mix(1., limb, uLimbOnly);
  if (uTailRings > 0. && reg > 2.5 && reg < 3.5) { float fr = fract(s * uBodyN * 1.1); m = max(m, smoothstep(.42, .5, fr) - smoothstep(.92, 1., fr)); }
  // Where the dark back gives way to the pale belly. On the trunk that is read off the slope of the skin. A built head is full of
  // small shapes whose undersides would each turn pale, so there the line is drawn at a height along the head instead.
  float csA = -dv - uBellyAt; vec3 hp = vec3(0.); float hOn = 0.;   /* uBellyAt: how far round the body the pale belly reaches. .5 is a third of the way up the side; a killer whale's white stays underneath */
  if (uHeadP.x > 0.) { vec3 hd3 = (vR - uHeadO) / uHeadP.x; hp = vec3(dot(hd3, uHeadX), dot(hd3, uHeadY), abs(dot(hd3, uMthZ)));
    if (uHeadP.y > 1.5 && uHeadP.z < 5.) { hOn = smoothstep(-.12, .1, hp.x) * step(reg, 2.5); csA = mix(csA, -.1 + (mix(uHeadP.z, uHeadP.w, clamp(hp.x, 0., 1.)) - hp.y) * 6., hOn); } }
  // A killer whale's white comes up off the belly in one place: a lobe on the flank behind the dorsal fin, sweeping up and back.
  if (uHeadP.y > 2.5 && uHeadP.y < 3.5 && uHeadQ.w > 0. && reg < .5 + 3.) { float u = clamp((s - uOrca.x) / (uOrca.y - uOrca.x), 0., 1.), rise = smoothstep(0., .7, u), cap = sqrt(max(0., 1. - pow(max(0., (u - .72) / .28), 2.)));   /* it leaves the belly low, climbs toward the tail, and ends in a round nose */
      csA += step(uOrca.x, s) * step(s, uOrca.y) * (1.02 * rise * cap - .35 * (1. - cap)) * step(reg, 3.5) * (1. - hOn); }
  float cs = smoothstep(-.1 - mix(.9, .05, uSharp), -.1 + mix(.9, .05, uSharp), csA + (vnoise(q * 1.3) - .5) * .25 * (1. - uSharp * .5)) * uCounter;
  if (uPat != 5 && uPat != 10) m *= 1. - .85 * cs;
  vec3 base = mix(uC0.rgb, uC0b.rgb, front);
  vec3 col = mix(base, uC2.rgb, m * uPCon);
  if (uPat == 5 && uC3.a > 0.) col = mix(col, uC3.rgb, m * m2);
  if (uPat == 3) col = mix(col, uC2.rgb * 1.6 + base * .3, m2 * (1. - m) * .5);
  if (uPat == 4) col *= 1. - m2 * m;
  if (uPat == 10) col = mix(col, uC1.rgb * .9, m2);
  col = mix(col, uC1.rgb, cs * (1. - front * .6)); vec3 plainC = mix(base, uC1.rgb, cs * (1. - front * .6));   // the same coat without its marks
  if (uCh.a > 0.) col = mix(col, uCh.rgb, 1. - smoothstep(uSH - .01, uSH + .02, s + (vnoise(q * 4.) - .5) * .02));
  if (uCt.a > 0.) col = mix(col, uCt.rgb, smoothstep(uST - .01, uST + .02, s) * step(2.5, reg) * step(reg, 3.5));
  if (uCb.a > 0.) col = mix(col, uCb.rgb, (1. - smoothstep(.22, .45, furL)) * (1. - vMisc.x));
  float pts = max(limb * smoothstep(.42, .7, t) * step(3.5, reg) * step(reg, 5.5), smoothstep(1.5, 2.4, furL));
  col = mix(col, uC2.rgb, uPoints * pts);
  // ── the face. It wears the animal's own coat: the stripes above are the body's, bent round the nose. What the skull adds is where
  // they may not go (the bridge of the nose, round the eyes, the muzzle), white on the whisker pads, chin, cheeks and over the eyes,
  // a row of spots where each whisker grows, and a bare nose.
  float bare = 0.;
  if (uFaceK.y > 0. && reg > 1.5 && reg < 2.5) {
    vec3 fp = (vR - uFaceO) / uFaceK.y; float fx = dot(fp, uFaceX), fy = dot(fp, uFaceY), az = abs(dot(fp, uMthZ)), n1 = vnoise(fp * 9.), n2 = vnoise(fp * 23. + 5.);
    vec3 pf = vec3(fx, fy, az), e = vec3(uFaceK.z, uFaceK.w, uFaceE.x); float below = dot(vR - uMthJ.xyz, uMthB.xyz) / uFaceK.y;
    float ny0 = dot(uNoseP.xyz - uFaceO, uFaceY) / uFaceK.y, wPad = 1. - smoothstep(uPadP.w * 1.05, uPadP.w * 1.5, length((pf - uPadP.xyz) * vec3(1., 1.1, 1.)) + (n1 - .5) * .04);
    wPad = max(wPad, smoothstep(uPadP.x - uPadP.w * 1.3, uPadP.x - uPadP.w * .7, fx) * smoothstep(ny0 + .035, ny0 - .02, fy + (n1 - .5) * .03) * (1. - smoothstep(uPadP.z + uPadP.w * .9, uPadP.z + uPadP.w * 1.4, az)));   // and the whole front of the muzzle below the top of the nose
    float wJaw = smoothstep(.0, -.04, below) * smoothstep(.3, .5, fx);
    float wChk = max(smoothstep(-.03, -.14, fy + (n1 - .5) * .06), .8 * smoothstep(.04, -.07, fy + (n1 - .5) * .08) * smoothstep(.12, .2, az)) * (1. - smoothstep(.74, .86, fx)) * smoothstep(.12, .3, fx);   // under the jaw line, and the cheeks below the eyes
    vec3 db = (pf - (e + vec3(-.01, .06, .0))) / vec3(1.3, .75, 1.5); float wBrow = 1. - smoothstep(.028, .055, length(db) + (n2 - .5) * .025), wTear = 1. - smoothstep(.025, .055, length(pf - (e + vec3(.035, -.065, -.02))));
    float white = max(max(wPad, wJaw), max(wChk, max(wBrow * .8, wTear * .7)));
    // where the coat's marks may run: the forehead and crown from the brow up, the temples and cheeks, and all of the back of the skull
    float rho = length(vec3(fx - .95, (fy + .05) * 1.05, az * .9)) + (n1 - .5) * .06;
    float wh = max(smoothstep(.3, .36, rho) * smoothstep(.1, .15, fy) * (1. - wBrow * .6), smoothstep(.36, .44, rho) * smoothstep(.15, .21, az) * (1. - smoothstep(.6, .68, fx))) * (1. - wPad) * (1. - .75 * smoothstep(.0, -.05, below));
    wh = max(wh, 1. - smoothstep(.22, .34, fx));
    vec3 fc = mix(plainC * (1. - .2 * smoothstep(.5, .9, fx) * (1. - smoothstep(.05, .14, az))), uC1.rgb, white);
    if (uPat == 1) fc = mix(fc, uC2.rgb, m * uPCon * wh); else fc = mix(fc, col, wh * (1. - white));   // stripes cross the white of the cheeks; spots and rosettes stop at it
    { // the dark line that runs from the inner corner of each eye down beside the nose, and the one that trails back from the outer corner
      vec3 a0 = e + vec3(.03, -.02, -.035), a1 = vec3(uPadP.x - .06, uPadP.y + .13, uPadP.z * .6), ab = a1 - a0; float h = clamp(dot(pf - a0, ab) / dot(ab, ab), 0., 1.), d1 = length(pf - a0 - ab * h);
      vec3 c0 = e + vec3(-.035, .0, .035), c1 = e + vec3(-.13, -.03, .1), cd = c1 - c0; float h2 = clamp(dot(pf - c0, cd) / dot(cd, cd), 0., 1.), d2 = length(pf - c0 - cd * h2);
      fc = mix(fc, uC2.rgb, max((1. - smoothstep(.006, .016, d1)) * (1. - .5 * h), (1. - smoothstep(.007, .018, d2)) * (1. - .4 * h2)) * .9 * uFaceE.w); }
    if (uMthP.z > 0.) { float de = length(pf - vec3(uFaceE.y, uFaceE.z, uFaceK.x)), er = uMthP.z;   // ears: pale inside, dark at the rim
      fc = mix(fc, uC1.rgb * .85, (1. - smoothstep(er * .5, er * .75, de)) * .85); fc = mix(fc, uC2.rgb, smoothstep(er * .6, er * .85, de) * (1. - smoothstep(er * 1.2, er * 1.45, de)) * .8); }
    // a few rows of dark spots on each pad, one where each whisker grows
    vec2 g = vec2(fx * 28., (fy - uPadP.y) * 30. + .5); float row = floor(g.y); g.x += .5 * mod(row, 2.);
    float spot = (1. - smoothstep(.1, .17, length(fract(g) - .5))) * wPad * smoothstep(.03, .055, az) * step(abs(row), 1.6) * step(abs(fx - uPadP.x + uPadP.w * .1), uPadP.w * .62) * step(.0, below);
    fc = mix(fc, uC2.rgb + .015, spot * .9);
    // the nose: a bare pad on the front of it, widest at the top and narrowing to the cleft of the lip, dark at its rim
    vec3 dq = (vR - uNoseP.xyz) / uNoseP.w; float qx = dot(dq, uFaceX), qy = dot(dq, uFaceY), qz = abs(dot(dq, uMthZ)), wd = .95 - .5 * clamp(.2 - qy, 0., 1.), dn = max(qz / wd, max((qy - .1) / .42, (-qy - .35) / .5));
    float np = (1. - smoothstep(.9, 1., dn)) * smoothstep(.05, .2, qx); fc = mix(fc, mix(vec3(.46, .25, .25), vec3(.07, .04, .04), smoothstep(.6, .95, dn)), np); bare = np;
    if (uSnarl > 0.) fc *= 1. - .62 * uSnarl * smoothstep(.56, .68, fx) * (1. - smoothstep(.86, .92, fx)) * (1. - smoothstep(.08, .17, az)) * smoothstep(ny0 - .02, ny0 + .06, fy) * smoothstep(.55, .92, sin(fx * 118. - az * 70. + n1 * 2.) * .5 + .5);   // a snarl creases the bridge of the nose: a few folds, bent back at the sides
    float ph = (1. - smoothstep(.006, .014, az)) * smoothstep(.86, .9, fx) * step(qy, -.6) * step(.0, below);   // the cleft under the nose
    fc = mix(fc, vec3(.04, .03, .03), ph * .85);
    col = mix(col, fc, smoothstep(.0, .14, fx)); }
  // ── the mouth: between the two lip planes the skin is bare. Dark lips along the edges, wet pink inside, darker toward the throat.
  if (uDark > 0.) col = mix(col, col * vec3(.36, .24, .24) + vec3(.02, .0, .0), uDark * .85);   // an octopus darkens all over when it threatens
  // ── what the water animals' heads carry besides their coat
  if (uHeadP.y > 1.5 && uHeadP.y < 2.5) {   // shark: five long gill slits ahead of the pectoral fin, and the pores of the snout
    float gy = (hp.y + .02) / uHeadQ.z, gm = (1. - smoothstep(.8, 1.05, abs(gy))) * smoothstep(.12, .2, hp.z);
    for (int i = 0; i < 5; i++) { float gx = uHeadQ.x - uHeadQ.y * float(i) - .035 * gy * gy - .012 * gy, d = abs(hp.x - gx), wd = .0045 * (1. + 2.2 * uGillF) * (1. - .6 * abs(gy));
      float ln = (1. - smoothstep(wd, wd * 2.2, d)) * gm; col = mix(col, mix(vec3(.05, .06, .07), vec3(.5, .16, .15), uGillF * (1. - smoothstep(0., wd, d))), ln * .85);
      col *= 1. + .1 * gm * (smoothstep(wd * 2., wd * 7., hp.x - gx) - 1.) * step(0., hp.x - gx) + .06 * gm * (1. - smoothstep(wd * 2., wd * 6., gx - hp.x)) * step(0., gx - hp.x); }   // a soft shadow ahead of each slit, a lit edge behind
    if (hp.x > .6) { vec3 g = vR / uHeadP.x * 34.; vec3 c = floor(g), f = fract(g) - .5; float h1 = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      col *= 1. - .5 * step(.62, h1) * (1. - smoothstep(.09, .16, length(f - (h1 - .5) * .4))) * smoothstep(.62, .78, hp.x) * (1. - smoothstep(.95, 1., hp.x)); } }
  if (uHeadP.y > 3.5 && uHeadP.y < 4.5) {   // fish: the rear edge of the gill cover, and the red of the gills when it lifts
    float gy = hp.y / uHeadQ.y, ex = uHeadQ.x + .09 * gy * gy, on = (1. - smoothstep(.85, 1.05, abs(gy))) * smoothstep(.1, .16, hp.z);
    col *= 1. - .4 * (1. - smoothstep(.005, .016, abs(hp.x - ex))) * on;
    col = mix(col, vec3(.5, .09, .09), .85 * uGillF * on * smoothstep(ex - .17, ex - .04, hp.x) * (1. - smoothstep(ex - .012, ex + .005, hp.x)));
    float lp = smoothstep(.9, .95, hp.x) * (1. - smoothstep(.02, .05, abs(hp.y + .05))); col = mix(col, col * vec3(1.08, .86, .82) + .04, lp * .5); }   // fleshy lips
  if (uHeadP.y > 2.5 && uHeadP.y < 3.5 && uHeadQ.w > 0. && reg < 3.5) col = mix(col, vec3(.3, .33, .37), .42 * smoothstep(uOrca.z, uOrca.z + .025, s + .03 * dv) * (1. - smoothstep(uOrca.w - .05, uOrca.w, s + .06 * dv)) * smoothstep(.15, .45, dv) * (1. - cs));   // the grey saddle behind the dorsal fin
  if (uHeadP.y > 2.5 && uHeadP.y < 3.5 && uHeadQ.w > 0. && reg < 2.5) {   // whale: a white oval behind and above the eye
    vec2 pd = vec2(hp.x - uHeadE.x - uHeadQ.x, hp.y - uHeadE.y - uHeadQ.y); pd = vec2(pd.x * .985 + pd.y * .17, pd.y * .985 - pd.x * .17);   // it rises a little toward the back
    float pe = length(pd / uHeadQ.zw) + (vnoise(vR / uHeadP.x * 14.) - .5) * .08; col = mix(col, uC1.rgb, (1. - smoothstep(.94, 1.04, pe)) * smoothstep(.1, .16, hp.z)); }
  if (uMthG.w > .5 && reg > 1.5 && reg < 2.5) { vec3 dm = vR - uMthJ.xyz; float a = dot(dm, uMthA.xyz), b = dot(dm, uMthB.xyz), fw = max(dot(dm, uMthF.xyz), dot(dm, uMthG.xyz)), wz = abs(dot(dm, uMthZ)), band = uMthJ.w * .017;
    // On an animal without lips the whole hollow counts, throat included: whatever lies between the jaws, inside the width of the
    // mouth, and faces into it (down from the roof, up from the floor).
    float zin = uMthR.z * (.12 + .88 * pow(clamp((uMthR.x - fw) / max(uMthR.x - uMthR.y, 1e-5), 0., 1.), uMthR.w)) * .97 - uMthJ.w * .008;   // half the width of the mouth here, out to the lips
    float inner = (uMthC.w < .5 && fw > 0. && wz < zin && ((a + b > 0.) ? dv < -.2 : dv > .2)) ? 1. : 0., bm = band + inner * uMthJ.w * .07;
    if ((uMthC.w > .5 ? fw > uMthA.w : inner > .5) && fw < uMthB.w && wz < uMthF.w && a < bm && b > -bm) {   /* with lips: everything between them forward of the corner. Without: only the hollow itself, so the rims of the jaws keep their skin */
      float inw = smoothstep(0., band * .3, -a) * smoothstep(0., band * .3, b) * (1. - smoothstep(uMthP.x - band * .4, uMthP.x, wz)) * (1. - smoothstep(uMthP.y - band * .4, uMthP.y, fw));
      float deep = clamp((uMthP.y - fw) / max(uMthP.y - uMthA.w, 1e-5), 0., 1.3), edge = 1. - smoothstep(band * .55, band, max(a, -b));
      inw = max(inw, inner * (1. - smoothstep(uMthP.y - band * .4, uMthP.y, fw))); edge = max(edge, inner);
      vec3 lin = mix(uMthC.rgb, uMthC.rgb * vec3(.27, .17, .18), min(deep * deep, 1.)) * (.85 + .3 * vnoise(vR / uMthJ.w * 40.)) * (1. - .75 * smoothstep(1., 1.3, deep));
      col = mix(col, mix(mix(col, vec3(.03, .022, .022), uMthC.w), lin, inw), edge); bare = max(bare, edge); } }
  if (uShell > 0. && bare > .35) discard;
  // ── grain: evaluated per rigid frame and cross-faded, so it cannot stretch
#ifdef FUR
  vec2 mc = vec2(.5, 1.);   // a strand is its own grain
#else
  vec2 mc = vec2(0.); for (int i = 0; i < 4; i++) if (wg[i] > 0.) mc += wg[i] * micro(Gs[i] / uGirth, surf);
#endif
  float hgt = mc.x; col *= mc.y;
  float rough = surf == 4 ? .16 : surf == 5 ? .12 : surf == 2 ? .34 : surf == 6 ? .85 : surf == 3 ? .5 : surf == 0 ? .62 : .6;
  rough = mix(rough, rough * .45, uGloss * .6); float spec0 = .04 + .05 * uGloss, wrap = surf == 4 || surf == 6 ? 0. : .28, emis = 0.;
  rough = mix(rough, .3, bare); spec0 = mix(spec0, .07, bare);
  if (surf == 4 && uSeg > 0. && reg < 3.5) { float g = abs(fract(s * uSeg) - .5) * 2.; float gr = smoothstep(.0, .1, g); col *= .55 + .45 * gr; hgt *= gr; }
#if !defined(LITE) && !defined(FUR)
  if (surf == 6 && uCracks > 0.) { vec3 id; vec2 f = voro(q * 1.1, id); emis += (1. - smoothstep(0., .028, f.y - f.x)) * uCracks * (.4 + .6 * vnoise(q * 1.7 + uTime * .2)); }
#endif
  // keratin, membranes, feather sheets
  float eye = 0.; vec4 eyeA = vec4(0.); vec3 eyeB = vec3(0.);
#ifdef FUR
  for (int i = 0; i < 8; i++) { if (i >= uNEye) break; if (uEyeU[i].w > -.5) { float de = length(vR - uEyeC[i].xyz) / (uEyeC[i].w * min(uEyeU[i].w, 1.6) * .9); if (de < 2.6 && uShell > smoothstep(1.2, 2.6, de)) discard; } }   // fur shortens toward the eyes and stops at the lids
#endif
#ifdef FUR
  float ker = 0., mem = vMisc.y;
#else
  float ker = vMisc.x; vec3 kc = uCk.rgb * (.75 + .35 * vnoise(q * vec3(4., 30., 4.)));
  col = mix(col, kc, ker); rough = mix(rough, .28, ker); wrap = mix(wrap, 0., ker);
  float mem = vMisc.y, fea = vMisc.z;
  if (fea > .2) { float fz = vR.z / uGirth * 5.5 + .2 * vnoise(q * 2.), ln = abs(fract(fz) - .5) * 2.; float gap = smoothstep(0., .14, ln); col = mix(col, col * (.62 + .38 * gap) * (.93 + .1 * fract(floor(fz) * .37)) * (.9 + .16 * vnoise(vec3(q.x * 30., q.y, floor(fz)))), fea); hgt = mix(hgt, gap, fea * .7); }
  else col = mix(col, col * vec3(.82, .7, .66) + uC2.rgb * .08, mem * (1. - fea));
  // ── decals in rest space: eyes, nostrils, mouth line (crisp at any mesh density)
  if (uShell <= 0.) {
  for (int i = 0; i < 8; i++) { if (i >= uNEye) break; vec3 d = vR - uEyeC[i].xyz; float l = length(d), r = uEyeC[i].w; if (l < r * 1.18) {
    vec3 n = d / max(l, 1e-6); float ca = dot(n, normalize(uEyeD[i].xyz)); float lid = smoothstep(r * 1.18, r * 1.0, l);
    if (uEyeU[i].w > -.5 && uDebug < 2) {
      if (uEyeS[i].w >= 0.) { // A lidded eye. The lids are this very skin; between them the eyeball shows, lying a little way behind.
        // It is found by following the line of sight to a ball set into the head, so it sits at its true depth whatever the mesh can resolve.
        vec3 g = normalize(uEyeD[i].xyz), rt = normalize(cross(uEyeU[i].xyz, g)), up = cross(g, rt); vec4 T = uEyeT[i];
        float x = dot(d, rt) / r * T.z, y = dot(d, up) / r - T.y * x;                       // x: inner corner (-) to outer (+), which sits higher by the slant
        float qq = min(1., x * x / (x < 0. ? 1.05 : .8)), top0 = 1.2 * T.x * pow(1. - qq, .6), bot = -.8 * T.x * pow(1. - qq, .85), top = mix(bot, top0, uEyeS[i].w), dd = min(top - y, y - bot);
        if (T.x < 0.) { dd = .95 - length(vec2(x, y)); top = 9.; }                           // no lids (fish, snake, shark): a round window in the skin
        if (dd > 0.) {
          // Lids lie on the eyeball and follow its curve, so what shows between them is the front cap of the ball and nothing else, from any
          // angle: a sunken eye is one whose whole socket is pressed into the head, never a ball at the bottom of a hole.
          float Rb = uEyeG[i].w; vec3 dp = d - g * dot(d, g), gz = normalize(uEyeG[i].xyz); float hq = 1. - dot(dp, dp) / (Rb * Rb);
          vec3 ec = vec3(.035, .02, .018), eN = uEyeM[i] * g, sky = vec3(0.); float gl = 0., glow = 0.;   // past the ball, in the corners: dark wet flesh
          if (hq > 0.) { vec3 nE = dp / Rb + g * sqrt(hq), rg = normalize(cross(uEyeU[i].xyz, gz)), ug = cross(gz, rg); float c2 = dot(nE, gz), ex = dot(nE, rg), ey = dot(nE, ug), P = T.w, rr = length(vec2(ex, ey)), pc = uEyeD[i].w;
            float pup = pc > 2.5 ? (1. - smoothstep(.17 * P, .23 * P, abs(ey))) * (1. - smoothstep(.5 * P, .6 * P, abs(ex))) : pc > .5 ? (1. - smoothstep(.08 * P, .14 * P, abs(ex))) * (1. - smoothstep(.5 * P, .6 * P, abs(ey))) : 1. - smoothstep(.31 * P, .35 * P, rr);
            pup *= step(.3, c2);
            vec3 iris = uEyeI * (.55 + .7 * vnoise(nE * 24.)) * (.5 + .5 * smoothstep(.74, 1., c2)); iris *= .35 + .65 * smoothstep(.74, .857, c2);   // darker toward its rim
            ec = mix(vec3(.1, .08, .07), iris, smoothstep(.71, .76, c2)); ec = mix(ec, vec3(.008), pup);   // animals show almost no white
            eN = uEyeM[i] * nE; vec3 Nc = uEyeM[i] * normalize(gz + (nE - gz * c2) * 1.8), Rf = reflect(-V, Nc);   // the cornea bulges more sharply than the globe
            gl = pow(max(dot(Nc, normalize(uSun + V)), 0.), 420.) * 2.; sky = uSkyC * (.2 * smoothstep(.2, .9, Rf.y) + .12 * pow(1. - max(dot(Nc, V), 0.), 4.)); glow = 1. - pup;   /* a wet eye mirrors the sky in its upper half */ ec += iris * uEyeGlow * 2.2 * glow; }
          float shd = (1. - .6 * smoothstep(top - .5 * abs(T.x), top, y)) * mix(.45, 1., smoothstep(0., .16, dd));   // the upper lid shades the top of the eye; the lid edges shade its margin
          eyeA = vec4(ec * mix(uGndC, uSkyC, .5 + .5 * eN.y) * .7 * shd + sky * shd, 1.); eyeB = (ec * max(dot(eN, uSun), 0.) * .85 + gl) * uSunC * shd; }
        float rim = 1. - smoothstep(0., T.x < 0. ? .1 : .2, -dd); col = mix(col, vec3(.02, .015, .012), rim * (T.x < 0. ? .6 : .88)); rough = mix(rough, .4, rim);   // the dark, bare margin of the lids
      } else if (l < r * uEyeU[i].w) discard;                                                       // other kinds: the skin simply steps aside
      continue; }   // a real eye is modelled here: the skin steps aside for it
    float pup = uEyeD[i].w > .5 && uEyeD[i].w < 1.5 ? smoothstep(.2, .1, abs(dot(n, vec3(0., 1., 0.)))) * smoothstep(.2, .5, ca) : smoothstep(.86, .9, ca);
    vec3 iris = uCe.rgb * (.55 + .8 * vnoise(n * 22.)) * smoothstep(.2, .55, ca); iris = mix(iris, vec3(.01), pup); iris = mix(vec3(.015, .012, .01), iris, smoothstep(.1, .3, ca));
    if (uEyeD[i].w > 1.5 && uEyeD[i].w < 2.5) { vec3 id; vec2 f = voro(n * 9., id); iris = uCe.rgb * (.62 + .3 * smoothstep(0., .25, f.y - f.x)) * (.55 + .45 * smoothstep(-.4, .7, ca)); iris = mix(iris, vec3(.02), smoothstep(.95, .975, ca) * .85); }   // compound eye: facets and a pseudopupil, no iris
    col = mix(col * .35, iris, lid); eye = lid; emis += lid * (1. - pup) * uEyeGlow; } }
  for (int i = 0; i < 8; i++) { if (i >= uNSpot) break; float l = length(vR - uSpot[i].xyz); col *= 1. - .85 * (1. - smoothstep(uSpot[i].w * .7, uSpot[i].w * 1.1, l)); }
  if (reg > 1.4 && reg < 2.6) for (int i = 0; i < 4; i++) { if (i >= uNMou) break; float a = dot(uMouA[i].xyz, vR), dd = abs(dot(uMouN[i].xyz, vR - uMouP[i].xyz)), w = uMouA[i].w;
    col *= 1. - .8 * (1. - smoothstep(w * .5, w, dd)) * smoothstep(uMouP[i].w - w, uMouP[i].w + w, a) * (1. - smoothstep(uMouN[i].w - w, uMouN[i].w, a)); }
  }
  rough = mix(rough, .06, eye); spec0 = mix(spec0, .08, eye); wrap *= 1. - eye;
  if (uDebug == 9) { o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.); return; }
  if (uDebug == 1) { col = vec3(.74, .7, .66); rough = .6; hgt = .5; emis = 0.; wrap = .2; }
  // ── bump from the grain height
  if (uShell <= 0. && eye < .5) { vec3 dpx = dFdx(W), dpy = dFdy(W); float hx = dFdx(hgt), hy = dFdy(hgt); vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
    float fade = 1. - smoothstep(.25, .7, fwidth(hgt) * 1.2); vec3 gr = sign(det) * (hx * r1 + hy * r2); N = normalize(abs(det) * N - gr * uBump * .014 * uGirth * fade * (1. - ker * .6)); }
#endif
  // ── light
  float ndl = dot(N, uSun), ndv = max(dot(N, V), 1e-3), sh = shadowAt(W, normalize(vNF.xyz)), ao = uShell > 0. ? .8 + .2 * uShell : mix(.35, 1., vWA.w);
  vec3 H = normalize(uSun + V); float ndh = max(dot(N, H), 0.), a2 = rough * rough * rough * rough, den = ndh * ndh * (a2 - 1.) + 1.;
  float F = spec0 + (1. - spec0) * pow(1. - max(dot(H, V), 0.), 5.), sp = a2 / (3.1416 * den * den) * F * .25 / (ndv * .6 + .4);
  vec3 amb = mix(uGndC, uSkyC, N.y * .5 + .5) * ao;
  vec3 lit = col * (amb + uSunC * max(0., (ndl + wrap) / (1. + wrap)) * sh * mix(.8, 1., ao));
  lit += uSunC * min(sp, 6.) * max(ndl, 0.) * sh;
  if (surf == 0 && ker < .5) { vec3 T = normalize(vFlow.xyz + N * .25); float th = dot(T, H); lit += uSunC * col * pow(max(0., 1. - th * th), 18.) * .35 * sh * (.4 + .6 * uGloss); }
  float fres = pow(1. - ndv, 4.); lit += uSkyC * fres * (.12 + .5 * uGloss) * ao;
#ifndef FUR
  if (uIrid > 0. && uShell <= 0.) lit += (.5 + .5 * cos(6.2832 * (ndv * 1.6 + vec3(0., .33, .67) + vnoise(q * 2.) * .5))) * uIrid * .32 * (fres * .8 + .2) * (ao * .7 + .3);
#endif
  lit += uSunC * col * vec3(1., .55, .4) * max(0., -ndl) * mem * .7;
  if (uWater == 1) { float ca = vnoise(vec3(W.xz * 2.2 / uGirth * .25 + uTime * .35, uTime * .5)) ; lit += col * uSunC * smoothstep(.55, .85, ca) * max(N.y, 0.) * .55; }
  // glow: pattern-bound light, optionally pulsing down the body in step with the stride
  if (uGlow > 0. || emis > 0.) { float pu = uPulse > 0. ? mix(1., .25 + .75 * pow(.5 + .5 * cos(6.2832 * (uPhase - ax * uWaveN)), 3.), uPulse) : 1.; lit += uCg.rgb * (uGlow * m * pu * 1.8 + emis * 2.2 * (uGlow > 0. || uEyeGlow > 0. ? 1. : 0.)); }
  if (uShell > 0.) lit *= .8 + .2 * uShell;
#ifndef FUR
  if (eyeA.a > .5) lit = eyeA.rgb * mix(.6, 1., ao) + eyeB * sh;
#endif
  if (uWater == 1) { float fd = length(uCam - W); lit = mix(lit, uFogC, 1. - exp(-fd * .035 / uGirth * .2)); }
  o = vec4(tone(lit), uAlpha);
}`;
const VS_GROUND = `#version 300 es
precision highp float; layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uCen; uniform float uR; out vec3 vW;
void main() { vW = vec3(uCen.x + aP.x * uR, 0., uCen.z + aP.y * uR); gl_Position = uVP * vec4(vW, 1.); }`;
const FS_GROUND = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vW; out vec4 o;
uniform vec3 uCam, uSun, uSunC, uSkyC, uFogC, uCen, uGnd; uniform vec2 uOff; uniform float uR, uGrid, uGirth, uShadowOn; uniform mat4 uLVP; uniform sampler2DShadow uShadow;
uniform vec4 uFeet[24], uTrack; uniform int uNFeet; uniform vec3 uBlob;
${NOISE}
vec3 tone(vec3 x) { x *= 1.05; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
void main() {
  vec2 g = vW.xz + uOff; float n = fbm(vec3(g * 1.3 / uGirth * .2, 0.)), n2 = vnoise(vec3(g * 9. / uGirth * .2, 3.));
  vec3 col = uGnd * (.82 + .32 * n) * (.94 + .12 * n2);
  col *= 1. - .25 * smoothstep(.78, .9, vnoise(vec3(g * 26. / uGirth * .2, 7.)));
  vec2 gg = abs(fract(g / uGrid) - .5) * uGrid, fw = fwidth(g) * 1.2; float ln = max(1. - smoothstep(0., fw.x, .5 * uGrid - gg.x), 1. - smoothstep(0., fw.y, .5 * uGrid - gg.y));
  col = mix(col, col * 1.5 + .03, ln * .22);
  float fp = 0.; if (abs(vW.x - uBlob.x) < uBlob.y * 6. && abs(vW.z - uCen.z) < uBlob.y * 6.) for (int i = 0; i < 24; i++) { if (i >= uNFeet) break; vec4 f = uFeet[i]; float d = length(g - f.xy) / f.z; fp = max(fp, (1. - smoothstep(.55, 1., d)) * f.w); }
  col *= 1. - .55 * fp;
  if (uTrack.w > 0.) { float zt = uTrack.x * sin(uTrack.y * g.x + uTrack.z); float d = abs(g.y - zt) / uTrack.w; col *= 1. - .5 * (1. - smoothstep(.4, 1., d)) * step(vW.x, uBlob.z); }
  vec4 s = uLVP * vec4(vW, 1.); vec3 c = s.xyz * .5 + .5; float sh = 1.;
  if (c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1. && c.z < 1.) { float t = 1.5 / 1024.; c.z -= .001; sh = (texture(uShadow, c + vec3(-t, -t, 0.)) + texture(uShadow, c + vec3(t, -t, 0.)) + texture(uShadow, c + vec3(-t, t, 0.)) + texture(uShadow, c + vec3(t, t, 0.)) + texture(uShadow, c)) * .2; sh = mix(1., sh, uShadowOn); }
  vec3 lit = col * (uSkyC * .9 + uSunC * max(uSun.y, 0.) * sh);
  float d = length(vW.xz - uCen.xz) / uR; lit = mix(lit, uFogC, smoothstep(.25, .95, d));
  o = vec4(tone(lit), 1.);
}`;
const VS_SKY = `#version 300 es
layout(location=0) in vec2 aP; out vec2 vU; void main() { vU = aP; gl_Position = vec4(aP, .9999, 1.); }`;
const FS_SKY = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform vec3 uTop, uFogC, uBot; uniform float uTime; uniform int uWater;
vec3 tone(vec3 x) { x *= 1.05; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
void main() { float y = vU.y; vec3 c = y > 0. ? mix(uFogC, uTop, pow(y, .8)) : mix(uFogC, uBot, pow(-y, .7));
  if (uWater == 1) { float r = .5 + .5 * sin(vU.x * 9. + y * 3. + uTime * .3) * sin(vU.x * 23. - uTime * .2); c += uTop * .5 * r * smoothstep(-.2, 1., y) * .5; }
  c *= 1. - .25 * dot(vU, vU) * .5; float dn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); o = vec4(tone(c) + (dn - .5) / 255., 1.); }`;
const VS_LINE = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uPt; out vec4 vC; void main() { vC = aC; gl_Position = uVP * vec4(aP, 1.); gl_PointSize = uPt; }`;
const FS_LINE = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o; void main() { o = vC; }`;
const VS_DUST = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; uniform mat4 uVP; uniform vec3 uCen, uBox; uniform vec2 uOff; uniform float uPx; out float vA;
void main() { vec3 p = aP.xyz * uBox; p.x = mod(p.x - uOff.x + uBox.x * .5, uBox.x) - uBox.x * .5; p.z = mod(p.z - uOff.y + uBox.z * .5, uBox.z) - uBox.z * .5; p += uCen; gl_Position = uVP * vec4(p, 1.); gl_PointSize = uPx * (.4 + aP.w) / gl_Position.w; vA = .25 + .5 * aP.w; }`;
const FS_DUST = `#version 300 es
precision mediump float; in float vA; out vec4 o; uniform vec3 uCol; void main() { vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(d)) * vA; o = vec4(uCol * a, a); }`;

const M4 = {
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(l, r, b, t, n, f) { const o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(e, c, u) { const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x), o = new Float32Array(16); o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2]; o[12] = -dot(x, e); o[13] = -dot(y, e); o[14] = -dot(z, e); o[15] = 1; return o; },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
};
CH.M4 = M4;
const lin = c => HEX(c).map(x => Math.pow(x, 2.2));
const SURF_ID = { fur: 0, hide: 1, scales: 2, feathers: 3, chitin: 4, slick: 5, stone: 6 }, PAT_ID = { none: 0, stripes: 1, spots: 2, rosettes: 3, patches: 4, bands: 5, speckle: 6, marble: 7, dapple: 8, blotch: 9, diamonds: 10 };

CH.createRenderer = function (canvas, opt) {
  opt = opt || {}; const level = opt.level || 0, useTF = level < 2, defs = (level >= 1 ? '#define LITE\n' : '') + (level >= 2 ? '#define PLAIN\n#define DIRECT\n' : ''), V = src => src.replace('#version 300 es\n', '#version 300 es\n' + defs);
  const gl = canvas.getContext('webgl2', { antialias: opt.aa !== false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs, tfv) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); if (tfv) gl.transformFeedbackVaryings(p, tfv, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const pDeform = useTF ? prog(V(VS_DEFORM), '#version 300 es\nprecision mediump float; void main() {}', ['tPA', 'tNF', 'tG0', 'tG1', 'tG2', 'tG3', 'tFl']) : null, tf = useTF ? gl.createTransformFeedback() : null, pGen = prog(VS_SKY, FS_GEN);
  let pFur = null; const furProg = () => pFur || (pFur = prog(V(VS_BODY), V(FS_BODY).replace('#version 300 es\n', '#version 300 es\n#define FUR\n')));
  const pBody = prog(V(VS_BODY), V(FS_BODY)), pMain = pBody, pDepth = prog(V(VS_BODY), FS_DEPTH), pGround = prog(VS_GROUND, FS_GROUND), pSky = prog(VS_SKY, FS_SKY), pLine = prog(VS_LINE, FS_LINE), pDust = prog(VS_DUST, FS_DUST);
  const pEye = prog(VS_EYE, FS_EYE), ball = gl.createVertexArray(); let ballN = 0;
  const pTooth = prog(VS_TOOTH, FS_TOOTH), toothVao = gl.createVertexArray(), toothVB = gl.createBuffer(), toothIB = gl.createBuffer(); let tooth = null;
  const pHair = prog(VS_HAIR, FS_HAIR), hairVao = gl.createVertexArray(), hairVB = gl.createBuffer(), hairIB = gl.createBuffer(); let hair = null;
  { const P = [], I = [], A = 16, B = 10; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const th = Math.PI * j / B, ph = 2 * Math.PI * i / A; P.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)); }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } ballN = I.length;
    gl.bindVertexArray(ball); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); }
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // bake the two noise volumes: slices are drawn into a small target and copied into the 3D texture
  const vol = (unit, N, near) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, N, N, N); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT); return t; };
  const bake3D = (kind, N, unit) => {
    vol(unit, N, kind > 0); const rt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rt, 0);
    const ok = !opt.cpuNoise && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) { gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(pGen.p); gl.uniform1f(pGen.u.uN, N); gl.uniform1i(pGen.u.uKind, kind); gl.bindVertexArray(quad);
      for (let z = 0; z < N; z++) { gl.uniform1f(pGen.u.uZ, z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.copyTexSubImage3D(gl.TEXTURE_3D, 0, 0, 0, z, 0, 0, N, N); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.bindTexture(gl.TEXTURE_2D, null); gl.deleteTexture(rt);
    if (ok && gl.getError() === gl.NO_ERROR) return;
    // fallback for drivers that refuse the copy: fill the same volume on the CPU, with the shader's own hash
    const d = new Uint8Array(N * N * N * 4), u = Math.imul, pcg = (x, y, z) => { x = u(x, 1664525) + 1013904223 | 0; y = u(y, 1664525) + 1013904223 | 0; z = u(z, 1664525) + 1013904223 | 0; x = x + u(y, z) | 0; y = y + u(z, x) | 0; z = z + u(x, y) | 0; x ^= x >>> 16; y ^= y >>> 16; z ^= z >>> 16; x = x + u(y, z) | 0; y = y + u(z, x) | 0; z = z + u(x, y) | 0; return [(x >>> 0) / 4294967296, (y >>> 0) / 4294967296, (z >>> 0) / 4294967296]; };
    const P = kind ? 8 : 16, T = new Float32Array(P * P * P * 3); for (let z = 0, o = 0; z < P; z++) for (let y = 0; y < P; y++) for (let x = 0; x < P; x++, o += 3) T.set(pcg(x + 32768, y + 32768, z + 32768), o);
    const md = x => ((x % P) + P) % P, at = (x, y, z, c) => T[(md(x) + P * (md(y) + P * md(z))) * 3 + c], L = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
    const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = sm(x - i), fy = sm(y - j), fz = sm(z - k); return L(L(L(at(i, j, k, 0), at(i + 1, j, k, 0), fx), L(at(i, j + 1, k, 0), at(i + 1, j + 1, k, 0), fx), fy), L(L(at(i, j, k + 1, 0), at(i + 1, j, k + 1, 0), fx), L(at(i, j + 1, k + 1, 0), at(i + 1, j + 1, k + 1, 0), fx), fy), fz); };
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { const px = (x + .5) / N * P, py = (y + .5) / N * P, pz = (z + .5) / N * P;
      if (!kind) { d[o] = vn(px, py, pz) * 255; d[o + 1] = (.667 * vn(px + 5.2, py + 1.3, pz + 8.1) + .333 * vn(px * 2 + 3.7, py * 2 + 9.2, pz * 2 + 2.4)) * 255; d[o + 2] = vn(px + 11.5, py + 4.1, pz + 6.7) * 255; d[o + 3] = 255; }
      else { const i = Math.floor(px), j = Math.floor(py), k = Math.floor(pz), dm = [1e9, 1e9, 1e9, 1e9], km = [13, 13, 13, 13];
        for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const dx = i + a + at(i + a, j + b, k + c, 0) - px, dy = j + b + at(i + a, j + b, k + c, 1) - py, dz = k + c + at(i + a, j + b, k + c, 2) - pz; let dd = dx * dx + dy * dy + dz * dz, kk = (a + 1) + 3 * (b + 1) + 9 * (c + 1);
          for (let n = 0; n < 4; n++) if (dd < dm[n]) { let t = dm[n]; dm[n] = dd; dd = t; t = km[n]; km[n] = kk; kk = t; } }
        d.set(km, o); } }
    gl.activeTexture(gl.TEXTURE0 + unit); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, N, N, N, gl.RGBA, gl.UNSIGNED_BYTE, d);
  };
  bake3D(0, 64, 3); bake3D(1, 64, 4); gl.activeTexture(gl.TEXTURE0);
  const SM = opt.shadow || 1024, shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const ftex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const boneTex = ftex(), primTex = ftex();
  const lineVao = gl.createVertexArray(), lineBuf = gl.createBuffer(); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  const dustVao = gl.createVertexArray(), dustBuf = gl.createBuffer(), ND = 420; { const r = rng(11), d = new Float32Array(ND * 4); for (let i = 0; i < ND * 4; i++) d[i] = i % 4 === 3 ? r() : r() - .5; gl.bindVertexArray(dustVao); gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }
  const R = { gl, cam: { yaw: .62, pitch: .16, dist: 4, tgt: [0, .6, 0], fov: 32 * DEG }, view: 'skin', project: 1, grain: 1, shadows: 1, shells: 12, scale: 1, dprMax: opt.dpr || 2, level, useTF, feet: [], off: [0, 0], cur: null, wire: 0 };
  let cur = null; const feetBuf = new Float32Array(96);
  R.setCreature = function (rig, geo) {
    if (cur) { [cur.vao, cur.wv, cur.dvao].forEach(v => v && gl.deleteVertexArray(v)); cur.bufs.forEach(b => gl.deleteBuffer(b)); }
    gl.bindVertexArray(null); const bufs = [], V = geo.V, mk = (target, data, usage) => { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(target, b); gl.bufferData(target, data, usage || gl.STATIC_DRAW); return b; };
    const AB = gl.ARRAY_BUFFER, B = [[mk(AB, geo.rest), 3, gl.FLOAT], [mk(AB, geo.bone), 4, gl.UNSIGNED_BYTE, 'i'], [mk(AB, geo.wgt), 4, gl.UNSIGNED_BYTE, 'n'], [mk(AB, geo.prA), 4, gl.UNSIGNED_SHORT, 'i'], [mk(AB, geo.prB), 4, gl.UNSIGNED_SHORT, 'i'], [mk(AB, geo.body), 4, gl.FLOAT], [mk(AB, geo.flow), 4, gl.FLOAT], [mk(AB, geo.misc), 4, gl.FLOAT], [mk(AB, geo.nrm), 3, gl.FLOAT]];
    const tfBuf = useTF ? mk(AB, V * 92, gl.DYNAMIC_COPY) : null, ib = mk(gl.ELEMENT_ARRAY_BUFFER, geo.idx), lb = mk(gl.ELEMENT_ARRAY_BUFFER, geo.lines);
    const layout = (locs, deformed, elem) => { const v = gl.createVertexArray(); gl.bindVertexArray(v);
      for (const l of locs) { const [b, n, type, k] = B[l]; gl.bindBuffer(AB, b); gl.enableVertexAttribArray(l); if (k === 'i') gl.vertexAttribIPointer(l, n, type, 0, 0); else gl.vertexAttribPointer(l, n, type, k === 'n', 0, 0); }
      if (deformed) { gl.bindBuffer(AB, tfBuf); for (const [l, n, o] of [[9, 4, 0], [10, 4, 16], [11, 3, 32], [12, 3, 44], [13, 3, 56], [14, 3, 68], [15, 3, 80]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 92, o); } }
      if (elem) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elem); gl.bindVertexArray(null); return v; };
    const all = [0, 1, 2, 3, 4, 5, 6, 7, 8], lite = [0, 2, 5, 6, 7];
    const dvao = useTF ? layout([0, 1, 2, 3, 4, 6, 8], false, null) : null, vao = layout(useTF ? lite : all, useTF, ib), wv = layout(useTF ? lite : all, useTF, lb);
    gl.bindBuffer(AB, null);
    const nb = rig.bones.length, pr = Math.ceil(rig.nP / 64);
    cur = R.cur = { rig, geo, vao, wv, dvao, tfBuf, bufs, nIdx: geo.idx.length, nLine: geo.lines.length, bo: new Float32Array(nb * 12), pp: new Float32Array(pr * 64 * PS), pr, lineData: new Float32Array(nb * 2 * 7 + 16 * 7) };
    gl.bindTexture(gl.TEXTURE_2D, boneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, nb * 3, 1, 0, gl.RGBA, gl.FLOAT, null);
    gl.bindTexture(gl.TEXTURE_2D, primTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 320, pr, 0, gl.RGBA, gl.FLOAT, null);
    R.feet = []; R.off = [0, 0];
    R.bounds(rig.lo, rig.hi);
    gl.bindVertexArray(null);
  };
  R.bounds = function (lo, hi) { R.cam.tgt = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; cur.rad = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 * 1.04; };
  R.fit = function (asp) { if (!cur) return; const r = cur.rad, f = R.cam.fov; R.cam.dist = r / Math.sin(f / 2) * (asp < 1 ? 1.02 / Math.max(.55, asp) : 1.08); };
  R.skin = {};
  R.setSkin = function (sk, rig) {
    const T = rig.body.torso, g = prof(T.r, .5) * Math.sqrt(prof(T.asp ?? 1, .5)), c4 = (c, a) => c ? [...lin(c), a ?? 1] : [0, 0, 0, 0];
    const total = rig.total, sHead = ((rig.body.head ? rig.body.head.len + (rig.body.head.snout ? rig.body.head.snout.len : 0) : 0) + (rig.body.neck ? rig.body.neck.len * .6 : 0)) / total, sTail = (total - (rig.body.tail ? rig.body.tail.len : 0)) / total;
    const split = sk.split === 'chest' ? (total - (rig.body.tail ? rig.body.tail.len : 0) - T.len * .45) / total : sk.split === 'upper' ? (total - (rig.body.tail ? rig.body.tail.len : 0) - T.len) / total + .004 : typeof sk.split === 'number' ? sk.split : -1;
    const furLen = sk.surface === 'fur' ? (sk.furLen ?? .15) : sk.surface === 'feathers' ? (sk.furLen ?? 0) : 0;
    R.skin = { C0: c4(sk.base), C1: c4(sk.belly || sk.base), C2: c4(sk.pat || '#111111'), C3: c4(sk.pat2, sk.pat2 ? 1 : 0), Ck: c4(sk.keratin || '#3a342c'), Ce: c4(sk.eye || '#c8922e'), Cg: c4(sk.glowC || sk.pat || '#ffffff'), C0b: c4(sk.base2 || sk.base), Ch: c4(sk.head, sk.head ? 1 : 0), Ct: c4(sk.tailC, sk.tailC ? 1 : 0), Cb: c4(sk.bare, sk.bare ? 1 : 0),
      Surf: SURF_ID[sk.surface] ?? 1, Surf2: SURF_ID[sk.surface2 ?? sk.surface] ?? 1, Pat: PAT_ID[sk.pattern] ?? 0, Split: split, PScale: sk.scale ?? 1, PCon: sk.contrast ?? 1, PBreak: sk.broken ?? 0, BellyAt: sk.bellyAt ?? .5, PWarp: sk.warp ?? 1, Counter: sk.counter ?? .5, Sharp: sk.sharp ?? .25, Points: sk.points ?? 0, LimbOnly: sk.limbOnly ?? 0, TailRings: sk.tailRings ?? 0,
      Gloss: sk.gloss ?? .4, Bump: sk.bump ?? .7, Wrinkle: sk.wrinkle ?? .5, Irid: sk.irid ?? 0, Glow: sk.glow ?? 0, Pulse: sk.pulse ?? 0, Cracks: sk.cracks ?? 0, EyeGlow: (sk.glow ?? 0) > .2 && sk.eye ? .9 : 0,
      Girth: g, BodyN: total / g, LimbN: rig.hipH / g * 1.2, SH: sHead, ST: sTail, Seg: sk.surface === 'chitin' && T.segs > 2 ? total / (T.len / T.segs) : 0, FurDen: 30 / Math.max(.25, Math.sqrt(furLen * 5 + .2)), furLen: furLen * g * .9, WaveN: 1 / (total / g) * 1.2 };
    const ey = rig.eyes.slice(0, 8), spn = rig.spots.slice(0, 8), mo = rig.mouths.slice(0, 4);
    R.skin.eyeC = new Float32Array(32); R.skin.eyeD = new Float32Array(32); R.skin.eyeU = new Float32Array(32); R.skin.eyeS = new Float32Array(32); R.skin.eyeP = new Float32Array(8); R.skin.eyeT = new Float32Array(32); R.skin.eyeG = new Float32Array(32); R.skin.eyeM = new Float32Array(72); ey.forEach((e, i) => { R.skin.eyeC.set([...e.c, e.r], i * 4); R.skin.eyeD.set([...e.dir, +e.slit || 0], i * 4); const G = e.G = eyeGeom(e); R.skin.eyeU.set([...(e.up || [0, 1, 0]), G ? G.hole : -1], i * 4); R.skin.eyeS.set(G && G.cut ? [e.c[0] - e.dir[0] * e.r * G.back, e.c[1] - e.dir[1] * e.r * G.back, e.c[2] - e.dir[2] * e.r * G.back, 1] : [0, 0, 0, -1], i * 4);
      if (G && G.cut) { const b = rig.bones[e.bone], hd = [b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]], u = e.up, d = e.dir, rt = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];   // which way along the eye is the nose: the inner corner
        R.skin.eyeP[i] = G.P; R.skin.eyeT.set([G.round ? -1 : e.tall ?? .5, Math.tan((e.slant ?? 0) * Math.PI / 180), rt[0] * hd[0] + rt[1] * hd[1] + rt[2] * hd[2] > 0 ? -1 : 1, G.P], i * 4); } }); R.skin.nEye = ey.length;
    R.skin.eyes = ey.slice(0, 8); R.skin.eyeRGB = lin(sk.eye || ({ fur: '#3b2616', hide: '#3b2616', chitin: '#15100c' })[sk.surface] || '#c8922e');   /* unspecified: dark in mammals and arthropods, amber otherwise */ R.skin.lidRGB = lin(sk.head || sk.base || '#777777'); R.skin.lidRGB2 = lin(sk.pat || sk.base || '#777777'); R.skin.eyeGlowK = (sk.glow ?? 0) > .2 && sk.eye ? .9 : 0;
    { const F = rig.faces && rig.faces[0], Z4 = [0, 0, 0, 0];   // the mouth, for the body shader: static, in rest space
      Object.assign(R.skin, F ? { MthJ: [...F.J, F.L], MthA: [...F.nA, F.xc], MthB: [...F.nB, F.reach], MthF: [...F.fA, F.hw], MthG: [...F.fB, 1], MthP: [F.hwIn, F.fIn, F.paint && F.ear ? F.ear[3] : 0, 0], MthR: F.arch ? [F.arch[0], F.arch[1], F.archW || F.arch[2], F.arch[3]] : Z4, MthZ: F.Z.slice() } : { MthJ: Z4, MthA: Z4, MthB: Z4, MthF: Z4, MthG: Z4, MthP: Z4, MthR: Z4, MthZ: [0, 0, 1] });
      { const P = F && F.paint === 'tiger', Z3 = [0, 0, 0], fc = c => { const d = [c[0] - F.O[0], c[1] - F.O[1], c[2] - F.O[2]]; return [(d[0] * F.X[0] + d[1] * F.X[1] + d[2] * F.X[2]) / F.L, (d[0] * F.Y[0] + d[1] * F.Y[1] + d[2] * F.Y[2]) / F.L, Math.abs(d[0] * F.Z[0] + d[1] * F.Z[1] + d[2] * F.Z[2]) / F.L]; };
        const e0 = P && rig.eyes.find(e => e.bone === F.hb), ef = e0 ? fc(e0.c) : [.6, .07, .14], pc = P && F.pad ? [...fc(F.pad), F.pad[3] / F.L] : [0, 0, 0, .1]; if (P && F.pad) pc[2] = F.pad[4] / F.L;
        Object.assign(R.skin, P ? { FaceO: F.O, FaceX: F.X, FaceY: F.Y, FaceK: [F.ear ? F.ear[2] : 0, F.L, ef[0], ef[1]], FaceE: [ef[2], F.ear ? F.ear[0] : 0, F.ear ? F.ear[1] : 0, sk.pattern === 'stripes' ? (sk.contrast ?? 1) : 0],   /* bars and eye lines only on a striped cat */ NoseP: F.nose, PadP: pc } : { FaceO: Z3, FaceX: [1, 0, 0], FaceY: [0, 1, 0], FaceK: Z4, FaceE: Z4, NoseP: [0, 0, 0, 1], PadP: [0, 0, 0, 1] }); }
      { const PLAN = { cat: 1, shark: 2, whale: 3, fish: 4 }, e0 = F && rig.eyes.find(e => e.bone === F.hb), hc = c => { const d = [c[0] - F.O[0], c[1] - F.O[1], c[2] - F.O[2]]; return [(d[0] * F.X[0] + d[1] * F.X[1] + d[2] * F.X[2]) / F.L, (d[0] * F.Y[0] + d[1] * F.Y[1] + d[2] * F.Y[2]) / F.L, Math.abs(d[0] * F.Z[0] + d[1] * F.Z[1] + d[2] * F.Z[2]) / F.L]; };
        Object.assign(R.skin, F ? { HeadO: F.O, HeadX: F.X, HeadY: F.Y, HeadP: [F.L, PLAN[F.plan] || 1, (F.belly || [9, 9])[0], (F.belly || [9, 9])[1]], HeadE: e0 ? [...hc(e0.c), e0.r / F.L] : [0, 0, 0, 0], Orca: F.flank || [0, 0, 0, 0], HeadQ: F.patch || (F.gillEdge ? [...F.gillEdge, 0, 0] : [...(F.gillsAt || [.03, .078, .17]), 0]), MthC: [...(F.lining || [.6, .27, .28]), F.lipDark ?? 1] } : { HeadO: [0, 0, 0], HeadX: [1, 0, 0], HeadY: [0, 1, 0], HeadP: [0, 0, 0, 0], HeadE: [0, 0, 0, 0], HeadQ: [0, 0, 0, 0], Orca: [0, 0, 0, 0], MthC: [.6, .27, .28, 1] }); R.skin.GillF = 0; R.skin.Dark = 0; }
      const tm = F ? toothMesh(rig) : null; tooth = null;
      if (tm && tm.I.length) { gl.bindVertexArray(toothVao); gl.bindBuffer(gl.ARRAY_BUFFER, toothVB); gl.bufferData(gl.ARRAY_BUFFER, tm.V, gl.STATIC_DRAW); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, toothIB); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tm.I, gl.STATIC_DRAW); gl.bindVertexArray(null); tooth = tm; }
      const hm = F ? hairMesh(rig) : null; hair = null;
      if (hm && hm.I.length) { gl.bindVertexArray(hairVao); gl.bindBuffer(gl.ARRAY_BUFFER, hairVB); gl.bufferData(gl.ARRAY_BUFFER, hm.V, gl.STATIC_DRAW); [[3, 0], [3, 12], [4, 24]].forEach(([n, off], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 40, off); });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hairIB); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, hm.I, gl.STATIC_DRAW); gl.bindVertexArray(null); hair = hm; hair.col = lin(sk.whisker || '#f3efe6'); } }
    R.skin.spot = new Float32Array(32); spn.forEach((e, i) => R.skin.spot.set([...e.c, e.r], i * 4)); R.skin.nSpot = spn.length;
    R.skin.mouP = new Float32Array(16); R.skin.mouN = new Float32Array(16); R.skin.mouA = new Float32Array(16); mo.forEach((e, i) => { R.skin.mouP.set([...e.p, e.from], i * 4); R.skin.mouN.set([...e.n, e.to], i * 4); R.skin.mouA.set([...e.ax, g * .045], i * 4); }); R.skin.nMou = mo.length;
  };
  const ENV = { land: { top: [.085, .11, .15], fog: [.2, .235, .27], bot: [.07, .08, .09], gnd: [.15, .145, .14], sun: [1.55, 1.45, 1.3], sky: [.36, .42, .52], gndC: [.17, .15, .13] }, water: { top: [.02, .16, .26], fog: [.015, .09, .15], bot: [.004, .02, .05], gnd: [.1, .12, .12], sun: [1.7, 2.2, 2.5], sky: [.12, .3, .42], gndC: [.02, .07, .12] } };
  R.env = 'land';
  const INTS = { Surf: 1, Surf2: 1, Pat: 1 };
  const set = (P, s) => { const u = P.u; for (const k in s) { const l = u['u' + k]; if (l == null || INTS[k]) continue; const v = s[k]; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); } };
  const seti = (P, s) => { for (const k in s) { const l = P.u['u' + k]; if (l != null) gl.uniform1i(l, s[k]); } };
  R.resize = function () { const dpr = Math.min(window.devicePixelRatio || 1, R.dprMax) * R.scale, w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
  const dimP = new Float32Array(32), dimA = new Float32Array(8); let dimN = 0;
  const deformPass = common => {
    gl.useProgram(pDeform.p); seti(pDeform, { Bones: 0, Prims: 1 }); set(pDeform, common); gl.uniform4fv(pDeform.u.uDim, dimP); gl.uniform1fv(pDeform.u.uDimA, dimA); gl.uniform1i(pDeform.u.uNDim, common.Project ? dimN : 0);
    gl.bindVertexArray(cur.dvao); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, cur.tfBuf);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, cur.geo.V); gl.endTransformFeedback();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null);
  };
  const bindBody = (dbg, common, light, extra, water, P) => {
    const sk = R.skin, pBody = P || pMain; gl.useProgram(pBody.p);
    seti(pBody, { Bones: 0, Prims: 1, Shadow: 2, N3: 3, V3: 4, Surf: sk.Surf, Surf2: sk.Surf2, Pat: sk.Pat, Debug: dbg, NEye: sk.nEye, NSpot: sk.nSpot, NMou: sk.nMou, Grain: R.grain, Water: water });
    set(pBody, common); set(pBody, light); set(pBody, sk); set(pBody, extra);
    gl.uniform4fv(pBody.u.uEyeC, sk.eyeC); gl.uniform4fv(pBody.u.uEyeD, sk.eyeD); gl.uniform4fv(pBody.u.uEyeU, sk.eyeU); gl.uniform4fv(pBody.u.uEyeS, sk.eyeS); if (pBody.u.uEyeG) { gl.uniform4fv(pBody.u.uEyeG, sk.eyeG); gl.uniform4fv(pBody.u.uEyeT, sk.eyeT); gl.uniformMatrix3fv(pBody.u.uEyeM, false, sk.eyeM); gl.uniform3fv(pBody.u.uEyeI, sk.eyeRGB); } gl.uniform4fv(pBody.u.uSpot, sk.spot); gl.uniform4fv(pBody.u.uMouP, sk.mouP); gl.uniform4fv(pBody.u.uMouN, sk.mouN); gl.uniform4fv(pBody.u.uMouA, sk.mouA);
  };
  // paint every vertex once through the skin shader, in the rest pose (bakes vertex colours for export)
  // ── Does the head belong to the body? Two flat pictures of the animal from the side, one of its paint and one saying where on
  // the body each pixel lies, are read back and compared zone by zone from the trunk forward to the face (CH.coatCheck).
  R.coherence = function (st) {
    if (!cur) return null; const rig = cur.rig, c = R.cam, keep = { view: R.view, noEnv: R.noEnv, yaw: c.yaw, pitch: c.pitch, dist: c.dist, fov: c.fov, tgt: c.tgt.slice(), wire: R.wire }, W = canvas.width, H = canvas.height;
    const hi = rig.headInfo && rig.headInfo[0], T = rig.body.torso, Hh = rig.body.head || {}, N = rig.body.neck || {}, Lh = Hh.none ? 0 : (Hh.len || 0) + (Hh.snout ? Hh.snout.len : 0), nl = N.len || 0, tot = rig.total;
    const pts = []; const posed = (b, p) => { const D = (rig.D && rig.D[b]) || [1, 0, 0, 0, 1, 0, 0, 0, 1], h = rig.bones[b].head, Hd = (rig.Hd && rig.Hd[b]) || h, x = p[0] - h[0], y = p[1] - h[1], z = p[2] - h[2]; return [Hd[0] + D[0] * x + D[3] * y + D[6] * z, Hd[1] + D[1] * x + D[4] * y + D[7] * z, Hd[2] + D[2] * x + D[5] * y + D[8] * z]; };
    if (hi) pts.push(posed(hi.hb, hi.tip), posed(hi.hb, rig.bones[hi.hb].head)); rig.spine.torso.forEach((b, i, a) => { if (i >= a.length * .35) pts.push(posed(b, rig.bones[b].head), posed(b, rig.bones[b].tail)); });
    if (pts.length < 2) return null; const lo = [1e9, 1e9, 1e9], hh = [-1e9, -1e9, -1e9]; for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hh[k] = Math.max(hh[k], p[k]); }
    const span = Math.max(hh[0] - lo[0], (hh[1] - lo[1]) * W / H, R.skin.Girth * 2) * 1.08 + R.skin.Girth * 1.4; c.fov = .2; c.yaw = 0; c.pitch = 0; c.tgt = [(lo[0] + hh[0]) / 2, (lo[1] + hh[1]) / 2, 0]; c.dist = span / (2 * Math.tan(c.fov / 2) * (W / H));
    R.coatCam = { yaw: c.yaw, pitch: c.pitch, dist: c.dist, fov: c.fov, tgt: c.tgt.slice() };
    R.noEnv = 1; R.wire = 0; const shot = v => { R.view = v; R.frame(st); const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
    let rep = null; try { const paint = shot('paint'), ident = shot('ident');
      rep = CH.coatCheck(paint, ident, W, H, { sHead: Lh / tot, sNeck: (Lh + nl) / tot, sTorso: T.len / tot, upp: 2 * c.dist * Math.tan(c.fov / 2) / H, scale: rig.scale || 1, furLen: R.skin.furLen || 0, mane: (N.mane || 0) > 1, patterned: R.skin.Pat > 0 && (R.skin.PCon ?? 1) > .05, headColour: R.skin.Ch[3] > 0, split: R.skin.Split > 0, furGiven: N.fur != null || Hh.fur != null || T.fur != null }); }
    finally { Object.assign(R, { view: keep.view, noEnv: keep.noEnv, wire: keep.wire }); Object.assign(c, { yaw: keep.yaw, pitch: keep.pitch, dist: keep.dist, fov: keep.fov, tgt: keep.tgt }); }
    if (st && st.redraw) R.frame(st);   // put the real picture back before anyone sees the flat ones
    return rep; };
  R.bake = function () {
    const rig = cur.rig, V = cur.geo.V, Wd = 256, Hh = Math.ceil(V / Wd), nb = rig.bones.length, bo = new Float32Array(nb * 12), pp = new Float32Array(cur.pp.length);
    for (let i = 0; i < nb; i++) bo[i * 12] = bo[i * 12 + 5] = bo[i * 12 + 10] = 1; pp.set(rig.P);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, boneTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nb * 3, 1, gl.RGBA, gl.FLOAT, bo);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, primTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 320, cur.pr, gl.RGBA, gl.FLOAT, pp);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
    if (useTF) deformPass({ K0: rig.K0, Project: 0, AoR: 1, MaxStep: 0 });
    const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Wd, Hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, Wd, Hh); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const id = new Float32Array(16); id[0] = id[5] = id[10] = id[15] = 1;
    bindBody(9, { K0: rig.K0, Project: 0, AoR: 1, MaxStep: 0, FurLen: 0, FurSag: 0, VP: id, Shell: 0 }, { Cam: [0, 0, 1], Sun: [0, 1, 0], SunC: [1, 1, 1], SkyC: [1, 1, 1], GndC: [1, 1, 1], FogC: [0, 0, 0], LVP: id, ShadowOn: 0 }, { Phase: 0, Time: 0, Alpha: 1, Bake: 1 }, 0);
    gl.uniform2f(pBody.u.uBakeRes, Wd, Hh); gl.bindVertexArray(cur.vao); gl.drawArrays(gl.POINTS, 0, V);
    const px = new Uint8Array(Wd * Hh * 4); gl.readPixels(0, 0, Wd, Hh, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fbo); gl.deleteTexture(tex); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    return px.slice(0, V * 4);
  };
  R.frame = function (st) { // st: {phase, time, M}
    if (!cur) return; R.resize();
    const rig = cur.rig, E = ENV[R.env], W = canvas.width, H = canvas.height, c = R.cam, sk = R.skin, g = sk.Girth;
    CH.packPose(rig, cur.bo, cur.pp);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, boneTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, rig.bones.length * 3, 1, gl.RGBA, gl.FLOAT, cur.bo);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, primTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 320, cur.pr, gl.RGBA, gl.FLOAT, cur.pp);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shTex);
    const eye = [c.tgt[0] + c.dist * Math.cos(c.pitch) * Math.sin(c.yaw), c.tgt[1] + c.dist * Math.sin(c.pitch), c.tgt[2] + c.dist * Math.cos(c.pitch) * Math.cos(c.yaw)];
    const VP = M4.mul(M4.persp(c.fov, W / H, c.dist * .05, c.dist * 12 + cur.rad * 8), M4.look(eye, c.tgt, [0, 1, 0]));
    const sun = norm([.45, .82, .5]), sr = cur.rad * 1.35, sc = [c.tgt[0], Math.max(c.tgt[1], sr * .3), c.tgt[2]];
    const LVP = M4.mul(M4.ortho(-sr, sr, -sr, sr, .1, sr * 6), M4.look(madd(sc, sun, sr * 3), sc, [0, 1, 0]));
    sk.open = st.face ? (1 - (st.face.blink || 0)) * (1 - .6 * (st.face.squint || 0)) : 1; sk.Snarl = (st.face && st.face.snarl) || 0; sk.GillF = (st.face && st.face.gill) || 0; sk.Dark = (st.face && st.face.dark) || 0;
    if (sk.eyeP) for (let i = 0; i < sk.nEye; i++) sk.eyeT[i * 4 + 3] = sk.eyeP[i] * (1 + .6 * ((st.face && st.face.pupil) || 0));   // pupils widen in a threat if (sk.eyeS) for (let i = 0; i < sk.nEye; i++) if (sk.eyeS[i * 4 + 3] >= 0) sk.eyeS[i * 4 + 3] = sk.eyes[i].lid ? sk.open : 1;
    // Eyes that live in the skin are shaded in the head's own frame: where each is looking now, and how the head is turned.
    (sk.eyes || []).forEach((e, i) => { const K = e.G; if (!K || !K.cut) return; const D = (rig.D && rig.D[e.bone]) || [1, 0, 0, 0, 1, 0, 0, 0, 1], h = rig.bones[e.bone].head, H = (rig.Hd && rig.Hd[e.bone]) || h, fe = (st.face && st.face.each && st.face.each[i]) || st.face || {};
      const k = e.up, d = e.dir, kd = k[0] * d[0] + k[1] * d[1] + k[2] * d[2], x = [k[1] * d[2] - k[2] * d[1], k[2] * d[0] - k[0] * d[2], k[0] * d[1] - k[1] * d[0]];
      const fa = e.fwdAx || [1, 0, 0], rl = (st.face && st.face.roll) || 0, ya = (fe.yaw || 0) + rl * 1.25 * (x[0] * fa[0] + x[1] * fa[1] + x[2] * fa[2] > 0 ? -1 : 1), cy = Math.cos(ya), sy = Math.sin(ya);   // a shark rolls its eyes back, toward the tail, as it bites
      let gz = [d[0] * cy + x[0] * sy + k[0] * kd * (1 - cy), d[1] * cy + x[1] * sy + k[1] * kd * (1 - cy), d[2] * cy + x[2] * sy + k[2] * kd * (1 - cy)]; const cp = Math.cos(fe.pitch || 0), sp = Math.sin(fe.pitch || 0);
      sk.eyeG.set([gz[0] * cp + k[0] * sp, gz[1] * cp + k[1] * sp, gz[2] * cp + k[2] * sp, e.r * K.ball], i * 4); sk.eyeM.set(D, i * 9); });
    { const dm = rig.dimples || [], n = Math.min(8, dm.length); for (let i = 0; i < n; i++) { const m = dm[i], D = rig.D && rig.D[m[5]], H = rig.Hd && rig.Hd[m[5]], h = rig.bones[m[5]].head; if (!D) { dimN = 0; break; } const x = m[0] - h[0], y = m[1] - h[1], z = m[2] - h[2]; dimP.set([H[0] + D[0] * x + D[3] * y + D[6] * z, H[1] + D[1] * x + D[4] * y + D[7] * z, H[2] + D[2] * x + D[5] * y + D[8] * z, m[3]], i * 4); dimA[i] = m[4]; dimN = n; } if (!n) dimN = 0; }
    const common = { K0: rig.K0, Project: R.project, AoR: g * .32, MaxStep: g * .7, FurLen: sk.furLen, FurSag: .5 };
    if (useTF) deformPass(common);
    const drawBody = (P, vp, shell) => { set(P, { VP: vp, Shell: shell }); gl.drawElements(gl.TRIANGLES, cur.nIdx, gl.UNSIGNED_INT, 0); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.depthMask(true);
    // shadow pass
    if (R.shadows) { gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(pDepth.p); seti(pDepth, { Bones: 0, Prims: 1 }); set(pDepth, common); gl.bindVertexArray(cur.vao); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); drawBody(pDepth, LVP, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const water = R.env === 'water' ? 1 : 0, light = { Cam: eye, Sun: sun, SunC: E.sun, SkyC: E.sky, GndC: E.gndC, FogC: E.fog, LVP, ShadowOn: R.shadows ? 1 : 0 };
    // sky
    if (R.noEnv) { gl.clearColor(1, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (!R.noEnv) { gl.depthMask(false); gl.useProgram(pSky.p); set(pSky, { Top: E.top, FogC: E.fog, Bot: E.bot, Time: st.time }); seti(pSky, { Water: water }); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
    // ground
    if (!water && !R.noEnv) {
      gl.useProgram(pGround.p); const feet = feetBuf.fill(0), nf = Math.min(24, R.feet.length); for (let i = 0; i < nf; i++) feet.set(R.feet[R.feet.length - 1 - i], i * 4);
      set(pGround, Object.assign({ VP, Cen: [c.tgt[0], 0, c.tgt[2]], R: Math.max(cur.rad * 9, c.dist * 2.2), Off: R.off, Grid: R.grid || 1, Girth: g, Gnd: E.gnd, Blob: [c.tgt[0], cur.rad, st.headX ?? 1e9] }, light));
      gl.uniform2fv(pGround.u.uOff, R.off); gl.uniform4fv(pGround.u.uFeet, feet); gl.uniform1i(pGround.u.uNFeet, nf); gl.uniform4fv(pGround.u.uTrack, st.track || [0, 0, 0, 0]); seti(pGround, { Shadow: 2, N3: 3, V3: 4 });
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // creature
    const dbg = { skin: 0, clay: 1, strain: 2, weights: 3, coords: 4, grain: 5, bones: 1, ident: 8, paint: 9 }[R.view] || 0, ghost = R.view === 'bones';
    gl.bindVertexArray(cur.vao); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    bindBody(dbg, common, light, { Phase: st.phase, Time: st.time, Alpha: ghost ? .32 : 1, Bake: 0 }, water);
    if (ghost) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    drawBody(pBody, VP, 0);
    if (dbg < 2 && sk.eyes && sk.eyes.length) { // the eyes: each a ball, and for some kinds a shell around it, turned by its own gaze
      const f = st.face || { yaw: 0, pitch: 0, blink: 0 }, rig = cur.rig, rot = (v, k, a) => { const c = Math.cos(a), s2 = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; return [v[0] * c + x[0] * s2 + k[0] * d * (1 - c), v[1] * c + x[1] * s2 + k[1] * d * (1 - c), v[2] * c + x[2] * s2 + k[2] * d * (1 - c)]; };
      const mv = (d, v) => [d[0] * v[0] + d[3] * v[1] + d[6] * v[2], d[1] * v[0] + d[4] * v[1] + d[7] * v[2], d[2] * v[0] + d[5] * v[1] + d[8] * v[2]];
      gl.useProgram(pEye.p); gl.uniformMatrix4fv(pEye.u.uVP, false, VP); seti(pEye, { N3: 3, V3: 4 }); set(pEye, light); gl.bindVertexArray(ball); gl.disable(gl.CULL_FACE);
      gl.uniform3fv(pEye.u.uIris, sk.eyeRGB); gl.uniform3fv(pEye.u.uL2, sk.lidRGB2);
      sk.eyes.forEach((e, i) => { const K = e.G; if (!K || K.cut || !rig.D || !rig.D[e.bone]) return;
        const D = rig.D[e.bone], h = rig.bones[e.bone].head, o = mv(D, [e.c[0] - h[0], e.c[1] - h[1], e.c[2] - h[2]]), H = rig.Hd[e.bone], fe = (f.each && f.each[i]) || f;
        let g = e.dir; if (K.mode !== 2 && K.mode !== 3) { g = rot(e.dir, e.up, fe.yaw || 0); const cp = Math.cos(fe.pitch || 0), sp = Math.sin(fe.pitch || 0); g = [g[0] * cp + e.up[0] * sp, g[1] * cp + e.up[1] * sp, g[2] * cp + e.up[2] * sp]; }
        const gr = mv(D, e.dir), cx = H[0] + o[0] - gr[0] * e.r * K.back, cy = H[1] + o[1] - gr[1] * e.r * K.back, cz = H[2] + o[2] - gr[2] * e.r * K.back;
        gl.uniform3fv(pEye.u.uG, mv(D, g)); gl.uniform3fv(pEye.u.uU, mv(D, e.up)); gl.uniform4f(pEye.u.uK, e.slit === 2 ? 0 : +e.slit || 0, sk.eyeGlowK, K.iris, e.lid ? sk.open : 1); gl.uniform4f(pEye.u.uM, K.mode, K.P, K.uO, K.cn);
        if (K.bowl) { const sx = H[0] + o[0], sy = H[1] + o[1], sz = H[2] + o[2], uw = mv(D, e.up), hb = e.r * K.bowl.h, dn = e.r * K.set * .45;   // the socket first, seen from inside
          gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform4f(pEye.u.uC, sx + gr[0] * hb - uw[0] * dn, sy + gr[1] * hb - uw[1] * dn, sz + gr[2] * hb - uw[2] * dn, e.r * K.bowl.R); gl.uniform4f(pEye.u.uL, sk.lidRGB[0] * .85, sk.lidRGB[1] * .85, sk.lidRGB[2] * .85, 3); gl.uniform4f(pEye.u.uB, sx, sy, sz, e.r * .3); gl.uniform3fv(pEye.u.uA, gr);
          gl.uniform4f(pEye.u.uK, e.r * K.bowl.D, e.r * .25, K.set, 0); gl.drawElements(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0); gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE);
          gl.uniform4f(pEye.u.uK, e.slit === 2 ? 0 : +e.slit || 0, sk.eyeGlowK, K.iris, e.lid ? sk.open : 1); }
        gl.uniform4f(pEye.u.uC, cx, cy, cz, e.r * K.ball); gl.uniform4f(pEye.u.uL, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0);
        if (K.lid) { gl.uniform4f(pEye.u.uC, cx, cy, cz, e.r * K.lid); gl.uniform4f(pEye.u.uL, sk.lidRGB[0], sk.lidRGB[1], sk.lidRGB[2], K.mode === 4 ? 2 : 1); gl.drawElements(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0); } });
      gl.bindVertexArray(cur.vao); gl.enable(gl.CULL_FACE); gl.useProgram(pBody.p);   // later passes expect the body's own buffers
    }
    if (dbg < 2 && tooth && cur.rig.D && cur.rig.faces) { const rig = cur.rig;   // teeth and tongue, each riding on the skull or the jaw
      gl.useProgram(pTooth.p); gl.uniformMatrix4fv(pTooth.u.uVP, false, VP); set(pTooth, light); gl.bindVertexArray(toothVao); gl.disable(gl.CULL_FACE);
      rig.faces.forEach((F, i) => { const Dh = rig.D[F.hb], Dj = rig.D[F.jb]; if (!Dh || !Dj || !tooth.ranges[i]) return; const rel = m3mul(m3t(Dh), Dj), cb = m3v(rel, F.nB), g = Math.acos(clamp(cb[0] * F.nA[0] + cb[1] * F.nA[1] + cb[2] * F.nA[2], -1, 1));   // how far the mouth is open now
        const tb = F.tb ?? F.hb;   /* the upper teeth ride on the skull, or on the upper jaw where that moves */ gl.uniformMatrix3fv(pTooth.u.uTD, false, new Float32Array([...rig.D[tb], ...Dj])); gl.uniform3fv(pTooth.u.uTH, new Float32Array([...rig.Hd[tb], ...rig.Hd[F.jb]])); gl.uniform3fv(pTooth.u.uTh, new Float32Array([...rig.bones[tb].head, ...rig.bones[F.jb].head]));
        gl.uniform3fv(pTooth.u.uJ, F.J); gl.uniform3fv(pTooth.u.uCa, cb); gl.uniform3fv(pTooth.u.uCb, m3v(m3t(rel), F.nA)); gl.uniform4f(pTooth.u.uPl, clamp(.25 + g * 1.6, .25, 1), g, F.L * .012, 0);
        gl.drawElements(gl.TRIANGLES, tooth.ranges[i][1], gl.UNSIGNED_SHORT, tooth.ranges[i][0] * 2); });
      gl.bindVertexArray(cur.vao); gl.enable(gl.CULL_FACE); gl.useProgram(pBody.p);
    }
    if (dbg === 0 && sk.furLen > 0 && R.shells > 0) { const F = furProg(); bindBody(0, common, light, { Phase: st.phase, Time: st.time, Alpha: 1, Bake: 0 }, water, F); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);   /* outward faces only: the far side is hidden behind the body anyway */ for (let i = 1; i <= R.shells; i++) drawBody(F, VP, i / R.shells); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(pBody.p); }
    gl.disable(gl.BLEND);
    if (dbg < 2 && hair && cur.rig.D && cur.rig.faces) { const rig = cur.rig;   // whiskers last, over the fur they grow out of
      gl.useProgram(pHair.p); gl.uniformMatrix4fv(pHair.u.uVP, false, VP); set(pHair, light); gl.uniform3fv(pHair.u.uHC, hair.col); gl.uniform4f(pHair.u.uVw, W, H, st.time || 0, H * .5 / Math.tan(c.fov / 2));
      gl.bindVertexArray(hairVao); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      rig.faces.forEach((F, i) => { const Dh = rig.D[F.hb]; if (!Dh || !hair.ranges[i] || !hair.ranges[i][1]) return; const lb = F.lb != null && rig.D[F.lb] ? F.lb : F.hb; gl.uniformMatrix3fv(pHair.u.uHD, false, new Float32Array([...Dh, ...rig.D[lb]])); gl.uniform3fv(pHair.u.uHH, new Float32Array([...rig.Hd[F.hb], ...rig.Hd[lb]])); gl.uniform3fv(pHair.u.uHh, new Float32Array([...rig.bones[F.hb].head, ...rig.bones[lb].head]));
        gl.drawElements(gl.TRIANGLES, hair.ranges[i][1], gl.UNSIGNED_SHORT, hair.ranges[i][0] * 2); });
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(cur.vao); gl.enable(gl.CULL_FACE); gl.useProgram(pBody.p);
    }
    if (R.wire && !ghost) { gl.bindVertexArray(cur.wv); set(pBody, { Alpha: .5 }); seti(pBody, { Debug: 1 }); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); set(pBody, { VP, Shell: 0 }); gl.drawElements(gl.LINES, cur.nLine, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); }
    // dust / plankton gives the eye something that moves at ground speed
    if (water) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(pDust.p); const bx = cur.rad * 5; set(pDust, { VP, Cen: c.tgt, Box: [bx, bx * .6, bx], Px: H * .012 * cur.rad, Col: [.5, .75, .8] }); gl.uniform2fv(pDust.u.uOff, R.off); gl.bindVertexArray(dustVao); gl.drawArrays(gl.POINTS, 0, ND); gl.depthMask(true); gl.disable(gl.BLEND); }
    // skeleton overlay
    if (ghost) {
      const L = cur.lineData, B = rig.bones; let k = 0; const KC = { torso: [1, .82, .35], upper: [1, .82, .35], neck: [1, .7, .3], head: [1, .55, .3], tail: [.95, .6, .25], leg: [.35, .85, 1], arm: [.5, 1, .7], wing: [.8, .6, 1], finger: [.8, .6, 1], tentacle: [1, .5, .75], fin: [.6, .9, .9], flap: [.6, .9, .9] };
      for (let i = 0; i < B.length; i++) { const b = B[i], h = rig.Hd[i], d = rig.D[i], r = sub(b.tail, b.head), col = KC[b.kind] || [1, 1, 1]; L.set([h[0], h[1], h[2], ...col, 1, h[0] + d[0] * r[0] + d[3] * r[1] + d[6] * r[2], h[1] + d[1] * r[0] + d[4] * r[1] + d[7] * r[2], h[2] + d[2] * r[0] + d[5] * r[1] + d[8] * r[2], ...col, .55], k); k += 14; }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pLine.p); set(pLine, { VP, Pt: Math.max(3, H * .007) }); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, L.subarray(0, k), gl.DYNAMIC_DRAW); gl.lineWidth(1); gl.drawArrays(gl.LINES, 0, k / 7); gl.drawArrays(gl.POINTS, 0, k / 7); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    }
    gl.bindVertexArray(null);
  };
  // paint every vertex once through the same skin shader (used to bake vertex colours for export)
  R.lost = () => gl.isContextLost();
  return R;
};
