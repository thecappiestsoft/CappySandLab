/* CappySandLab – zapis świata do pliku i linku oraz sprawdzanie danych z zewnątrz. */
(function (root) {
'use strict';
const KS = root.KS, IO = KS.io = {}, MAX = 400000;
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const url = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unurl = s => s.replace(/-/g, '+').replace(/_/g, '/');

IO.same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
IO.pack = (sim, capy, extra) => {
  const rle = []; let i = 0; while (i < sim.type.length) { const t = sim.type[i]; let n = 1; while (n < 255 && sim.type[i + n] === t) n++; rle.push(t, n); i += n; }
  const o = { app: 'KapiSandLab', version: 1, width: sim.w, height: sim.h };
  if (!IO.same(sim.subs, KS.SUBSTANCES)) o.substances = sim.subs; if (!IO.same(sim.rules, KS.REACTIONS)) o.reactions = sim.rules;
  o.ids = sim.subs.map(s => s.id); o.grid = b64(Uint8Array.from(rle)); if (capy) o.capy = [Math.round(capy.x), Math.round(capy.y)]; return Object.assign(o, extra);
};

/* Dane z pliku albo linku mogą pochodzić od obcych: bierzemy tylko znane pola i bezpieczne wartości. */
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const ID = /^[a-z0-9_]{1,24}$/;
const bad = () => { throw new Error('format'); };
IO.clean = o => {
  if (!o || typeof o !== 'object' || o.width !== KS.W || o.height !== KS.H || typeof o.grid !== 'string' || !Array.isArray(o.ids)) bad();
  let subs = KS.SUBSTANCES, rules = KS.REACTIONS;
  if (o.substances) {
    if (!Array.isArray(o.substances) || o.substances.length > 120) bad(); const used = new Set();
    subs = o.substances.map(s => {
      if (!s || !ID.test(s.id) || used.has(s.id) || !KS.STATES[s.state] || !/^#[0-9a-f]{6}$/i.test(s.color)) bad(); used.add(s.id);
      const r = { id: s.id, name: str(s.name, 80), color: s.color, state: s.state, density: num(s.density, 0, 25, 1), k: num(s.k, 0, 1, 0.2), group: KS.GROUPS[s.group] ? s.group : '' };
      if (s.info) r.info = str(s.info, 300);
      [['t', -200, 2000], ['hold', -200, 2000], ['life', 1, 5000], ['flow', 1, 8], ['energy', 1, 30000], ['food', 0, 3000], ['brood', 10, 60000], ['speed', 0, 1], ['warm', 0, 2000], ['tough', 0.5, 20], ['chill', 0, 60]].forEach(([f, a, b]) => { if (s[f] != null) r[f] = num(s[f], a, b, a); });
      ['hot', 'cold'].forEach(f => { if (Array.isArray(s[f]) && ID.test(s[f][1])) r[f] = [num(s[f][0], -270, 3000, 0), s[f][1]]; }); if (s.grows) r.grows = true; if (ID.test(s.leave)) r.leave = s.leave;
      ['emit', 'dies', 'char', 'crush'].forEach(f => { if (ID.test(s[f])) r[f] = s[f]; }); ['cond', 'wet', 'lamp', 'climb', 'hardy', 'perm'].forEach(f => { if (s[f]) r[f] = true; }); if (['crawl', 'swim', 'fly', 'dig'].includes(s.move)) r.move = s.move;
      if (s.burn && typeof s.burn === 'object') { const b = s.burn; r.burn = { at: num(b.at, 30, 3000, 250), time: num(b.time, 1, 5000, 100), T: num(b.T, 50, 2500, 700), to: ID.test(b.to) ? b.to : 'air', p: num(b.p, 0, 1, 0.3), fl: num(b.fl, 0, 1, 0.2), c: num(b.c, 0, 1, 0.1) }; ['self', 'wet', 'boom'].forEach(f => { if (b[f]) r.burn[f] = true; }); } if (s.custom) r.custom = true; return r;
    }); if (!subs.length || subs[0].id !== 'air') bad();
  }
  if (o.reactions) {
    if (!Array.isArray(o.reactions) || o.reactions.length > 320) bad();
    rules = o.reactions.map((r, i) => {
      if (!r || !Array.isArray(r.to) || ![r.a, r.b, r.to[0], r.to[1]].every(v => ID.test(v))) bad();
      const c = { id: str(r.id, 60) || 'r' + i, a: r.a, b: r.b, to: [r.to[0], r.to[1]], chance: num(r.chance, 0, 1, 0.1), title: str(r.title, 120), note: str(r.note, 600) };
      if (r.tmin != null) c.tmin = num(r.tmin, -270, 3000, 0); if (r.tmax != null) c.tmax = num(r.tmax, -270, 3000, 0); if (r.heat) c.heat = num(r.heat, -200, 1000, 0); ['foam', 'spark'].forEach(f => { if (r[f]) c[f] = num(r[f], 0, 1, 0); }); if (ID.test(r.gas)) c.gas = r.gas; if (r.off) c.off = true; if (r.secret) c.secret = true; return c;
    });
  }
  if (o.ids.length > 250) bad(); const at = {}; subs.forEach((s, i) => { at[s.id] = i; }); const map = o.ids.map(i => at[i] == null ? 0 : at[i]);
  const rle = un64(o.grid), grid = new Uint8Array(KS.W * KS.H); let p = 0; for (let i = 0; i + 1 < rle.length && p < grid.length; i += 2) { grid.fill(map[rle[i]] || 0, p, Math.min(grid.length, p + rle[i + 1])); p += rle[i + 1]; }
  const w = { subs, rules, grid }; if (Array.isArray(o.capy)) w.capy = [num(o.capy[0], 0, KS.W - 15, 60), num(o.capy[1], 0, KS.H - 11, 20)];
  if (o.task && typeof o.task === 'object') {
    const t = o.task, G = (Array.isArray(t.goals) ? t.goals : []).slice(0, 4).filter(g => g && at[g.s] != null).map(g => { const q = { s: g.s }; if (g.min != null) q.min = num(g.min, 0, 16000, 1); if (g.max != null) q.max = num(g.max, 0, 16000, 0); return q; });
    const lim = Math.round(num(t.limit, 1, 99999, 99999)); w.task = { id: 'task', custom: true, title: str(t.title, 60), goal: str(t.goal, 400), jars: (Array.isArray(t.jars) ? t.jars : []).filter(j => at[j]).slice(0, 120), goals: G, hold: 30, limit: lim, budget: [lim, Math.round(lim * 0.7), Math.round(lim * 0.45)], hints: [], lesson: str(t.lesson, 400) };
  }
  return w;
};
IO.apply = (sim, w) => { sim.clear(); for (let i = 0; i < w.grid.length; i++) if (w.grid[i]) sim.put(i, w.grid[i]); };

const pipe = async (u8, T, cap) => {
  const s = new Blob([u8]).stream().pipeThrough(T).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await s.read(); if (done) break; n += value.length; if (cap && n > cap) { s.cancel(); bad(); } out.push(value); }
  const r = new Uint8Array(n); let p = 0; for (const c of out) { r.set(c, p); p += c.length; } return r;
};
IO.toLink = async o => {
  const raw = new TextEncoder().encode(JSON.stringify(o));
  const code = typeof CompressionStream === 'undefined' ? 'r' + url(b64(raw)) : 'z' + url(b64(await pipe(raw, new CompressionStream('deflate-raw'))));
  return location.href.split('#')[0] + '#w=' + code;
};
IO.fromLink = async hash => {
  const m = /^#w=([rz])([A-Za-z0-9_-]+)$/.exec(hash); if (!m || m[2].length > MAX) bad();
  let u = un64(unurl(m[2])); if (m[1] === 'z') u = await pipe(u, new DecompressionStream('deflate-raw'), MAX * 4); return IO.clean(JSON.parse(new TextDecoder().decode(u)));
};
IO.download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

/* CappyPixel: rysunek → plansza. Zwraca piksele dopasowane do tablicy i listę kolorów. */
IO.readImage = file => new Promise((ok, no) => {
  const im = new Image(), u = URL.createObjectURL(file); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')); };
  im.onload = () => {
    URL.revokeObjectURL(u); const W = KS.W, H = KS.H; let f = Math.min(W / im.width, H / im.height); if (f >= 1) f = Math.floor(f);
    const w = Math.max(1, Math.round(im.width * f)), h = Math.max(1, Math.round(im.height * f)), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
    x.drawImage(im, (W - w) >> 1, H - h, w, h); const d = x.getImageData(0, 0, W, H).data, count = new Map(), px = new Int32Array(W * H).fill(-1);
    for (let i = 0; i < px.length; i++) if (d[i * 4 + 3] > 127) { px[i] = d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2]; count.set(px[i], (count.get(px[i]) || 0) + 1); }
    const dist = (a, b) => ((a >> 16) - (b >> 16)) ** 2 * 0.3 + ((a >> 8 & 255) - (b >> 8 & 255)) ** 2 * 0.59 + ((a & 255) - (b & 255)) ** 2 * 0.11;
    /* najczęstsze kolory, wyraźnie różne od siebie; reszta dołącza do najbliższego */
    const cols = []; for (const [k] of [...count].sort((a, b) => b[1] - a[1])) if (cols.length < 16 && cols.every(q => dist(q, k) > 160)) cols.push(k);
    const near = new Map(); const idx = Int16Array.from(px, p => { if (p < 0) return -1; let r = near.get(p); if (r == null) { r = 0; cols.forEach((q, i) => { if (dist(q, p) < dist(cols[r], p)) r = i; }); near.set(p, r); } return r; });
    const sub = ['water', 'oil', 'acid', 'base', 'sand', 'soil', 'salt', 'snow', 'charcoal', 'rust', 'iron', 'copper', 'rock', 'glass', 'wood', 'ice', 'brick', 'lava', 'plant'].map(id => KS.SUBSTANCES.find(s => s.id === id)), hex = k => '#' + k.toString(16).padStart(6, '0');
    ok({ idx, colors: cols.map((k, i) => ({ hex: hex(k), n: idx.reduce((a, v) => a + (v === i), 0), to: sub.slice().sort((a, b) => dist(parseInt(a.color.slice(1), 16), k) - dist(parseInt(b.color.slice(1), 16), k))[0].id })) });
  }; im.src = u;
});
})(typeof window !== 'undefined' ? window : globalThis);
