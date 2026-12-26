/* The page's own light on the live map: by day, at sunset and at night, the
   sun, the sky, the lamps and the tone the front page's block is drawn with
   (scripts/sneid/ljos.c), so whoever goes through the portal comes out into
   the hour they left. BlueMap's tiles carry all it takes: which way a face
   looks, how much of the sky it sees, and how near a lamp is. What they do
   not carry is what the sun is behind, so a wall casts no shadow here; a roof
   and a tree do, over what lies under them.

   Loaded before jod.js, which puts it on the map (window.jodLjos). The
   numbers are ljos.c's own; src/lib/__tests__/bluemap-ljos.test.ts holds the
   two together, and the hours to src/components/sneid/rum.ts. */
(() => {
  'use strict';

  const DAY = 0, DUSK = 1, NIGHT = 2;
  /* ljos.c: SD, SC, Z and Hz (sky), LC times LW, EX */
  const SUN = [[-0.66, 0.60, 0.46], [-0.86, 0.27, 0.44], [-0.40, 0.80, 0.46]];
  const SUN_COLOR = [[4.30, 3.55, 2.60], [5.0, 2.35, 0.95], [0.13, 0.18, 0.33]];
  const ZENITH = [[0.50, 0.76, 1.30], [0.36, 0.40, 0.74], [0.055, 0.085, 0.200]];
  const HORIZON = [[0.92, 1.10, 1.34], [1.25, 0.74, 0.56], [0.100, 0.130, 0.250]];
  const LAMP = [2.0, 1.02, 0.40];
  const LAMP_STRENGTH = [0.05, 0.42, 0.80];
  const EXPOSURE = [0.88, 0.80, 1.35];
  /* what shines of itself: a lamp, lava */
  const GLOW = [0.25, 0.9, 1.5];
  /* The sky over it, as the screen shows it: at the horizon, which is the
     haze far land goes into too, and overhead; and its clouds, the side the
     sun is on and the side it is not. */
  const HAZE = [[0.70, 0.79, 0.87], [0.89, 0.67, 0.60], [0.10, 0.155, 0.315]];
  const OVERHEAD = [[0.27, 0.47, 0.73], [0.40, 0.33, 0.55], [0.028, 0.045, 0.135]];
  const CLOUD = [[0.96, 0.97, 0.98], [1.0, 0.80, 0.66], [0.24, 0.31, 0.50]];
  const CLOUD_UNDER = [[0.72, 0.78, 0.86], [0.68, 0.48, 0.55], [0.13, 0.18, 0.35]];
  /* how fast far land goes into the haze */
  const THICK = [0.00075, 0.00085, 0.00070];

  const vec = (a) => ({ value: [...a] });
  const uniforms = {
    jodSun: vec(SUN[0]), jodSunColor: vec(SUN_COLOR[0]), jodZenithLight: vec(ZENITH[0]), jodHorizonLight: vec(HORIZON[0]),
    jodLamp: vec([0, 0, 0]), jodExposure: { value: 1 }, jodGlow: { value: 0 },
    jodHaze: vec(HAZE[0]), jodOverhead: vec(OVERHEAD[0]), jodCloud: vec(CLOUD[0]), jodCloudUnder: vec(CLOUD_UNDER[0]), jodThick: { value: THICK[0] },
  };

  const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  /** How much of the sunset and of the night lies over the day at an hour from 0 to 24 (birta, rum.ts). */
  const birta = (t) => (t < 12
    ? { solsetur: 1 - ramp(t, 7.5, 9), nott: 1 - ramp(t, 5.5, 7) }
    : { solsetur: ramp(t, 16, 18), nott: ramp(t, 19, 21) });

  /** The light between the three: so much of the sunset over the day, and of the night over both. */
  function set({ solsetur, nott }) {
    const mix = (a, b, k) => a + (b - a) * k;
    const one = (t) => mix(mix(t[DAY], t[DUSK], solsetur), t[NIGHT], nott);
    const three = (t) => [0, 1, 2].map((i) => mix(mix(t[DAY][i], t[DUSK][i], solsetur), t[NIGHT][i], nott));
    const put = (name, list) => { const v = uniforms[name].value; for (let i = 0; i < 3; i++) v[i] = list[i]; };
    const sun = three(SUN), l = Math.hypot(...sun);
    put('jodSun', sun.map((v) => v / l));
    put('jodSunColor', three(SUN_COLOR)); put('jodZenithLight', three(ZENITH)); put('jodHorizonLight', three(HORIZON));
    put('jodHaze', three(HAZE)); put('jodOverhead', three(OVERHEAD)); put('jodCloud', three(CLOUD)); put('jodCloudUnder', three(CLOUD_UNDER));
    put('jodLamp', LAMP.map((v) => v * one(LAMP_STRENGTH) * 1.7));
    uniforms.jodExposure.value = one(EXPOSURE); uniforms.jodGlow.value = one(GLOW); uniforms.jodThick.value = one(THICK);
  }

  const HEAD = `
uniform vec3 jodSun;
uniform vec3 jodSunColor;
uniform vec3 jodZenithLight;
uniform vec3 jodHorizonLight;
uniform vec3 jodLamp;
uniform float jodExposure;
uniform float jodGlow;
uniform vec3 jodHaze;
uniform vec3 jodOverhead;
uniform float jodThick;
varying vec3 jodView;

/* AgX (Troy Sobotka), as fitted by Benjamin Wrensch, with the block's own contrast: tone in ljos.c */
vec3 jodTone(vec3 v) {
	vec3 a = vec3(
		0.842479062 * v.r + 0.0784335999 * v.g + 0.0792237451 * v.b,
		0.0423282422 * v.r + 0.878468636 * v.g + 0.0791661274 * v.b,
		0.0423756549 * v.r + 0.0784336 * v.g + 0.879142973 * v.b);
	vec3 x = (clamp(log2(max(a, vec3(1e-10))), -12.47393, 4.026069) + 12.47393) / 16.500002;
	vec3 x2 = x * x, x4 = x2 * x2;
	a = pow(max(15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232, vec3(0.0)), vec3(1.34));
	float y = dot(a, vec3(0.2126, 0.7152, 0.0722));
	a = y + 1.34 * (a - y);
	return clamp(vec3(
		1.196879 * a.r - 0.0980208811 * a.g - 0.0990297441 * a.b,
		-0.0528968518 * a.r + 1.15190313 * a.g - 0.0989611768 * a.b,
		-0.0529716355 * a.r - 0.0980434501 * a.g + 1.15107367 * a.b), 0.0, 1.0);
}

/* a colour of the map's, lit: which way it faces, how much sky it sees and how near a lamp is (0 to 1), and how deep in a corner it is */
vec3 jodLit(vec3 color, vec3 N, float sky, float block, float ao, float leafy) {
	vec3 albedo = pow(max(color, vec3(0.0)), vec3(2.2)) * 0.92;
	float facing = dot(N, jodSun);
	float sun = mix(max(facing, 0.0), 0.5 + 0.4 * abs(facing), leafy) * smoothstep(0.72, 1.0, sky);
	float rise = normalize(N * 0.5 + vec3(0.0, 0.6, 0.0)).y;
	float low = 1.0 - rise;
	vec3 around = mix(jodZenithLight, jodHorizonLight, low * low * low) * (0.10 + 0.90 * sky * sky) * ao * ao;
	float near = block * block * block * (0.35 + 0.65 * block);
	vec3 light = jodSunColor * sun + around * 0.85 + jodLamp * near + vec3(step(0.96, block) * jodGlow);
	return jodTone(albedo * light * jodExposure);
}

/* far land goes into the haze */
vec3 jodFar(vec3 color) {
	return mix(color, jodHaze, min(1.0 - exp(-max(length(jodView) - 190.0, 0.0) * jodThick), 0.9));
}
`;

  /* The one place BlueMap lights a detailed face, and what stands there
     instead. Water is told by its tint, which only it has at that clearness:
     it takes the sky on, more the flatter it is looked at. */
  const NEAR = [/\/\/apply ao\s*color\.rgb \*= vAo;\s*\/\/apply light\s*float light = mix\(vBlocklight, max\(vSunlight, vBlocklight\), sunlightStrength\);\s*color\.rgb \*= mix\(ambientLight, 1\.0, light \/ 15\.0\);/, `
	{
		vec3 N = normalize(vNormal);
		float leafy = step(abs(abs(N.x) - abs(N.z)), 0.05) * step(abs(N.y), 0.3);
		float tint = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);
		/* grass and leaves, which the map tints darker than daylight has them */
		float green = step(0.1, tint) * step(vColor.b, vColor.g);
		float water = step(0.1, tint) * step(vColor.g, vColor.b) * step(color.a, 0.95);
		color.rgb = jodLit(color.rgb * mix(1.0, mix(1.18, 1.24, leafy), green), N, vSunlight / 15.0, vBlocklight / 15.0, vAo, leafy);
		if (water > 0.5 && N.y > 0.5) {
			float flat_ = 1.0 - clamp(abs(normalize(jodView).y), 0.0, 1.0);
			float mirror = (0.10 + 0.62 * flat_ * flat_ * flat_) * smoothstep(0.5, 1.0, vSunlight / 15.0);
			color.rgb = mix(color.rgb, mix(jodOverhead, jodHaze, flat_ * flat_), mirror);
			color.a = min(1.0, color.a + mirror * 0.6);
		}
		color.rgb = jodFar(color.rgb);
	}
`];
  const FAR = [/color\.rgb \+= mix\(shade, shade \* 0\.3 \+ ao, aoStrength\);\s*float blockLight = metaToLight\(meta\);\s*float light = mix\(blockLight, 15\.0, sunlightStrength\);\s*color\.rgb \*= mix\(ambientLight, 1\.0, light \/ 15\.0\);/, `
	{
		/* What hangs in the air (the sky islands, the balloons) is drawn by this
		   layer as a sheet pulled down from it to the ground. Seen from the
		   ground those sheets stand across the sky, so there what belongs to
		   neither end of one is left out. */
		if (abs(vPosition.y - height - 1.0) > (vPosition.y > 120.0 ? 3.0 * lodScale : 8.0 + 12.0 * lodScale) && normalize(jodView).y > -0.3) discard;
		vec3 N = normalize(vec3(clamp(height - heightX, -3.0, 3.0) * -0.35, 2.0, clamp(height - heightZ, -3.0, 3.0) * -0.35));
		color.rgb = jodFar(jodLit(color.rgb, N, 1.0, metaToLight(meta) / 15.0, clamp(1.0 + shade * 1.6 + ao, 0.0, 1.1), 0.0));
	}
`];
  /* which way this point is looked at from, in the world's own directions */
  const LOOK = (at) => `
	jodView = (vec4((${at}).xyz, 0.0) * viewMatrix).xyz;
}`;

  /** A shader of BlueMap's with the page's light in it; null when it is not the one this was written for. */
  function near(vertex, fragment) {
    if (!NEAR[0].test(fragment) || !/void main\(\) \{/.test(vertex)) return null;
    return {
      /* its own shading by a face's direction goes: the sun does that here */
      vertex: vertex.replace('void main() {', 'varying vec3 jodView;\nvoid main() {').replace(/float distFac = smoothstep\(1000\.0, 50\.0, distance\);/, 'float distFac = 0.0;').replace(/\}\s*$/, LOOK('viewMatrix * modelMatrix * vec4(position, 1.0)')),
      fragment: fragment.replace('void main() {', `${HEAD}\nvoid main() {`).replace(...NEAR),
    };
  }
  function far(vertex, fragment) {
    if (!FAR[0].test(fragment) || !/void main\(\) \{/.test(vertex)) return null;
    return {
      vertex: vertex.replace('void main() {', 'varying vec3 jodView;\nvoid main() {').replace(/\}\s*$/, LOOK('viewMatrix * modelMatrix * vec4(vPosition, 1.0)')),
      fragment: fragment.replace('void main() {', `${HEAD}\nvoid main() {`).replace(...FAR).replace('vec3 adjustedVoidColor = adjustColor(voidColor);', 'vec3 adjustedVoidColor = jodHaze;'),
    };
  }

  /** Puts the light on a map that has loaded: on the tiles it has and those to come. False when this BlueMap is built another way, and then it keeps its own. */
  function put(map) {
    const loaders = map?.lowresTileManager?.map((m) => m?.tileLoader) ?? [], first = map?.hiresMaterial?.[0];
    if (!first || !loaders.length || loaders.some((l) => typeof l?.fragmentShader !== 'string')) return false;
    const n = near(first.vertexShader, first.fragmentShader), f = far(loaders[0].vertexShader, loaders[0].fragmentShader);
    if (!n || !f) return false;
    const dress = (m, s) => { m.vertexShader = s.vertex; m.fragmentShader = s.fragment; Object.assign(m.uniforms, uniforms); m.needsUpdate = true; };
    for (const m of map.hiresMaterial) dress(m, n);
    for (const l of loaders) { l.vertexShader = f.vertex; l.fragmentShader = f.fragment; Object.assign(l.uniforms, uniforms); }
    for (const manager of map.lowresTileManager) manager.tiles?.forEach((t) => { if (t.model?.material) dress(t.model.material, f); });
    return true;
  }

  set({ solsetur: 0, nott: 0 });
  window.jodLjos = { birta, set, put, uniforms, near, far, HEAD, tables: { SUN, SUN_COLOR, ZENITH, HORIZON, LAMP, LAMP_STRENGTH, EXPOSURE } };
})();
