/* CappySandLab – silnik: automat komórkowy z temperaturą i tablicą reakcji. Bez DOM, działa też w Node. */
(function (root) {
'use strict';
const KS = root.KS;
const SOLID = 0, POWDER = 1, LIQUID = 2, GAS = 3, LIFE = 4;
const ST = { solid: SOLID, powder: POWDER, liquid: LIQUID, gas: GAS, life: LIFE };

class Sim {
  constructor(w, h, substances, reactions, seed) {
    this.w = w; this.h = h; const n = w * h;
    this.type = new Uint8Array(n); this.temp = new Float32Array(n).fill(KS.AMBIENT); this.dT = new Float32Array(n);
    this.life = new Uint16Array(n); this.shade = new Uint8Array(n); this.stamp = new Uint8Array(n); this.why = new Uint16Array(n);
    this.burn = new Uint16Array(n); this.spark = new Uint8Array(n); this.lit = []; this.vis = new Uint8Array(n); this.booms = [];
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
      if (a == null || b == null || ra == null || rb == null || r.off || this.whyList.length > 600) return;
      const w = this.whyList.push({ rule: r, id: r.id }) - 1;
      const mk = (x, y) => ({ ra: x, rb: y, p: +r.chance || 0, lo: r.tmin == null ? -1e9 : +r.tmin, hi: r.tmax == null ? 1e9 : +r.tmax, heat: +r.heat || 0, foam: this.idx.foam ? +r.foam || 0 : 0, spark: this.idx.fire ? +r.spark || 0 : 0, gas: this.idx[r.gas] || 0, w });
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
      const to = substances[p.to].id;
      p.w = this.whyList.push({ phase: f, from: s.id, to, t: p.t, id: s.id + '>' + to }) - 1;
    }));
    /* palenie, zwęglanie, kruszenie, prąd */
    const flag = f => Uint8Array.from(substances, s => s[f] ? 1 : 0), ev = (from, to) => this.whyList.push({ phase: 'own', from, to, id: from + '>' + to }) - 1, at = id => this.idx[id] == null ? 0 : this.idx[id];
    this.burnDef = substances.map(s => s.burn ? Object.assign({}, s.burn, { out: at(s.burn.to), w: ev(s.id, 'fire') }) : null);
    substances.forEach((s, i) => { if (s.burn) this.fuel[i] = 1; });
    this.char = substances.map(s => s.char && at(s.char) ? { to: at(s.char), w: ev(s.id, s.char) } : null);
    this.crush = substances.map(s => s.crush && at(s.crush) ? { to: at(s.crush), w: ev(s.id, s.crush) } : null);
    this.emit = substances.map(s => at(s.emit)); this.warm = num('warm', NaN); this.tough = num('tough', 4); this.cond = flag('cond'); this.perm = flag('perm'); this.wet = flag('wet'); this.grows = flag('grows');
    this.airy = Uint8Array.from(substances, s => ['air', 'oxygen', 'fire'].includes(s.id) ? 1 : 0); this.elec = at('water') && at('hydrogen') && at('oxygen') ? ev('water', 'hydrogen') : 0;
    this.digs = Uint8Array.from(substances, s => ['soil', 'mud', 'ash'].includes(s.id) ? 1 : 0);
  }

  clear() { this.type.fill(0); this.temp.fill(KS.AMBIENT); this.life.fill(0); this.why.fill(0); this.burn.fill(0); this.spark.fill(0); this.lit = []; this.front = []; this.emitters = []; this.tick = 0; }
  initLife(i, t) { const s = this.subs[t]; this.life[i] = s.life ? s.life * (0.5 + this.rnd()) : s.energy ? s.energy * (0.7 + 0.6 * this.rnd()) : 0; }
  /* nowy piksel z własną temperaturą */
  put(i, t) {
    const s = this.subs[t]; this.type[i] = t; this.temp[i] = s.t == null ? KS.AMBIENT : s.t; this.shade[i] = this.rnd() * 256; this.why[i] = 0; this.burn[i] = 0; this.initLife(i, t);
  }
  /* przemiana: temperatura zostaje, chyba że substancja ma swoją */
  turn(i, t, w) {
    const s = this.subs[t], old = this.type[i]; this.type[i] = t; this.why[i] = w; this.burn[i] = 0;
    if (s.hold != null) this.temp[i] = s.hold;
    else if (s.id === 'steam') this.temp[i] = Math.max(112, Math.min(this.temp[i], 160));
    else if (this.warm[t] === this.warm[t]) this.temp[i] = Math.max(this.temp[i], this.warm[t]);
    else if (t === 0) this.temp[i] = Math.min(this.temp[i], 90);
    else if (this.subs[old].id === 'fire') this.temp[i] = Math.min(this.temp[i], 120);
    if (s.life || s.energy) { if (old !== t) this.initLife(i, t); } else this.life[i] = 0;
  }
  note(w, i) {
    const o = this.whyList[w], c = this.seen.get(o.id) || 0; this.seen.set(o.id, c + 1);
    if (this.events.length < 60) this.events.push({ w, i, first: !c });
  }
  swap(i, j) {
    const { type, temp, life, shade, why, burn } = this; let a;
    a = type[i]; type[i] = type[j]; type[j] = a; a = temp[i]; temp[i] = temp[j]; temp[j] = a;
    a = life[i]; life[i] = life[j]; life[j] = a; a = shade[i]; shade[i] = shade[j]; shade[j] = a; a = why[i]; why[i] = why[j]; why[j] = a; a = burn[i]; burn[i] = burn[j]; burn[j] = a;
    this.stamp[i] = this.stamp[j] = this.mark;
  }

  step() {
    const { w, h, type, stamp } = this; this.tick++; this.mark = (this.tick % 255) + 1;
    for (const e of this.emitters) if (e.left > 0 && this.tick >= (e.delay || 0) && this.tick % (e.every || 1) === 0) {
      const i = e.y * w + e.x, t = this.idx[e.s]; if (t != null && this.st[type[i]] === GAS) { this.put(i, t); e.left--; }
    }
    this.heat(); this.current();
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
    /* 0. ogień: materiał pali się w miejscu, a nie znika */
    const B = this.burnDef[t];
    if (B) {
      if (this.burn[i]) { if (this.burning(i, x, y, t, B)) return; }
      else if (temp[i] > B.at || (this.char[t] && temp[i] > B.at - 70)) {
        if (B.self || this.hasAir(i, x, y)) { if (temp[i] > B.at && this.rnd() < 0.15) this.ignite(i); }
        else if (this.char[t] && this.rnd() < 0.02) { const c = this.char[t]; this.turn(i, c.to, c.w); this.note(c.w, i); return; }
      }
    }
    if (s.lamp && life[i]) life[i]--;
    /* 1. przemiany stanu skupienia */
    const hot = this.hot[t], cold = this.cold[t];
    if (hot && temp[i] > hot.t && this.rnd() < 0.1) {
      let to = hot.to; if (s.leave && this.idx[s.leave] != null && this.rnd() < 0.5) to = this.idx[s.leave];
      if (s.chill) for (const j of this.near(i, x, y)) temp[j] = Math.max(-190, temp[j] - s.chill);
      this.turn(i, to, hot.w); if (this.emit[t]) this.release(i, x, y, this.emit[t]); this.note(hot.w, i); return;
    }
    if (cold && temp[i] < cold.t && this.rnd() < 0.08) { this.turn(i, cold.to, cold.w); this.note(cold.w, i); return; }
    /* 2. czas życia */
    if (s.life && --life[i] <= 0) { this.turn(i, s.dies ? this.idx[s.dies] || 0 : s.id === 'fire' && this.rnd() < 0.2 && this.idx.smoke ? this.idx.smoke : 0, 0); return; }
    /* 3. reakcja z losowym sąsiadem */
    const d = (this.rnd() * 4) | 0; let nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
    if (st[t] === LIFE) { nx = x + ((this.rnd() * 5) | 0) - 2; ny = y + ((this.rnd() * 5) | 0) - 2; } /* zwierzę sięga dalej niż piksel */
    if (nx >= 0 && ny >= 0 && nx < w && ny < h) {
      const j = ny * w + nx, list = this.table[t * this.subs.length + type[j]];
      /* para skrapla się na zimnej powierzchni */
      if (cold && s.state === 'gas' && st[type[j]] !== GAS && temp[j] < 8 && this.rnd() < 0.3) { this.turn(i, cold.to, cold.w); temp[i] = 40; this.note(cold.w, i); return; }
      const C = this.burnDef[type[j]]; if (C && !this.burn[j] && (this.burn[i] ? this.rnd() < C.c * 0.7 : temp[i] > 600 && st[t] !== SOLID && this.rnd() < C.c)) this.ignite(j);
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
    if (r.ra === a && r.rb === a && a !== b && sa.grows) { const g = this.sprout(i, a, r.w, b, j); if (g) { if (g === 1) this.turn(j, this.dry(b), r.w); this.note(r.w, i); } return; }
    if (r.ra === b && r.rb === b && a !== b && sb.grows) { const g = this.sprout(j, b, r.w, a, i); if (g) { if (g === 1) this.turn(i, this.dry(a), r.w); this.note(r.w, j); } return; }
    if (r.ra !== a) this.turn(i, r.ra, r.w); else { this.why[i] = r.w; if (sa.energy && r.rb !== b) this.life[i] = Math.min(60000, this.life[i] + sa.food); }
    if (r.rb !== b) this.turn(j, r.rb, r.w); else { this.why[j] = r.w; if (sb.energy && r.ra !== a) this.life[j] = Math.min(60000, this.life[j] + sb.food); }
    if (r.heat) { this.temp[i] += r.heat; this.temp[j] += r.heat; }
    if (r.foam && this.rnd() < r.foam) this.release(i, i % this.w, (i / this.w) | 0, this.idx.foam);
    if (r.gas) this.release(i, i % this.w, (i / this.w) | 0, r.gas);
    if (r.spark && this.rnd() < r.spark) this.release(i, i % this.w, (i / this.w) | 0, this.idx.fire);
    this.stamp[i] = this.stamp[j] = this.mark; this.note(r.w, i);
  }
  dry(t) { return this.subs[t].id === 'mud' ? this.idx.soil || 0 : 0; } /* z błota korzenie zabierają tylko wodę */
  near(i, x, y) { const o = []; if (x > 0) o.push(i - 1); if (x + 1 < this.w) o.push(i + 1); if (y > 0) o.push(i - this.w); if (y + 1 < this.h) o.push(i + this.w); return o; }
  hasAir(i, x, y) { const { w, h, type, airy } = this; return (y > 0 && airy[type[i - w]]) || (x > 0 && airy[type[i - 1]]) || (x + 1 < w && airy[type[i + 1]]) || (y + 1 < h && airy[type[i + w]]); }
  /* wypuszcza piksel gazu, piany albo płomienia w wolne miejsce obok */
  release(i, x, y, t) {
    const { w, h, type, st } = this;
    for (let n = 0; n < 5; n++) { const X = x + ((this.rnd() * 3) | 0) - 1, Y = y - (n < 3 ? 1 : 0); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (st[type[j]] === GAS && type[j] !== t) { this.put(j, t); this.stamp[j] = this.mark; return true; } }
    return false;
  }
  ignite(i) { const B = this.burnDef[this.type[i]]; if (!B || this.burn[i]) return; this.burn[i] = Math.max(1, B.time * (0.6 + 0.8 * this.rnd())); if (this.why[i] !== B.w) this.note(B.w, i); this.why[i] = B.w; }
  burning(i, x, y, t, B) {
    const { w, h, type, temp, burn } = this; temp[i] += (B.T - temp[i]) * 0.15;
    let air = B.self; const nb = this.near(i, x, y);
    for (const j of nb) {
      const u = type[j]; if (this.airy[u]) air = true;
      if (!B.wet && this.wet[u] && this.rnd() < 0.2) { burn[i] = 0; temp[i] = 60; if (this.subs[u].id !== 'mud' && this.idx.steam) this.turn(j, this.idx.steam, 0); return false; }
    }
    if (!air) { if (this.rnd() < 0.05) burn[i] = 0; return false; } /* bez powietrza gaśnie, ale zostaje gorące */
    if (--burn[i] <= 0) {
      if (B.boom) { this.boom(x, y, t); return true; }
      this.turn(i, this.rnd() < B.p ? B.out : 0, B.w); return true;
    }
    if (this.idx.fire && this.rnd() < B.fl) { const r = this.rnd(), X = x + (r < 0.2 ? -1 : r < 0.4 ? 1 : 0), Y = y - (r < 0.1 || (r >= 0.2 && r < 0.3) ? 0 : 1); if (X >= 0 && Y >= 0 && X < w) { const j = Y * w + X; if (type[j] === 0 || (this.airy[type[j]] && type[j] !== this.idx.fire)) { this.put(j, this.idx.fire); this.stamp[j] = this.mark; } } }
    return false;
  }
  /* cały proch w pobliżu wybucha naraz: im więcej, tym mocniej */
  boom(x, y, t) {
    const { w, h, type } = this; let n = 0, sx = 0, sy = 0;
    for (let b = Math.max(0, y - 7); b <= Math.min(h - 1, y + 7); b++) for (let a = Math.max(0, x - 7); a <= Math.min(w - 1, x + 7); a++) if (type[b * w + a] === t) { n++; sx += a; sy += b; this.turn(b * w + a, this.idx.smoke && this.rnd() < 0.4 ? this.idx.smoke : 0, 0); }
    if (n) this.blast(Math.round(sx / n), Math.round(sy / n), Math.min(32, 4 + 2 * Math.sqrt(n)));
  }
  blast(x, y, R) {
    const { w, h, type, temp, st, vis } = this, seen = [], fly = [], N = Math.ceil(R * 7); this.booms.push({ x, y, R }); if (this.booms.length > 20) this.booms.shift();
    for (let k = 0; k < N; k++) {
      const a = k / N * 6.2832, cx = Math.cos(a), cy = Math.sin(a); let E = R, last = -1;
      for (let d = 0; d < R && E > 0; d += 0.7) {
        const X = Math.round(x + cx * d), Y = Math.round(y + cy * d); if (X < 0 || Y < 0 || X >= w || Y >= h) break; const i = Y * w + X; if (i === last) continue; last = i;
        const t = type[i], S = st[t]; E -= S === GAS ? 1 : S === LIQUID ? 1.3 : S === SOLID ? this.tough[t] : 1.5; if (vis[i]) continue; vis[i] = 1; seen.push(i); const e = Math.max(0, E / R);
        if (S === GAS) { if (this.idx.fire && this.airy[t] && d < R * 0.6 && this.rnd() < 0.4) this.put(i, this.idx.fire); continue; }
        if (S !== LIFE) temp[i] += (S === LIQUID ? 40 : 160) * e;
        if (this.burnDef[t] && this.rnd() < 0.5) this.ignite(i);
        if (S === SOLID) { const c = this.crush[t]; if (!c || E <= 0 || this.rnd() > 0.9) continue; this.turn(i, c.to, c.w); if (st[c.to] === SOLID) continue; this.note(c.w, i); }
        fly.push({ i, d, cx, cy, n: 2 + this.rnd() * R * 0.9 * (0.3 + e) });
      }
    }
    for (const i of seen) vis[i] = 0;
    fly.sort((a, b) => b.d - a.d); /* najpierw to, co na zewnątrz, żeby zrobić miejsce */
    for (const q of fly) {
      let to = -1; const x0 = q.i % w, y0 = (q.i / w) | 0;
      for (let k = 1; k <= q.n; k++) { const X = Math.round(x0 + q.cx * k), Y = Math.round(y0 + q.cy * k); if (X < 0 || Y < 0 || X >= w || Y >= h) break; const j = Y * w + X; if (j === q.i) continue; if (st[type[j]] !== GAS) break; to = j; }
      if (to >= 0) this.swap(q.i, to);
    }
  }
  /* prąd: co chwilę z baterii rusza impuls i biegnie po przewodnikach */
  current() {
    const { w, h, type, spark, cond, subs } = this, P = this.idx.battery; if (P == null) return;
    if (this.lit.length) { const l = []; for (const i of this.lit) if (--spark[i] > 0) l.push(i); this.lit = l; }
    if (this.tick % 14 === 1) { this.front = this.front || []; for (let i = 0; i < type.length; i++) if (type[i] === P) this.front.push(i); }
    for (let k = 0; k < 5 && this.front && this.front.length; k++) {
      const next = [];
      for (const i of this.front) for (const j of this.near(i, i % w, (i / w) | 0)) {
        const u = type[j];
        if (!cond[u]) {
          /* iskra z metalu zapala to, co łatwopalne */
          if (type[i] !== P && this.st[type[i]] === SOLID && !subs[type[i]].lamp && this.burnDef[u] && this.burnDef[u].c > 0.1 && this.rnd() < 0.04) this.ignite(j);
          continue;
        }
        /* gazy wydzielają się na metalu zanurzonym w wodzie */
        if (subs[u].id === 'water' && this.elec && this.st[type[i]] === SOLID && this.rnd() < 0.07) { this.turn(j, this.rnd() < 0.667 ? this.idx.hydrogen : this.idx.oxygen, this.elec); this.note(this.elec, j); continue; }
        if (spark[j]) continue; spark[j] = 11; this.lit.push(j); next.push(j); if (subs[u].lamp) this.life[j] = 32;
      }
      this.front = next;
    }
  }
  /* 1 – pęd wyrósł w powietrzu, 2 – wypił wodę, w którą wrósł */
  sprout(i, t, w, drink, from) {
    const W = this.w; if (this.type[from + W] === drink && this.st[drink] === LIQUID && this.rnd() < 0.985) return 0; /* ze stawu pije powoli, z kałuży szybko */
     let x = i % W, y = (i / W) | 0; if (y > 0 && this.type[i - W] === drink && this.rnd() < 0.93) return 0; /* pod wodą rośnie powoli */
    for (let n = 0; n < 60; n++) {
      const r = this.rnd(), nx = x + (r < 0.24 ? -1 : r < 0.48 ? 1 : 0), ny = y - (r < 0.12 || (r >= 0.24 && r < 0.36) ? 0 : 1);
      if (nx < 0 || ny < 0 || nx >= W) continue;
      const j = ny * W + nx, u = this.type[j];
      if (u === t) { x = nx; y = ny; continue; }
      if (u === drink && j >= W && this.type[j - W] === drink && this.rnd() < 0.96) return 0; /* w głębokiej wodzie rośnie bardzo powoli */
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
      /* woda przesiąka między kamykami */
      if (this.perm[type[b]] && this.rnd() < 0.12) return this.swap(i, b);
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
    if (best < 0 && x + dir >= 0 && x + dir < w && this.perm[type[i + dir]] && this.rnd() < 0.12) best = i + dir;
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
  /* dokąd zwierzę może wejść: 1 – powietrze, 2 – bezpieczna ciecz, 3 – roślina */
  open(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; const j = y * this.w + x, u = this.type[j]; if (this.temp[j] > 55 || u === this.idx.fire) return 0;
    return this.st[u] === GAS ? 1 : this.st[u] === LIQUID ? (this.wet[u] && this.subs[u].id !== 'vinegar' ? 2 : 0) : this.grows[u] ? 3 : 0;
  }
  /* najbliższe jedzenie w zasięgu wzroku */
  look(x, y, t, R, V) {
    let best = null, bd = 1e9; const n = this.subs.length;
    for (let b = Math.max(0, y - V); b <= Math.min(this.h - 1, y + V); b++) for (let a = Math.max(0, x - R); a <= Math.min(this.w - 1, x + R); a++) if (this.eats[t * n + this.type[b * this.w + a]]) { const d = Math.abs(a - x) + Math.abs(b - y) * 1.5; if (d < bd) { bd = d; best = [a - x, b - y]; } }
    return best;
  }
  crowd(x, y, R) { let n = 0; for (let b = Math.max(0, y - 3); b <= Math.min(this.h - 1, y + 3); b++) for (let a = Math.max(0, x - R); a <= Math.min(this.w - 1, x + R); a++) if (this.st[this.type[b * this.w + a]] === LIFE) n++; return n; }
  /* najniższy bit „shade” pamięta, w którą stronę zwierzę patrzy */
  creature(i, x, y, t, s) {
    const { w, h, type, st, life, shade } = this, mv = s.move || 'crawl'; if (this.temp[i] < -8) return; /* zamarznięte czeka na odwilż */
    if (!s.hardy) {
      if (life[i] <= 1) { this.turn(i, this.idx.soil || 0, 0); return; } life[i]--;
      if (life[i] > s.brood && this.crowd(x, y, 9) < 4) for (const d of [1, -1]) if (this.open(x + d, y) && st[type[i + d]] !== LIFE) { const e = life[i] >> 1, liq = type[i + d]; this.put(i + d, t); life[i + d] = life[i] = e; shade[i + d] = (shade[i] ^ 1); if (st[liq] === LIQUID) this.release(i + d, x + d, y, liq); break; }
    }
    const turn = () => { shade[i] ^= 1; }, go = (a, b) => this.swap(i, b * w + a), below = y + 1 < h ? type[i + w] : -1;
    let d = shade[i] & 1 ? 1 : -1; const move = this.rnd() < s.speed, hungry = s.hardy || life[i] < s.brood * 0.85;
    let see = null; if (move && hungry && this.rnd() < 0.2) { see = mv === 'fly' ? this.look(x, y, t, 34, 26) : mv === 'dig' ? this.look(x, y, t, 12, 8) : this.look(x, y, t, 26, mv === 'swim' ? 12 : s.climb ? 9 : 4); if (see && see[0] && Math.sign(see[0]) !== d) { turn(); d = -d; } }
    else if (move && this.rnd() < 0.012) { turn(); d = -d; }

    if (mv === 'swim') {
      const wet = this.near(i, x, y).some(j => st[type[j]] === LIQUID && this.wet[type[j]]);
      if (!wet) { if (below >= 0 && st[below] === GAS) return this.swap(i, i + w); life[i] = Math.max(1, life[i] - 6); if (this.rnd() < 0.06) { turn(); if (this.open(x + d, y - 1) === 1) go(x + d, y - 1); } return; }
      if (!move) return; const dy = see ? Math.sign(see[1]) : this.rnd() < 0.3 ? (this.rnd() < 0.5 ? 1 : -1) : 0;
      if (this.open(x + d, y + dy) > 1) return go(x + d, y + dy); if (this.open(x + d, y) > 1) return go(x + d, y); if (dy && this.open(x, y + dy) > 1) return go(x, y + dy); turn(); return;
    }
    if (mv === 'fly') {
      if (st[below] === LIQUID || (y > 0 && st[type[i - w]] === LIQUID)) { if (y > 0 && st[type[i - w]] !== SOLID) this.swap(i, i - w); return; }
      if (!move) return; let dy = see ? Math.sign(see[1]) : this.rnd() < 0.5 ? (this.rnd() < 0.5 ? 1 : -1) : 0; if (!see && y > h * 0.75) dy = -1; if (y < 5) dy = 1;
      if (this.open(x + d, y + dy) === 1) return go(x + d, y + dy); if (this.open(x, y + dy) === 1) return go(x, y + dy); if (this.open(x + d, y) === 1) return go(x + d, y); turn(); return;
    }
    if (mv === 'dig') {
      const D = (a, b) => a >= 0 && b >= 0 && a < w && b < h && this.digs[type[b * w + a]];
      if (below >= 0 && st[below] === GAS) return this.swap(i, i + w); if (!move) return; const top = y > 0 && st[type[i - w]] === GAS, dy = see ? Math.sign(see[1]) : top ? 1 : this.rnd() < 0.35 ? (this.rnd() < 0.5 ? 1 : -1) : 0;
      if (D(x + d, y + dy)) return go(x + d, y + dy); if (D(x, y + dy)) return go(x, y + dy); if (D(x + d, y)) return go(x + d, y); if (this.open(x + d, y) === 1) return go(x + d, y); turn(); return;
    }
    /* chodzące: krok w bok, najwyżej dwa piksele w górę; ślimak także po ścianie */
    if (y > 0 && st[type[i - w]] === LIQUID && this.rnd() < 0.3) return this.swap(i, i - w);
    if (below >= 0 && st[below] === GAS && !(s.climb && this.firm(x, y))) return this.swap(i, i + w);
    if (!move) return;
    for (let k = 1; k < 4; k++) { const X = x + d * k; if (X >= 0 && X < w && st[type[i + d * k]] === LIFE) { if (type[i + d * k] === t) turn(); return; } }
    if (s.climb && see && see[1] < -2 && this.open(x, y - 1) && this.firm(x, y - 1)) return go(x, y - 1);
    if (this.open(x + d, y)) return go(x + d, y); if (this.open(x, y - 1)) { if (this.open(x + d, y - 1)) return go(x + d, y - 1); if (this.open(x, y - 2) && this.open(x + d, y - 2)) return go(x + d, y - 2); if (s.climb && this.rnd() < 0.7) return go(x, y - 1); }
    turn();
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
      const i = y * w + x, u = type[i]; if (u === t) continue;
      /* pędzel niczego nie ściera: ogień i lawa ogrzewają przeszkodę, a ciecz ustępuje miejsca */
      if ((o.soft || o.push) && st[u] !== GAS) {
        const s = this.subs[t], B = this.burnDef[u];
        if (s.t > 300) { if (B && !this.burn[i] && this.rnd() < 0.3) this.ignite(i); if (o.push && st[u] !== LIFE) this.temp[i] = Math.max(this.temp[i], Math.min(s.t * 0.6, this.temp[i] + 40)); }
        if ((!o.push && st[t] !== SOLID) || st[u] !== LIQUID || st[t] === GAS || (st[t] === LIQUID && this.rnd() > 0.3)) continue;
        const k = this.surface(x, y); if (k < 0) continue;
        if (fill < 1 && this.rnd() > fill) continue; this.swap(i, k); this.put(i, t); n++; continue;
      }
      if (fill < 1 && this.rnd() > fill) continue; if (st[t] === LIFE && this.crowd(x, y, 5)) continue;
      this.put(i, t); n++;
    }
    return n;
  }
  /* najbliższe wolne miejsce nad lustrem cieczy: tam trafia to, co wyparł nowy piksel */
  surface(x, y) {
    const { w, type, st } = this;
    for (let d = 0; d < 80; d++) for (const X of d ? [x - d, x + d] : [x]) { if (X < 0 || X >= w || st[type[y * w + X]] !== LIQUID) continue; for (let q = y - 1; q >= 0; q--) { const S = st[type[q * w + X]]; if (S === GAS) return q * w + X; if (S !== LIQUID) break; } }
    return -1;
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
  save() { return { type: this.type.slice(), temp: this.temp.slice(), life: this.life.slice(), shade: this.shade.slice(), burn: this.burn.slice(), tick: this.tick, em: KS.clone(this.emitters) }; }
  load(s) { this.type.set(s.type); this.temp.set(s.temp); this.life.set(s.life); this.shade.set(s.shade); this.why.fill(0); this.burn.set(s.burn); this.spark.fill(0); this.lit = []; this.front = []; this.tick = s.tick; this.emitters = KS.clone(s.em); }
}
KS.Sim = Sim; KS.ST = { SOLID, POWDER, LIQUID, GAS, LIFE };

/* ---- Kapibara: postać na tablicy, 15×11 pikseli ---- */
const DANGER = new Set(['fire', 'lava', 'acid', 'miron', 'malu', 'mglass', 'ln2']);
class Capy {
  constructor(x, y) { this.x = x; this.y = y; this.w = 15; this.h = 11; this.dir = 1; this.mood = 'ok'; this.moodT = 0; this.t = 0; this.walk = 0; this.bath = 0; this.idle = 0; }
  scan(sim, x0, y0, w, h) {
    const o = { solid: 0, liquid: 0, water: 0, temp: 0, danger: 0, plant: 0, n: 0 };
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      o.n++; if (x < 0 || x >= sim.w || y >= sim.h) { o.solid++; continue; } if (y < 0) continue;
      const i = y * sim.w + x, t = sim.type[i], S = sim.st[t], id = sim.subs[t].id;
      if (DANGER.has(id) || sim.burn[i]) o.danger++;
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
