/* Going about over the block: it is dragged, pinched, turned nearer with the
   wheel, or the page sends the view to a place or into a room. Only the
   picture's own transform, the sky's and three numbers on the layer of names
   change, and nothing runs while nothing moves. Under reduced motion every journey is a
   cut, and there is no glide after a throw. */

/** Where the view is: how far the picture is moved, in the screen's pixels, and how much nearer it is than at home. */
export interface Syn { x: number; y: number; k: number }
/** The picture as it lies at home, and the screen it lies on. */
export interface Rammi { x: number; y: number; w: number; h: number; sw: number; sh: number }
/** The sky's picture as it lies at home: its edges, on the screen. */
export interface Himinn { l: number; t: number; r: number; b: number }

export interface Svif {
  /** to a point of the picture (in parts of its width and height), `k` times nearer than home, put at `at` on the screen */
  fara: (to: { u: number; v: number; k: number }, at?: { x: number; y: number }, ms?: number) => void;
  heim: (ms?: number) => void;
  /** nearer or farther about the middle */
  nalgast: (by: number) => void;
  /** a step to the side, in parts of the screen */
  stiga: (dx: number, dy: number) => void;
  /** where the view is, or where it would be at a point, or whole */
  hvar: (to?: { u: number; v: number; k: number } | 'heim', at?: { x: number; y: number }) => { syn: Syn; r: Rammi; himinn: Himinn };
  /** through a run of pictures reckoned beforehand (gegnum.ts), drawn off the page's own thread, and then to rest at `end` */
  leika: (block: Keyframe[], sky: Keyframe[], ms: number, end: Syn) => { done: Promise<boolean>; snua: () => void };
  stop: () => void;
}

const FOLLOW_MS = 70;       // how quickly the view comes to where the hand has put it
const THROW_MS = 160;       // how far a throw carries on
const SLOP = 6;             // a finger that moved less than this has pressed, not dragged
const PER_BLOCK = 15;       // as near as it goes: this many pixels to a block
const SKY_NEAR = 0.12;      // the sky is far behind the block, so it comes this much of the way when the block comes nearer
const SKY_SIDE = 0.14;      // and goes this much of the way to the side

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** How far the middle of the screen may stand from the middle of the picture:
    nowhere to go at home, all of it close up, with a little of the sky round it. */
export function hold(s: Syn, r: Rammi): Syn {
  const free = 1 - 1 / s.k, part = (home: number, size: number, screen: number, moved: number) => {
    const middle = home + (size / 2 - home) * free, reach = (size / 2) * free + (screen * 0.3 * Math.min(1, free * 4)) / s.k;
    const at = clamp((screen / 2 - moved) / s.k, middle - reach, middle + reach);
    return screen / 2 - at * s.k;
  };
  return { k: s.k, x: part(r.sw / 2 - r.x, r.w, r.sw, s.x + r.x) - r.x, y: part(r.sh / 2 - r.y, r.h, r.sh, s.y + r.y) - r.y };
}

/** The view that puts a point of the picture at `at` on the screen. */
export function synAf(to: { u: number; v: number; k: number }, at: { x: number; y: number }, r: Rammi): Syn {
  return { k: to.k, x: at.x - r.x - to.u * r.w * to.k, y: at.y - r.y - to.v * r.h * to.k };
}

/** Partway from one view to another: evenly in how near it is, with the
    point it is going to drawn towards its place as the view closes in. */
export function milli(a: Syn, b: Syn, p: number): Syn {
  const k = a.k * (b.k / a.k) ** p;
  if (Math.abs(b.k - a.k) < 0.01 * a.k) return { k, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
  /* the one point both views show in the same spot stays there all the way */
  const f = (k - a.k) / (b.k - a.k);
  return { k, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}
/** Where the sky behind the block is moved to for a view: it is far off, so it
    grows and goes aside much less than the block, and its picture always
    covers the screen. */
export function himinnAf(s: Syn, r: Rammi, h: Himinn): Syn {
  const k = s.k ** SKY_NEAR;
  const part = (home: number, moved: number, screen: number, from: number, to: number) => {
    const mid = screen / 2, looks = home + (mid - home - moved) / s.k - mid;
    /* at the ends of its picture it goes no farther */
    const side = clamp(looks * SKY_SIDE, Math.min(0, from - mid + mid / k), Math.max(0, to - mid - mid / k));
    return (mid - home) * (1 - k) - side * k;
  };
  return { k, x: part(r.x, s.x, r.sw, h.l, h.r), y: part(r.y, s.y, r.sh, h.t, h.b) };
}
/** A spot of the picture and where on the screen it was put, in parts of the screen, with how many pixels wide the picture is there. */
export interface Mid { u: number; v: number; wide: number; ax: number; ay: number }
/** The view of a spot on another size of screen: put in the same part of it, and drawn as large. */
export const aftur = (m: Mid, r: Rammi, most: number): Syn => synAf({ u: m.u, v: m.v, k: clamp(m.wide / r.w, 1, most) }, { x: m.ax * r.sw, y: m.ay * r.sh }, r);
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

export function svif(stage: HTMLElement, { onView, blocks }: { onView: (s: Syn, r: Rammi) => void; /** how many blocks wide the picture is */ blocks: () => number }): Svif {
  const plane = stage.querySelector<HTMLElement>('[data-svif="mynd"]')!, names = stage.querySelector<HTMLElement>('[data-svif="nofn"]')!, sky = stage.querySelector<HTMLElement>('[data-svif="himinn"]')!;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let r: Rammi = { x: 0, y: 0, w: 1, h: 1, sw: 1, sh: 1 };
  let h: Himinn = { l: 0, t: 0, r: 1, b: 1 };
  let now: Syn = { x: 0, y: 0, k: 1 }, goal = now;
  let journey: { from: Syn; to: Syn; t0: number; ms: number } | null = null;
  /* the spot the page sent the view to, until a hand takes it: in parts of the screen, so it is found again on another size of it */
  let aim: Mid | null = null;
  let raf = 0, last = 0, told = 0;

  const measure = () => {
    r = { x: plane.offsetLeft, y: plane.offsetTop, w: plane.offsetWidth, h: plane.offsetHeight, sw: stage.clientWidth, sh: stage.clientHeight };
    const p = sky.querySelector<HTMLElement>('picture');
    if (p) h = { l: r.x + p.offsetLeft, t: r.y + p.offsetTop, r: r.x + p.offsetLeft + p.offsetWidth, b: r.y + p.offsetTop + p.offsetHeight };
  };
  const most = () => Math.max(2, (PER_BLOCK * blocks()) / r.w);
  const draw = () => {
    const home = now.k === 1 && now.x === 0 && now.y === 0, put = (s: Syn) => (home ? '' : `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) scale(${s.k.toFixed(4)})`);
    plane.style.transform = put(now); sky.style.transform = put(himinnAf(now, r, h));
    names.style.setProperty('--x', `${now.x.toFixed(2)}px`); names.style.setProperty('--y', `${now.y.toFixed(2)}px`); names.style.setProperty('--k', now.k.toFixed(4));
  };
  const tell = (t: number) => { told = t; onView(now, r); };
  const step = (t: number) => {
    const dt = Math.min(50, t - last); last = t;
    if (journey) {
      const p = clamp((t - journey.t0) / journey.ms, 0, 1);
      now = p === 1 ? journey.to : milli(journey.from, journey.to, ease(p));
      goal = journey.to;
      if (p === 1) journey = null;
    } else {
      const f = calm.matches ? 1 : 1 - Math.exp(-dt / FOLLOW_MS);
      now = { x: now.x + (goal.x - now.x) * f, y: now.y + (goal.y - now.y) * f, k: now.k * (goal.k / now.k) ** f };
      if (Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.3 && Math.abs(goal.k / now.k - 1) < 0.0006) now = goal;
    }
    draw();
    if (journey || now !== goal || hands.size) { if (t - told > 160) tell(t); raf = requestAnimationFrame(step); }
    else { raf = 0; stage.classList.remove('er-a-ferd'); tell(t); }
  };
  const go = () => { if (!raf) { last = performance.now(); stage.classList.add('er-a-ferd'); raf = requestAnimationFrame(step); } };
  const travel = (to: Syn, ms: number) => {
    measure();
    if (calm.matches || ms === 0) { journey = null; now = goal = to; draw(); tell(performance.now()); return; }
    journey = { from: now, to, t0: performance.now(), ms };
    go();
  };
  /** nearer by `by` with the point under `at` kept where it is */
  const about = (from: Syn, by: number, at: { x: number; y: number }): Syn => {
    const k = clamp(from.k * by, 1, most()), f = k / from.k;
    return { k, x: at.x - r.x - (at.x - r.x - from.x) * f, y: at.y - r.y - (at.y - r.y - from.y) * f };
  };

  /* ── the hands ── */
  const hands = new Map<number, { x: number; y: number }>();
  let began = { x: 0, y: 0 }, dragged = false, speed = { x: 0, y: 0 }, seen = 0;
  const spot = (e: { clientX: number; clientY: number }) => { const b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    if (!hands.size) { measure(); began = spot(e); dragged = false; speed = { x: 0, y: 0 }; }
    hands.set(e.pointerId, spot(e));
  };
  const move = (e: PointerEvent) => {
    const was = hands.get(e.pointerId);
    if (!was) return;
    const is = spot(e);
    if (!dragged) {
      if (hands.size < 2 && Math.hypot(is.x - began.x, is.y - began.y) < SLOP) return;
      dragged = true; journey = null; aim = null; goal = now;
      stage.classList.add('er-dregid');
      for (const id of hands.keys()) try { stage.setPointerCapture(id); } catch { /* let go already */ }
    }
    if (hands.size === 1) {
      /* at home there is nowhere to go: the block gives a little and comes back */
      const give = goal.k <= 1.001 ? 0.3 : 1;
      goal = { k: goal.k, x: goal.x + (is.x - was.x) * give, y: goal.y + (is.y - was.y) * give };
      const t = performance.now(), dt = Math.max(1, t - seen); seen = t;
      const m = Math.min(1, dt / 50);
      speed = { x: speed.x * (1 - m) + ((is.x - was.x) / dt) * m, y: speed.y * (1 - m) + ((is.y - was.y) / dt) * m };
    } else {
      const other = [...hands].find(([id]) => id !== e.pointerId)![1];
      const by = Math.hypot(is.x - other.x, is.y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y));
      const mid = { x: (is.x + other.x) / 2, y: (is.y + other.y) / 2 };
      const next = about(goal, by, mid);
      goal = { k: next.k, x: next.x + (is.x - was.x) / 2, y: next.y + (is.y - was.y) / 2 };
    }
    hands.set(e.pointerId, is);
    go();
  };
  const up = (e: PointerEvent) => {
    if (!hands.delete(e.pointerId) || hands.size || !dragged) return;
    const still = calm.matches || performance.now() - seen > 80;
    goal = hold(still ? goal : { k: goal.k, x: goal.x + speed.x * THROW_MS, y: goal.y + speed.y * THROW_MS }, r);
    stage.classList.remove('er-dregid');
    go();
    /* the press that ended a drag is not a press on what lay under it */
    window.setTimeout(() => { dragged = false; }, 0);
  };
  const click = (e: MouseEvent) => { if (dragged) { e.preventDefault(); e.stopPropagation(); } };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (!raf) measure();
    journey = null; aim = null;
    const by = Math.exp(-(e.deltaMode === 0 ? e.deltaY : e.deltaY * 30) * (e.ctrlKey ? 0.012 : 0.0018));
    goal = hold(about(goal, by, spot(e)), r);
    go();
  };
  const twice = (e: MouseEvent) => { if (!(e.target as Element).closest('button, a')) { measure(); aim = null; travel(hold(about(now, 2, spot(e)), r), 320); } };

  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('click', click, true);
  stage.addEventListener('wheel', wheel, { passive: false });
  stage.addEventListener('dblclick', twice);
  /* Another size of screen: a phone turned, or its address bar folding away
     while the view is on its way somewhere. At home the page lays the picture
     out by itself; a place the page went to is gone to again, on the way as
     well as there; elsewhere the same spot stays in the middle. */
  const ro = new ResizeObserver(() => {
    const was = r;
    measure();
    if (aim) {
      const to = aftur(aim, r, most() * 1.4);
      if (journey) { journey.to = goal = to; go(); } else { now = goal = to; draw(); }
    } else if (was.w > 1 && !(now.k === 1 && now.x === 0 && now.y === 0) && !(journey && journey.to.k === 1)) {
      const mid = { u: (was.sw / 2 - was.x - now.x) / (was.w * now.k), v: (was.sh / 2 - was.y - now.y) / (was.h * now.k), k: clamp(now.k, 1, most()) };
      journey = null; now = goal = hold(synAf(mid, { x: r.sw / 2, y: r.sh / 2 }, r), r); draw();
    }
    tell(performance.now());
  });
  ro.observe(stage);

  return {
    fara: (to, at, ms = 900) => {
      measure();
      const k = clamp(to.k, 1, most() * 1.4), on = at ?? { x: r.sw / 2, y: r.sh / 2 };
      aim = { u: to.u, v: to.v, wide: k * r.w, ax: on.x / r.sw, ay: on.y / r.sh };
      travel(synAf({ ...to, k }, on, r), ms);
    },
    heim: (ms = 700) => { aim = null; travel({ x: 0, y: 0, k: 1 }, ms); },
    nalgast: by => { measure(); aim = null; travel(hold(about(goal, by, { x: r.sw / 2, y: r.sh / 2 }), r), 260); },
    hvar: (to, at) => {
      measure();
      return { syn: to === undefined ? now : to === 'heim' ? { x: 0, y: 0, k: 1 } : synAf({ ...to, k: clamp(to.k, 1, most() * 1.4) }, at ?? { x: r.sw / 2, y: r.sh / 2 }, r), r, himinn: h };
    },
    leika: (block, skies, ms, end) => {
      cancelAnimationFrame(raf); raf = 0; journey = null; aim = null;
      const was = now, how: KeyframeAnimationOptions = { duration: ms, easing: 'linear', fill: 'both' }, both = [plane.animate(block, how), sky.animate(skies, how)];
      stage.classList.add('er-a-ferd');
      let back = false;
      return {
        /* false when it was turned round and ended where it began, or was broken off */
        done: both[0].finished.then(() => true, () => false).then(whole => {
          now = goal = back ? was : end; draw();
          for (const a of both) a.cancel();
          stage.classList.remove('er-a-ferd');
          tell(performance.now());
          return whole && !back;
        }),
        snua: () => { back = !back; for (const a of both) a.reverse(); },
      };
    },
    stiga: (dx, dy) => { measure(); journey = null; aim = null; goal = hold({ k: goal.k, x: goal.x - dx * r.sw, y: goal.y - dy * r.sh }, r); go(); },
    stop: () => {
      cancelAnimationFrame(raf); ro.disconnect();
      stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerup', up); stage.removeEventListener('pointercancel', up);
      stage.removeEventListener('click', click, true); stage.removeEventListener('wheel', wheel); stage.removeEventListener('dblclick', twice);
    },
  };
}
