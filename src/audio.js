import {asset} from './stream.js';
import {roadSpecs as specs} from './specs.js';
import {banging} from './bang.js';
import {idle} from './idle.js';
import {festive,rainy,showers} from './season.js';
import {breeze} from './wind.js';
import {chiming} from './chime.js';
import {EngineVoice,SimClock,voiced,piped,blower} from './engine-sound.js';
import {calm} from './turbo-balance.js';
import {Nearby, glide, shotFrom} from './nearby.js';
// All audio is synthesized locally. The long loops are made once, on a gesture.
const rand = (low, high) => low + Math.random() * (high - low);
const clamp = (x, max = 1) => Math.min(max, Math.max(0, x));

function filter(ctx, type, hz, q = .7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  return f;
}

// The long waves cost up to a quarter of a second on a phone. At the first tap or the first shot of the exhaust that
// would be seen, so ahead() makes them a piece at a time while nothing else is to be done. Whatever is asked for
// before it is ready is finished at once. Echo and noise are for the usual 48 kHz, others are made on the spot.
const RATE = 24000, USUAL = 48000;
const waves = {
  noise: () => hissing(USUAL * 3),
  echo: () => echoes(USUAL),
  ...Object.fromEntries([0, 1, 2, 3].map(i => ['bang' + i, () => banging(RATE)])),
};
const made = {}; // name: {work, wave}, until it is taken

function piece(m) {
  const {done, value} = m.work.next();
  if (done) m.wave = value;
}

function whole(work) {
  const m = {work};
  while (!m.wave) piece(m);
  return m.wave;
}

function take(name) {
  const m = made[name];
  delete made[name];
  return m?.wave || whole(m?.work || waves[name]());
}

/** Makes the waves of the first tap and the first shots, 2 ms at a time. */
export function ahead() {
  for (const name in waves) made[name] ||= {work: waves[name]()};
  const go = () => {
    const from = performance.now();
    for (const name in made) while (!made[name].wave) {
      if (performance.now() - from > 2) return idle(go, 100);
      piece(made[name]);
    }
  };
  idle(go, 100);
}

function sampled(ctx, name) {
  const wave = take(name), buf = ctx.createBuffer(1, wave.length, RATE);
  buf.getChannelData(0).set(wave);
  return buf;
}

function* hissing(length) {
  const wave = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    wave[i] = rand(-1, 1);
    if (i % 8192 === 8191) yield;
  }
  return wave;
}

function volume(ctx, output) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(output);
  return gain;
}

function loop(ctx, buffer, dest, hz, q, rate = 1, type = 'bandpass') {
  const voice = ctx.createBufferSource();
  voice.buffer = buffer;
  voice.loop = true;
  voice.playbackRate.value = rate;
  const f = filter(ctx, type, hz, q);
  const gain = volume(ctx, dest);
  voice.connect(f).connect(gain);
  voice.start();
  return { rate: voice.playbackRate, hz: f.frequency, gain: gain.gain };
}

// Short, softly enveloped tones for birds, the chime and suspension knocks.
function tone(ctx, dest, time, length, level, notes) {
  const osc = ctx.createOscillator();
  const gain = volume(ctx, dest);
  osc.frequency.setValueAtTime(notes[0], time);
  for (let i = 1; i < notes.length; i++) {
    osc.frequency.exponentialRampToValueAtTime(notes[i], time + length * i / (notes.length - 1));
  }
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(level, time + Math.min(.013, length * .1));
  gain.gain.exponentialRampToValueAtTime(.00001, time + length);
  osc.connect(gain);
  osc.start(time);
  osc.stop(time + length);
}

// A piece of the noise through a filter `f`: a sharp start, then it dies away.
function burst(ctx, dest, noise, time, length, level, f) {
  const src = ctx.createBufferSource(), gain = volume(ctx, dest);
  src.buffer = noise;
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(level, time + Math.min(.006, length * .1));
  gain.gain.exponentialRampToValueAtTime(.0001, time + length);
  src.connect(f).connect(gain);
  src.start(time, rand(0, 2));
  src.stop(time + length);
}

// Sheet metal folding: a dull knock, then uneven crumples.
function crunch(ctx, dest, noise, t, hit, span) {
  burst(ctx, dest, noise, t, .16, hit * .62, filter(ctx, 'lowpass', 430));
  tone(ctx, dest, t, .2, hit * .27, [112, 47, 31]);
  burst(ctx, dest, noise, t, span, hit * .3, filter(ctx, 'bandpass', 640, .8));
  const folds = 3 + Math.round(hit * 5);
  for (let i = 0; i < folds; i++) {
    const start = t + (i ? (i + rand(-.4, .4)) / folds * span * .85 : 0);
    burst(ctx, dest, noise, start, rand(.05, .13), hit * rand(.4, .75) / (1 + i * .22), filter(ctx, 'bandpass', rand(420, 1650), 1.2));
  }
}

function breakingGlass(ctx, dest, noise, t, hit, span) {
  burst(ctx, dest, noise, t + .05, .16, hit * .1, filter(ctx, 'highpass', 4200));
  if (!span) return; // the windscreen stays in one piece
  for (let i = 0; i < 9 * hit; i++) {
    const hz = rand(2900, 6400);
    tone(ctx, dest, t + .07 + rand(0, span * .9), rand(.04, .12), hit * rand(.012, .034), [hz, hz * .99]);
  }
}

// Brick and concrete give nothing back: a low thud and the body dragging along it.
function thump(ctx, dest, noise, t, hit, span) {
  burst(ctx, dest, noise, t, .15 + span * .4, hit * .74, filter(ctx, 'lowpass', 300));
  tone(ctx, dest, t, .24 + span * .2, hit * .32, [88, 38, 27]);
  const drags = 1 + Math.round(hit * 4);
  for (let i = 0; i < drags; i++) {
    burst(ctx, dest, noise, t + .045 + i / drags * span * .8, span / drags + .1, hit * .42 / (1 + i * .15), filter(ctx, 'bandpass', 1150 - i * 130, .9));
  }
}

// The road, walls and ground around the car: a few early echoes and a short tail.
function* echoes(rate) {
  const sides = [];
  for (let side = 0; side < 2; side++) {
    const d = sides[side] = new Float32Array(Math.round(rate * .24));
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / rate;
      low += (rand(-1, 1) - low) * .35;
      d[i] = t < .004 ? 0 : low * .2 * Math.exp(-t * 26);
      if (i % 2048 === 2047) yield;
    }
    for (const [ms, g] of [[5.3, .5], [13.1, -.3], [23.7, .22], [41, .15]]) d[Math.round((ms + side * 1.7) * rate / 1000)] += g;
    yield;
  }
  return sides;
}

function street(ctx) {
  const rate = ctx.sampleRate, sides = rate === USUAL ? take('echo') : whole(echoes(rate)), buf = ctx.createBuffer(2, sides[0].length, rate);
  sides.forEach((d, side) => buf.getChannelData(side).set(d));
  const echo = ctx.createConvolver();
  echo.normalize = false;
  echo.buffer = buf;
  return echo;
}

export const CHIRP = .042; // seconds from one chirp of the radar detector to the next

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.level = 1;
    this.paused = false;
    this.gear = 0;
    this.rpm = 840;
    this.birds = rand(2.5, 6);
    this.lastHit = -1;
    this.voices = {};
    // How much of the rain falls and how wet the road is, 0..1. The game keeps them up to date.
    this.falling = this.wet = rainy ? 1 : 0;
    this.clock = new SimClock();
    this.held = 0;
    this.loud = 1;
    this.open = false;
    this.blown = false;
    this.fan = false;
    this.cone = false;
    this.power = 1;
    this.voice = null;
    this.counted = null;
    this.running = {};
    this.mix = {};
    this.channels = {};
  }

  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio || this.failed) return;
    try {
      if (!this.ctx) {
        // The start page has opened one with the click on its button, see start-page.js.
        const ctx = globalThis.startAudio || new Audio({latencyHint: 'interactive'});
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -13;
        limiter.knee.value = 8;
        limiter.ratio.value = 5;
        limiter.release.value = .18;
        // Each kind of sound has a level of its own, which the player sets: mixer.js.
        const channel = (name, to) => {
          const gain = ctx.createGain();
          gain.gain.value = (this.mix[name] ?? 1) ** 2;
          gain.connect(to);
          (this.channels[name] ||= []).push(gain);
          return gain;
        };
        // The player's volume comes last, so that the limiter squeezes the same at every level.
        this.master = ctx.createGain();
        this.master.gain.value = this.level ** 2;
        // The radar and its detector go past the limiter, which a roaring engine keeps shut, and the rest steps back for them.
        this.rest = ctx.createGain();
        limiter.connect(this.rest).connect(this.master).connect(ctx.destination);
        // A soft ceiling: dense and loud, never over the top.
        const ceiling = ctx.createWaveShaper();
        ceiling.curve = Float32Array.from({length: 1025}, (_, i) => .7 * Math.tanh(3 * (i / 512 - 1)));
        ceiling.connect(channel('policija', this.master));
        this.alarm = volume(ctx, ceiling);
        const bus = volume(ctx, limiter);
        // Tills and tools are heard with a panel open, when the bus of the road is shut.
        this.ui = volume(ctx, limiter);
        this.preview = channel('motors', this.ui);
        // Crashes and signals on the road, the police, the actors of a scene and the guide, who is heard with a panel open.
        this.events = channel('efekti', bus);
        this.tools = channel('efekti', this.ui);
        this.police = channel('policija', bus);
        this.actors = channel('balsis', bus);
        this.guide = channel('balsis', this.ui);
        const wheels = channel('cels', bus);
        const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0), n = samples.length;
        samples.set(n > USUAL * 3 ? whole(hissing(n)) : take('noise').subarray(0, n));
        const motor = filter(ctx, 'highpass', 38);
        motor.connect(bus);
        this.motor = motor;
        const echo = street(ctx), wet = ctx.createGain();
        wet.gain.value = .22;
        this.diesel = ctx.createGain();
        this.diesel.gain.value = .8;
        const engine = channel('motors', motor);
        const own = ctx.createGain();
        this.diesel.connect(own).connect(engine);
        engine.connect(wet).connect(echo).connect(bus);
        // Past `diesel`, which falls silent when the player's own car rolls over.
        this.nearby = new Nearby(ctx, engine);
        this.nearby.own = own;
        this.road = loop(ctx, noise, wheels, 320, .78);
        this.wind = loop(ctx, noise, wheels, 850, .55, .81);
        // The breeze outside is independent of the air at speed around the car.
        this.rustle = loop(ctx, noise, this.events, 1250, .66, .64);
        this.garden = ctx.createStereoPanner?.();
        this.garden?.connect(this.events);
        this.squeal = loop(ctx, noise, wheels, 1200, 22, .97);
        if (showers) this.rain = loop(ctx, noise, wheels, 2700, .45, 1.09);
        this.noise = noise;
        this.bus = bus;
        this.ctx = ctx;
        this.fade();
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch {
      // Audio support can be disabled by the browser. Driving still works.
      this.failed = true;
    }
  }

  fade() {
    if (!this.ctx) return;
    this.bus.gain.setTargetAtTime(this.muted || this.paused ? 0 : .68, this.ctx.currentTime, .036);
    this.ui.gain.setTargetAtTime(this.muted ? 0 : .68, this.ctx.currentTime, .036);
    this.alarm.gain.setTargetAtTime(this.muted ? 0 : .5, this.ctx.currentTime, .036);
  }

  setMuted(muted) {
    this.muted = !!muted;
    this.fade();
  }

  /** The volume, 0 to 1. Squared, because the ear hears half the power as nearly as loud. */
  setLevel(level) {
    this.level = Math.min(1, Math.max(0, level));
    if (this.ctx) this.master.gain.setTargetAtTime(this.level ** 2, this.ctx.currentTime, .02);
  }

  /** The level of one kind of sound: motors, cels, efekti, policija or balsis. 1 is as it was made, 1.5 is 7 dB louder. */
  setChannel(name, level) {
    this.mix[name] = level = Math.min(1.5, Math.max(0, level));
    for (const c of this.channels[name] || []) c.gain.setTargetAtTime(level ** 2, this.ctx.currentTime, .02);
  }

  /** A short note to judge the volume by, while a panel keeps the car silent. With a `channel` it is as loud as that one. */
  sample(channel) {
    const to = {efekti: this.tools, policija: this.alarm, balsis: this.guide}[channel] || this.ui;
    if (this.ctx && !this.muted) tone(this.ctx, to, this.ctx.currentTime + .03, .3, .16, [659.25]);
  }

  /** The engine state of the car comes from dynamics.js.
   *  `dirt` is 1 on gravel, 2 on grass, true on snow and false on asphalt and ice. */
  update(dt, car, slip, dirt, paused, rolling = false, sky = null) {
    if (this.paused !== !!paused) {
      this.paused = !!paused;
      this.fade();
      if (this.paused) this.nearby?.update(0, car, []); // nobody hears them behind a panel
    }
    const kind = car.kind, e = this.paused ? null : car.engine, edges = e ? e.events.splice(0) : null;
    if (e) {
      this.rpm = e.rpm;
      this.gear = e.gear;
    }
    if (!this.ctx || this.paused || this.ctx.state !== 'running' || !e) return;
    const t = this.ctx.currentTime;
    const smooth = (param, value, tau = .055) => glide(param, value, t, tau);
    // The straight pipe, the supercharger and the open filter make voices of their own, when they are first heard.
    const parts = [this.cam && 'sadale', this.open && 'straight', this.blown && 'kompresors', this.fan && 'turbina', this.cone && 'konuss'].filter(p => p && specs[kind].sound[p]);
    const voice = kind + parts.map(p => ({sadale: 'c', straight: '+', kompresors: 'k', turbina: 'b', konuss: 'i'})[p]).join('');
    if (voice !== this.voice || kind !== this.kind) {
      this.voices[voice] ||= new EngineVoice(this.ctx, this.diesel, parts.length ? voiced(specs[kind], ...parts) : specs[kind]);
      for (const k in this.voices) this.voices[k].toggle(k === voice);
      this.voice = voice;
      this.kind = kind;
    }
    this.voices[voice].loud(this.loud, calm(kind, this, car.spec));
    // During the tumble the driving model stops at its last rpm. Cut the
    // motor under the slide, and bring it back when the next car takes over.
    // An engine that is `off` has not been started yet, see roll-out.js.
    const still = rolling || !!e.off;
    if (still !== !!this.still) {
      this.still = still;
      smooth(this.diesel.gain, still ? 0 : .8, rolling ? .32 : .05);
    }
    if (rolling) slip = 1;
    else this.diesels(dt, e, edges, t);
    const v = Math.abs(car.speed);
    const roll = clamp(v / 29);
    // In a burnout the tyres rub although the car stands.
    const drift = clamp(slip) * (car.burns ? .8 : clamp(v / 6));
    // A lawn swishes and rumbles dully, and more so under tyres that slide. Gravel makes no sound at all.
    const grass = dirt === 2, gravel = dirt === 1, plough = grass ? clamp(slip) * clamp(v / 4) : 0;
    if (!gravel) smooth(this.road.hz, (grass ? 210 : dirt ? 670 : 230) + roll * (grass ? 190 : 320) + 130 * plough);
    smooth(this.road.gain, gravel ? 0 : Math.sqrt(roll) * (grass ? .27 : dirt ? .32 : .18) + plough * .20);
    smooth(this.wind.gain, roll * roll * .135 * (specs[kind].sound.wind ?? 1));
    // The rain itself, and the tyres that hiss through the water.
    if (showers) smooth(this.rain.gain, .035 * this.falling + (dirt ? .02 : .10) * roll * this.wet);
    const squeal = drift * (dirt === true ? .07 : dirt ? 0 : .46);
    if (squeal) smooth(this.squeal.hz, 940 + 262 * drift + 100 * Math.sin(t * 25) + 68 * Math.sin(t * 44));
    smooth(this.squeal.gain, squeal, .035);
    const outside = sky && !rolling ? 1 - clamp(v / 13) : 0;
    const gust = outside ? breeze(car.x, car.z) : 0;
    if (outside) smooth(this.rustle.hz, (festive ? 370 : 780) + 850 * gust, .34);
    // A storm is heard in a moving car, too.
    smooth(this.rustle.gain, outside * (.006 + .021 * gust) + (sky?.wind && !rolling ? .05 * sky.wind ** 2 * (.6 + .4 * gust) : 0), .28);
    if (outside && !this.muted && sky.rain < .48 && (this.birds -= dt * outside) <= 0) {
      this.gardenSounds(t, sky, outside * (1 - 2 * sky.rain));
    }
  }

  /** Thunder from a stroke that many metres away, `late` seconds from now: close by it cracks first, from afar it only rolls. */
  thunder(metres, late) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused || ctx.state !== 'running') return;
    const t = ctx.currentTime + late, close = clamp(1 - metres / 1900), level = .30 + .55 * close, length = 3.2 + Math.min(3, metres / 900);
    if (close > .25) burst(ctx, this.events, this.noise, t, .5, .5 * close, filter(ctx, 'bandpass', 1500, .4));
    const src = ctx.createBufferSource(), low = filter(ctx, 'lowpass', 130 + 330 * close), gain = volume(ctx, this.events);
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = .55;
    low.frequency.setValueAtTime(130 + 330 * close, t);
    low.frequency.exponentialRampToValueAtTime(75, t + length);
    gain.gain.setValueAtTime(0, t);
    // It rolls: echoes from cloud to cloud, each a little weaker.
    let at = t + .05 + .35 * (1 - close);
    gain.gain.linearRampToValueAtTime(level, at);
    for (let k = 0; k < 5; k++) {
      const peak = level * .8 ** (k + 1) * rand(.6, 1);
      gain.gain.linearRampToValueAtTime(peak * .4, at += length * .06);
      gain.gain.linearRampToValueAtTime(peak, at += length * .1);
    }
    gain.gain.linearRampToValueAtTime(0, t + length + .8);
    src.connect(low).connect(gain);
    src.start(t, rand(0, 2));
    src.stop(t + length + 1);
  }

  /** Different gardens answer one another. Only warm, dry evenings have crickets. */
  gardenSounds(t, sky, level) {
    const dest = this.garden || this.events;
    this.garden?.pan.setTargetAtTime(rand(-.86, .86), t, .045);
    if (sky.night > .65) {
      this.birds = rand(2.4, 7);
      if (festive) return;
      const hz = rand(3510, 4180), gap = rand(.24, .33);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        tone(this.ctx, dest, t + i * gap + j * .029, .028, .004 * level, [hz, hz * 1.028]);
      }
      return;
    }
    const dawn = sky.hour < 10 && sky.hour > 5;
    this.birds = festive ? rand(14, 30) : dawn ? rand(3, 9) : rand(6, 18);
    const f = rand(1690, 2660), count = Math.floor(rand(2, 5)), gap = rand(.14, .26);
    for (let i = 0; i < count; i++) {
      const pitch = f * rand(.92, 1.09);
      tone(this.ctx, dest, t + i * gap, gap * .88, level * rand(.009, .017),
        i === 1 ? [pitch * 1.45, pitch * 1.26, pitch] : [pitch, pitch * 1.32, pitch * 1.14, pitch * 1.31]);
    }
  }

  /** The engines of the other cars around the player's, see nearby.js. `inside`: he is seen from the driver's seat.
   *  Call every frame after update(). */
  others(dt, car, list, inside = false) {
    if (this.nearby && !this.paused && this.ctx.state === 'running') this.nearby.update(dt, car, list, inside);
  }

  diesels(dt, e, edges, t) {
    if (this.source !== e) {
      this.source = e;
      this.clock = new SimClock();
      this.off = 0;
    }
    this.clock.sync(e.time, t, dt);
    // During a fuel cut the momentary load is 0 or 1 by chance of the frame. The
    // pulses are scheduled exactly instead, on top of the load around them.
    if (!e.cutting) this.held = e.load;
    if (edges.length) this.off = edges[edges.length - 1][1];
    else if (this.off && !e.cutting) edges.push([e.time, this.off = 0]);
    for (const edge of edges) edge[0] = this.clock.at(edge[0]);
    // A tuned engine burns more than the factory's full load, and is heard to.
    const rpm=e.rpm;let charge=0;
    if(this.cam&&specs[this.kind]?.sound.sadale&&rpm<1500){
      const blend=Math.min(1,(1500-rpm)/480)*Math.max(0,1-this.held*2),phase=e.time*3.25+.035*Math.sin(e.time*7);
      const cycle=phase%1;
      charge=blend*Math.max(0,Math.cos((cycle-.12)*Math.PI*2))**3*.76;
    }
    this.voices[this.voice].update(this.clock.at(e.time),rpm,this.held*this.power+charge,e.boost,edges);
  }

  // The Getz hits gravel, metal and finally the roof in quick succession.
  // Each contact is already distinct, so do not throttle it like a long scrape.
  rollover({strength,stage}) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    const t = ctx.currentTime, hit = clamp(strength);
    if (!stage) {
      thump(ctx, this.events, this.noise, t, hit, .24);
      return;
    }
    if (stage === 3) {
      thump(ctx, this.events, this.noise, t, .24 + hit * .52, .45);
      // A last metallic rattle and steam escaping from under the bonnet.
      tone(ctx, this.events, t + .12, .48, .045, [354, 289]);
      burst(ctx, this.events, this.noise, t + .2, 2.4, .11, filter(ctx, 'highpass', 4700));
    } else {
      const hard = stage === 2;
      crunch(ctx, this.events, this.noise, t, .56 + hit * .36, hard ? .48 : .76);
      breakingGlass(ctx, this.events, this.noise, t, .56 + hit * .36, hard ? .48 : .76);
      tone(ctx, this.events, t, hard ? .67 : .5, hit * .27, [81, 39, 27]);
      burst(ctx, this.events, this.noise, t + .04, .72, .19, filter(ctx, 'bandpass', hard ? 860 : 1360, 2));
    }
  }

  glass(speed, windscreen) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    breakingGlass(ctx, this.events, this.noise, ctx.currentTime, clamp(speed / 18), windscreen ? 0 : .58);
  }

  bump(strength,kind) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused || ctx.currentTime - this.lastHit < .19) return;
    if (kind === 'car' || kind === 'wall') return this.crash(clamp(strength), kind);
    const t = this.lastHit = ctx.currentTime;
    const hit = clamp(strength)*(kind==='hedge'?.45:1);
    const metal=['rail','lamp','sign'].includes(kind);
    const wood=kind==='tree'||kind==='fence';
    if (!hit) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const gain = volume(ctx, this.events);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(hit * .54, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .25);
    src.connect(filter(ctx, 'lowpass', metal?3700:wood?2250:kind==='hedge'?4700:840)).connect(gain);
    src.start(t, rand(0, 2));
    src.stop(t + .25);
    tone(ctx, this.events, t, .29, hit * .28, [138, 50, 32]);
    if(metal){
      const hz=kind==='sign'?522:kind==='rail'?294:208;
      for(const ratio of [1,1.67,2.83])tone(ctx,this.events,t+.009,.87/ratio,.115*hit/ratio,[hz*ratio*1.03,hz*ratio]);
      tone(ctx,this.events,t+.175,.34,.047*hit,[hz*2.83,hz*2.8]);
    }
    if(wood)for(let i=0;i<4;i++){
      const start=t+i*.031+rand(0,.01),snap=ctx.createBufferSource(),amp=volume(ctx,this.events);
      snap.buffer=this.noise;
      amp.gain.setValueAtTime(hit*.57/(i+1),start);
      amp.gain.exponentialRampToValueAtTime(.0001,start+.09);
      snap.connect(filter(ctx,'bandpass',rand(900,3600),1.3)).connect(amp);
      snap.start(start,rand(0,2));snap.stop(start+.09);
    }
    tone(ctx, this.events, t + .087, .13, hit * .11, [119, 65]);
  }

  /** Bodywork against a car or a house. Cars in contact report hits all the time: until one
   *  crash has died away, only a clearly harder one is heard over it. */
  crash(hit, kind) {
    const ctx = this.ctx, t = ctx.currentTime, last = this.crashed;
    if (!hit || last && t < last.end && hit < last.hit * 1.3) return;
    const span = .14 + .62 * hit * hit;
    this.lastHit = t;
    this.crashed = {hit, end: t + span};
    (kind === 'car' ? crunch : thump)(ctx, this.events, this.noise, t, hit, span);
  }

  /** Petrol going off in the exhaust of the player's car, see bang.js. The stronger, the brighter.
   *  The factory silencer takes off the edge. */
  pop(strength, open) {
    this.fire(strength, open);
  }

  /** The same from the car `o`, heard from where it is. */
  shot(car, o, strength, open) {
    const from = shotFrom(car, o);
    if (from.level > .01) this.fire(strength, open, from);
  }

  fire(strength, open, from) {
    let t = this.ready();
    const hit = clamp(strength), ctx = this.ctx;
    if (!t || this.paused || !hit) return;
    t += from?.late || 0;
    this.bangs ||= [0, 1, 2, 3].map(i => sampled(ctx, 'bang' + i));
    // Never the same one twice in a row.
    this.banged = ((this.banged ?? 0) + 1 + Math.floor(rand(0, 2.99))) % 4;
    const src = ctx.createBufferSource(), gain = volume(ctx, from ? this.nearby.out : this.diesel), rate = rand(1.02, 1.14) - .10 * hit;
    src.buffer = this.bangs[this.banged];
    src.playbackRate.value = rate;
    gain.gain.setValueAtTime(hit * (open ? .86 : .58) * (from?.level ?? 1), t);
    const tone = src.connect(filter(ctx, 'lowpass', Math.min(from?.hz ?? Infinity, open ? 3500 + 6000 * hit : 1500 + 1700 * hit)));
    const pan = from && ctx.createStereoPanner?.();
    if (pan) pan.pan.value = from.side;
    (pan ? tone.connect(pan) : tone).connect(gain);
    src.start(t);
    src.stop(t + src.buffer.duration / rate);
  }

  /** Masonry gives way: mortar cracks, then a long rumble. The blocks that land are heard one by one, see rubble(). */
  collapse() {
    const t = this.ready(), ctx = this.ctx;
    if (!t || this.paused) return;
    this.rush(this.bus, t, 'lowpass', 170, .8, [[.05, .55], [.7, .3], [1.9, .75], [3.2, .8], [6, 0]]);
    this.rush(this.bus, t + .1, 'bandpass', 620, .5, [[.3, .12], [1.6, .28], [3, .3], [5, 0]]);
    for (let i = 0; i < 14; i++) burst(ctx, this.bus, this.noise, t + rand(.05, 1.7), rand(.04, .1), rand(.12, .32), filter(ctx, 'bandpass', rand(900, 3200), 1.4));
  }

  /** One block of a wall hits the ground `far` metres away. */
  rubble(strength, far) {
    const t = this.ready(), ctx = this.ctx, hit = clamp(strength) / (1 + far / 25);
    if (!t || this.paused || hit < .02) return;
    burst(ctx, this.bus, this.noise, t, .32, hit * .6, filter(ctx, 'lowpass', rand(260, 520)));
    burst(ctx, this.bus, this.noise, t + .03, .16, hit * .3, filter(ctx, 'bandpass', rand(900, 1900), .9));
    tone(ctx, this.bus, t, .3, hit * .3, [rand(70, 95), 40, 28]);
  }

  /** An axle lets go: a dry crack of steel, and then it grinds on the road. */
  snap() {
    const t = this.ready(), ctx = this.ctx;
    if (!t || this.paused) return;
    burst(ctx, this.events, this.noise, t, .07, 1.1, filter(ctx, 'highpass', 1800));
    [740, 1130, 1910, 3270].forEach((hz, i) => tone(ctx, this.events, t, .5 - .09 * i, .22 / (1 + i * .5), [hz, hz * .985]));
    tone(ctx, this.events, t, .2, .7, [150, 52]);
    for (let i = 0; i < 9; i++) burst(ctx, this.events, this.noise, t + .14 + i * .09 + rand(0, .04), rand(.05, .1), rand(.12, .3), filter(ctx, 'bandpass', rand(1400, 3600), 3));
  }

  /** A car falls into a pond, and the air bubbles out of it as it goes down. */
  splash(strength) {
    const t = this.ready(), hit = clamp(strength), ctx = this.ctx;
    if (!t || this.paused) return;
    this.rush(this.bus, t, 'lowpass', 900, .7, [[.02, .5 + .5 * hit], [.16, .4 + .3 * hit], [.7, 0]]);
    this.rush(this.bus, t + .05, 'bandpass', 2400, .6, [[.08, .25 + .35 * hit], [.5, .16], [1.5, 0]]);
    tone(ctx, this.bus, t, .3, .3 + .3 * hit, [105, 48]);
    for (let i = 0; i < 26; i++) {
      const hz = rand(170, 420);
      tone(ctx, this.bus, t + .9 + i * .09 + rand(0, .06), rand(.05, .11), rand(.04, .11), [hz, hz * rand(1.4, 1.9)]);
    }
  }

  /** One drag on a cigarette, or a swallow of beer. */
  sip(kind) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    const t = ctx.currentTime;
    if (kind === 'beer') {
      for (let i = 0; i < 3; i++) tone(ctx, this.events, t + i * .24, .13, .16, [210 - i * 12, 120, 185 - i * 10]);
      return;
    }
    const src = ctx.createBufferSource(), gain = volume(ctx, this.events);
    src.buffer = this.noise;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.05, t + .5);
    gain.gain.linearRampToValueAtTime(.004, t + .75);
    gain.gain.linearRampToValueAtTime(.075, t + 1);
    gain.gain.linearRampToValueAtTime(0, t + 1.7);
    const f = filter(ctx, 'bandpass', 2600, .8);
    f.frequency.setValueAtTime(2600, t + .75);
    f.frequency.linearRampToValueAtTime(900, t + 1.6);
    src.connect(f).connect(gain);
    src.start(t, rand(0, 1));
    src.stop(t + 1.7);
  }

  /** Eggs that break: dry little cracks, one for each. */
  crack(count = 1) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    for (let i = 0; i < Math.min(5, count); i++) {
      const t = ctx.currentTime + i * rand(.03, .06);
      for (const [late, hz, amp, span] of [[0, 3100, .3, .035], [.018, 1900, .16, .05], [.05, 620, .1, .09]]) {
        const src = ctx.createBufferSource(), gain = volume(ctx, this.events), at = t + late;
        src.buffer = this.noise;
        gain.gain.setValueAtTime(amp, at);
        gain.gain.exponentialRampToValueAtTime(.0001, at + span);
        src.connect(filter(ctx, 'bandpass', hz * rand(.85, 1.2), 1.6)).connect(gain);
        src.start(at, rand(0, 2));
        src.stop(at + span);
      }
    }
  }

  /** Where the words and the noises of an acted scene go, see film/mix.js. They stop with the road when a panel opens. */
  film() {
    return {speech: this.actors, cues: this.events};
  }

  /** A spoken line, the bytes of an MP3. It cuts off the one before, `null` only does that. `always` is heard with a panel open too. */
  say(bytes, always = false) {
    this.playLine('speech', bytes, always ? this.guide : this.actors, 1.5);
  }

  // Radio traffic must never interrupt the navigator or an actor. A later
  // transmission replaces the earlier one even if its MP3 is still loading.
  radio(bytes) {
    this.playLine('scanner', bytes, this.police, .85);
  }

  playLine(channel, bytes, output, level) {
    this[channel]?.source?.stop();
    const ctx = this.ctx, line = this[channel] = {};
    if (!bytes || !ctx) return;
    Promise.resolve(asset(bytes)).then(data => {
      if (line === this[channel]) return ctx.decodeAudioData(data.slice().buffer);
    }).then(buffer => {
      if (!buffer || line !== this[channel]) return;
      const src = line.source = ctx.createBufferSource(), gain = volume(ctx, output);
      gain.gain.value = level;
      src.buffer = buffer;
      src.connect(gain);
      src.start();
    }, () => {});
  }

  /** The phone of the guide: two rings of a `call`, or the short sign of a message. Heard past the road like her voice. */
  ring(call) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + .02;
    if (!call) return [1174.7, 1568].forEach((hz, i) => tone(this.ctx, this.guide, now + i * .13, .5, .16, [hz]));
    for (const at of [0, .75]) for (let i = 0; i < 6; i++) tone(this.ctx, this.guide, now + at + i * .08, .12, .15, [i % 2 ? 1318.5 : 1046.5]);
  }

  /** A lamp in the speedometer has come on. */
  chime() {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    if (!this.sign) {
      const wave = chiming(RATE);
      this.sign = ctx.createBuffer(1, wave.length, RATE);
      this.sign.getChannelData(0).set(wave);
    }
    const src = ctx.createBufferSource(), gain = volume(ctx, this.events), t = ctx.currentTime;
    src.buffer = this.sign;
    gain.gain.value = .62;
    src.connect(gain);
    src.start(t);
    src.stop(t + this.sign.duration);
  }

  win() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const start = now + i * .103;
      tone(this.ctx, this.tools, start, .91, .104, [hz]);
      tone(this.ctx, this.tools, start, .38, .027, [hz * 2.003]);
    });
  }

  /** The tune of the car in use: a bigger turbo and a keen remap whistle up to 4 dB louder,
   *  a hybrid turbo with Stage 2 up to 6 dB.
   *  The straight pipe, the supercharger, a turbo on an engine born without one and the open air filter change the voice at the next update. `gain` is the
   *  added power as a share: remap, injectors and turbo make the engine pull louder. */
  tune(t, gain = 0) {
    this.open = piped(t);
    this.blown = !!t?.kompresors;
    this.fan = blower(t);
    this.cone = !!t?.konuss;
    this.cam = !!t?.sadale;
    this.power = 1 + .6 * clamp(gain, .7);
    this.loud = 1 + (t?.hibrids ? .5 : t?.turbo ? .3 : 0) + .3 * clamp((t?.ecu || 0) / 15) + (t?.stage2 ? .3 + (t.stage2 - 30) / 75 : 0);
    this.voices[this.voice]?.loud(this.loud);
  }

  // Start time for a short sound, 0 when nothing can be heard.
  ready() {
    return this.ctx && !this.muted && this.ctx.state === 'running' ? this.ctx.currentTime + .01 : 0;
  }

  // Filtered noise under a level curve of [seconds, level] points.
  rush(out, t, type, hz, q, points) {
    const ctx = this.ctx, src = ctx.createBufferSource(), gain = volume(ctx, out), end = points[points.length - 1][0];
    src.buffer = this.noise;
    src.loop = true;
    gain.gain.setValueAtTime(0, t);
    for (const [at, level] of points) gain.gain.linearRampToValueAtTime(level, t + at);
    src.connect(filter(ctx, type, hz, q)).connect(gain);
    src.start(t, rand(0, 2));
    src.stop(t + end + .02);
  }

  /** A part is fitted: a few clicks of the ratchet, then the air wrench twice. */
  wrench() {
    const t = this.ready();
    if (!t) return;
    for (let i = 0; i < 5; i++) {
      this.rush(this.tools, t + i * .065, 'bandpass', 3300, 4, [[.002, .3], [.022, 0]]);
      tone(this.ctx, this.tools, t + i * .065, .03, .05, [2100, 1700]);
    }
    for (const [from, length] of [[.42, .5], [1.08, .34]]) {
      // The hammer of an air wrench strikes some 25 times a second.
      const hammer = [];
      for (let at = 0; at < length; at += .04) hammer.push([at + .004, .34], [at + .034, .07]);
      hammer.push([length + .03, .16], [length + .2, 0]);
      this.rush(this.tools, t + from, 'bandpass', 2300, .9, hammer);
      tone(this.ctx, this.tools, t + from, length + .12, .085, [150, 390, 410, 120]);
    }
  }

  /** A garage door rolling along its rails: a motor, the joints of the panels and a thud at the end. */
  door(opening) {
    const t = this.ready();
    if (!t) return;
    this.rush(this.tools, t, 'bandpass', 420, .8, [[.08, .15], [.95, .13], [1.1, 0]]);
    tone(this.ctx, this.tools, t, 1.1, .035, opening ? [86, 104, 108] : [108, 96, 84]);
    for (let i = 0; i < 5; i++) this.rush(this.tools, t + .12 + i * .19, 'bandpass', 1500, 2.5, [[.004, .12], [.05, 0]]);
    this.rush(this.tools, t + 1.08, 'lowpass', 210, .9, [[.006, opening ? .16 : .4], [.17, 0]]);
  }

  /** The starter turns the engine over for `seconds`: the whine of its gear, slower at every compression. */
  starter(seconds) {
    const t = this.ready();
    if (!t) return;
    const out = this.preview, beats = Math.max(2, Math.round(seconds * 9)), beat = seconds / beats, chug = [[.01, .16]];
    for (let i = 0; i < beats; i++) {
      chug.push([(i + .35) * beat, .3], [(i + .95) * beat, .1]);
      tone(this.ctx, out, t + i * beat, beat * 1.6, .1, [212, 168, 190]);
    }
    chug.push([seconds + .05, 0]);
    this.rush(out, t, 'bandpass', 520, 1.4, chug);
    this.rush(out, t, 'bandpass', 2100, 3, chug.map(([at, level]) => [at, level * .4]));
    this.rush(out, t, 'bandpass', 1700, 2, [[.003, .3], [.03, 0]]); // the pinion snaps in
  }

  /** The pump runs longer for more litres, 2.5 s at most, and clicks off. */
  pump(litres) {
    const t = this.ready();
    if (!t) return;
    const run = clamp(.5 + (Number.isFinite(litres) ? litres : 50) * .045, 2.5);
    this.rush(this.tools, t, 'bandpass', 620, .8, [[.12, .16], [run - .04, .19], [run, 0]]);
    this.rush(this.tools, t, 'lowpass', 190, 3, [[.1, .3], [run - .04, .3], [run, 0]]);
    tone(this.ctx, this.tools, t, .06, .12, [420, 160]);
    this.rush(this.tools, t + run, 'bandpass', 1900, 1.5, [[.003, .55], [.04, 0]]);
    tone(this.ctx, this.tools, t + run, .09, .2, [310, 90]);
  }

  /** The spray gun: three passes along the car. */
  spray() {
    const t = this.ready();
    if (!t) return;
    for (let i = 0; i < 3; i++) {
      this.rush(this.tools, t + i * .62, 'bandpass', 4300, .7, [[.05, .2], [.42, .24], [.5, 0]]);
      this.rush(this.tools, t + i * .62, 'bandpass', 1500, 1.1, [[.05, .07], [.42, .08], [.5, 0]]);
    }
  }

  /** Gatis' laptop writes the new map. */
  laptop() {
    const t = this.ready();
    if (!t) return;
    for (let i = 0; i < 9; i++) tone(this.ctx, this.tools, t + i * .075, .05, .045, [[880, 1175, 990, 1320][Math.floor(rand(0, 4))]]);
    tone(this.ctx, this.tools, t + .8, .12, .07, [1047]);
    tone(this.ctx, this.tools, t + .93, .26, .07, [1568]);
  }

  /** No: two low falling notes. */
  refuse() {
    const t = this.ready();
    if (!t) return;
    tone(this.ctx, this.tools, t, .19, .15, [233, 208]);
    tone(this.ctx, this.tools, t + .21, .36, .15, [175, 139]);
  }

  /** Everything else is turned down to `level` for `span` seconds, then comes back softly. */
  hush(t, level, span) {
    const gain = this.rest.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(level, t, .006);
    gain.setTargetAtTime(1, t + span, .12);
  }

  /** The shutter of a speed camera. */
  shutter() {
    const t = this.ready(), out = this.alarm;
    if (!t) return;
    this.hush(t, .2, .3);
    // The mirror slaps up, the curtain runs, the mirror falls back.
    for (const [at, level] of [[0, 1], [.11, .85]]) {
      this.rush(out, t + at, 'bandpass', 2600, .6, [[.002, 3 * level], [.045, 1.8 * level], [.09, 0]]);
      this.rush(out, t + at, 'highpass', 5200, .7, [[.001, .5 * level], [.016, 0]]);
      tone(this.ctx, out, t + at, .07, .3 * level, [260, 140]);
    }
    this.rush(out, t + .04, 'highpass', 3800, .7, [[.01, .25], [.06, .25], [.07, 0]]);
    // The flash charges again.
    tone(this.ctx, out, t + .2, .6, .09, [2100, 5200]);
  }

  /** The radar detector: a buzzing burst of two notes in quick turns, `chirps` of them, in the range that small speakers and ears do best. */
  detector(chirps = 3) {
    const t = this.ready();
    if (!t) return;
    const span = chirps * CHIRP, osc = this.ctx.createOscillator(), gain = volume(this.ctx, this.alarm);
    this.hush(t, .55, span);
    osc.type = 'square';
    gain.gain.setValueAtTime(0, t);
    for (let i = 0; i < chirps; i++) {
      const at = t + i * CHIRP;
      osc.frequency.setValueAtTime(i % 2 ? 2950 : 2350, at);
      gain.gain.linearRampToValueAtTime(.4, at + .003);
      gain.gain.setValueAtTime(.4, at + CHIRP * .68);
      gain.gain.linearRampToValueAtTime(0, at + CHIRP * .78);
      gain.gain.setValueAtTime(0, at + CHIRP);
    }
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + span);
  }

  /** The till: drawer and bell. */
  cash() {
    const t = this.ready();
    if (!t) return;
    this.rush(this.tools, t, 'bandpass', 2600, 1.2, [[.004, .32], [.05, .04], [.09, 0]]);
    for (const [at, hz] of [[.07, 2093], [.15, 2637]]) {
      tone(this.ctx, this.tools, t + at, .55, .06, [hz]);
      tone(this.ctx, this.tools, t + at, .3, .022, [hz * 2.76]);
    }
  }

  /**
   * Call every frame with the seconds left on the grid (3, 2, 1), 0 once the race runs
   * and null without a race. Beeps on a change only, so a pause neither repeats nor queues.
   */
  countdown(n) {
    const last = this.counted;
    if (n === last) return;
    this.counted = n;
    const t = this.ready();
    if (!t || this.paused) return;
    if (n >= 1 && n <= 3) tone(this.ctx, this.events, t, .2, .16, [620, 620]);
    else if (n === 0 && last >= 1) {
      tone(this.ctx, this.events, t, .62, .17, [1240, 1240]);
      tone(this.ctx, this.events, t, .4, .04, [2480]);
    }
  }

  // A voice that lasts: `make(gain)` returns its sources and whatever is to be steered.
  hold(name, on, make) {
    const t = this.ctx?.currentTime;
    let v = this.running[name];
    if (!on) {
      if (v) {
        v.gain.gain.setTargetAtTime(0, t, .12);
        for (const s of v.sources) s.stop(t + .8);
        delete this.running[name];
      }
      return null;
    }
    if (!v) {
      if (!this.ctx || this.ctx.state !== 'running') return null;
      const gain = volume(this.ctx, this.police);
      v = this.running[name] = {gain, ...make(gain)};
      for (const s of v.sources) s.start(t);
    }
    return v;
  }

  /** Police siren `distance` metres away. Call every frame; `on:false` ends it. */
  siren({distance = 0, on = true} = {}) {
    const ctx = this.ctx, v = this.hold('siren', on, gain => {
      const horn = ctx.createOscillator(), wail = ctx.createOscillator(), depth = ctx.createGain(), far = filter(ctx, 'lowpass', 2600);
      horn.type = 'sawtooth';
      horn.frequency.value = 980;
      wail.type = 'triangle';
      wail.frequency.value = .34;
      depth.gain.value = 390;
      wail.connect(depth).connect(horn.frequency);
      horn.connect(filter(ctx, 'bandpass', 1150, .8)).connect(far).connect(gain);
      return {sources: [horn, wail], hz: far.frequency};
    });
    if (!v) return;
    const d = Math.max(0, distance), t = ctx.currentTime;
    glide(v.gain.gain, d > 420 ? 0 : .15 / (1 + (d / 32) ** 1.6), t, .1);
    glide(v.hz, 500 + 2700 / (1 + d / 60), t, .1);
  }

  /** Rollers and fan of the dyno: wheel speed in m/s, null when nobody measures. */
  rollers(speed) {
    const ctx = this.ctx, v = this.hold('rollers', speed !== null, gain => {
      const drum = ctx.createOscillator(), noise = ctx.createBufferSource(), air = filter(ctx, 'bandpass', 380, .7), hum = ctx.createGain();
      drum.type = 'triangle';
      drum.frequency.value = 30;
      hum.gain.value = .4;
      drum.connect(hum).connect(gain);
      noise.buffer = this.noise;
      noise.loop = true;
      noise.connect(air).connect(gain);
      return {sources: [drum, noise], pitch: drum.frequency, hz: air.frequency};
    });
    if (!v) return;
    const w = Math.max(0, speed), t = ctx.currentTime;
    v.gain.gain.setTargetAtTime(.035 + .13 * clamp(w / 45), t, .1);
    v.pitch.setTargetAtTime(28 + w * 3.4, t, .08);
    v.hz.setTargetAtTime(380 + w * 17, t, .1);
  }
}
