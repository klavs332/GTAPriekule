import {bmw} from './spec-bmw.js';
import {golf} from './spec-golf.js';
import {EngineVoice,SimClock} from './engine-sound.js';
// All audio is synthesized locally. The long loops are made once, on a gesture.
// The BMW and the Golf have their own engine voices, see engine-sound.js.
const specs = {bmw, golf};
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
    this.paused = false;
    this.gear = 0;
    this.shift = 0;
    this.rpm = 840;
    this.birds = rand(2.5, 6);
    this.lastHit = -1;
    this.voices = {};
    this.clock = new SimClock();
    this.held = 0;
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
        limiter.connect(ctx.destination);
        const bus = volume(ctx, limiter);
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
        this.classic = volume(ctx, motor);
        this.engine = loop(ctx, exhaust(ctx), this.classic, 240, .7, .47, 'lowpass');
        this.intake = loop(ctx, noise, this.classic, 650, 2, .92);
        this.road = loop(ctx, noise, bus, 320, .78);
        this.wind = loop(ctx, noise, bus, 850, .55, .81);
        this.squeal = loop(ctx, noise, bus, 1200, 22, .97);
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
    if (this.ctx) this.bus.gain.setTargetAtTime(this.muted || this.paused ? 0 : .68, this.ctx.currentTime, .036);
  }

  setMuted(muted) {
    this.muted = !!muted;
    this.fade();
  }

  /** `car` is the car from town.js; the BMW and the Golf bring car.engine along. */
  update(dt, car, slip, dirt, paused) {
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
    if (kind !== this.kind) {
      if (kind !== 'classic') this.voices[kind] ||= new EngineVoice(this.ctx, this.diesel, specs[kind]);
      for (const k in this.voices) this.voices[k].toggle(k === kind);
      this.classic.gain.setTargetAtTime(kind === 'classic' ? 1 : 0, t, .05);
      if (this.kind && kind === 'classic') this.gear = 0;
      this.kind = kind;
    }
    if (e) this.diesels(dt, e, edges, t);
    const v = Math.abs(e ? car.speed : car.speed + (car.gas ? car.spin * .45 : 0));
    if (!e) this.original(dt, car.speed + (car.gas ? car.spin * .45 : 0), clamp(car.gas), v, t, smooth);
    const roll = clamp(v / 29);
    const drift = clamp(slip) * clamp(v / 6);
    smooth(this.road.hz, (dirt ? 670 : 230) + roll * 320);
    smooth(this.road.gain, Math.sqrt(roll) * (dirt ? .32 : .18));
    smooth(this.wind.gain, roll * roll * .135);
    smooth(this.squeal.hz, 940 + 262 * drift + 100 * Math.sin(t * 25) + 68 * Math.sin(t * 44));
    smooth(this.squeal.gain, drift * (dirt ? .07 : .46), .035);
    if (!this.muted && v < 1.6 && (this.birds -= dt) <= 0) {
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
    smooth(this.engine.hz, 175 + this.rpm * .114 + 490 * load);
    smooth(this.engine.gain, .095 + load * .114 + roll * .03);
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
    this.voices[this.kind].update(this.clock.at(e.time), e.rpm, this.held, e.boost, edges);
  }

  bump(strength,kind) {
    const ctx = this.ctx;
    if (!ctx || this.muted || this.paused || ctx.currentTime - this.lastHit < .19) return;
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

  win() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      const start = now + i * .103;
      tone(this.ctx, this.bus, start, .91, .104, [hz]);
      tone(this.ctx, this.bus, start, .38, .027, [hz * 2.003]);
    });
  }
}
