/* JOÐ's part of the BlueMap viewer, loaded by the index.html that
   scripts/bluemap-brand.mjs writes. BlueMap boots on its own; once its map
   has loaded, this

   - draws at one of three qualities, Létt, Venjulegt or Mikið, the one
     setting its menu offers in place of BlueMap's sliders; Venjulegt is sharp
     but no heavier than it needs to be, with a smaller hires area on phones;
   - asks for each detailed tile that is the same as in an earlier copy of
     the map at the address it had then, so a new copy doesn't send everyone
     back for the whole map;
   - draws one frame for each tile that arrives, not a second of frames at
     the screen's full rate, so a map whose tiles come in slowly doesn't
     keep the GPU flat out while they do;
   - eases Venjulegt off a step at a time on a device that can't draw it
     smoothly while the camera moves (and, with ?maelir, shows what each
     frame costs);
   - keeps BlueMap's menu to what a visitor uses: the rest is hidden;
   - holds the camera over the part of the world that is rendered, so nobody
     drifts out into the void;
   - puts the plank with the way back to JOÐ across the top of the full screen
     map (named for the base on a base map's viewer, /kort/<id>), and turns a
     place's lantern into its postcard;
   - lights the map as the front page's block is lit (ljos.js), at the hour it
     is, or the one the page was in: day, sunset, night and all between, under
     a sky with the game's square clouds, and by night with pixel stars and
     tonight's square moon in its phase;
   - and, inside the home page's frame, answers the page: when the first view
     is ready (so the portal's swirl can open), when its menu is open, pausing
     while nobody sees it, the hour, night and day, flying to a place, and
     following a player.

   The page talks to it through window.jod (same origin); it talks back with
   postMessage({ source: 'jod-map', type, … }). */
(() => {
  'use strict';

  const facts = window.JOD_MAP || {};
  const embedded = window.top !== window;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 899px)').matches;
  const params = new URLSearchParams(location.search);
  /* the view the viewer was opened with: BlueMap writes its own over the address as soon as it has one */
  const opening = location.hash.slice(1);

  /* the hires layer on a phone: 96–127 blocks is 7×7 tiles instead of 9×9 */
  const PHONE_HIRES = 110;
  const QUALITY_KEY = 'jod-map-quality';
  /* how far past the rendered edge the camera may look before it is held */
  const MARGIN = 48;
  const NIGHT = 0.25;
  const NIGHT_AMBIENT = 0.18;

  const tell = (type, detail) => {
    if (embedded) window.parent.postMessage({ source: 'jod-map', type, ...detail }, location.origin);
  };

  /* ─── tiles kept from an earlier copy ──────────────────────── */

  /* A new copy of the map has a new version, and the viewer reads the map
     under it; but a detailed tile that is the same as in an earlier copy is
     asked for at the address it had then (facts.kept, written by
     scripts/bluemap-brand.mjs: { version: 'x,z x,z …' }), which the browser
     and the CDN already hold. Without this every copy sent every visitor
     back for the whole map, a tile at a time, even when only a corner of it
     had changed. The /bluemap-data route keeps both addresses for a year. */
  const kept = new Map();
  for (const [v, list] of Object.entries(facts.kept || {})) {
    for (const xz of String(list).split(' ')) if (xz) kept.set(xz, v);
  }
  if (kept.size && facts.version && facts.map && typeof window.fetch === 'function') {
    const prefix = `/bluemap-data/${facts.version}/maps/${facts.map}/tiles/0/`;
    /* x-2/1/6/z-2/8/4.prbm.gz → -216,-284, as BlueMap lays the tiles out */
    const TILE = /^x(-?[\d/]+?)\/z(-?[\d/]+)\.prbm(\.gz)?$/;
    const coord = (s) => Number(s.replace(/\//g, ''));
    const native = window.fetch.bind(window);
    window.fetch = (input, init) => {
      try {
        const asked = input instanceof Request ? input.url : String(input);
        const url = new URL(asked, location.href);
        if (url.origin === location.origin && url.pathname.startsWith(prefix)) {
          const tail = url.pathname.slice(prefix.length);
          const m = TILE.exec(tail);
          const v = m && kept.get(`${coord(m[1])},${coord(m[2])}`);
          if (v) {
            url.pathname = `/bluemap-data/${v}/maps/${facts.map}/tiles/0/${tail}`;
            return native(input instanceof Request ? new Request(url.href, input) : url.href, init);
          }
        }
      } catch { /* anything unexpected goes out as it was asked */ }
      return native(input, init);
    };
  }

  const jod = (window.jod = {
    ready: false,
    night: false,
    flying: false,
    paused: false,
    /* set once the map has loaded */
    pause() {},
    settled() { return Promise.resolve(); },
    setNight() {},
    setHour() {},
    flyTo() {},
    view() {},
    choose() {},
    follow() { return 'missing'; },
    unfollow() {},
    /* glass: in view but not yet taken in hand, so BlueMap's own tools stay hidden (jod.css) */
    glass(on) { document.documentElement.classList.toggle('jod-glass', !!on); },
  });

  /* ─── the way back, and what this is (full screen only) ────── */

  /* Written out rather than left to toLocaleDateString, which falls back to
     English wherever the browser carries no Icelandic. Iceland keeps UTC. */
  const MONTHS = ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'];
  const dateIs = (d) => `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

  function plank() {
    const bar = document.createElement('header');
    bar.id = 'jod-plank';
    const back = document.createElement('a');
    back.className = 'jod-plank__back';
    back.href = '/';
    back.textContent = 'Til baka';
    /* came from the site: go back to exactly where the visitor was */
    back.addEventListener('click', (e) => {
      if (document.referrer.startsWith(location.origin) && history.length > 1) {
        e.preventDefault();
        history.back();
      }
    });
    const title = document.createElement('span');
    title.className = 'jod-plank__title';
    /* a base map's viewer (/kort/<id>) names its base; the main map is the world */
    title.textContent = facts.title || 'Heimurinn';
    bar.append(back, title);
    const synced = facts.syncedAt ? new Date(facts.syncedAt) : null;
    if (synced && !Number.isNaN(synced.getTime())) {
      const note = document.createElement('span');
      note.className = 'jod-plank__note';
      note.textContent = facts.title ? `teiknað ${dateIs(synced)}` : `eins og hann var ${dateIs(synced)}`;
      bar.append(note);
    }
    document.body.append(bar);
  }

  /* ─── the places ───────────────────────────────────────────── */

  /* A lantern is BlueMap marker markup (src/lib/bluemap-markers.ts). In the
     frame, a click opens the place's postcard on the page; full screen, the
     first click shows what the place is and the second opens its postcard. */
  document.addEventListener('click', (e) => {
    const pin = e.target instanceof Element ? e.target.closest('.jod-pin') : null;
    if (!pin) return;
    e.preventDefault();
    e.stopPropagation();
    const id = Number(pin.dataset.stadur);
    if (!Number.isFinite(id)) return;
    if (embedded) {
      tell('place', { id });
      return;
    }
    if (pin.classList.contains('is-chosen')) {
      location.href = `/stadur/${id}`;
      return;
    }
    jod.choose(id);
  }, true);

  function choose(id) {
    for (const pin of document.querySelectorAll('.jod-pin.is-chosen')) pin.classList.remove('is-chosen');
    if (id === null || id === undefined) return;
    const pin = document.querySelector(`.jod-pin[data-stadur="${Number(id)}"]`);
    if (!pin) return;
    pin.classList.add('is-chosen');
    if (!embedded && !pin.querySelector('.jod-pin__more')) {
      const more = document.createElement('small');
      more.className = 'jod-pin__more';
      more.textContent = 'Ýttu aftur til að skoða';
      pin.querySelector('.jod-pin__label')?.append(more);
    }
  }

  /* ─── once the map is there ────────────────────────────────── */

  /* A map that will not come (its settings or textures could not be
     fetched) leaves BlueMap errored, or still waiting after a minute: the
     page is told, so it keeps its still rather than an empty viewer. A
     browser that cannot draw it at all (no WebGL2) has BlueMap put a page of
     its own up, in English; it is said here in Icelandic, and at once. */
  function whenLoaded(cb, failed) {
    const started = Date.now();
    const check = () => {
      const app = window.bluemap, dead = document.getElementById('bm-app-err');
      if (dead) {
        dead.textContent = 'Þessi vafri getur ekki teiknað heiminn í þrívídd. Hann þarf WebGL2: prófaðu nýrri vafra, eða kveiktu á skjákortshröðun í stillingum hans.';
        return failed();
      }
      if (app?.mapViewer?.map && app.mapViewer.data.mapState === 'loaded') return cb(app);
      if (app?.mapViewer?.data.mapState === 'errored' || Date.now() - started >= 60000) return failed();
      setTimeout(check, 100);
    };
    check();
  }

  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

  /* A glide on a channel (the camera, the sun) overtakes the one before it
     on the same channel: the older one stops where it is and its `done`
     never runs, so two chips pressed one after the other end at the second,
     rather than the first glide writing the camera after the second landed. */
  const glides = new Map();
  function animate(duration, frame, done, channel) {
    const run = channel ? (glides.get(channel) ?? 0) + 1 : 0;
    if (channel) glides.set(channel, run);
    const overtaken = () => channel !== undefined && glides.get(channel) !== run;
    if (reduce || duration <= 0) { frame(1); done?.(); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (overtaken()) return;
      const k = Math.min(1, (now - t0) / duration);
      frame(ease(k));
      if (k < 1) requestAnimationFrame(step); else done?.();
    };
    requestAnimationFrame(step);
  }

  /* ─── the sky over it ──────────────────────────────────────── */

  /* BlueMap paints its sky as one flat colour. Here it is the hour's: from
     the haze on the horizon, which far land goes into as well (ljos.js), up
     to what is overhead, with the game's own clouds in squares of twelve
     blocks, thick enough to have a lit side and an under side. By night come
     the stars, the sky cut into six faces as a cube is and each face into
     cells, a square of one or two of the screen's own pixels in most of them,
     so they stand still as the camera turns and never twinkle; and the moon
     as the game draws it, ten by ten with its craters, in the phase the real
     one is in tonight (src/lib/moon.ts, src/components/badlands/Bits.tsx),
     low in the sky a little left of where the start view faces. They come out
     once the map is seen (starsOut). A recording (?upptaka: the stills from
     the air and the poster) keeps BlueMap's own light and flat sky, which the
     stills key out. */
  const SKY = {
    jodNight: { value: 0 },   /* 0 by day, 1 at night (paint) */
    jodStars: { value: 0 },   /* how far the stars have come out */
    jodStar: { value: [0xe8 / 255, 0xdc / 255, 0xc4 / 255] },     /* --star, the paper */
    jodCrater: { value: [0.72, 0.65, 0.55] },                      /* .b-moon__crater: the paper into the faint ink */
    jodMoonDir: { value: [0, 1, 0] },
    jodMoonRight: { value: [1, 0, 0] },
    jodMoonUp: { value: [0, 0, 1] },
    /* half the moon's width in the sky, as the tangent of the angle: seven degrees across, a little under the game's */
    jodMoonSize: { value: Math.tan((3.5 * Math.PI) / 180) },
    jodMoonCols: { value: new Array(10).fill(0) },
  };
  /* The moon's lit share of its face in each of the game's eight phases, as
     Bits.tsx draws it: the rows lit in each of the ten columns of its body,
     [first, last], waxing from the right. Checked against src/lib/moon.ts by
     src/lib/__tests__/bluemap-sky.test.ts. */
  const D = [], F = [[1, 10]], MID = [[4, 7]], TALL = [[2, 9]], ENDS = [[1, 2], [9, 10]];
  const MOON_COLUMNS = [
    [D, D, D, D, D, D, D, D, D, D],
    [D, D, D, D, D, D, MID, TALL, F, F],
    [D, D, D, D, D, F, F, F, F, F],
    [D, D, ENDS, F, F, F, F, F, F, F],
    [F, F, F, F, F, F, F, F, F, F],
    [F, F, F, F, F, F, F, ENDS, D, D],
    [F, F, F, F, F, D, D, D, D, D],
    [F, F, TALL, MID, D, D, D, D, D, D],
  ];
  /* the phase tonight, as src/lib/moon.ts counts it: the moon's age from a known new moon, in eighths of the mean month */
  const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
  const SYNODIC = 29.530588853;
  const moonPhase = (d) => {
    const forced = params.get('tungl');
    if (forced !== null && /^[0-7]$/.test(forced)) return Number(forced);
    const days = (d.getTime() - NEW_MOON) / 864e5;
    return Math.round((((days % SYNODIC) + SYNODIC) % SYNODIC) / SYNODIC * 8) % 8;
  };
  /* each column's lit rows as bits, row one the lowest */
  const moonCols = (phase) => (MOON_COLUMNS[phase] ?? MOON_COLUMNS[0]).map((runs) => runs.reduce((m, [a, b]) => { for (let r = a; r <= b; r++) m |= 1 << (r - 1); return m; }, 0));
  /* Where the moon stands: sixteen degrees left of the way the start view
     faces (BlueMap's rotation, 0 facing north), seven degrees over the
     horizon: in the strip of sky over the water as the map opens, where the
     town's towers stand to the right, and higher as the camera levels out.
     To someone who comes out of the portal it stands ten degrees left of the
     way he faces and eleven up, over the village at the mouth of the
     harbour. One evening, one moon: it does not move. */
  const moonBasis = (start, left = 16, high = 7) => {
    const rotation = Number(String(start ?? '').split(':')[5]) || 0;
    const h = [Math.sin(rotation), -Math.cos(rotation)];
    const right = [-h[1], h[0]];
    const az = (-left * Math.PI) / 180, el = (high * Math.PI) / 180;
    const xz = [Math.cos(az) * h[0] + Math.sin(az) * right[0], Math.cos(az) * h[1] + Math.sin(az) * right[1]];
    const dir = [xz[0] * Math.cos(el), Math.sin(el), xz[1] * Math.cos(el)];
    /* the camera's right as it looks at the moon (right of facing north is east), and its up */
    const r = [-dir[2], 0, dir[0]];
    const rl = Math.hypot(r[0], r[2]) || 1;
    const rt = [r[0] / rl, 0, r[2] / rl];
    const up = [rt[1] * dir[2] - rt[2] * dir[1], rt[2] * dir[0] - rt[0] * dir[2], rt[0] * dir[1] - rt[1] * dir[0]];
    return { dir, right: rt, up };
  };

  const SKY_SHADER = `
uniform vec3 jodHaze;
uniform vec3 jodOverhead;
uniform vec3 jodCloud;
uniform vec3 jodCloudUnder;
uniform vec3 jodSun;
uniform float jodNight;
uniform float jodStars;
uniform vec3 jodStar;
uniform vec3 jodCrater;
uniform vec3 jodMoonDir;
uniform vec3 jodMoonRight;
uniform vec3 jodMoonUp;
uniform float jodMoonSize;
uniform float jodMoonCols[10];

varying vec3 vPosition;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

/* the stars: how much of this pixel one covers */
float stars(vec3 d) {
	vec3 a = abs(d);
	vec2 uv;
	float face;
	if (a.y >= a.x && a.y >= a.z) { uv = d.xz / a.y; face = d.y > 0.0 ? 0.0 : 1.0; }
	else if (a.x >= a.z) { uv = d.zy / a.x; face = d.x > 0.0 ? 2.0 : 3.0; }
	else { uv = d.xy / a.z; face = d.z > 0.0 ? 4.0 : 5.0; }
	vec2 g = (uv * 0.5 + 0.5) * 22.0;
	vec2 cell = floor(g);
	vec2 seed = cell + face * 101.0;
	float h = hash21(seed);
	if (h < 0.18) return 0.0;
	vec2 c = vec2(0.15 + 0.7 * hash21(seed + 7.0), 0.15 + 0.7 * hash21(seed + 13.0));
	/* one of the screen's pixels, in cells; held down where a face's edge makes the derivative jump */
	vec2 px = min(fwidth(g), vec2(0.08));
	vec2 s = px * (h > 0.6 ? 1.0 : 0.5);
	vec2 dd = abs(g - cell - c);
	float ax = 1.0 - smoothstep(s.x, s.x + px.x * 0.75, dd.x);
	float ay = 1.0 - smoothstep(s.y, s.y + px.y * 0.75, dd.y);
	return ax * ay;
}

/* whether a cell of the moon's body is lit: column and row counted from one, as Bits.tsx counts them */
float moonLit(int col, int row) {
	if (col < 1 || col > 10 || row < 1 || row > 10) return 0.0;
	return mod(floor(jodMoonCols[col - 1] / exp2(float(row - 1))), 2.0);
}

/* a crater, drawn only where every cell of it is lit, as on the page */
float craterAt(int cx, int cy, int x, int y, int w, int h) {
	if (cx < x || cx >= x + w || cy < y || cy >= y + h) return 0.0;
	for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
		if (i < w && j < h && moonLit(x + i, y + j) < 0.5) return 0.0;
	}
	return 1.0;
}

/* the moon: its colour where this direction falls on a lit cell of its face */
vec4 moon(vec3 d) {
	float along = dot(d, jodMoonDir);
	if (along < 0.5) return vec4(0.0);
	vec3 p = d / along - jodMoonDir;
	float x = dot(p, jodMoonRight) / jodMoonSize;
	float y = dot(p, jodMoonUp) / jodMoonSize;
	if (abs(x) >= 1.0 || abs(y) >= 1.0) return vec4(0.0);
	int cx = int(floor((x + 1.0) * 6.0));
	int cy = int(floor((1.0 - y) * 6.0));
	if (moonLit(cx, cy) < 0.5) return vec4(0.0);
	float crater = 0.0;
	crater = max(crater, craterAt(cx, cy, 3, 3, 2, 2));
	crater = max(crater, craterAt(cx, cy, 7, 2, 1, 1));
	crater = max(crater, craterAt(cx, cy, 6, 6, 2, 1));
	crater = max(crater, craterAt(cx, cy, 8, 8, 2, 1));
	crater = max(crater, craterAt(cx, cy, 2, 8, 1, 1));
	crater = max(crater, craterAt(cx, cy, 4, 9, 1, 1));
	return vec4(mix(jodStar, jodCrater, crater), 1.0);
}

/* whether a square of the clouds is cloud: broad drifts, broken up */
float cloudAt(vec2 c) {
	vec2 big = c / 9.0, i = floor(big), f = fract(big);
	f = f * f * (3.0 - 2.0 * f);
	float drift = mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
	vec2 mid = c / 3.0, j = floor(mid), g = fract(mid);
	float part = mix(mix(hash21(j + 31.0), hash21(j + vec2(32.0, 31.0)), g.x), mix(hash21(j + vec2(31.0, 32.0)), hash21(j + 32.0), g.x), g.y);
	return step(0.60, drift * 0.72 + part * 0.28 + (hash21(c + 7.0) - 0.5) * 0.06);
}

/* the clouds, 120 blocks up and six thick: the underside, or the first side of one met on the way through */
vec4 clouds(vec3 d) {
	if (d.y < 0.03) return vec4(0.0);
	float seen = smoothstep(0.03, 0.16, d.y);
	vec2 at = d.xz * (120.0 / d.y) / 12.0 + 1000.0, way = d.xz * (6.0 / d.y) / 12.0;
	if (cloudAt(floor(at)) > 0.5) return vec4(mix(jodCloudUnder, jodCloud, 0.35), seen);
	for (int i = 1; i <= 5; i++) {
		vec2 p = at + way * (float(i) / 5.0), c = floor(p);
		if (cloudAt(c) > 0.5) {
			/* which side was come in by, and whether the sun is on it */
			vec2 was = floor(at + way * (float(i - 1) / 5.0)), side = abs(c.x - was.x) > 0.5 ? vec2(sign(was.x - c.x), 0.0) : vec2(0.0, sign(was.y - c.y));
			return vec4(mix(jodCloudUnder, jodCloud, 0.55 + 0.45 * dot(side, normalize(jodSun.xz))), seen);
		}
	}
	return vec4(0.0);
}

void main() {
	vec3 d = normalize(vPosition);
	float up = clamp(d.y, 0.0, 1.0);
	vec3 sky = mix(jodHaze, jodOverhead, smoothstep(0.0, 0.62, up));

	float out_ = jodNight * jodStars;
	if (up > 0.0 && out_ > 0.0) {
		float st = stars(d) * smoothstep(0.0, 0.1, up) * 0.7;
		sky = mix(sky, jodStar, st * out_);
		vec4 m = moon(d);
		sky = mix(sky, m.rgb, m.a * out_);
	}
	vec4 c = clouds(d);
	gl_FragColor = vec4(mix(sky, c.rgb, c.a * 0.86), 1.0);
}
`;

  /* Gives BlueMap's sky the shader above. Nothing is replaced but the
     fragment program; the uniforms are added to the map's own, which every
     material shares. A BlueMap whose sky is built another way is left as it
     is. */
  function ownSky(viewer) {
    try {
      const mesh = viewer.skyboxScene?.children?.find((c) => c.isMesh && c.material && typeof c.material.fragmentShader === 'string');
      if (!mesh || !mesh.material.uniforms) return false;
      const way = opening.split(':');
      const basis = way.length === 10 && Number(way[4]) < 20 ? moonBasis(opening, 10, 11) : moonBasis(facts.start);
      SKY.jodMoonDir.value = basis.dir;
      SKY.jodMoonRight.value = basis.right;
      SKY.jodMoonUp.value = basis.up;
      SKY.jodMoonCols.value = moonCols(moonPhase(new Date()));
      Object.assign(mesh.material.uniforms, SKY, window.jodLjos.uniforms);
      mesh.material.fragmentShader = SKY_SHADER;
      mesh.material.needsUpdate = true;
      return true;
    } catch {
      return false;
    }
  }

  function setup(app) {
    const viewer = app.mapViewer;
    const cm = viewer.controlsManager;

    quality(app);
    /* the page's light (ljos.js), on every tile there is and those to come, and its sky */
    const lit = !params.has('upptaka') && !!window.jodLjos?.put(viewer.map) && ownSky(viewer);
    /* the stars come out over a moment once the map is seen: on its own in
       the whole-screen viewer; in the frame the map is ready behind the
       portal's swirl before anyone sees it, so there they wait for the first
       unpause. */
    let starsOut = () => {};
    let starsWait = false;
    if (lit) {
      let out = false;
      starsOut = () => {
        if (out) return;
        out = true;
        animate(1600, (k) => { SKY.jodStars.value = k; viewer.redraw(); });
      };
      if (embedded) starsWait = true; else setTimeout(starsOut, 600);
    }

    /* The camera stands on the ground, whose height BlueMap reads off the
       tiles. Before one is in it takes the ground to be at nought, so the
       camera began deep in the rock and climbed up through it. Until a tile
       says otherwise the ground is where the address has it (a view's height
       is three blocks over the ground, less the further the camera is). */
    if (!params.has('upptaka') && typeof viewer.map?.terrainHeightAt === 'function') {
      const read = viewer.map.terrainHeightAt.bind(viewer.map);
      /* off the low-detail tiles alone: it asks the detailed ones first, with
         a ray through every face of one, and always misses, this world lying
         further from nought than BlueMap draws at one go */
      if (viewer.map.raycaster) viewer.map.raycaster.intersectObjects = () => [];
      const at = opening.split(':');
      let ground = at.length === 10 && at[9] === 'perspective' ? Number(at[2]) / (1 - Math.min(Number(at[4]) / 500, 0.9)) - 3 : NaN;
      /* where the address stands one: held there to begin with, for BlueMap takes the height off the ground
         five blocks ahead (from the portal's top step, the dock below), and let go over the first steps */
      const stood = Number.isFinite(ground) && Number(at[4]) < 40 && Number(at[6]) > 1.2 ? { x: Number(at[1]), z: Number(at[3]), h: ground } : null;
      const feet = cm.controls?.mapHeight;
      if (feet && Number.isFinite(ground)) { feet.targetHeight = ground + 3; feet.cameraHeight = ground; }
      /* The low-detail tiles know a place by its highest block. To someone
         standing on the ground and looking along it, one far overhead is a
         roof and not a floor: the big portal stands inside a hollow mountain,
         whose top is eighty blocks up. From further off, or looking down, the
         camera goes over things as BlueMap has it. */
      const ROOF = 12, afoot = () => cm.distance < 40 && (cm.angle ?? 0) > 1.2;
      viewer.map.terrainHeightAt = (x, z) => {
        const h = read(x, z);
        /* nought is a tile that is not in yet */
        if (typeof h === 'number' && h > 0 && !(afoot() && h > ground + ROOF)) ground = h;
        if (stood && afoot()) return stood.h + (ground - stood.h) * Math.min(1, Math.max(0, Math.hypot(cm.position.x - stood.x, cm.position.z - stood.z) - 1) / 12);
        return Number.isFinite(ground) ? ground : false;
      };
    }

    /* The detailed tiles lie in a square round the point the camera holds, so
       to someone looking along the ground half of them were behind his back
       while what he looked at was drawn in low detail. The square is moved
       ahead of him instead, by how level he looks, and what he sees is asked
       for first, from the nearest out. As many tiles as before. */
    const tiles = viewer.map?.hiresTileManager, grid = viewer.map?.data?.hires;
    if (tiles && grid?.tileSize && typeof tiles.loadAroundTile === 'function' && typeof tiles.tryLoadTile === 'function') {
      const around = tiles.loadAroundTile.bind(tiles);
      const way = () => ({ x: Math.sin(cm.rotation), z: -Math.cos(cm.rotation) });
      const lead = (n) => {
        const level = cm.distance < 80 ? Math.min(1, Math.max(0, ((cm.angle ?? 0) - 1) / 0.35)) : 0, f = way();
        return { x: Math.round(f.x * level * (n - 1)), z: Math.round(f.z * level * (n - 1)) };
      };
      let asked = null, led = null;
      tiles.loadAroundTile = (x, z, dx, dz) => {
        asked = [x, z, dx, dz];
        led = lead(dx);
        around(x + led.x, z + led.z, dx, dz);
      };
      tiles.loadNextTile = () => {
        if (tiles.unloaded) return false;
        const f = way(), eye = viewer.camera?.position ?? cm.position, level = (cm.angle ?? 0) > 1 ? 1 : 0;
        const ex = (eye.x - (grid.translate?.x ?? 0)) / grid.tileSize.x - 0.5, ez = (eye.z - (grid.translate?.z ?? 0)) / grid.tileSize.z - 0.5;
        const have = new Set();
        tiles.tiles.forEach((t) => have.add(`${t.x},${t.z}`));
        let best = null, least = Infinity;
        for (let i = -tiles.viewDistanceX; i <= tiles.viewDistanceX; i++) for (let j = -tiles.viewDistanceZ; j <= tiles.viewDistanceZ; j++) {
          const x = tiles.centerTile.x + i, z = tiles.centerTile.y + j, dx = x - ex, dz = z - ez, far = Math.hypot(dx, dz);
          /* beside and behind him a tile counts as further off than it is */
          const cost = far + (far > 1 && level ? Math.max(0, 0.5 - (dx * f.x + dz * f.z) / far) * 5 : 0);
          if (cost < least && !have.has(`${x},${z}`)) { least = cost; best = [x, z]; }
        }
        return best ? tiles.tryLoadTile(best[0], best[1]) : false;
      };
      /* he turned: once he stops, the square follows */
      let turned = 0;
      (viewer.events ?? app.events)?.addEventListener('bluemapCameraMoved', () => {
        clearTimeout(turned);
        turned = setTimeout(() => {
          if (!asked || !led || jod.paused) return;
          const to = lead(asked[2]);
          if (to.x !== led.x || to.z !== led.z) tiles.loadAroundTile(...asked);
        }, 260);
      });
      viewer.updateLoadedMapArea?.();
    }

    /* From the ground a village across the water is all in one spot, and its
       names lay on top of each other. The nearest is written, and one that
       would cover it steps back until there is room or it is pointed at; its
       lantern stands where it is. */
    let names = 0;
    /* by the place's number, in a rule: BlueMap makes the lanterns anew each time it reads the places, and a mark on one was gone in seconds */
    const back = document.head.appendChild(document.createElement('style'));
    let backs = '';
    const spread = () => {
      names = 0;
      if (jod.paused) return;
      const pins = [...document.querySelectorAll('.jod-pin')].map((pin) => {
        const mark = pin.closest('.bm-marker-html') ?? pin, name = pin.querySelector('.jod-pin__label')?.getBoundingClientRect();
        return { id: Number(pin.dataset.stadur), name, near: (pin.classList.contains('is-chosen') ? 1e9 : 0) + (Number(mark.parentElement?.style.zIndex || mark.style.zIndex) || 0) };
      }).filter((p) => p.name?.width).sort((a, b) => b.near - a.near);
      const written = [], covered = [];
      for (const { id, name } of pins) {
        const covers = written.some((w) => name.left < w.right + 4 && name.right > w.left - 4 && name.top < w.bottom && name.bottom > w.top);
        if (covers) covered.push(id); else written.push(name);
      }
      const now = covered.sort((a, b) => a - b).map((id) => `.jod-pin[data-stadur="${id}"]:not(.is-chosen, :hover, :focus-visible) .jod-pin__label`).join(',');
      if (now !== backs) { backs = now; back.textContent = now && `${now}{opacity:0}`; }
    };
    const respread = () => { if (!names) names = setTimeout(spread, 140); };
    (viewer.events ?? app.events)?.addEventListener('bluemapCameraMoved', respread);
    window.addEventListener('resize', respread);
    /* the places come in a file of their own, after the map, and in the frame the map is first seen when it is taken up */
    const spreadSoon = () => { for (const ms of [0, 400, 1500, 4000, 9000]) setTimeout(respread, ms); };
    spreadSoon();

    /* A tile that arrives draws one frame. BlueMap draws at the screen's full
       rate for a whole second after every tile, which is over in a moment when
       the map comes out of a warm cache; but when the tiles come slowly (a new
       copy of the map, a base map nobody has opened yet) they arrive a few a
       second for a minute, and the map draws flat out all that time: it
       stutters on a phone and a laptop runs hot. Between those single frames
       BlueMap still draws every 50 ms for the animated blocks, and moving the
       camera still draws at the full rate. */
    const events = viewer.events ?? app.events;
    if (events && typeof viewer.redraw === 'function' && 'lastFrame' in viewer) {
      events.removeEventListener('bluemapTileLoaded', viewer.redraw);
      events.addEventListener('bluemapTileLoaded', () => {
        /* BlueMap's loop draws once 50 ms have passed since its last frame */
        viewer.lastFrame = Math.min(viewer.lastFrame, performance.now() - 50);
      });
    }

    /* Paused, the viewer draws nothing and stops asking for players. One
       frame is still drawn after a resize, since BlueMap sets its renderer's size then, which clears
       the canvas, and a paused map left on screen stood black until it was
       unpaused. BlueMap's own
       loop calls render within 50 ms, so the frame is drawn there. */
    const draw = viewer.render.bind(viewer);
    let oneFrame = false;
    viewer.render = (...args) => {
      if (!jod.paused) draw(...args);
      else if (oneFrame) { oneFrame = false; draw(...args); }
    };
    const drawOnce = () => { oneFrame = true; viewer.redraw(); };
    window.addEventListener('resize', () => { if (jod.paused) drawOnce(); });
    jod.pause = (on) => {
      if (jod.paused === !!on) return;
      jod.paused = !!on;
      for (const manager of [app.playerMarkerManager, app.markerFileManager]) {
        if (!manager) continue;
        if (on) manager.pauseAutoUpdates(); else manager.resumeAutoUpdates();
      }
      if (!on) {
        viewer.redraw();
        spreadSoon();
        if (starsWait) { starsWait = false; starsOut(); }
      }
    };

    /* The detailed tiles round where the camera stands and just ahead of it:
       what one stands among on coming out of the portal. The rest of the
       town comes after; with `sight`, all that is in view as far as houses
       are told apart is counted, a village over the water as well. */
    const near = (sight) => {
      const m = viewer.map, size = m?.data?.hires?.tileSize, shift = m?.data?.hires?.translate;
      if (!m?.hiresTileManager || !size) return { in: 0, of: 0 };
      const m4 = viewer.camera?.matrixWorld?.elements, eye = viewer.camera?.position ?? cm.position;
      const fx = m4 ? -m4[8] : 0, fz = m4 ? -m4[10] : 0, l = Math.hypot(fx, fz) || 1;
      const lens = viewer.camera, wide = Math.cos(Math.atan(Math.tan(((lens?.fov ?? 75) * Math.PI) / 360) * (lens?.aspect ?? 1)));
      let got = 0, of = 0;
      m.hiresTileManager.tiles?.forEach((t) => {
        const dx = (t.x + 0.5) * size.x + (shift?.x ?? 0) - eye.x, dz = (t.z + 0.5) * size.z + (shift?.z ?? 0) - eye.z;
        const far = Math.hypot(dx, dz), ahead = (dx * fx + dz * fz) / l;
        if (far > 24 && (far > (sight ? 170 : 62) || ahead < far * (sight ? wide : 0.35))) return;
        of++;
        /* one that could not be had is not waited for */
        if (t.model || (t.unloaded && !t.loading)) got++;
      });
      return { in: got, of };
    };
    jod.near = near;
    /* Behind the portal's swirl the map draws until it does so without a
       hitch: what is near is in and on the GPU, and frames come at an even
       pace. Three seconds of that at the most, then it is shown as it is; and
       for what is in view further off, half of that. */
    jod.settled = () => new Promise((done) => {
      const from = performance.now();
      let last = from;
      let even = 0;
      const step = (now) => {
        even = now - last < 40 ? even + 1 : 0;
        last = now;
        const n = near(now - from < 1600);
        if ((even >= 8 && n.of > 0 && n.in >= n.of) || now - from > 3000) { done(); return; }
        viewer.redraw();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    /* ─── the hour ─── */
    const sun = viewer.data.uniforms.sunlightStrength;
    const ambient = viewer.data.uniforms.ambientLight;
    /* BlueMap's night is dark, so its ambient light is lifted a little (never lowered) to keep the builds readable where its own light is used */
    if (ambient && ambient.value < NIGHT_AMBIENT) ambient.value = NIGHT_AMBIENT;
    const now_ = { solsetur: 0, nott: 0 };      /* what is drawn */
    let hour = 12;
    const paint = () => {
      if (lit) window.jodLjos.set(now_);
      SKY.jodNight.value = now_.nott;
      /* BlueMap's own idea of day and night, which its button shows, and a recording is drawn by */
      sun.value = 1 - (1 - NIGHT) * now_.nott;
      viewer.redraw();
    };
    const lightTo = (to, ms) => {
      const from = { ...now_ };
      jod.night = to.nott > 0.5;
      animate(ms, (k) => { now_.solsetur = from.solsetur + (to.solsetur - from.solsetur) * k; now_.nott = from.nott + (to.nott - from.nott) * k; paint(); }, undefined, 'sun');
      tell('night', { on: jod.night });
    };
    /* the light of an hour, from 0 to 24, as the page has it */
    jod.setHour = (h, instant) => {
      if (!Number.isFinite(h)) return;
      hour = h;
      lightTo(window.jodLjos?.birta(h) ?? { solsetur: 0, nott: 0 }, instant ? 0 : 1400);
    };
    /* night, or the day again: the hour's own light if that is not night, else noon */
    jod.setNight = (on, instant) => {
      const own = window.jodLjos?.birta(hour) ?? { solsetur: 0, nott: 0 };
      lightTo(on ? { solsetur: 1, nott: 1 } : own.nott <= 0.5 ? { solsetur: own.solsetur, nott: 0 } : { solsetur: 0, nott: 0 }, instant ? 0 : 1400);
    };
    /* BlueMap's button for day and night turns the page's light too */
    document.addEventListener('click', (e) => {
      if (!lit || !(e.target instanceof Element) || !e.target.closest('.day-night-switch')) return;
      e.preventDefault();
      e.stopPropagation();
      jod.setNight(!jod.night);
    }, true);
    /* A recording is taken at night, under BlueMap's own flat sky. Otherwise it is the hour it is
       (Iceland keeps UTC) until the page says another; ?dagur opens the map in daylight. */
    const clock = new Date();
    if (params.has('dagur')) jod.setHour(12, true);
    else if (params.has('upptaka')) jod.setNight(true, true);
    else jod.setHour(clock.getUTCHours() + clock.getUTCMinutes() / 60, true);

    /* Fly to a place: the camera's target glides there and comes in close enough to see it. */
    jod.flyTo = (point, id, done) => {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
      /* a place chosen while following a player: the place wins */
      if (id !== undefined && id !== null) jod.unfollow();
      const from = { x: cm.position.x, y: cm.position.y, z: cm.position.z, d: cm.distance, tilt: cm.angle ?? 0 };
      /* From the ground, as one stands on coming out of the portal, the way
         goes up first and then over the roofs, and ends looking down on the
         place from as far off as shows the whole of it. */
      const up = from.d < 30;
      const to = { x: point.x + 0.5, y: Number.isFinite(point.y) ? point.y : from.y, z: point.z + 0.5, d: up ? 56 : Math.min(from.d, 70), tilt: up ? 1.08 : from.tilt };
      const far = Math.hypot(to.x - from.x, to.z - from.z);
      jod.flying = true;
      animate(Math.min(up ? 2200 : 1600, (up ? 900 : 500) + far * 2), (k) => {
        const over = up ? Math.max(0, (k - 0.2) / 0.8) : k, rise = up ? Math.min(1, k * 1.7) : k;
        cm.position.x = from.x + (to.x - from.x) * over;
        cm.position.y = from.y + (to.y - from.y) * over;
        cm.position.z = from.z + (to.z - from.z) * over;
        cm.distance = from.d + (to.d - from.d) * rise;
        if (up) cm.angle = from.tilt + (to.tilt - from.tilt) * rise;
        viewer.redraw();
      }, () => { jod.flying = false; done?.(); }, 'camera');
      if (id !== undefined && id !== null) jod.choose(id);
    };
    jod.choose = choose;
    /* A whole view, as a link to it carries it (the page's ?syn=): the point
       the camera holds, how far off it stands, its turn and its tilt. */
    jod.view = (v) => {
      if (!v || ![v.x, v.y, v.z, v.d, v.rot, v.tilt].every(Number.isFinite)) return;
      const from = { x: cm.position.x, y: cm.position.y, z: cm.position.z, d: cm.distance, rot: cm.rotation, tilt: cm.angle ?? 0 };
      jod.flying = true;
      animate(900, (k) => {
        cm.position.x = from.x + (v.x - from.x) * k;
        cm.position.y = from.y + (v.y - from.y) * k;
        cm.position.z = from.z + (v.z - from.z) * k;
        cm.distance = from.d + (v.d - from.d) * k;
        cm.rotation = from.rot + (v.rot - from.rot) * k;
        if ('angle' in cm) cm.angle = from.tilt + (v.tilt - from.tilt) * k;
        viewer.redraw();
      }, () => { jod.flying = false; }, 'camera');
    };

    /* Keep the camera over the rendered world (a circle render mask gives a round one). */
    const b = facts.bounds;
    const inside = b ? (() => {
      const cx = (b.minX + b.maxX) / 2;
      const cz = (b.minZ + b.maxZ) / 2;
      const rx = (b.maxX - b.minX) / 2 + MARGIN;
      const rz = (b.maxZ - b.minZ) / 2 + MARGIN;
      return { cx, cz, rx, rz, has: (x, z) => b.shape === 'circle'
        ? Math.hypot((x - cx) / rx, (z - cz) / rz) <= 1
        : Math.abs(x - cx) <= rx && Math.abs(z - cz) <= rz };
    })() : null;

    /* Follow a player: the camera flies to them and then keeps with them.
       BlueMap lets go by itself when the map is dragged; a player who walks
       out of the rendered world, or leaves the server, is let go here, since
       the camera is held over the rendered world. */
    let following = null;
    const home = () => viewer.map?.data?.id === facts.map;
    const playerNamed = (name) => {
      const set = app.playerMarkerManager?.getPlayerMarkerSet(false);
      if (!set) return null;
      const want = String(name).toLowerCase();
      for (const marker of set.markers.values()) {
        if (marker.visible && String(marker.data.name).toLowerCase() === want) return marker;
      }
      return null;
    };
    const letGo = (why) => {
      if (!following) return;
      const name = following.name;
      following = null;
      cm.controls?.stopFollowingPlayerMarker?.();
      tell('follow', { name: null, ...(why ? { [why]: name } : {}) });
    };
    jod.follow = (name) => {
      const marker = playerNamed(name);
      if (!marker) return 'missing';
      const p = marker.position;
      if (inside && home() && !inside.has(p.x, p.z)) return 'outside';
      if (!cm.controls?.followPlayerMarker) return 'missing';
      letGo();
      following = { name: marker.data.name, marker };
      tell('follow', { name: following.name });
      jod.flyTo({ x: p.x - 0.5, y: p.y, z: p.z - 0.5 }, null, () => {
        if (following?.marker === marker) cm.controls?.followPlayerMarker?.(marker);
      });
      return 'ok';
    };
    jod.unfollow = () => letGo();
    setInterval(() => {
      if (!following) return;
      const set = app.playerMarkerManager?.getPlayerMarkerSet(false);
      if (!set || ![...set.markers.values()].includes(following.marker) || !following.marker.visible) letGo('gone');
    }, 2000);

    app.events.addEventListener('bluemapCameraMoved', () => {
      if (following) {
        const p = following.marker.position;
        if (inside && home() && !inside.has(p.x, p.z)) { letGo('outside'); return; }
        /* dragged away: BlueMap has already let go */
        if (cm.controls?.data && cm.controls.data.followingPlayer === null && !jod.flying) letGo();
      }
      if (!inside) return;
      /* the edges are the home map's; another map (a whole-world lowres one, say) roams free */
      if (app.appState?.controls?.state === 'free' || !home()) return;
      const p = cm.position;
      const dx = p.x - inside.cx;
      const dz = p.z - inside.cz;
      if (b.shape === 'circle') {
        const d = Math.hypot(dx / inside.rx, dz / inside.rz);
        if (d > 1) { p.x = inside.cx + dx / d; p.z = inside.cz + dz / d; }
      } else {
        if (Math.abs(dx) > inside.rx) p.x = inside.cx + Math.sign(dx) * inside.rx;
        if (Math.abs(dz) > inside.rz) p.z = inside.cz + Math.sign(dz) * inside.rz;
      }
    });

    /* Where the map is looking, for the page's F3 lines: the point the
       camera holds, as F3 writes a block's position, and the way the camera
       faces, by the game's compass (north is towards negative Z), and for its
       locator bar the camera's turn itself, to a few degrees. A few times a
       second at most, and only when it changed. */
    let lastCamera = '';
    let cameraTimer = 0;
    const sendCamera = () => {
      cameraTimer = 0;
      const p = cm.position;
      const m = viewer.camera?.matrixWorld?.elements;
      const fx = m ? -m[8] : 0;
      const fz = m ? -m[10] : -1;
      const facing = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'east' : 'west') : (fz > 0 ? 'south' : 'north');
      const rotation = Math.round(cm.rotation * 20) / 20;
      const eye = viewer.camera?.position;
      /* how far off and how far tilted too, so the page can hand out a link to this very view (jod.view) */
      const at = { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z), facing, rotation, ex: Math.floor(eye?.x ?? p.x), ez: Math.floor(eye?.z ?? p.z), d: Math.round(cm.distance), tilt: Math.round((cm.angle ?? 0) * 100) / 100 };
      const key = `${at.x} ${at.y} ${at.z} ${facing} ${rotation} ${at.d} ${at.tilt}`;
      if (key === lastCamera) return;
      lastCamera = key;
      tell('camera', at);
    };
    if (embedded) {
      app.events.addEventListener('bluemapCameraMoved', () => { if (!cameraTimer) cameraTimer = setTimeout(sendCamera, 150); });
      sendCamera();
    }

    /* ?upptaka: stills being taken (scripts/map-air.mjs), in a
       browser drawing in software, where every frame is slow and easing off
       would only take the detail out of the stills */
    if (!params.has('upptaka')) keepSmooth(app);
    if (params.has('maelir')) meter(app);

    jod.ready = true;
    tell('hello', {});
    if (embedded) progress();
  }

  /* ─── quality: the one setting ─────────────────────────────── */

  /* BlueMap offers three resolutions and two view-distance sliders; the menu
     offers one choice instead. hires is the radius of full detail in blocks
     (32-block tiles, so 100 → 7×7, 160 → 11×11, 250 → 15×15), scale the
     device pixels drawn per CSS pixel. Venjulegt draws at most two device
     pixels per CSS pixel: three draw 2.25 times the pixels of two, and a
     Minecraft texture looks the same either way. The choice is kept in the
     browser; BlueMap itself keeps nothing (useCookies is off). */
  const QUALITIES = ['lett', 'venjulegt', 'mikid'];
  const QUALITY_LABEL = { lett: 'Létt', venjulegt: 'Venjulegt', mikid: 'Mikið' };
  /* kept as the quality's name, with a mark when it was picked by hand
     ("venjulegt!"), since a Venjulegt picked in the menu is never eased */
  const saveQuality = (q) => { try { localStorage.setItem(QUALITY_KEY, picked ? `${q}!` : q); } catch { /* private mode: kept for this visit only */ } };
  let picked = false;
  let qualityNow = (() => {
    try {
      const kept = localStorage.getItem(QUALITY_KEY) || '';
      const q = kept.replace(/!$/, '');
      if (QUALITIES.includes(q)) { picked = kept.endsWith('!'); return q; }
    } catch { /* none */ }
    return 'venjulegt';
  })();
  /* before the map has loaded, a choice is only remembered; quality() applies it */
  let applyQuality = (q) => {
    if (!QUALITIES.includes(q)) return;
    qualityNow = q;
    saveQuality(q);
    tidy();
  };

  function quality(app) {
    const viewer = app.mapViewer;
    const dpr = window.devicePixelRatio || 1;
    const normal = Math.min(1, 2 / dpr);
    /* A map whose detailed tiles are much heavier than the main map's (a base
       map of mountains, /kort/<id>) draws a smaller square of them, so a phone
       holds about the same weight: facts.weight says how many times heavier,
       and lighterHires in scripts/bluemap-brand.mjs, which wrote it, does the
       same. Never less than 3×3 tiles. The map's own settings.json is already
       made lighter, so `desk` is left as it is. */
    const weight = Math.max(1, Number(facts.weight) || 1);
    const light = (d) => (weight > 1 ? Math.max(48, Math.round(d / Math.sqrt(weight))) : d);
    const desk = Number(app.settings?.hiresSliderDefault) || 160;
    const table = {
      lett:      { hires: light(phone ? 70 : 100),                scale: normal / 2 },
      venjulegt: { hires: phone ? light(PHONE_HIRES) : desk,      scale: normal },
      mikid:     { hires: light(phone ? 160 : 250),               scale: Math.min(2, 3 / dpr) },
    };
    applyQuality = (q) => {
      const base = table[q];
      if (!base) return;
      qualityNow = q;
      /* Venjulegt is eased to what this device draws smoothly (keepSmooth
         below); a quality picked in the menu is drawn as it is */
      const t = q === 'venjulegt' && !picked ? eased(base, easeStep) : base;
      viewer.superSampling = t.scale;
      viewer.data.loadedHiresViewDistance = t.hires;
      viewer.updateLoadedMapArea();
      viewer.redraw();
      saveQuality(q);
      tidy();
    };
    applyQuality(qualityNow);
    /* the next step that actually draws less, or null at the last */
    nextEase = () => {
      const now = eased(table.venjulegt, easeStep);
      for (let n = easeStep + 1; n <= EASE_STEPS; n++) {
        const t = eased(table.venjulegt, n);
        if (t.hires !== now.hires || t.scale !== now.scale) return n;
      }
      return null;
    };
  }

  /* ─── keeping it smooth ────────────────────────────────────── */

  /* Venjulegt was sized for a good computer: since 29 September an 11×11
     square of detailed tiles at two device pixels per CSS pixel, and every
     detailed tile is many draws (one per block texture in it). A slower
     machine can't draw that fast enough while the camera moves, and the map
     stutters. So while the camera moves the frame rate is watched, and if it
     stays under about 38 frames a second Venjulegt eases off a step: fewer
     device pixels, a ring fewer of detailed tiles, fewer pixels again, and
     another ring. A step that doesn't help (a screen held to 30 frames a
     second on battery, say) is taken back and the easing stops there. The
     step is kept in the browser for a few days, so the next visit starts
     smooth. A quality picked in the menu is never eased. */
  const EASE_KEY = 'jod-map-ease';
  const EASE_STEPS = 4;
  const EASE_DAYS = 3;
  /* a frame slower than this, as the median of a stretch of moving frames, is too slow */
  const SLOW_MS = 26;
  let easeStep = (() => {
    try {
      const kept = JSON.parse(localStorage.getItem(EASE_KEY) || 'null');
      if (kept && Date.now() - kept.at < EASE_DAYS * 864e5) return Math.min(EASE_STEPS, Math.max(0, kept.step | 0));
    } catch { /* none kept */ }
    return 0;
  })();
  const saveEase = () => { try { localStorage.setItem(EASE_KEY, JSON.stringify({ step: easeStep, at: Date.now() })); } catch { /* this visit only */ } };
  let nextEase = () => null;
  function eased(t, n) {
    const dpr = window.devicePixelRatio || 1;
    return {
      hires: n >= 4 ? Math.max(48, t.hires - 64) : n >= 2 ? Math.max(48, t.hires - 32) : t.hires,
      scale: n >= 3 ? Math.min(t.scale, 1 / dpr) : n >= 1 ? Math.min(t.scale, 1.5 / dpr) : t.scale,
    };
  }

  function keepSmooth(app) {
    const viewer = app.mapViewer;
    const started = performance.now();
    const gaps = [];
    let last = 0;
    let settleUntil = started + 3000;   /* the opening glide, while the first tiles pour in */
    let trial = null;                   /* a step just taken: { from, before } */
    const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
    const draw = viewer.render.bind(viewer);
    viewer.render = (...args) => {
      draw(...args);
      const now = performance.now();
      /* only frames drawn back to back while the camera moves say how fast it can draw */
      const moving = Date.now() - viewer.lastRedrawChange < 1000;
      const gap = now - last;
      last = now;
      /* a gap over a second is a pause (a hidden tab, a stopped loop), not a frame */
      if (!moving || jod.paused || document.hidden || now < settleUntil || gap > 1000) return;
      if (qualityNow !== 'venjulegt' || picked) return;
      gaps.push(gap);
      /* judged after 30 frames, or 3 seconds of them on a device that draws few */
      if (gaps.length < 30 && !(gaps.length >= 6 && gaps.reduce((a, b) => a + b, 0) >= 3000)) return;
      const m = median(gaps);
      gaps.length = 0;
      if (trial) {
        /* the step didn't make it noticeably faster: drawing isn't what holds it back */
        if (m > trial.before * 0.85) {
          easeStep = trial.from;
          saveEase();
          applyQuality('venjulegt');
          keepSmooth.done = true;
        }
        trial = null;
        settleUntil = now + 1000;
        return;
      }
      if (keepSmooth.done || m <= SLOW_MS) return;
      const n = nextEase();
      if (n === null) return;
      trial = { from: easeStep, before: m };
      easeStep = n;
      saveEase();
      applyQuality('venjulegt');
      settleUntil = now + 1000;
    };
  }

  /* ─── ?maelir: what the map costs to draw ──────────────────── */

  /* A readout in the corner, for telling where a slow map's time goes:
     frames a second while moving, draw calls and triangles per frame, how
     many detailed tiles are drawn, device pixels per CSS pixel, and the
     easing step. Only with ?maelir in the address. */
  function meter(app) {
    const viewer = app.mapViewer;
    const info = viewer.renderer?.info;
    if (!info) return;
    info.autoReset = false;
    const box = document.createElement('output');
    box.className = 'jod-meter';
    document.body.append(box);
    const frames = [];
    let calls = 0, triangles = 0;
    const draw = viewer.render.bind(viewer);
    viewer.render = (...args) => {
      info.reset();
      draw(...args);
      calls = info.render.calls;
      triangles = info.render.triangles;
      frames.push(performance.now());
    };
    const n = (v) => Math.round(v).toLocaleString('is-IS');
    setInterval(() => {
      const now = performance.now();
      while (frames.length && now - frames[0] > 1000) frames.shift();
      let tiles = 0;
      viewer.map?.hiresTileManager?.tiles?.forEach((t) => { if (t.model) tiles++; });
      const px = (window.devicePixelRatio || 1) * viewer.superSampling;
      box.textContent = `${frames.length} rammar/s · ${n(calls)} teikniköll · ${n(triangles / 1000)} þús. þríhyrningar · ${tiles} reitir · ${px.toFixed(2)} dílar/punkt · létt ${easeStep}${picked ? ' (valið)' : ''}`;
    }, 500);
  }

  /* ─── the menu: only what a visitor uses ───────────────────── */

  /* Hidden by their labels, which are JOÐ's own (public/bluemap/lang/is.conf),
     so a BlueMap update that moves things around hides the same things, and
     one that renames them only shows them again. Nothing is removed from
     BlueMap's app, only hidden. */
  const HIDE_GROUPS = new Set(['Birta', 'Upplausn', 'Sjónlengd', 'Stjórnun', 'Frjálst flug', 'Útlit', 'Skjámynd', 'Tungumál']);
  const HIDE_BUTTONS = new Set(['Kort', 'Sækja kortið aftur', 'Sýna chunk-mörk', 'Villuleit', 'Endurstilla allt', 'Flug',
    /* in the frame the page has its own */
    ...(embedded ? ['Heill skjár'] : [])]);
  const HIDE_TITLES = ['Frjálst flug um heiminn'];
  const text = (el) => (el?.textContent || '').trim();

  function tidy() {
    const hide = (el) => el && el.classList.add('jod-hidden');
    for (const group of document.querySelectorAll('.side-menu .group')) {
      if (HIDE_GROUPS.has(text(group.querySelector(':scope > .title')))) hide(group);
    }
    for (const button of document.querySelectorAll('.side-menu .simple-button, .side-menu .switch-button')) {
      if (button.closest('.jod-quality')) continue;
      const label = button.querySelector('.label') ?? button;
      if (HIDE_BUTTONS.has(text(label))) hide(button);
    }
    for (const title of HIDE_TITLES) {
      for (const el of document.querySelectorAll(`.control-bar [title="${title}"]`)) hide(el);
    }
    /* in the frame the page's own Nótt is the day and night */
    if (embedded) for (const el of document.querySelectorAll('.control-bar .day-night-switch')) hide(el);
    qualityGroup();
  }

  /* Gæði, in the settings page in place of Upplausn and Sjónlengd, built like BlueMap's own groups. */
  function qualityGroup() {
    const groups = [...document.querySelectorAll('.side-menu .group:not(.jod-quality)')];
    const titled = (t) => groups.find((g) => text(g.querySelector(':scope > .title')) === t);
    /* only on the settings page: the one with Birta, Upplausn and Sjónlengd */
    const first = titled('Birta') ?? titled('Upplausn') ?? titled('Sjónlengd');
    if (!first) return;
    const view = titled('Sjónarhorn');
    let group = first.parentElement.querySelector(':scope > .jod-quality');
    if (!group) {
      group = document.createElement('div');
      group.className = 'group jod-quality';
      const title = document.createElement('span');
      title.className = 'title';
      title.textContent = 'Gæði';
      const content = document.createElement('div');
      content.className = 'content';
      for (const q of QUALITIES) {
        const button = document.createElement('div');
        button.className = 'simple-button';
        button.dataset.quality = q;
        button.setAttribute('role', 'button');
        button.tabIndex = 0;
        const label = document.createElement('div');
        label.className = 'label';
        label.textContent = QUALITY_LABEL[q];
        button.append(label);
        const pick = () => { picked = true; applyQuality(q); };
        button.addEventListener('click', pick);
        button.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        content.append(button);
      }
      const help = document.createElement('p');
      help.className = 'jod-quality__help';
      help.textContent = 'Venjulegt lagar sig að tækinu. Létt fyrir hægar tölvur og síma, Mikið sýnir meira í fullri upplausn.';
      content.append(help);
      group.append(title, content);
      if (view) view.after(group); else first.before(group);
    }
    for (const button of group.querySelectorAll('[data-quality]')) {
      const on = button.dataset.quality === qualityNow;
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', String(on));
    }
  }

  /* BlueMap builds its menu as it opens, page by page, so it is tidied each
     time the app's markup changes (once a frame at most). */
  let tidyQueued = false;
  new MutationObserver(() => {
    if (tidyQueued) return;
    tidyQueued = true;
    requestAnimationFrame(() => { tidyQueued = false; tidy(); });
  }).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });

  /* The first view, told to the page, which keeps the portal's swirl over it
     until then: how many of the detailed tiles near where the visitor will
     stand are in, for the bar, and `ready` when all of them are. On a net so
     slow that they are not all in after twenty seconds, what there is will do. */
  function progress() {
    const started = Date.now();
    const tick = () => {
      const n = jod.near(), waited = Date.now() - started;
      tell('progress', { tiles: n.in, of: n.of });
      if ((n.of > 0 && n.in >= n.of) || waited > 20000) { tell('ready', { tiles: n.in, of: n.of }); return; }
      setTimeout(tick, 80);
    };
    tick();
  }

  /* BlueMap's menu opens along the left edge; in the frame the page's own
     title and the places lie over that edge, so the page is told to step
     aside while the menu is open. */
  if (embedded) {
    let open = false;
    new MutationObserver(() => {
      const now = !!document.querySelector('#app .side-menu');
      if (now !== open) { open = now; tell('menu', { open }); }
    }).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
  }

  if (!embedded) plank();
  whenLoaded(setup, () => tell('failed', {}));
})();
