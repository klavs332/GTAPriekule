import {specs} from './specs.js';
import {bang} from './bang.js';
import {rainy} from './season.js';
import {EngineVoice,SimClock,voiced,piped} from './engine-sound.js';
// All audio is synthesized locally. The long loops are made once, on a gesture.
const rand = (low, high) => low + Math.random() * (high - low);
const clamp = (x, max = 1) => Math.min(max, Math.max(0, x));
const ratios = [418, 265, 181, 133, 103]; // Wheel speed in m/s to crank rpm.

function exhaust(ctx) {
  // Four cylinders, four strokes, 60 ignitions/s at the reference 1800 rpm.
  // Different runner lengths and slightly irregular firings break up the buzz.
  const rate = 24000;
  const buf = ctx.createBuffer(1, rate * 3, rate);
  const wave = buf.getChannelData(0);
  for (let i = 0; i < 180; i++) {
    const cyl = i % 4;
    const start = i * 400 + [0, 7, 1, 4][cyl] + Math.floor(rand(0, 6));
    const strength = [1, .84, .93, .77][cyl] * rand(.88, 1.1);
    for (let j = 0; j < 1400; j++) {
      const t = j / rate, phase = t * Math.PI * 2;
      const pulse = Math.sin(phase * 82) * Math.exp(-110 * t)
        + .58 * Math.sin(phase * 138) * Math.exp(-165 * t)
        + .34 * Math.sin(phase * (235 + cyl * 12)) * Math.exp(-225 * t)
        + .19 * Math.sin(phase * 425) * Math.exp(-340 * t)
        + rand(-.12, .12) * Math.exp(-480 * t);
      wave[(start + j) % wave.length] += strength * pulse;
    }
  }
  for (let i = 0; i < wave.length; i++) wave[i] = Math.tanh(wave[i] * 1.7);
  return buf;
}

function filter(ctx, type, hz, q = .7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = hz;
  f.Q.value = q;
  return f;
}

// Stones thrown up by the tyres hit the plastic liners of the wheel arches: a hard tick, then the sheet
// answers with a few hollow tones that die within milliseconds. Some stones bounce and hit again.
// `rate` hits a second; the larger the stone (`size`, 0..1), the lower and longer it knocks.
export function knocks(sr, seconds, rate, size) {
  const wave = new Float32Array(Math.round(sr * seconds));
  const hit = (at, big, level) => {
    const base = 1250 - 700 * big + rand(-140, 140), ring = .0028 + .0042 * big, hard = rand(3200, 5600);
    const tones = [[base, 1, ring], [base * rand(1.6, 1.85), .75, ring * .7], [base * rand(2.5, 2.95), .5, ring * .45], [hard, .4, .0006]];
    const start = Math.floor(at * sr), length = Math.ceil(ring * 7 * sr);
    for (let j = 0; j < length; j++) {
      const t = j / sr;
      let x = 0;
      for (const [hz, part, fade] of tones) x += part * Math.sin(t * hz * Math.PI * 2) * Math.exp(-t / fade);
      wave[(start + j) % wave.length] += level * x;
    }
  };
  for (let i = 0; i < rate * seconds; i++) {
    const big = clamp(size + rand(-.3, .3));
    let at = rand(0, seconds), level = rand(.3, 1) ** 2;
    hit(at, big, level);
    while (Math.random() < .3) hit(at += rand(.012, .045), big, level *= rand(.35, .65));
  }
  // Two hits at once must not jump out over the engine.
  for (let i = 0; i < wave.length; i++) wave[i] = Math.tanh(wave[i]);
  return wave;
}

function stones(ctx, ...how) {
  const rate = 24000, wave = knocks(rate, ...how), buf = ctx.createBuffer(1, wave.length, rate);
  buf.getChannelData(0).set(wave);
  return buf;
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
function street(ctx) {
  const rate = ctx.sampleRate, buf = ctx.createBuffer(2, Math.round(rate * .24), rate);
  for (let side = 0; side < 2; side++) {
    const d = buf.getChannelData(side);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / rate;
      low += (rand(-1, 1) - low) * .35;
      d[i] = t < .004 ? 0 : low * .2 * Math.exp(-t * 26);
    }
    for (const [ms, g] of [[5.3, .5], [13.1, -.3], [23.7, .22], [41, .15]]) d[Math.round((ms + side * 1.7) * rate / 1000)] += g;
  }
  const echo = ctx.createConvolver();
  echo.normalize = false;
  echo.buffer = buf;
  return echo;
}

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.level = 1;
    this.paused = false;
    this.gear = 0;
    this.shift = 0;
    this.rpm = 840;
    this.birds = rand(2.5, 6);
    this.lastHit = -1;
    this.voices = {};
    this.clock = new SimClock();
    this.held = 0;
    this.loud = 1;
    this.open = false;
    this.blown = false;
    this.power = 1;
    this.voice = null;
    this.counted = null;
    this.running = {};
  }

  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio || this.failed) return;
    try {
      if (!this.ctx) {
        const ctx = new Audio({latencyHint: 'interactive'});
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -13;
        limiter.knee.value = 8;
        limiter.ratio.value = 5;
        limiter.release.value = .18;
        // The player's volume comes last, so that the limiter squeezes the same at every level.
        this.master = ctx.createGain();
        this.master.gain.value = this.level ** 2;
        limiter.connect(this.master).connect(ctx.destination);
        const bus = volume(ctx, limiter);
        // Tills and tools are heard with a panel open, when the bus of the road is shut.
        this.ui = volume(ctx, limiter);
        const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
        const motor = filter(ctx, 'highpass', 38);
        motor.connect(bus);
        this.motor = motor;
        const echo = street(ctx), wet = ctx.createGain();
        wet.gain.value = .22;
        this.diesel = ctx.createGain();
        this.diesel.gain.value = .8;
        this.diesel.connect(motor);
        this.diesel.connect(wet).connect(echo).connect(bus);
        this.bass = filter(ctx, 'lowshelf', 160);
        this.bass.gain.value = 0;
        this.bass.connect(motor);
        this.classic = volume(ctx, this.bass);
        this.engine = loop(ctx, exhaust(ctx), this.classic, 240, .7, .47, 'lowpass');
        this.intake = loop(ctx, noise, this.classic, 650, 2, .92);
        this.road = loop(ctx, noise, bus, 320, .78);
        // Grit that patters all the time and single larger stones. The lengths differ, so the two never repeat together.
        this.grit = loop(ctx, stones(ctx, 3.1, 75, .2), bus, 420, .5, 1, 'highpass');
        this.stones = loop(ctx, stones(ctx, 7.3, 9, .75), bus, 260, .5, 1, 'highpass');
        this.wind = loop(ctx, noise, bus, 850, .55, .81);
        this.squeal = loop(ctx, noise, bus, 1200, 22, .97);
        if (rainy) this.rain = loop(ctx, noise, bus, 2700, .45, 1.09);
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

  /** A short note to judge the volume by, while a panel keeps the car silent. */
  sample() {
    if (this.ctx && !this.muted) tone(this.ctx, this.ui, this.ctx.currentTime + .03, .3, .16, [659.25]);
  }

  /** All cars except the red coupe supply their engine state from dynamics.js.
   *  `dirt` is 1 on gravel, 2 on grass, true on snow and false on asphalt and ice. */
  update(dt, car, slip, dirt, paused, rolling = false) {
    if (this.paused !== !!paused) {
      this.paused = !!paused;
      this.fade();
    }
    const kind = !this.paused && specs[car.kind] ? car.kind : 'classic';
    const e = kind === 'classic' ? null : car.engine, edges = e ? e.events.splice(0) : null;
    if (e) {
      this.rpm = e.rpm;
      this.gear = e.gear;
    }
    if (!this.ctx || this.paused || this.ctx.state !== 'running' || kind !== 'classic' && !e) return;
    const t = this.ctx.currentTime;
    const smooth = (param, value, tau = .055) => param.setTargetAtTime(value, t, tau);
    // The straight pipe and the supercharger make voices of their own, when they are first heard.
    const parts = kind === 'classic' ? [] : [this.open && 'straight', this.blown && 'kompresors'].filter(p => p && specs[kind].sound[p]);
    const voice = kind + parts.map(p => p === 'straight' ? '+' : 'k').join('');
    if (voice !== this.voice || kind !== this.kind) {
      if (kind !== 'classic') this.voices[voice] ||= new EngineVoice(this.ctx, this.diesel, parts.length ? voiced(specs[kind], ...parts) : specs[kind]);
      this.voices[voice]?.loud(this.loud);
      for (const k in this.voices) this.voices[k].toggle(k === voice);
      this.voice = voice;
      this.classic.gain.setTargetAtTime(kind === 'classic' ? 1 : 0, t, .05);
      if (this.kind && kind === 'classic') this.gear = 0;
      this.kind = kind;
    }
    // During the tumble the driving model stops at its last rpm. Cut the
    // motor under the slide, and bring it back when the next car takes over.
    if (rolling !== !!this.rolling) {
      this.rolling = rolling;
      smooth(this.diesel.gain, rolling ? 0 : .8, rolling ? .32 : .05);
    }
    if (rolling) slip = 1;
    else if (e) this.diesels(dt, e, edges, t);
    const v = Math.abs(e ? car.speed : car.speed + (car.gas ? car.spin * .45 : 0));
    if (!e) this.original(dt, car.speed + (car.gas ? car.spin * .45 : 0), clamp(car.gas), v, t, smooth);
    const roll = clamp(v / 29);
    const drift = clamp(slip) * clamp(v / 6);
    // On gravel stones knock on the wheel arches over a faint crunch, a lawn swishes and rumbles dully.
    // Tyres that slide through either one plough.
    const grass = dirt === 2, gravel = dirt === 1, plough = grass || gravel ? clamp(slip) * clamp(v / 4) : 0;
    smooth(this.road.hz, (grass ? 210 : gravel ? 1150 : dirt ? 670 : 230) + roll * (grass ? 190 : 320) + (grass ? 130 : 240) * plough);
    smooth(this.road.gain, Math.sqrt(roll) * (grass ? .27 : gravel ? .07 : dirt ? .32 : .18) + plough * (grass ? .20 : .05));
    smooth(this.grit.gain, gravel ? roll * .20 + plough * .12 : 0);
    smooth(this.stones.gain, gravel ? Math.sqrt(roll) * .22 + plough * .12 : 0);
    smooth(this.grit.rate, .85 + roll * .3);
    smooth(this.stones.rate, .85 + roll * .3);
    smooth(this.wind.gain, roll * roll * .135 * (specs[kind]?.sound.wind ?? 1));
    // The rain itself, and the tyres that hiss through the water.
    if (rainy) smooth(this.rain.gain, .035 + (dirt ? .02 : .10) * roll);
    smooth(this.squeal.hz, 940 + 262 * drift + 100 * Math.sin(t * 25) + 68 * Math.sin(t * 44));
    smooth(this.squeal.gain, drift * (dirt === true ? .07 : dirt ? 0 : .46), .035);
    if (!rolling && !this.muted && v < 1.6 && (this.birds -= dt) <= 0) {
      this.birds = rand(8, 21);
      const f = rand(1700, 2550);
      for (let i = 0; i < 3; i++) {
        const pitch = f * rand(.93, 1.1);
        tone(this.ctx, this.bus, t + i * .213, .19, .018, [pitch, pitch * 1.32, pitch * 1.14, pitch * 1.31]);
      }
    }
  }

  // The third car: the original sound with its own automatic gearbox.
  original(dt, speed, gas, v, t, smooth) {
    const rev = v * ratios[this.gear];
    this.shift = Math.max(0, this.shift - dt);
    if (speed < 0 || v < 3) this.gear = 0;
    else if (!this.shift) {
      if (rev > 3950 + 1580 * gas && this.gear < ratios.length - 1) {
        this.gear++;
        this.shift = .29;
      } else if (rev < 1480 + 630 * gas && this.gear > 0) {
        this.gear--;
        this.shift = .22;
      }
    }
    const idle = 840 + 17 * Math.sin(t * 3.7) + 10 * Math.sin(t * 11);
    const target = Math.max(idle + gas * 1090, v * ratios[this.gear] + gas * 135);
    this.rpm += (Math.min(6550, target) - this.rpm) * (1 - Math.exp(-dt * (this.shift ? 15 : 7)));
    const load = gas * (this.shift > .08 ? .2 : 1);
    const roll = clamp(v / 29);
    smooth(this.engine.rate, this.rpm / 1800, .026);
    // The silencer keeps the stock car quiet; the straight pipe opens it up and adds bass.
    const open = this.open;
    smooth(this.engine.hz, (175 + this.rpm * .114 + 490 * load) * (open ? 1.25 : .85));
    smooth(this.engine.gain, (.095 + load * .114 + roll * .03) * (open ? 1.15 : .68));
    smooth(this.bass.gain, open ? 6 : 0);
    smooth(this.intake.hz, 300 + this.rpm * .12);
    smooth(this.intake.gain, .025 + load * .085);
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
    this.voices[this.voice].update(this.clock.at(e.time), e.rpm, this.held * this.power, e.boost, edges);
  }

  // The Getz hits gravel, metal and finally the roof in quick succession.
  // Each contact is already distinct, so do not throttle it like a long scrape.
  rollover({strength,stage}) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    const t = ctx.currentTime, hit = clamp(strength);
    if (!stage) {
      thump(ctx, this.bus, this.noise, t, hit, .24);
      return;
    }
    if (stage === 3) {
      thump(ctx, this.bus, this.noise, t, .24 + hit * .52, .45);
      // A last metallic rattle and steam escaping from under the bonnet.
      tone(ctx, this.bus, t + .12, .48, .045, [354, 289]);
      burst(ctx, this.bus, this.noise, t + .2, 2.4, .11, filter(ctx, 'highpass', 4700));
    } else {
      const hard = stage === 2;
      crunch(ctx, this.bus, this.noise, t, .56 + hit * .36, hard ? .48 : .76);
      breakingGlass(ctx, this.bus, this.noise, t, .56 + hit * .36, hard ? .48 : .76);
      tone(ctx, this.bus, t, hard ? .67 : .5, hit * .27, [81, 39, 27]);
      burst(ctx, this.bus, this.noise, t + .04, .72, .19, filter(ctx, 'bandpass', hard ? 860 : 1360, 2));
    }
  }

  glass(speed, windscreen) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    breakingGlass(ctx, this.bus, this.noise, ctx.currentTime, clamp(speed / 18), windscreen ? 0 : .58);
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
    const gain = volume(ctx, this.bus);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(hit * .54, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .25);
    src.connect(filter(ctx, 'lowpass', metal?3700:wood?2250:kind==='hedge'?4700:840)).connect(gain);
    src.start(t, rand(0, 2));
    src.stop(t + .25);
    tone(ctx, this.bus, t, .29, hit * .28, [138, 50, 32]);
    if(metal){
      const hz=kind==='sign'?522:kind==='rail'?294:208;
      for(const ratio of [1,1.67,2.83])tone(ctx,this.bus,t+.009,.87/ratio,.115*hit/ratio,[hz*ratio*1.03,hz*ratio]);
      tone(ctx,this.bus,t+.175,.34,.047*hit,[hz*2.83,hz*2.8]);
    }
    if(wood)for(let i=0;i<4;i++){
      const start=t+i*.031+rand(0,.01),snap=ctx.createBufferSource(),amp=volume(ctx,this.bus);
      snap.buffer=this.noise;
      amp.gain.setValueAtTime(hit*.57/(i+1),start);
      amp.gain.exponentialRampToValueAtTime(.0001,start+.09);
      snap.connect(filter(ctx,'bandpass',rand(900,3600),1.3)).connect(amp);
      snap.start(start,rand(0,2));snap.stop(start+.09);
    }
    tone(ctx, this.bus, t + .087, .13, hit * .11, [119, 65]);
  }

  /** Bodywork against a car or a house. Cars in contact report hits all the time: until one
   *  crash has died away, only a clearly harder one is heard over it. */
  crash(hit, kind) {
    const ctx = this.ctx, t = ctx.currentTime, last = this.crashed;
    if (!hit || last && t < last.end && hit < last.hit * 1.3) return;
    const span = .14 + .62 * hit * hit;
    this.lastHit = t;
    this.crashed = {hit, end: t + span};
    (kind === 'car' ? crunch : thump)(ctx, this.bus, this.noise, t, hit, span);
  }

  /** Petrol going off in the exhaust of the player's car, see bang.js. The stronger, the brighter.
   *  The factory silencer takes off the edge. */
  pop(strength, open) {
    const t = this.ready(), hit = clamp(strength), ctx = this.ctx;
    if (!t || this.paused || !hit) return;
    this.bangs ||= Array.from({length: 4}, () => {
      const wave = bang(24000), buffer = ctx.createBuffer(1, wave.length, 24000);
      buffer.getChannelData(0).set(wave);
      return buffer;
    });
    // Never the same one twice in a row.
    this.banged = ((this.banged ?? 0) + 1 + Math.floor(rand(0, 2.99))) % 4;
    const src = ctx.createBufferSource(), gain = volume(ctx, this.diesel), rate = rand(1.02, 1.14) - .10 * hit;
    src.buffer = this.bangs[this.banged];
    src.playbackRate.value = rate;
    gain.gain.setValueAtTime(hit * (open ? .86 : .58), t);
    src.connect(filter(ctx, 'lowpass', open ? 3500 + 6000 * hit : 1500 + 1700 * hit)).connect(gain);
    src.start(t);
    src.stop(t + src.buffer.duration / rate);
  }

  /** One drag on a cigarette, or a swallow of beer. */
  sip(kind) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused) return;
    const t = ctx.currentTime;
    if (kind === 'beer') {
      for (let i = 0; i < 3; i++) tone(ctx, this.bus, t + i * .24, .13, .16, [210 - i * 12, 120, 185 - i * 10]);
      return;
    }
    const src = ctx.createBufferSource(), gain = volume(ctx, this.bus);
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
        const src = ctx.createBufferSource(), gain = volume(ctx, this.bus), at = t + late;
        src.buffer = this.noise;
        gain.gain.setValueAtTime(amp, at);
        gain.gain.exponentialRampToValueAtTime(.0001, at + span);
        src.connect(filter(ctx, 'bandpass', hz * rand(.85, 1.2), 1.6)).connect(gain);
        src.start(at, rand(0, 2));
        src.stop(at + span);
      }
    }
  }

  /** A spoken line, the bytes of an MP3. It cuts off the one before, `null` only does that. `always` is heard with a panel open too. */
  say(bytes, always = false) {
    this.speech?.stop();
    this.speech = null;
    const ctx = this.ctx, turn = this.turn = (this.turn || 0) + 1;
    if (!bytes || !ctx) return;
    ctx.decodeAudioData(bytes.slice().buffer).then(buffer => {
      if (turn !== this.turn) return; // the next one has begun already
      const src = this.speech = ctx.createBufferSource(), gain = volume(ctx, always ? this.ui : this.bus);
      gain.gain.value = 1.5;
      src.buffer = buffer;
      src.connect(gain);
      src.start();
    }, () => {});
  }

  win() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const start = now + i * .103;
      tone(this.ctx, this.ui, start, .91, .104, [hz]);
      tone(this.ctx, this.ui, start, .38, .027, [hz * 2.003]);
    });
  }

  /** The tune of the car in use: a bigger turbo and a keen remap whistle up to 4 dB louder,
   *  a hybrid turbo with Stage 2 up to 6 dB.
   *  The straight pipe and the supercharger change the voice at the next update. `gain` is the
   *  added power as a share: remap, injectors and turbo make the engine pull louder. */
  tune(t, gain = 0) {
    this.open = piped(t);
    this.blown = !!t?.kompresors;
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
      this.rush(this.ui, t + i * .065, 'bandpass', 3300, 4, [[.002, .3], [.022, 0]]);
      tone(this.ctx, this.ui, t + i * .065, .03, .05, [2100, 1700]);
    }
    for (const [from, length] of [[.42, .5], [1.08, .34]]) {
      // The hammer of an air wrench strikes some 25 times a second.
      const hammer = [];
      for (let at = 0; at < length; at += .04) hammer.push([at + .004, .34], [at + .034, .07]);
      hammer.push([length + .03, .16], [length + .2, 0]);
      this.rush(this.ui, t + from, 'bandpass', 2300, .9, hammer);
      tone(this.ctx, this.ui, t + from, length + .12, .085, [150, 390, 410, 120]);
    }
  }

  /** A garage door rolling along its rails: a motor, the joints of the panels and a thud at the end. */
  door(opening) {
    const t = this.ready();
    if (!t) return;
    this.rush(this.ui, t, 'bandpass', 420, .8, [[.08, .15], [.95, .13], [1.1, 0]]);
    tone(this.ctx, this.ui, t, 1.1, .035, opening ? [86, 104, 108] : [108, 96, 84]);
    for (let i = 0; i < 5; i++) this.rush(this.ui, t + .12 + i * .19, 'bandpass', 1500, 2.5, [[.004, .12], [.05, 0]]);
    this.rush(this.ui, t + 1.08, 'lowpass', 210, .9, [[.006, opening ? .16 : .4], [.17, 0]]);
  }

  /** The pump runs longer for more litres, 2.5 s at most, and clicks off. */
  pump(litres) {
    const t = this.ready();
    if (!t) return;
    const run = clamp(.5 + (Number.isFinite(litres) ? litres : 50) * .045, 2.5);
    this.rush(this.ui, t, 'bandpass', 620, .8, [[.12, .16], [run - .04, .19], [run, 0]]);
    this.rush(this.ui, t, 'lowpass', 190, 3, [[.1, .3], [run - .04, .3], [run, 0]]);
    tone(this.ctx, this.ui, t, .06, .12, [420, 160]);
    this.rush(this.ui, t + run, 'bandpass', 1900, 1.5, [[.003, .55], [.04, 0]]);
    tone(this.ctx, this.ui, t + run, .09, .2, [310, 90]);
  }

  /** The spray gun: three passes along the car. */
  spray() {
    const t = this.ready();
    if (!t) return;
    for (let i = 0; i < 3; i++) {
      this.rush(this.ui, t + i * .62, 'bandpass', 4300, .7, [[.05, .2], [.42, .24], [.5, 0]]);
      this.rush(this.ui, t + i * .62, 'bandpass', 1500, 1.1, [[.05, .07], [.42, .08], [.5, 0]]);
    }
  }

  /** Gatis' laptop writes the new map. */
  laptop() {
    const t = this.ready();
    if (!t) return;
    for (let i = 0; i < 9; i++) tone(this.ctx, this.ui, t + i * .075, .05, .045, [[880, 1175, 990, 1320][Math.floor(rand(0, 4))]]);
    tone(this.ctx, this.ui, t + .8, .12, .07, [1047]);
    tone(this.ctx, this.ui, t + .93, .26, .07, [1568]);
  }

  /** No: two low falling notes. */
  refuse() {
    const t = this.ready();
    if (!t) return;
    tone(this.ctx, this.ui, t, .19, .15, [233, 208]);
    tone(this.ctx, this.ui, t + .21, .36, .15, [175, 139]);
  }

  /** The shutter of a speed camera. */
  shutter() {
    const t = this.ready();
    if (!t) return;
    this.rush(this.ui, t, 'highpass', 3400, .8, [[.002, .3], [.03, .05], [.06, .24], [.12, 0]]);
    tone(this.ctx, this.ui, t + .04, .3, .05, [1568]);
  }

  /** The till: drawer and bell. */
  cash() {
    const t = this.ready();
    if (!t) return;
    this.rush(this.ui, t, 'bandpass', 2600, 1.2, [[.004, .32], [.05, .04], [.09, 0]]);
    for (const [at, hz] of [[.07, 2093], [.15, 2637]]) {
      tone(this.ctx, this.ui, t + at, .55, .06, [hz]);
      tone(this.ctx, this.ui, t + at, .3, .022, [hz * 2.76]);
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
    if (n >= 1 && n <= 3) tone(this.ctx, this.bus, t, .2, .16, [620, 620]);
    else if (n === 0 && last >= 1) {
      tone(this.ctx, this.bus, t, .62, .17, [1240, 1240]);
      tone(this.ctx, this.bus, t, .4, .04, [2480]);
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
      const gain = volume(this.ctx, this.bus);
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
    v.gain.gain.setTargetAtTime(d > 420 ? 0 : .15 / (1 + (d / 32) ** 1.6), t, .1);
    v.hz.setTargetAtTime(500 + 2700 / (1 + d / 60), t, .1);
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
