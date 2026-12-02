(function(){
let ctx = null, master = null, comp = null, fx = null, timer = 0, cur = null, step = 0, next = 0, noise = null, crackle = null, el = null, vol = 0.55;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const kr = p => { try { p.automationRate = "k-rate"; } catch (e) {} };
const LIMIT = (() => { const c = new Float32Array(1024); for (let i = 0; i < c.length; i++) c[i] = Math.tanh((i / 511.5 - 1) * 1.6) / Math.tanh(1.6); return c; })();
let revealBuf = null, rendering = null;

function ensure(){
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0; master.connect(comp); comp.connect(ctx.destination);
  const limiter = ctx.createWaveShaper();
  limiter.curve = LIMIT;
  fx = ctx.createGain(); fx.gain.value = 0.8; fx.connect(limiter); limiter.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const ch = noise.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
}
function env(g, t, a, peak, dec, sus = 0.0001){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec); }
function voice(type, f, t, dur, peak, cutoff, dest){
  const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.value = cutoff;
  o.connect(lp); lp.connect(g); g.connect(dest || master);
  env(g, t, 0.01, peak, dur); o.start(t); o.stop(t + dur + 0.05);
}
function kick(t, v = 0.9){ const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(g); g.connect(master); env(g, t, 0.004, v, 0.28); o.start(t); o.stop(t + 0.35); }
function hit(t, f, q, dur, v, type = "highpass"){ const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); g.connect(master); env(g, t, 0.002, v, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); }
const snare = (t, v = 0.35) => { hit(t, 1800, 0.7, 0.18, v, "bandpass"); voice("triangle", 190, t, 0.08, v * 0.5, 2000); };
const hat = (t, v = 0.12, open = false) => hit(t, 7000, 0.5, open ? 0.22 : 0.05, v);
function keys(notes, t, dur, v = 0.09, cutoff = 1600){ notes.forEach((n, i) => { voice("triangle", mtof(n), t + i * 0.012, dur, v, cutoff); voice("sine", mtof(n + 12), t + i * 0.012, dur * 0.6, v * 0.35, 3000); }); }
function pad(notes, t, dur, v = 0.05){ notes.forEach(n => { [-6, 6].forEach(dt => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = mtof(n); o.detune.value = dt; lp.type = "lowpass"; lp.frequency.value = 900; o.connect(lp); lp.connect(g); g.connect(master); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.start(t); o.stop(t + dur + 0.1); }); }); }

let verb = null;
function wetBus(){
  if (verb) return verb;
  const input = ctx.createGain(), out = ctx.createGain();
  out.gain.value = 0.4;
  [[0.089, 0.45], [0.137, 0.4], [0.211, 0.35]].forEach(([time, feedback]) => {
    const d = ctx.createDelay(1), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    d.delayTime.value = time; lp.type = "lowpass"; lp.frequency.value = 2800; g.gain.value = feedback;
    input.connect(d); d.connect(lp); lp.connect(g); g.connect(d); lp.connect(out);
  });
  out.connect(fx);
  return (verb = input);
}
function bus(pan = 0, wet = 0){
  const p = Math.round(Math.max(-1, Math.min(1, pan)) * 2) / 2, key = p + "/" + wet;
  const cache = ctx.__aw || (ctx.__aw = new Map());
  if (cache.has(key)) return cache.get(key);
  const input = ctx.createGain(), l = ctx.createGain(), r = ctx.createGain(), m = ctx.createChannelMerger(2);
  const a = (p + 1) * Math.PI / 4;
  l.gain.value = Math.cos(a); r.gain.value = Math.sin(a);
  input.connect(l); input.connect(r); l.connect(m, 0, 0); r.connect(m, 0, 1); m.connect(fx);
  if (wet > 0) { const w = ctx.createGain(); w.gain.value = wet; input.connect(w); w.connect(wetBus()); }
  cache.set(key, input);
  return input;
}
function crackles(t, dur, dest){
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = "highpass"; b.frequency.value = 5200;
  s.connect(b); b.connect(g); g.connect(dest);
  g.gain.setValueAtTime(0, t);
  const hits = Array.from({ length: 14 }, () => t + Math.random() * dur).sort((x, y) => x - y);
  hits.forEach(at => { g.gain.setValueAtTime(0.06 + Math.random() * 0.14, at); g.gain.setValueAtTime(0, at + 0.012); });
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function nz(t, dur, type, f0, f1, q, peak, dest = fx, atk = 0.45){
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; kr(b.frequency);
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  s.connect(b); b.connect(g); g.connect(dest);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.max(0.001, dur * atk)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function sweep(type, f0, f1, t, dur, peak, a = 0.005, dest = fx){
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(g); g.connect(dest);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}
function bang(t, pan = 0, big = false){
  const d = bus(pan, 0.55), k = big ? 1.25 : 1;
  nz(t, 0.05, "highpass", 2600, 2000, 0.7, 0.9 * k, d, 0.05);
  nz(t, big ? 1.1 : 0.85, "lowpass", 2400, 140, 0.6, 0.75 * k, d, 0.04);
  sweep("sine", 95, 30, t, big ? 1.0 : 0.75, 0.9 * k, 0.004, d);
  crackles(t + 0.18, 0.95, d);
}
function whistle(t, dur, pan){
  const d = bus(pan, 0.4);
  sweep("sine", 480, 1800, t, dur, 0.06, dur * 0.8, d);
  nz(t, dur, "bandpass", 2000, 4500, 3, 0.05, d, 0.8);
}
function pop(t){
  const d = bus(0, 0.35);
  nz(t, 0.07, "highpass", 1400, 1200, 0.7, 1, d, 0.02);
  sweep("sine", 240, 55, t, 0.12, 0.7, 0.002, d);
  nz(t + 0.03, 0.5, "bandpass", 5200, 3000, 0.8, 0.12, d, 0.2);
}
function fanfare(t){
  const stab = (notes, tt, dur, v) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "lowpass"; f.Q.value = 2; kr(f.frequency);
    f.frequency.setValueAtTime(700, tt); f.frequency.exponentialRampToValueAtTime(3200, tt + 0.06); f.frequency.exponentialRampToValueAtTime(1300, tt + dur);
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.02); g.gain.setValueAtTime(v, tt + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
    f.connect(g); g.connect(bus(0, 0.35));
    notes.forEach((n, i) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth"; o.frequency.value = mtof(n); o.detune.value = i % 2 ? 7 : -7;
      o.connect(f); o.start(tt); o.stop(tt + dur + 0.05);
    });
  };
  stab([55, 59, 62, 67], t, 0.14, 0.08);
  stab([60, 64, 67, 72, 76], t + 0.16, 0.9, 0.09);
}
const SFX = {
  whoosh: (t, d = 0.45) => nz(t, d, "bandpass", 300, 2600, 1.4, 0.35),
  thud: t => { sweep("sine", 120, 42, t, 0.28, 0.9); nz(t, 0.06, "lowpass", 1600, 400, 0.7, 0.35); },
  riser: (t, d = 0.7) => { nz(t, d, "bandpass", 500, 5200, 2, 0.22); sweep("triangle", 220, 880, t, d, 0.1, d * 0.9); },
  boom: t => { pop(t); bang(t, 0, true); },
  pop, bang, whistle, fanfare,
  rustle: (t, d = 2.5) => nz(t, d, "bandpass", 7000, 5000, 0.6, 0.05, bus(0, 0.2), 0.3),
  sparkle: t => [84, 88, 91, 96, 100].forEach((n, i) => voice("sine", mtof(n), t + i * 0.055, 0.7, 0.08, 9000, fx))
};
function duck(t){
  if (!master || !cur || el) return;
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(vol * 0.25, t, 0.04);
  master.gain.setTargetAtTime(vol, t + 2.4, 0.5);
}

const CH = {
  lofi:   [[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]],
  upbeat: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]],
  dream:  [[50,57,60,64],[46,53,57,62],[43,50,55,59],[45,52,57,61]]
};
const TRACKS = {
  lofi: { label: "Lo-fi Study", bpm: 78, swing: 0.16, crackle: true, step(s, t, sp){
    const bar = Math.floor(s / 16) % 4, i = s % 16, ch = CH.lofi[bar];
    if (i === 0) keys(ch, t, sp * 14, 0.085); if (i === 10) keys(ch.slice(1), t, sp * 5, 0.05);
    if (i === 0 || i === 7 || i === 10) kick(t, i === 7 ? 0.55 : 0.8);
    if (i === 4 || i === 12) snare(t, 0.22);
    if (i % 2 === 0) hat(t, i % 4 ? 0.05 : 0.08);
    if (i === 0 || i === 8) voice("sine", mtof(ch[0] - 12), t, sp * 6, 0.32, 400);
  }},
  upbeat: { label: "Upbeat Recap", bpm: 116, swing: 0, step(s, t, sp){
    const bar = Math.floor(s / 16) % 4, i = s % 16, ch = CH.upbeat[bar];
    if (i % 4 === 0) kick(t, 0.85); if (i === 4 || i === 12) snare(t, 0.3);
    if (i % 4 === 2) hat(t, 0.11, true); else if (i % 2 === 1) hat(t, 0.04);
    if (i % 2 === 0) voice("sawtooth", mtof(ch[0] - 24 + (i % 8 === 6 ? 12 : 0)), t, sp * 1.6, 0.16, 520);
    voice("square", mtof(ch[i % ch.length] + 12), t, sp * 0.9, 0.035, 2400);
    if (i === 0) pad(ch, t, sp * 16, 0.025);
  }},
  dream: { label: "Dreamy", bpm: 68, swing: 0, step(s, t, sp){
    const bar = Math.floor(s / 16) % 4, i = s % 16, ch = CH.dream[bar];
    if (i === 0) pad(ch, t, sp * 17, 0.04);
    if (i % 3 === 0) voice("sine", mtof(ch[(i / 3) % ch.length] + 24), t, sp * 5, 0.06, 5000);
    if (i === 0) voice("sine", mtof(ch[0] - 12), t, sp * 15, 0.25, 300);
  }}
};

function schedule(){
  const tr = TRACKS[cur]; if (!tr) return;
  const sp = 60 / tr.bpm / 4;
  while (next < ctx.currentTime + 0.15){
    const sw = (step % 2) ? sp * tr.swing : 0;
    tr.step(step, next + sw, sp);
    next += sp; step++;
  }
}
function startCrackle(){
  stopCrackle();
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; b.type = "highpass"; b.frequency.value = 2500; g.gain.value = 0.012;
  s.connect(b); b.connect(g); g.connect(master); s.start(); crackle = s;
}
function stopCrackle(){ if (crackle){ try { crackle.stop(); } catch(e){} crackle = null; } }
function fade(to, sec){ const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t); master.gain.exponentialRampToValueAtTime(Math.max(to, 0.0001), t + sec); }

const API = {
  tracks: () => Object.keys(TRACKS).map(id => ({ id, label: TRACKS[id].label })),
  current: () => cur,
  play(id){
    API.stop(true);
    if (!id || id === "off") { cur = null; return; }
    if (id.startsWith("file:")) {
      el = new Audio(id.slice(5)); el.loop = true; el.volume = vol; el.play().catch(() => {}); cur = id; return;
    }
    if (!TRACKS[id]) return;
    ensure(); if (ctx.state === "suspended") ctx.resume();
    cur = id; step = 0; next = ctx.currentTime + 0.08;
    if (TRACKS[id].crackle) startCrackle();
    fade(vol, 1.2); timer = setInterval(schedule, 25); schedule();
  },
  stop(quick){
    clearInterval(timer); timer = 0; stopCrackle();
    if (el){ el.pause(); el = null; }
    if (ctx && master) fade(0.0001, quick ? 0.05 : 0.6);
    cur = null;
  },
  pause(){ if (el) el.pause(); if (ctx && ctx.state === "running") ctx.suspend(); },
  resume(){ if (el) el.play().catch(() => {}); if (ctx && ctx.state === "suspended" && cur) ctx.resume(); },
  setVolume(v){ vol = Math.max(0, Math.min(1, v)); if (el) el.volume = vol; if (ctx && cur && !el) fade(vol, 0.2); },
  sfx(name){ ensure(); if (ctx.state === "suspended") ctx.resume(); if (SFX[name]) SFX[name](ctx.currentTime + 0.01); },
  unlock(){ ensure(); if (ctx.state !== "running") ctx.resume().catch(() => {}); },
  state: () => ctx ? ctx.state : "none",
  info: () => ctx ? { state: ctx.state, rate: ctx.sampleRate, latency: ctx.baseLatency } : null,
  test(){
    try {
      ensure();
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      const t = ctx.currentTime + 0.05;
      pop(t); bang(t, 0, true); fanfare(t + 0.03);
      return ctx.state;
    } catch (e) { return "error: " + (e && e.message || e); }
  },
  prepare(){ try { prepareReveal(); } catch (e) { rendering = null; } },
  revealInfo(){
    if (!revealBuf) return { ready: false, rendering: !!rendering };
    let peak = 0;
    const d = revealBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 7) peak = Math.max(peak, Math.abs(d[i]));
    return { ready: true, seconds: +revealBuf.duration.toFixed(2), peak: +peak.toFixed(3) };
  },
  reveal(){
    try {
      ensure();
      if (ctx.state === "running") return startReveal(0);
      const asked = performance.now();
      ctx.resume().then(() => {
        const lag = (performance.now() - asked) / 1000;
        if (lag < 1.5) { try { startReveal(lag); } catch (e) {} }
      }).catch(() => {});
      return ctx.state;
    } catch (e) { return "error: " + (e && e.message || e); }
  }
};
function prepareReveal(){
  ensure();
  if (revealBuf || rendering || typeof OfflineAudioContext === "undefined") return;
  const oc = new OfflineAudioContext(2, Math.ceil(ctx.sampleRate * 5.4), ctx.sampleRate);
  const saved = [ctx, fx, verb];
  try {
    ctx = oc; verb = null;
    const lim = oc.createWaveShaper(); lim.curve = LIMIT;
    fx = oc.createGain(); fx.gain.value = 0.8; fx.connect(lim); lim.connect(oc.destination);
    revealSoundsAt(0.02);
  } finally {
    [ctx, fx, verb] = saved;
  }
  rendering = oc.startRendering().then(b => { revealBuf = b; rendering = null; }).catch(() => { rendering = null; });
}
function startReveal(lag){
  duck(Math.max(0, ctx.currentTime + 1.85 - lag));
  if (revealBuf) {
    const s = ctx.createBufferSource();
    s.buffer = revealBuf; s.connect(ctx.destination);
    s.start(ctx.currentTime + 0.01, Math.min(lag, 1));
    return "playing:buffer";
  }
  revealSoundsAt(Math.max(0, ctx.currentTime + 0.02 - lag));
  return "playing:live";
}
function revealSoundsAt(t){
  SFX.whoosh(t, 0.5); SFX.thud(t + 0.45); SFX.riser(t + 0.55, 0.7); SFX.whoosh(t + 1.25, 0.55);
  pop(t + 1.9); bang(t + 1.9, 0, true); fanfare(t + 1.93); SFX.sparkle(t + 2.05);
  (window.AW_SHOW || []).forEach(f => {
    const pan = (f.x / 195 - 1) * 0.8;
    if (f.launch) whistle(t + f.t - 0.45, 0.45, pan);
    bang(t + f.t, pan, !!f.big);
  });
  SFX.rustle(t + 2.1, 2.6);
}
window.AWMusic = API;
})();
