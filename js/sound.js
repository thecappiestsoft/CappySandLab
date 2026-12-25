/* CappySandLab – dźwięki tworzone w locie (Web Audio), bez plików. */
(function () {
'use strict';
const KS = window.KS; let ac = null, out = null, noise = null; const last = {};
const S = KS.sound = { on: true };
const ready = () => {
  if (!S.on) return false;
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); out = ac.createGain(); out.gain.value = 0.28; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume(); return true;
};
const gate = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
const tone = (f, len, o = {}) => {
  const t = ac.currentTime + (o.at || 0), g = ac.createGain(), v = ac.createOscillator(); v.type = o.type || 'triangle'; v.frequency.setValueAtTime(f, t); if (o.to) v.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || 0.4, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + len); v.connect(g).connect(out); v.start(t); v.stop(t + len + 0.02);
};
const hiss = (len, f, q, vol, type) => {
  const t = ac.currentTime, b = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = noise; fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + len); b.connect(fl).connect(g).connect(out); b.start(t, Math.random() * 0.5); b.stop(t + len + 0.02);
};
S.pour = st => { if (!gate('pour', 70) || !ready()) return; if (st === 'liquid') { tone(300 + Math.random() * 500, 0.09, { type: 'sine', to: 700 + Math.random() * 500, vol: 0.13 }); hiss(0.1, 900, 1, 0.1); } else if (st === 'powder') hiss(0.09, 4200, 0.8, 0.2); else if (st === 'gas') hiss(0.14, 1800, 0.5, 0.1); else if (st === 'life') tone(700 + Math.random() * 300, 0.06, { type: 'square', vol: 0.08 }); else tone(160 + Math.random() * 60, 0.05, { vol: 0.25 }); };
S.sponge = () => { if (gate('sp', 90) && ready()) hiss(0.1, 700, 0.7, 0.15); };
S.react = id => {
  if (!gate('r', 90) || !ready()) return;
  if (/vinegar|soda|peroxide|quicklime|sodium|ln2/.test(id)) hiss(0.16, 4200, 0.8, 0.1, 'highpass'); else if (/steam|acid/.test(id)) hiss(0.18, 5200, 0.9, 0.09, 'highpass'); else if (/hydrogen/.test(id)) { hiss(0.16, 240, 0.8, 0.5, 'lowpass'); tone(120, 0.14, { to: 50, vol: 0.4 }); }
  else if (/fire|wood>/.test(id)) hiss(0.04, 1200 + Math.random() * 1800, 4, 0.22); else if (/snail|hedgehog|fish/.test(id)) tone(420, 0.05, { type: 'square', to: 300, vol: 0.06 });
};
S.boom = R => { if (!gate('b', 60) || !ready()) return; const v = Math.min(1, 0.35 + R / 30); hiss(0.25 + R / 40, 420, 0.5, v, 'lowpass'); tone(95, 0.3 + R / 60, { type: 'sine', to: 32, vol: v }); };
S.click = () => { if (gate('c', 30) && ready()) tone(540, 0.05, { vol: 0.2 }); };
S.jar = () => { if (gate('c', 30) && ready()) { tone(1250, 0.12, { type: 'sine', vol: 0.14 }); tone(1880, 0.09, { type: 'sine', vol: 0.07 }); } };
S.discover = () => { if (ready()) [660, 880, 1320].forEach((f, i) => tone(f, 0.18, { at: i * 0.07, type: 'sine', vol: 0.22 })); };
S.win = () => { if (ready()) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, { at: i * 0.11, vol: 0.34 })); };
S.star = n => { if (ready()) tone([784, 988, 1319][n], 0.3, { vol: 0.35 }); };
S.fail = () => { if (ready()) [330, 262].forEach((f, i) => tone(f, 0.25, { at: i * 0.15, vol: 0.28 })); };
S.empty = () => { if (gate('e', 500) && ready()) tone(180, 0.12, { type: 'square', to: 120, vol: 0.12 }); };
})();
