(function(){
let ctx = null, master = null, timer = 0, cur = null, step = 0, next = 0, noise = null, crackle = null, el = null, vol = 0.55;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function ensure(){
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0; master.connect(comp); comp.connect(ctx.destination);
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
  setVolume(v){ vol = Math.max(0, Math.min(1, v)); if (el) el.volume = vol; if (ctx && cur && !el) fade(vol, 0.2); }
};
window.AWMusic = API;
})();
