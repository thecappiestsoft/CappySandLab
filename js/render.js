/* KapiSandLab – rysowanie: piksele, żar, kreda, kapibara, logo. */
(function () {
'use strict';
const KS = window.KS, { SOLID, POWDER, LIQUID, GAS, LIFE } = KS.ST;
const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
KS.CHALK_FONT = '"Chalkboard SE","Segoe Print","Bradley Hand","Comic Sans MS",cursive';

/* skala termowizji: [°C, r, g, b] */
const HEAT = [[-40, 70, 40, 150], [0, 40, 90, 220], [20, 18, 60, 90], [40, 30, 170, 130], [80, 190, 210, 70], [150, 255, 190, 50], [400, 255, 100, 40], [800, 255, 70, 90], [1200, 255, 245, 230]];
KS.heatColor = t => {
  if (t <= HEAT[0][0]) return HEAT[0].slice(1);
  for (let i = 1; i < HEAT.length; i++) if (t <= HEAT[i][0]) { const a = HEAT[i - 1], b = HEAT[i], f = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * f); }
  return HEAT[HEAT.length - 1].slice(1);
};

/* rysuje planszę do ImageData (1 piksel = 1 komórka) */
KS.paintPixels = (sim, img, thermal, still) => {
  const d = img.data, { w, h, type, temp, shade, life, st, tick } = sim, pal = sim.pal && sim.palFor === sim.subs ? sim.pal : (sim.palFor = sim.subs, sim.pal = sim.subs.map(s => rgb(s.color)));
  const id = sim.idx, FIRE = id.fire, LAVA = id.lava, PLANT = id.plant, GLASS = id.glass, T = still ? 0 : tick, air = pal[0];
  for (let i = 0, o = 0; i < type.length; i++, o += 4) {
    const t = type[i], sh = shade[i]; let r, g, b;
    if (thermal) { [r, g, b] = KS.heatColor(temp[i]); if (t === 0) { r *= 0.62; g *= 0.62; b *= 0.62; } }
    else if (t === 0) { const q = (sh & 7) * 0.6, hot = Math.min(40, Math.max(0, temp[i] - 30) * 0.4); r = air[0] + q + hot; g = air[1] + q + hot * 0.3; b = air[2] + q; }
    else {
      const c = pal[t], S = st[t], up = i >= w ? type[i - w] : t; let m;
      if (t === FIRE) { const f = life[i] / 44; r = 255; g = 70 + 170 * f + (sh & 31); b = 30 + 90 * Math.max(0, f - 0.5); m = 1; }
      else if (t === LAVA) { const f = 0.5 + 0.5 * Math.sin((sh + T * 1.5) / 24), k = Math.max(0.45, Math.min(1, (temp[i] - 600) / 500)); r = 255 * k; g = (70 + 110 * f) * k; b = 35 * k; m = 1; }
      else if (S === GAS) { const a = 0.4 + (sh & 63) / 190; r = air[0] + (c[0] - air[0]) * a; g = air[1] + (c[1] - air[1]) * a; b = air[2] + (c[2] - air[2]) * a; m = 1; }
      else {
        const spread = S === LIQUID ? 0.06 : t === PLANT ? 0.34 : S === POWDER ? 0.22 : t === GLASS ? 0.05 : 0.14;
        m = 1 + ((sh & 63) / 63 - 0.5) * spread;
        if (up !== t && (S !== LIQUID || st[up] !== LIQUID)) m += S === LIQUID ? 0.22 : S === SOLID ? 0.16 : 0.05;
        else if (S === SOLID && i + w < type.length && type[i + w] !== t) m -= 0.16;
        if (S === LIQUID && !still && ((sh + (T >> 1)) & 127) === 0) m += 0.25;
        if (S === LIFE) m = 1 + 0.12 * Math.sin((T + sh) / 9);
        r = c[0] * m; g = c[1] * m; b = c[2] * m;
        if (temp[i] > 250 && S !== LIQUID) { const f = Math.min(1, (temp[i] - 250) / 700); r += (255 - r) * f; g += (110 - g) * f * 0.8; b *= 1 - f * 0.7; } /* rozżarzone */
      }
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
};

/* kapibara: h jasne futro, b futro, s pysk, e ucho, k oko, n nos, l/L nogi */
const CAPY = ['.........e..e..', '........bbbbbb.', '...hhhhhbbkbbbb', '.hhhbbbbbbbbbsn', 'hhbbbbbbbbbbsss', 'hbbbbbbbbbbbsss', 'bbbbbbbbbbbbbs.', 'bbbbbbbbbbbbb..', '.bbbbbbbbbbbb..'];
const LEGS = [['.ll.LL...ll.LL.', '.ll.LL...ll.LL.'], ['..ll.LL.ll.LL..', '..l...L.l...L..'], ['.LL.ll...LL.ll.', '.L...l...L...l.']];
const CC = { h: '#d6a47a', b: '#b98258', s: '#a3714b', e: '#7a4f31', k: '#2b1a10', n: '#3b2414', l: '#7a4f31', L: '#8a5c3b', o: '#ffa24a', O: '#ffcf5c', g: '#57bf54' };
KS.drawCapy = (ctx, x, y, s, dir, frame, mood) => {
  const rows = CAPY.concat(LEGS[frame]), px = (c, a, b) => { ctx.fillStyle = CC[c]; ctx.fillRect(Math.floor(x + (dir > 0 ? a : 14 - a) * s), Math.floor(y + b * s), Math.ceil(s), Math.ceil(s)); };
  rows.forEach((r, b) => { for (let a = 0; a < 15; a++) { const c = r[a]; if (c === '.' || c === undefined) continue; px(mood === 'bliss' && c === 'k' ? 'e' : c, a, b); } });
  if (mood === 'bliss') { px('e', 9, 2); ['.oO', 'ooo'].forEach((r, b) => [...r].forEach((c, a) => c !== '.' && px(c, 10 + a - 0, b - 2))); px('g', 10, -2); }
};

class Renderer {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.off = document.createElement('canvas'); this.off.width = KS.W; this.off.height = KS.H; this.ox = this.off.getContext('2d');
    this.img = this.ox.createImageData(KS.W, KS.H); this.glow = document.createElement('canvas'); this.glow.width = 40; this.glow.height = 25; this.gx = this.glow.getContext('2d'); this.gi = this.gx.createImageData(40, 25); this.sparks = [];
  }
  resize() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(KS.W, Math.round(r.width * dpr));
    if (this.c.width !== w) { this.c.width = w; this.c.height = Math.round(w * KS.H / KS.W); }
  }
  spark(x, y, color, n) { if (this.calm) return; for (let i = 0; i < n && this.sparks.length < 160; i++) { const a = Math.random() * 6.28, v = 0.15 + Math.random() * 0.5; this.sparks.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.25, t: 1, color }); } }
  draw(o) {
    const { sim, capy, level, tool, cursor, thermal } = o, x = this.x, W = this.c.width, H = this.c.height, s = W / KS.W;
    KS.paintPixels(sim, this.img, thermal, false); this.ox.putImageData(this.img, 0, 0);
    x.imageSmoothingEnabled = false; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(this.off, 0, 0, W, H);
    if (!thermal) this.drawGlow(sim, x, W, H);
    if (capy) {
      const fr = capy.comfy ? 0 : capy.idle > 0 ? 0 : 1 + ((capy.walk >> 1) & 1);
      KS.drawCapy(x, Math.round(capy.x) * s, Math.round(capy.y) * s, s, capy.dir, fr, capy.mood);
      const m = { bliss: '♥', scared: '!', hot: '!!', cold: 'brr', yum: '♥' }[capy.mood];
      if (m) this.text(m, (capy.x + (capy.dir > 0 ? 13 : 2)) * s, (capy.y - 3.5 + Math.sin(sim.tick / 12)) * s, 6 * s, capy.mood === 'bliss' || capy.mood === 'yum' ? '#ff9fb0' : capy.mood === 'cold' ? '#bfeaff' : '#ffd75e', 'center');
    }
    for (const p of this.sparks) { p.x += p.vx; p.y += p.vy; p.vy += 0.02; p.t -= 0.035; x.globalAlpha = Math.max(0, p.t); x.fillStyle = p.color; x.fillRect(p.x * s, p.y * s, s, s); }
    x.globalAlpha = 1; this.sparks = this.sparks.filter(p => p.t > 0);
    if (level) this.overlay(level, s, o.goals || []);
    if (cursor && cursor.on) {
      x.lineWidth = Math.max(1, s * 0.35); x.strokeStyle = tool === 'sponge' ? '#ffd75e' : 'rgba(255,255,255,.85)'; x.setLineDash(tool === 'sponge' ? [s, s] : []);
      const X = (Math.round(cursor.x) + 0.5) * s, Y = (Math.round(cursor.y) + 0.5) * s;
      if (tool === 'lens') x.strokeRect(X - s, Y - s, 2 * s, 2 * s); else if (tool === 'capy') x.strokeRect(X - 7.5 * s, Y - 5.5 * s, 15 * s, 11 * s); else { x.beginPath(); x.arc(X, Y, (cursor.r + 0.6) * s, 0, 7); x.stroke(); }
      x.setLineDash([]);
    }
    if (o.message) { this.text(o.message, W / 2, H * 0.17, Math.min(8 * s, W / 20), '#fffbe8', 'center', W * 0.92); }
  }
  drawGlow(sim, x, W, H) {
    const d = this.gi.data, F = sim.idx.fire, L = sim.idx.lava, E = sim.idx.heater, acc = this.acc || (this.acc = new Float32Array(1000)); acc.fill(0); let any = 0;
    for (let i = 0; i < sim.type.length; i++) { const t = sim.type[i], e = t === F ? 1 : t === L ? 0.8 : t === E ? 0.25 : 0; if (e) { acc[((i / KS.W) >> 2) * 40 + ((i % KS.W) >> 2)] += e; any++; } }
    if (!any) return;
    for (let i = 0; i < 1000; i++) { const v = Math.min(1, acc[i] / 8); d[i * 4] = 255; d[i * 4 + 1] = 120; d[i * 4 + 2] = 40; d[i * 4 + 3] = v * 170; }
    this.gx.putImageData(this.gi, 0, 0); x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55;
    x.drawImage(this.glow, -W * 0.02, -H * 0.04, W * 1.04, H * 1.04); x.globalAlpha = 0.25; x.drawImage(this.glow, -W * 0.06, -H * 0.12, W * 1.12, H * 1.16);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingEnabled = false;
  }
  text(t, X, Y, size, color, align, max) {
    const x = this.x; x.font = `700 ${size}px ${KS.CHALK_FONT}`; x.textAlign = align || 'left'; x.textBaseline = 'middle';
    const words = String(t).split(' '), lines = ['']; for (const w of words) { const c = lines[lines.length - 1], n = c ? c + ' ' + w : w; if (max && c && x.measureText(n).width > max) lines.push(w); else lines[lines.length - 1] = n; }
    lines.forEach((l, i) => { const yy = Y + i * size * 1.3; x.lineWidth = size / 5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(12,30,27,.8)'; x.strokeText(l, X, yy); x.fillStyle = color; x.fillText(l, X, yy); });
  }
  chalk(pts, s, color, dash) {
    const x = this.x; x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round'; x.setLineDash(dash ? [s * 2.2, s * 2] : []);
    for (const [lw, a, off] of [[0.75, 0.85, 0], [0.35, 0.5, 0.45]]) { x.globalAlpha = a; x.lineWidth = s * lw; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo']((p[0] + off) * s, (p[1] - off) * s)); x.stroke(); }
    x.globalAlpha = 1; x.setLineDash([]);
  }
  overlay(L, s, goals) {
    const x = this.x;
    if (L.allow) { /* poza obszarem rysowania: skośne kreski */
      x.save(); x.beginPath(); x.rect(0, 0, this.c.width, this.c.height); L.allow.forEach(a => x.rect(a[0] * s, a[1] * s, a[2] * s, a[3] * s)); x.clip('evenodd');
      x.strokeStyle = 'rgba(255,255,255,.075)'; x.lineWidth = s * 0.5; x.beginPath(); for (let q = -KS.H; q < KS.W; q += 5) { x.moveTo(q * s, 0); x.lineTo((q + KS.H) * s, KS.H * s); } x.stroke(); x.restore();
      L.allow.forEach(a => this.chalk([[a[0], a[1]], [a[0] + a[2], a[1]], [a[0] + a[2], a[1] + a[3]], [a[0], a[1] + a[3]], [a[0], a[1]]], s, 'rgba(255,255,255,.55)', true));
    }
    if (L.mark) this.chalk([[L.mark[0], L.mark[1]], [L.mark[0] + L.mark[2], L.mark[1]]], s, '#ffd75e', true);
    (L.goals || []).forEach((g, i) => {
      const z = g.z || g.capyIn; if (!z || L.mark || g.order) return; const ok = goals[i] && goals[i].ok, c = ok ? '#9cf08d' : '#ffd75e', q = 4;
      for (const [a, b, u, v] of [[z[0], z[1], 1, 1], [z[0] + z[2], z[1], -1, 1], [z[0], z[1] + z[3], 1, -1], [z[0] + z[2], z[1] + z[3], -1, -1]]) this.chalk([[a + u * q, b], [a, b], [a, b + v * q]], s, c);
    });
  }
}
KS.Renderer = Renderer;

/* miniatura zadania albo sceny */
KS.thumb = (sim, capy) => {
  const c = document.createElement('canvas'); c.width = KS.W; c.height = KS.H; const x = c.getContext('2d'), img = x.createImageData(KS.W, KS.H);
  KS.paintPixels(sim, img, false, true); x.putImageData(img, 0, 0); if (capy) KS.drawCapy(x, capy.x, capy.y, 1, 1, 0, 'ok'); return c;
};
/* faktura substancji do słoika */
const texCache = {};
KS.texture = s => {
  const key = s.color + s.state + s.id; if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = 12; c.height = 12; const x = c.getContext('2d'), [r, g, b] = rgb(s.color), spread = { liquid: 0.05, gas: 0.1, powder: 0.26, solid: 0.14, life: 0.3 }[s.state];
  let q = 7; for (let i = 0; i < 144; i++) { q = (q * 73 + 41) % 251; let m = 1 + (q / 251 - 0.5) * spread; if (s.state === 'solid' && i % 12 === 11) m -= 0.1; if (s.id === 'fire' || s.id === 'lava') m = 0.75 + (q / 251) * 0.6; x.fillStyle = `rgb(${Math.min(255, r * m) | 0},${Math.min(255, g * m * (s.id === 'fire' ? 1 + q / 251 * 0.7 : 1)) | 0},${Math.min(255, b * m) | 0})`; x.globalAlpha = s.state === 'gas' && s.id !== 'fire' ? 0.5 + q / 500 : 1; x.fillRect(i % 12, (i / 12) | 0, 1, 1); }
  return (texCache[key] = c.toDataURL());
};

/* logo z pikseli 5×7 */
const G = { K: '10001 10010 10100 11000 10100 10010 10001', A: '01110 10001 10001 11111 10001 10001 10001', P: '11110 10001 10001 11110 10000 10000 10000', I: '111 010 010 010 010 010 111', S: '01111 10000 10000 01110 00001 00001 11110', N: '10001 11001 10101 10011 10001 10001 10001', D: '11110 10001 10001 10001 10001 10001 11110', L: '10000 10000 10000 10000 10000 10000 11111', B: '11110 10001 10001 11110 10001 10001 11110' };
KS.logo = canvas => {
  const word = 'KAPISANDLAB', s = 3; let w = 0; for (const c of word) w += G[c].split(' ')[0].length + 1; canvas.width = (w + 17) * s; canvas.height = 13 * s; const x = canvas.getContext('2d');
  KS.drawCapy(x, 0, 1 * s, s, 1, 0, 'ok'); let X = 17; const sand = ['#f3b83f', '#e8a22c', '#dc8c22'], ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#14312c';
  [...word].forEach((c, n) => { const rows = G[c].split(' '); rows.forEach((r, y) => [...r].forEach((v, a) => { if (v === '1') { x.fillStyle = n < 4 ? ink : n < 8 ? sand[(a * 7 + y * 5 + n) % 3] : '#e5533d'; x.fillRect((X + a) * s, (y + 4) * s, s, s); } })); X += rows[0].length + 1; });
};
})();
