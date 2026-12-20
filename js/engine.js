/* KapiSandLab – silnik: automat komórkowy z temperaturą i tablicą reakcji. Bez DOM, działa też w Node. */
(function (root) {
'use strict';
const KS = root.KS;
const SOLID = 0, POWDER = 1, LIQUID = 2, GAS = 3, LIFE = 4;
const ST = { solid: SOLID, powder: POWDER, liquid: LIQUID, gas: GAS, life: LIFE };

class Sim {
  constructor(w, h, substances, reactions, seed) {
    this.w = w; this.h = h; const n = w * h;
    this.type = new Uint8Array(n); this.temp = new Float32Array(n).fill(KS.AMBIENT); this.dT = new Float32Array(n);
    this.life = new Uint16Array(n); this.shade = new Uint8Array(n); this.stamp = new Uint8Array(n); this.why = new Uint8Array(n);
    this.tick = 0; this.s = (seed || 1234567) >>> 0; this.emitters = []; this.seen = new Map(); this.events = [];
    this.setRules(substances || KS.SUBSTANCES, reactions || KS.REACTIONS);
    for (let i = 0; i < n; i++) this.shade[i] = this.rnd() * 256;
  }
  rnd() { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s >>> 0; return this.s / 4294967296; }

  setRules(substances, reactions) {
    this.subs = substances; this.rules = reactions; const n = substances.length;
    this.idx = {}; substances.forEach((s, i) => { this.idx[s.id] = i; });
    const num = (f, d) => Float32Array.from(substances, s => s[f] == null ? d : s[f]);
    this.st = Uint8Array.from(substances, s => ST[s.state] || 0);
    this.den = num('density', 1); this.k = num('k', 0.2); this.hold = num('hold', NaN); this.flow = num('flow', 4);
    const ph = f => substances.map(s => s[f] && this.idx[s[f][1]] != null ? { t: +s[f][0], to: this.idx[s[f][1]] } : null);
    this.hot = ph('hot'); this.cold = ph('cold');
    this.relax = Float32Array.from(substances, s => s.id === 'air' ? 0.02 : s.id === 'steam' ? 0.001 : s.id === 'water' || s.id === 'brine' ? 0.0002 : s.id === 'lava' ? 0.0004 : s.state === 'gas' ? 0.01 : 0.0005);
    /* whyList: 0 = nic, dalej reakcje, potem przemiany */
    this.whyList = [null]; this.table = new Array(n * n).fill(null);
    reactions.forEach(r => {
      const a = this.idx[r.a], b = this.idx[r.b], ra = this.idx[r.to[0]], rb = this.idx[r.to[1]];
      if (a == null || b == null || ra == null || rb == null || r.off || this.whyList.length > 190) return;
      const w = this.whyList.push({ rule: r, id: r.id }) - 1;
      const mk = (x, y) => ({ ra: x, rb: y, p: +r.chance || 0, lo: r.tmin == null ? -1e9 : +r.tmin, hi: r.tmax == null ? 1e9 : +r.tmax, heat: +r.heat || 0, w });
      (this.table[a * n + b] = this.table[a * n + b] || []).push(mk(ra, rb));
      if (a !== b) (this.table[b * n + a] = this.table[b * n + a] || []).push(mk(rb, ra));
    });
    /* pokarm: co zwierzę zjada (zostaje sobą, a druga strona znika) */
    this.eats = new Uint8Array(n * n);
    for (let a = 0; a < n; a++) if (substances[a].energy) for (let b = 0; b < n; b++) if ((this.table[a * n + b] || []).some(r => r.ra === a && r.rb !== b && r.rb !== a)) this.eats[a * n + b] = substances[b].id === 'salt' || substances[b].id === 'fire' ? 0 : 1;
    /* paliwo: płomień trzyma się tego, co od niego płonie */
    const F = this.idx.fire; this.fuel = new Uint8Array(n);
    if (F != null) for (let b = 0; b < n; b++) if ((this.table[F * n + b] || []).some(r => r.rb === F)) this.fuel[b] = 1;
    substances.forEach((s, i) => ['hot', 'cold'].forEach(f => {
      const p = this[f][i]; if (!p) return;
      if (this.whyList.length > 254) { this[f][i] = null; return; }
      const to = substances[p.to].id;
      p.w = this.whyList.push({ phase: f, from: s.id, to, t: p.t, id: s.id + '>' + to }) - 1;
    }));
  }

  clear() { this.type.fill(0); this.temp.fill(KS.AMBIENT); this.life.fill(0); this.why.fill(0); this.emitters = []; this.tick = 0; }
  initLife(i, t) { const s = this.subs[t]; this.life[i] = s.life ? s.life * (0.5 + this.rnd()) : s.energy ? s.energy * (0.7 + 0.6 * this.rnd()) : 0; }
  /* nowy piksel z własną temperaturą */
  put(i, t) {
    const s = this.subs[t]; this.type[i] = t; this.temp[i] = s.t == null ? KS.AMBIENT : s.t; this.shade[i] = this.rnd() * 256; this.why[i] = 0; this.initLife(i, t);
  }
  /* przemiana: temperatura zostaje, chyba że substancja ma swoją */
  turn(i, t, w) {
    const s = this.subs[t], old = this.type[i]; this.type[i] = t; this.why[i] = w;
    if (s.hold != null) this.temp[i] = s.hold;
    else if (s.id === 'steam') this.temp[i] = Math.max(112, Math.min(this.temp[i], 160));
    else if (t === 0) this.temp[i] = Math.min(this.temp[i], 90);
    else if (this.subs[old].id === 'fire') this.temp[i] = Math.min(this.temp[i], 120);
    if (s.life || s.energy) { if (old !== t) this.initLife(i, t); } else this.life[i] = 0;
  }
  note(w, i) {
    const o = this.whyList[w], c = this.seen.get(o.id) || 0; this.seen.set(o.id, c + 1);
    if (this.events.length < 60) this.events.push({ w, i, first: !c });
  }
  swap(i, j) {
    const { type, temp, life, shade, why } = this; let a;
    a = type[i]; type[i] = type[j]; type[j] = a; a = temp[i]; temp[i] = temp[j]; temp[j] = a;
    a = life[i]; life[i] = life[j]; life[j] = a; a = shade[i]; shade[i] = shade[j]; shade[j] = a; a = why[i]; why[i] = why[j]; why[j] = a;
    this.stamp[i] = this.stamp[j] = this.mark;
  }

  step() {
    const { w, h, type, stamp } = this; this.tick++; this.mark = (this.tick % 255) + 1;
    for (const e of this.emitters) if (e.left > 0 && this.tick >= (e.delay || 0) && this.tick % (e.every || 1) === 0) {
      const i = e.y * w + e.x, t = this.idx[e.s]; if (t != null && this.st[type[i]] === GAS) { this.put(i, t); e.left--; }
    }
    this.heat();
    for (let y = h - 1; y >= 0; y--) {
      const rev = this.rnd() < 0.5;
      for (let c = 0; c < w; c++) { const x = rev ? w - 1 - c : c, i = y * w + x; if (type[i] !== 0 && stamp[i] !== this.mark) this.cell(i, x, y); }
    }
  }

  heat() {
    const { w, h, type, temp, dT, k, hold, relax } = this, n = w * h; dT.fill(0);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const ki = k[type[i]], ti = temp[i];
      if (x + 1 < w) { const kj = k[type[i + 1]], f = (ki < kj ? ki : kj) * 0.22 * (temp[i + 1] - ti); dT[i] += f; dT[i + 1] -= f; }
      if (y + 1 < h) { const j = i + w, kj = k[type[j]], f = (ki < kj ? ki : kj) * 0.22 * (temp[j] - ti); dT[i] += f; dT[j] -= f; }
    }
    for (let i = 0; i < n; i++) { const t = type[i], H = hold[t]; temp[i] = H === H ? H : temp[i] + dT[i] + (KS.AMBIENT - temp[i]) * relax[t]; }
  }

  cell(i, x, y) {
    const { w, h, type, temp, st, life } = this, t = type[i], s = this.subs[t];
    /* 1. przemiany stanu skupienia */
    const hot = this.hot[t], cold = this.cold[t];
    if (hot && temp[i] > hot.t && this.rnd() < 0.1) {
      let to = hot.to; if (s.leave && this.idx[s.leave] != null && this.rnd() < 0.5) to = this.idx[s.leave];
      this.turn(i, to, hot.w); this.note(hot.w, i); return;
    }
    if (cold && temp[i] < cold.t && this.rnd() < 0.08) { this.turn(i, cold.to, cold.w); this.note(cold.w, i); return; }
    /* 2. czas życia */
    if (s.life && --life[i] <= 0) { this.turn(i, s.id === 'fire' && this.rnd() < 0.3 && this.idx.smoke ? this.idx.smoke : 0, 0); return; }
    /* 3. reakcja z losowym sąsiadem */
    const d = (this.rnd() * 4) | 0, nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
    if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
      const j = ny * w + nx, list = this.table[t * this.subs.length + type[j]];
      /* para skrapla się na zimnej powierzchni */
      if (cold && s.state === 'gas' && st[type[j]] !== GAS && temp[j] < 8 && this.rnd() < 0.3) { this.turn(i, cold.to, cold.w); temp[i] = 40; this.note(cold.w, i); return; }
      if (list) for (const r of list) {
        const T = Math.max(temp[i], temp[j]); if (T < r.lo || T > r.hi || this.rnd() >= r.p) continue;
        this.react(i, j, r); return;
      }
    }
    /* 4. ruch */
    const S = st[t];
    if (S === POWDER) this.powder(i, x, y, t); else if (S === LIQUID) this.liquid(i, x, y, t);
    else if (S === GAS) this.gas(i, x, y, t, s); else if (S === LIFE) this.creature(i, x, y, t, s);
  }

  react(i, j, r) {
    const a = this.type[i], b = this.type[j], sa = this.subs[a], sb = this.subs[b];
    /* roślina nie zalewa wody sobą, tylko wypuszcza pęd w górę */
    if (r.ra === a && r.rb === a && a !== b && sa.grows) { const g = this.sprout(i, a, r.w, b); if (g) { if (g === 1) this.turn(j, 0, r.w); this.note(r.w, i); } return; }
    if (r.ra === b && r.rb === b && a !== b && sb.grows) { const g = this.sprout(j, b, r.w, a); if (g) { if (g === 1) this.turn(i, 0, r.w); this.note(r.w, j); } return; }
    if (r.ra !== a) this.turn(i, r.ra, r.w); else { this.why[i] = r.w; if (sa.energy && r.rb !== b) this.life[i] = Math.min(3000, this.life[i] + sa.food); }
    if (r.rb !== b) this.turn(j, r.rb, r.w); else { this.why[j] = r.w; if (sb.energy && r.ra !== a) this.life[j] = Math.min(3000, this.life[j] + sb.food); }
    if (r.heat) { this.temp[i] += r.heat; this.temp[j] += r.heat; }
    this.stamp[i] = this.stamp[j] = this.mark; this.note(r.w, i);
  }
  /* 1 – pęd wyrósł w powietrzu, 2 – wypił wodę, w którą wrósł */
  sprout(i, t, w, drink) {
    const W = this.w; let x = i % W, y = (i / W) | 0;
    for (let n = 0; n < 60; n++) {
      const r = this.rnd(), nx = x + (r < 0.24 ? -1 : r < 0.48 ? 1 : 0), ny = y - (r < 0.12 || (r >= 0.24 && r < 0.36) ? 0 : 1);
      if (nx < 0 || ny < 0 || nx >= W) continue;
      const j = ny * W + nx, u = this.type[j];
      if (u === t) { x = nx; y = ny; continue; }
      if (u === drink) { this.put(j, t); this.why[j] = w; this.stamp[j] = this.mark; return 2; }
      if (u === 0 || (this.st[u] === GAS && !this.subs[u].life && this.subs[u].id !== 'steam' && this.rnd() < 0.2)) {
        if (ny !== y && nx !== x && this.rnd() < 0.3) continue;
        this.put(j, t); this.why[j] = w; this.stamp[j] = this.mark; return 1;
      }
    }
    return 0;
  }

  /* czy piksel t może wejść w miejsce u (opadanie) */
  sinks(t, u) { const S = this.st[u]; return (S === GAS || S === LIQUID) && this.den[t] > this.den[u] && (S === GAS || this.rnd() < 0.55); }
  powder(i, x, y, t) {
    const { w, h, type } = this; if (y + 1 >= h) return; const b = i + w;
    if (this.sinks(t, type[b])) return this.swap(i, b);
    const dir = this.rnd() < 0.5 ? 1 : -1;
    for (const d of [dir, -dir]) { const nx = x + d; if (nx >= 0 && nx < w && this.st[type[i + d]] !== SOLID && this.sinks(t, type[b + d])) return this.swap(i, b + d); }
  }
  liquid(i, x, y, t) {
    const { w, h, type, st, den, temp } = this, b = i + w;
    if (y + 1 < h) {
      if (this.sinks(t, type[b])) return this.swap(i, b);
      const dir = this.rnd() < 0.5 ? 1 : -1;
      for (const d of [dir, -dir]) { const nx = x + d; if (nx >= 0 && nx < w && st[type[i + d]] !== SOLID && this.sinks(t, type[b + d])) return this.swap(i, b + d); }
      /* konwekcja: cieplejsza ciecz unosi się */
      if (type[b] === t && temp[b] > temp[i] + 0.5 && this.rnd() < 0.5) { const q = temp[b]; temp[b] = temp[i]; temp[i] = q; }
    }
    /* rozlewanie na boki */
    const f = this.flow[t]; if (f < 2 && this.rnd() < 0.6) return;
    const dir = this.rnd() < 0.5 ? 1 : -1; let best = -1;
    for (let n = 1; n <= f; n++) {
      const nx = x + dir * n; if (nx < 0 || nx >= w) break; const j = i + dir * n, u = type[j];
      if (u === t) { if (n === 1 && this.rnd() < 0.5) { const q = temp[j]; temp[j] = temp[i]; temp[i] = q; } break; }
      if (st[u] === GAS) { best = j; if (y + 1 < h && st[type[j + w]] === GAS) break; }
      else if (st[u] === LIQUID && den[u] !== den[t] && this.rnd() < 0.3) { best = j; break; }
      else break;
    }
    if (best >= 0) this.swap(i, best);
  }
  gas(i, x, y, t, s) {
    const { w, h, type, st, den } = this;
    if (s.id === 'fire') {
      const F = this.fuel, stuck = (y + 1 < h && F[type[i + w]]) || (y > 0 && F[type[i - w]]) || (x > 0 && F[type[i - 1]]) || (x + 1 < w && F[type[i + 1]]);
      if (this.rnd() < (stuck ? 0.93 : 0.55)) return;
    }
    if (y === 0 && !s.life && this.rnd() < 0.02) { this.put(i, 0); return; } /* tablica jest otwarta u góry */
    const up = den[t] < den[0], r = this.rnd();
    const dx = r < 0.25 ? -1 : r < 0.5 ? 1 : 0, dy = this.rnd() < 0.75 ? (up ? -1 : 1) : 0;
    /* bąbel w cieczy zawsze idzie w górę */
    if (y > 0 && st[type[i - w]] === LIQUID && this.rnd() < 0.6) return this.swap(i, i - w);
    const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= w || ny < 0 || ny >= h || (!dx && !dy)) return;
    const j = ny * w + nx, u = type[j]; if (st[u] !== GAS || u === t) return;
    if (dx && dy && st[type[i + dx]] === SOLID && st[type[i + dy * w]] === SOLID) return;
    if (dy === 0 || (dy < 0 ? den[t] < den[u] : den[t] > den[u]) || this.rnd() < 0.1) this.swap(i, j);
  }
  firm(px, py) {
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const X = px + a, Y = py + b; if ((!a && !b) || X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const S = this.st[this.type[Y * this.w + X]]; if (S === SOLID || S === POWDER) return true;
    }
    return false;
  }
  creature(i, x, y, t, s) {
    const { w, h, type, st, life } = this;
    if (life[i] <= 1) { this.turn(i, this.idx.soil || 0, 0); return; } life[i]--;
    if (life[i] > s.brood) {
      const d = this.rnd() < 0.5 ? 1 : -1;
      if (x + d >= 0 && x + d < w && st[type[i + d]] === GAS) { const e = life[i] >> 1; this.put(i + d, t); life[i + d] = life[i] = e; }
    }
    if (y + 1 < h && st[type[i + w]] === GAS && !this.firm(x, y)) return this.swap(i, i + w);
    if (y > 0 && st[type[i - w]] === LIQUID && this.rnd() < 0.3) return this.swap(i, i - w);
    if (this.rnd() > s.speed) return;
    /* rozgląda się w kilku losowych kierunkach za jedzeniem, inaczej błądzi */
    let dx = ((this.rnd() * 3) | 0) - 1, dy = ((this.rnd() * 3) | 0) - 1;
    for (let q = 0, hit = false; q < 3 && !hit; q++) {
      const ax = ((this.rnd() * 3) | 0) - 1, ay = ((this.rnd() * 3) | 0) - 1; if (!ax && !ay) continue;
      for (let n = 1; n < 14; n++) {
        const X = x + ax * n, Y = y + ay * n; if (X < 0 || Y < 0 || X >= w || Y >= h) break; const u = type[Y * w + X];
        if (this.eats[t * this.subs.length + u]) { dx = ax; dy = ay; hit = true; break; } if (st[u] === SOLID && !this.subs[u].grows) break;
      }
    }
    const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) return;
    const j = ny * w + nx, u = type[j];
    if ((st[u] === LIQUID && u !== this.idx.acid && u !== this.idx.lava && this.rnd() < 0.5) || (st[u] === GAS && this.subs[u].id !== 'fire' && (ny > y || this.firm(nx, ny))) || (this.subs[u].grows && this.rnd() < 0.5)) this.swap(i, j);
  }

  /* ---- malowanie i pomiary ---- */
  paint(cx, cy, r, id, o) {
    o = o || {}; const { w, h, type, st } = this, t = this.idx[id]; if (t == null) return 0; let n = 0;
    const R2 = (r + 0.3) * (r + 0.3), max = o.max == null ? 1e9 : o.max;
    const fill = o.fill != null ? o.fill : t === 0 || st[t] === SOLID ? 1 : st[t] === LIFE ? 0.12 : r < 1 ? 1 : 0.3;
    for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
      if (n >= max) return n;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R2) continue;
      if (o.allow && !o.allow.some(a => x >= a[0] && y >= a[1] && x < a[0] + a[2] && y < a[1] + a[3])) continue;
      const i = y * w + x, u = type[i]; if (u === t || (o.soft && st[u] !== GAS)) continue;
      if (fill < 1 && this.rnd() > fill) continue;
      this.put(i, t); n++;
    }
    return n;
  }
  rect(id, x, y, w, h) { const t = this.idx[id]; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (a >= 0 && b >= 0 && a < this.w && b < this.h) this.put(b * this.w + a, t); }
  line(id, x0, y0, x1, y1, th) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.rect(id, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), th || 2, th || 2); }
  disc(id, cx, cy, r) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.rect(id, cx + x, cy + y, 1, 1); }
  build(ops) {
    for (const [op, id, ...a] of ops) {
      if (op === 'rect') this.rect(id, ...a); else if (op === 'line') this.line(id, ...a); else if (op === 'disc') this.disc(id, ...a);
      else if (op === 'cup') { const [x, y, w, h, th = 2] = a; this.rect(id, x, y, th, h); this.rect(id, x + w - th, y, th, h); this.rect(id, x, y + h - th, w, th); }
      else if (op === 'tree') { const [x, y] = a; this.rect('wood', x - 1, y - 12, 3, 12); this.disc(id, x, y - 17, 7); this.disc(id, x - 5, y - 13, 4); this.disc(id, x + 5, y - 13, 4); }
    }
  }
  counts(z) {
    const c = new Uint32Array(this.subs.length), { w, type } = this;
    if (!z) { for (let i = 0; i < type.length; i++) c[type[i]]++; return c; }
    for (let y = z[1]; y < z[1] + z[3]; y++) for (let x = z[0]; x < z[0] + z[2]; x++) c[type[y * w + x]]++;
    return c;
  }
  /* liczba, średnia wysokość i średnia temperatura substancji */
  mean(id, z) {
    const t = this.idx[id], { w, h, type, temp } = this; let n = 0, sy = 0, sT = 0; z = z || [0, 0, w, h];
    for (let y = z[1]; y < z[1] + z[3]; y++) for (let x = z[0]; x < z[0] + z[2]; x++) { const i = y * w + x; if (type[i] === t) { n++; sy += y; sT += temp[i]; } }
    return { n, y: n ? sy / n : 0, t: n ? sT / n : KS.AMBIENT };
  }
  save() { return { type: this.type.slice(), temp: this.temp.slice(), life: this.life.slice(), shade: this.shade.slice(), tick: this.tick, em: KS.clone(this.emitters) }; }
  load(s) { this.type.set(s.type); this.temp.set(s.temp); this.life.set(s.life); this.shade.set(s.shade); this.why.fill(0); this.tick = s.tick; this.emitters = KS.clone(s.em); }
}
KS.Sim = Sim; KS.ST = { SOLID, POWDER, LIQUID, GAS, LIFE };

/* ---- Kapibara: postać na tablicy, 15×11 pikseli ---- */
class Capy {
  constructor(x, y) { this.x = x; this.y = y; this.w = 15; this.h = 11; this.dir = 1; this.mood = 'ok'; this.moodT = 0; this.t = 0; this.walk = 0; this.bath = 0; this.idle = 0; }
  scan(sim, x0, y0, w, h) {
    const o = { solid: 0, liquid: 0, water: 0, temp: 0, danger: 0, plant: 0, n: 0 };
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      o.n++; if (x < 0 || x >= sim.w || y >= sim.h) { o.solid++; continue; } if (y < 0) continue;
      const i = y * sim.w + x, t = sim.type[i], S = sim.st[t], id = sim.subs[t].id;
      if (id === 'fire' || id === 'lava' || id === 'acid') o.danger++;
      if (id === 'plant') o.plant++; else if (S === SOLID || S === POWDER) o.solid++;
      if (S === LIQUID) { o.liquid++; if (id === 'water' || id === 'brine') { o.water++; o.temp += sim.temp[i]; } }
    }
    if (o.water) o.temp /= o.water; return o;
  }
  step(sim) {
    this.t++; const X = Math.floor(this.x), Y = Math.floor(this.y), W = this.w, H = this.h;
    const body = this.scan(sim, X + 1, Y + 2, W - 2, H - 2), feet = this.scan(sim, X + 2, Y + H, W - 4, 1), sub = body.liquid / body.n;
    if (body.solid > 6 && Y > 0 && this.scan(sim, X, Y - 1, W, 1).solid < 4) this.y--;
    else if (sub > 0.5) { if (this.t % 2 === 0) this.y--; }
    else if (feet.solid === 0 && sub < 0.42) this.y += sub > 0.1 ? 0.5 : 1;
    const wet = sub > 0.2; this.temp = body.water ? body.temp : null;
    this.comfy = wet && body.water > 20 && body.temp >= 36 && body.temp <= 44; this.bath = this.comfy ? this.bath + 1 : 0;
    if (this.moodT > 0) this.moodT--; else this.mood = this.comfy ? 'bliss' : wet && body.temp > 50 ? 'hot' : wet && body.temp < 12 ? 'cold' : 'ok';
    if (this.scan(sim, X - 2, Y - 2, W + 4, H + 3).danger) { this.mood = 'scared'; this.moodT = 50; this.dir = this.scan(sim, X - 6, Y - 2, 12, H + 2).danger ? 1 : -1; this.idle = 0; }
    if (this.comfy) return;
    if (this.idle > 0) { this.idle--; return; }
    if (this.t % (this.mood === 'scared' ? 2 : 6)) return;
    const fx = this.dir > 0 ? X + W : X - 1;
    if (this.mood !== 'scared' && this.scan(sim, this.dir > 0 ? X + W : X - 9, Y, 9, H + 1).danger) { this.dir *= -1; this.mood = 'scared'; this.moodT = 40; return; }
    const ahead = this.scan(sim, fx, Y, 1, H - 3);
    if (ahead.plant && sim.rnd() < 0.5) {
      for (let y = Y; y < Y + H; y++) if (fx >= 0 && fx < sim.w && y >= 0 && y < sim.h && sim.subs[sim.type[y * sim.w + fx]].id === 'plant') { sim.put(y * sim.w + fx, 0); this.mood = 'yum'; this.moodT = 40; this.idle = 14; return; }
    }
    if (ahead.solid) {
      /* pojedyncze resztki żelaza kapibara po prostu zdeptuje */
      const z = this.dir > 0 ? X + W : X - 6, loose = []; let iron = 0;
      for (let y = Math.max(0, Y); y < Math.min(sim.h, Y + H); y++) for (let x = Math.max(0, z); x < Math.min(sim.w, z + 6); x++) if (sim.type[y * sim.w + x] === sim.idx.iron) { iron++; if (x === fx) loose.push(y * sim.w + x); }
      if (iron > 5 || loose.length < ahead.solid) { this.dir *= -1; return; }
      loose.forEach(i => sim.put(i, 0));
    }
    this.y -= this.scan(sim, fx, Y + H - 3, 1, 3).solid;
    this.x += this.dir; this.walk++;
    if (sim.rnd() < 0.008) this.idle = 90; if (sim.rnd() < 0.006) this.dir *= -1;
  }
}
KS.Capy = Capy;
})(typeof window !== 'undefined' ? window : globalThis);
