/* CappySandLab – gra: pętla, tablica, słoiki, panel zadania. */
(function () {
'use strict';
const KS = window.KS, L = KS.L, IO = KS.io, snd = KS.sound, $ = id => document.getElementById(id);

/* ---- drobne narzędzia ---- */
const h = KS.h = (t, a, ...k) => {
  const e = document.createElement(t);
  for (const p in a || {}) { let v = a[p]; if (p.startsWith('aria-') && typeof v === 'boolean') v = String(v); if (v == null || v === false) continue; if (p.startsWith('on')) e.addEventListener(p.slice(2), v); else if (p === 'class') e.className = v; else if (p === 'style') e.style.cssText = v; else if (p === 'value' || p === 'checked' || p === 'disabled' || p === 'hidden' || p === 'selected') e[p] = v; else e.setAttribute(p, v === true ? '' : v); }
  e.append(...k.flat(3).filter(x => x != null && x !== false)); return e;
};
const IC = {
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', step: 'M6 5l9 7-9 7zM18 5v14', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10', reset: 'M19 12a7 7 0 11-2-5M19 3v5h-5', brush: 'M4 20c4 1 6-1 6-4l9-11-2-2L7 13c-3 0-4 3-3 7z',
  sponge: 'M3 9h18v9H3zM7 13h.01M12 15h.01M16 12h.01M6 9V6h12v3', lens: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.5 15.5L21 21', thermo: 'M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0zM12 9v8', sound: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11', mute: 'M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4',
  light: 'M12 3a6 6 0 00-4 10.5V16h8v-2.500A6 6 0 0012 3zM9 20h6', help: 'M9 9a3 3 0 115 2c-1.500 1-2 1.500-2 3M12 18h.01', save: 'M12 4v11M7 11l5 5 5-5M4 20h16', open: 'M12 16V5M7 9l5-5 5 5M4 20h16', link: 'M9 15l6-6M10 6l2-2a5 5 0 017 7l-2 2M14 18l-2 2a5 5 0 01-7-7l2-2', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01', scene: 'M3 19l6-10 4 6 3-4 5 8zM17 6h.01', back: 'M15 5l-7 7 7 7', bulb: 'M12 3a6 6 0 00-4 10.500V16h8v-2.500A6 6 0 0012 3zM9 20h6', plus: 'M12 5v14M5 12h14', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'
};
const icon = KS.icon = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', IC[n]); s.append(p); return s; };
const fmt = n => Math.round(n).toLocaleString(KS.lang === 'en' ? 'en-GB' : 'pl-PL');

/* ---- stan ---- */
const store = KS.store = Object.assign({ stars: {}, seen: {}, sound: true, theme: '', lang: (navigator.language || 'pl').toLowerCase().startsWith('pl') ? 'pl' : 'en', hello: false }, (() => { try { return JSON.parse(localStorage.getItem('kapisandlab')) || {}; } catch (e) { return {}; } })());
const persist = KS.persist = () => { try { localStorage.setItem('kapisandlab', JSON.stringify(store)); } catch (e) { /* tryb prywatny: gramy bez zapisu */ } };
const A = KS.app = { view: 'lab', level: null, sim: null, capy: null, run: true, started: true, speed: 1, tool: 'brush', sub: 'water', radius: 3, thermal: false, spent: 0, hold: 0, over: '', cat: 'liquid', undo: [], hist: [], every: 15, hint: 0, goals: [], tries: 0, message: '' };
const cur = { on: false, x: 80, y: 50, r: 3, down: false, px: 0, py: 0 };
let R, calm = false;

KS.SCENES = [
  { name: 'Dolina|Valley', capy: [66, 66], build: [['rect', 'soil', 0, 84, 160, 16], ['line', 'soil', 0, 72, 40, 84, 16], ['rect', 'water', 56, 84, 44, 10], ['rect', 'sand', 50, 84, 6, 3], ['rect', 'sand', 100, 84, 6, 3], ['rect', 'plant', 0, 70, 6, 2], ['tree', 'plant', 13, 75], ['tree', 'plant', 36, 82], ['rect', 'rock', 108, 78, 50, 8], ['rect', 'rock', 113, 71, 40, 7], ['rect', 'rock', 118, 64, 30, 7], ['rect', 'rock', 122, 57, 22, 7], ['rect', 'lava', 129, 58, 8, 22], ['rect', 'plant', 17, 78, 14, 2], ['rect', 'plant', 60, 91, 4, 3], ['rect', 'plant', 88, 90, 3, 4], ['rect', 'snail', 24, 77, 1, 1], ['rect', 'bee', 26, 60, 1, 1], ['rect', 'fish', 74, 90, 1, 1], ['rect', 'fish', 84, 88, 1, 1], ['rect', 'worm', 16, 94, 1, 1], ['rect', 'worm', 112, 94, 1, 1]] },
  { name: 'Kuźnia|The forge', build: [['rect', 'brick', 0, 92, 160, 8], ['cup', 'brick', 14, 44, 34, 48, 3], ['rect', 'rust', 17, 80, 28, 9], ['rect', 'charcoal', 17, 70, 28, 10], ['rect', 'rust', 17, 62, 28, 8], ['rect', 'charcoal', 17, 56, 28, 6], ['line', 'brick', 66, 48, 104, 62, 3], ['rect', 'alu', 72, 40, 14, 10], ['cup', 'brick', 102, 72, 40, 20, 3], ['rect', 'rust', 105, 85, 34, 4], ['rect', 'lava', 69, 34, 18, 5]] },
  { name: 'Elektrownia|Power station', build: [['rect', 'concrete', 0, 92, 160, 8], ['cup', 'glass', 10, 46, 56, 46], ['rect', 'water', 12, 60, 52, 30], ['rect', 'glass', 10, 44, 56, 2], ['rect', 'battery', 72, 60, 10, 6], ['rect', 'copper', 66, 54, 2, 10], ['rect', 'copper', 36, 54, 32, 1], ['rect', 'copper', 36, 54, 2, 32], ['rect', 'copper', 66, 62, 6, 2], ['rect', 'copper', 82, 62, 66, 1], ['rect', 'copper', 100, 63, 1, 8], ['rect', 'copper', 122, 63, 1, 8], ['rect', 'copper', 144, 63, 1, 8], ['rect', 'lamp', 98, 71, 5, 6], ['rect', 'lamp', 120, 71, 5, 6], ['rect', 'lamp', 142, 71, 5, 6]] },
  { name: 'Lodowiec|Glacier', capy: [12, 70], build: [['rect', 'rock', 0, 90, 160, 10], ['rect', 'cooler', 60, 88, 90, 2], ['rect', 'ice', 60, 66, 90, 22], ['rect', 'ice', 78, 54, 60, 12], ['rect', 'ice', 96, 44, 28, 10], ['rect', 'water', 34, 84, 26, 6], ['rect', 'rock', 0, 82, 32, 8], ['rect', 'salt', 100, 40, 12, 3]] },
  { name: 'Morze i wrak|Sea and wreck', build: [['rect', 'sand', 0, 92, 160, 8], ['rect', 'brine', 0, 56, 160, 36], ['rect', 'oil', 92, 52, 50, 4], ['line', 'iron', 40, 74, 50, 88, 3], ['rect', 'iron', 50, 87, 42, 3], ['line', 'iron', 92, 88, 102, 74, 3], ['rect', 'iron', 68, 62, 2, 25], ['rect', 'wood', 54, 76, 12, 11]] },
  { name: 'Łąka|Meadow', capy: [100, 60], build: KS.LEVELS.find(l => l.id === 'balance').build.concat([['rect', 'snail', 50, 82, 1, 1], ['rect', 'snail', 70, 82, 1, 1], ['rect', 'snail', 96, 82, 1, 1], ['rect', 'snail', 60, 82, 1, 1], ['rect', 'snail', 84, 82, 1, 1], ['rect', 'hedgehog', 110, 82, 1, 1]]), emitters: KS.LEVELS.find(l => l.id === 'balance').emitters },
  { name: 'Stół laboratoryjny|Lab bench', build: [['rect', 'wood', 0, 88, 160, 4], ['rect', 'wood', 12, 92, 5, 8], ['rect', 'wood', 143, 92, 5, 8], ['cup', 'glass', 12, 58, 30, 30], ['rect', 'acid', 14, 70, 26, 16], ['cup', 'glass', 65, 58, 30, 30], ['rect', 'base', 67, 72, 26, 14], ['cup', 'glass', 118, 58, 30, 30], ['rect', 'water', 120, 68, 26, 18], ['rect', 'iron', 48, 80, 10, 8], ['rect', 'lime', 102, 80, 10, 8]] },
  { name: 'Pusta tablica|Empty board', build: [] }
];

/* ---- światy ---- */
const fresh = (subs, rules) => { const s = new KS.Sim(KS.W, KS.H, subs || KS.SUBSTANCES, rules || KS.REACTIONS, (Math.random() * 4e9) | 1); return s; };
const clearRun = () => { A.undo = []; A.hist = []; A.every = 15; A.hold = 0; A.over = ''; A.spent = 0; A.message = ''; A.touched = false; $('toast').classList.remove('on'); $('result').hidden = true; if (R) { R.sparks = []; R.waves = []; R.shake = 0; } };
KS.loadScene = sc => {
  const s = A.sim && !A.level ? A.sim : A.box ? A.box.sim : null; A.level = null; A.box = null; A.sim = fresh(s && s.subs, s && s.rules);
  try { A.sim.build(sc.build); } catch (e) { A.sim.clear(); } A.sim.emitters = KS.clone(sc.emitters || []); A.capy = sc.capy ? new KS.Capy(sc.capy[0], sc.capy[1]) : null; clearRun(); A.run = A.started = true; KS.show('lab');
};
KS.loadWorld = w => {
  if (w.task) { KS.playLevel(Object.assign({}, w.task, { world: w })); return; }
  A.level = null; A.box = null; A.sim = fresh(w.subs, w.rules); IO.apply(A.sim, w); A.capy = w.capy ? new KS.Capy(w.capy[0], w.capy[1]) : null; clearRun(); A.run = A.started = true; KS.show('lab');
};
KS.toSandbox = () => {
  if (A.level) { A.level = null; if (A.box) { A.sim = A.box.sim; A.capy = A.box.capy; A.box = null; clearRun(); A.run = A.started = true; } else KS.loadScene(KS.SCENES[0]); if (A.sim.idx[A.sub] == null) A.sub = 'water'; }
  KS.show('lab');
};
KS.playLevel = lv => {
  if (!A.level && A.sim) A.box = { sim: A.sim, capy: A.capy };
  if (!A.level || A.level.id !== lv.id) { A.hint = 0; A.tries = 0; }
  A.level = lv; clearRun(); A.thermal = false;
  if (lv.world) { A.sim = fresh(lv.world.subs, lv.world.rules); IO.apply(A.sim, lv.world); A.capy = lv.world.capy ? new KS.Capy(...lv.world.capy) : null; } else { const s = KS.startLevel(lv, (Math.random() * 4e9) | 1); A.sim = s.sim; A.capy = s.capy; }
  if (!lv.jars.includes(A.sub)) A.sub = lv.jars[0] || 'air'; A.tool = 'brush'; A.radius = Math.min(A.radius, 2); A.run = A.started = false; KS.show('lab');
};
const restart = () => { if (A.level) { A.tries++; KS.playLevel(A.level); } else if (A.undo.length || A.sim.tick > 0) { snapshot(); A.sim.clear(); A.capy = null; A.hist = []; drawAll(); } snd.click(); };

/* ---- malowanie ---- */
const snapshot = () => { A.undo.push({ s: A.sim.save(), spent: A.spent, hold: 0, capy: A.capy && Object.assign(Object.create(KS.Capy.prototype), A.capy) }); if (A.undo.length > 30) A.undo.shift(); ledgeState(); };
const undo = () => { const u = A.undo.pop(); if (!u || A.over === 'won') { if (u) A.undo.push(u); return; } A.sim.load(u.s); A.spent = u.spent; A.hold = 0; A.capy = u.capy; A.over = ''; $('result').hidden = true; snd.click(); sideTick(); ledgeState(); };
const begin = () => { A.touched = true; if (!A.started) { A.started = true; A.run = true; ledgeState(); } A.message = ''; };
const dab = (x, y) => {
  const lv = A.level, s = A.sim; x = Math.round(x); y = Math.round(y);
  if (A.tool === 'sponge') { if (s.paint(x, y, A.radius, 'air')) snd.sponge(); const c = A.capy; if (c && x >= c.x && x < c.x + 15 && y >= c.y && y < c.y + 11) A.capy = null; return; }
  if (A.tool === 'capy') { A.capy = new KS.Capy(Math.max(0, Math.min(KS.W - 15, x - 7)), Math.max(0, Math.min(KS.H - 11, y - 5))); return; }
  if (A.tool !== 'brush') return;
  if (!lv) { if (s.paint(x, y, A.radius, A.sub, { push: true })) snd.pour(s.subs[s.idx[A.sub]].state); return; }
  const left = lv.budget[0] - A.spent; if (left <= 0) { snd.empty(); toast(L('Słoiki są puste. Cofnij ruch albo zacznij od nowa.|The jars are empty. Undo or start again.')); return; }
  const n = s.paint(x, y, A.radius, A.sub, { soft: true, allow: lv.allow, max: left }); A.spent += n;
  if (n) snd.pour(s.subs[s.idx[A.sub]].state);
};
const stroke = () => { const d = Math.max(Math.abs(cur.x - cur.px), Math.abs(cur.y - cur.py)), st = Math.max(1, A.radius * 0.7), n = Math.min(60, Math.ceil(d / st)) || 1; for (let i = 1; i <= n; i++) dab(cur.px + (cur.x - cur.px) * i / n, cur.py + (cur.y - cur.py) * i / n); cur.px = cur.x; cur.py = cur.y; };
const place = e => { const r = $('view').getBoundingClientRect(); cur.x = (e.clientX - r.left) / r.width * KS.W - 0.5; cur.y = (e.clientY - r.top) / r.height * KS.H - 0.5; cur.on = true; };
const bindBoard = () => {
  const v = $('view');
  v.addEventListener('pointerdown', e => { if (e.button === 2) return; e.preventDefault(); v.focus({ preventScroll: true }); v.setPointerCapture(e.pointerId); place(e); cur.px = cur.x; cur.py = cur.y; if (A.over === 'won' || A.over === 'lost') return; cur.down = true; if (A.tool !== 'lens') { snapshot(); begin(); if (!store.hello) { store.hello = true; persist(); } } });
  v.addEventListener('pointermove', place); v.addEventListener('pointerleave', () => { if (!cur.down) cur.on = false; });
  ['pointerup', 'pointercancel'].forEach(n => v.addEventListener(n, e => { cur.down = false; if (e.pointerType === 'touch' && A.tool !== 'lens') cur.on = false; }));
  v.addEventListener('contextmenu', e => e.preventDefault());
  v.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); setRadius(A.radius + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
};
const setRadius = r => { A.radius = Math.max(0, Math.min(12, r)); const s = $('size'); if (s) { s.value = A.radius; $('sizeV').textContent = A.radius * 2 + 1; } };

/* ---- pętla ---- */
let lastT = 0, acc = 0, ui = 0;
const frame = t => {
  requestAnimationFrame(frame); const dt = Math.min(100, t - lastT); lastT = t; if (A.view !== 'lab' || document.hidden) return;
  if (cur.down && A.over !== 'won') stroke();
  if (A.run && A.started) {
    acc += dt * 0.06 * A.speed; const t0 = performance.now(); let n = 0;
    while (acc >= 1 && n < 8) { acc -= 1; n++; tick(); if (performance.now() - t0 > 22) { acc = 0; break; } } if (acc > 8) acc = 0;
  }
  cur.r = A.radius; R.calm = calm; R.resize();
  R.draw({ sim: A.sim, capy: A.capy, level: A.level, tool: A.tool, cursor: cur, thermal: A.thermal, goals: A.goals, message: A.level && !A.started ? L('Zacznij rysować, a czas ruszy|Start drawing to set time in motion') : !store.hello && !A.level ? L('Wybierz słoik i maluj po tablicy|Pick a jar and paint on the board') : '' });
  if (t - ui > 110) { ui = t; sideTick(); }
};
const tick = () => {
  const s = A.sim; s.step(); if (A.capy) A.capy.step(s);
  for (const e of s.events) {
    const o = s.whyList[e.w]; if (!o) continue; snd.react(o.id);
    if (!store.seen[o.id]) discover(o, e.i); if (Math.random() < 0.12) R.spark(e.i % KS.W, (e.i / KS.W) | 0, s.subs[s.type[e.i]] ? (s.type[e.i] ? s.subs[s.type[e.i]].color : '#ffe9a8') : '#fff', 1);
  }
  s.events.length = 0;
  for (const b of s.booms) { R.boom(b); snd.boom(b.R); } s.booms.length = 0;
  if (s.tick % A.every === 0) { A.hist.push({ t: s.tick, c: s.counts() }); if (A.hist.length > 240) { A.hist = A.hist.filter((_, i) => i % 2 === 0); A.every *= 2; } }
  if (A.level && s.tick % 5 === 0) judge();
};
const judge = () => {
  const lv = A.level; if (A.over || lv.quiz || !lv.goals || !lv.goals.length) return;
  A.goals = lv.goals.map(g => KS.goalState(g, A.sim, A.capy));
  if (lv.fail && lv.fail.some(g => !KS.goalState(g, A.sim, A.capy).ok)) return lose();
  A.hold = A.goals.every(g => g.ok) ? A.hold + 5 : 0; if (A.hold >= (lv.hold || 30)) win(KS.stars(lv, A.spent));
};

/* ---- wynik zadania ---- */
const starRow = KS.starRow = (n, cls) => h('span', { class: 'stars ' + (cls || ''), role: 'img', 'aria-label': `${n}/3 ★` }, [0, 1, 2].map(i => h('i', { class: i < n ? 'on' : '' }, '★')));
const win = n => {
  const lv = A.level, cls = KS.room.playing; A.over = 'won'; KS.room.won(n, A.spent); cur.down = false; const i = KS.LEVELS.indexOf(lv), next = i >= 0 ? KS.LEVELS[i + 1] : null, best = store.stars[lv.id] || 0;
  if (!lv.custom) { store.stars[lv.id] = Math.max(best, n); persist(); } snd.win(); for (let k = 0; k < 3; k++) if (k < n) setTimeout(() => { if (A.over !== 'won' || A.level !== lv) return; snd.star(k); R.spark(60 + k * 20, 30, '#ffd75e', 18); }, 420 + k * 240);
  const box = $('result'); box.hidden = false; box.className = 'result win'; box.replaceChildren(...[
    starRow(n, 'big'), h('h2', { tabindex: -1 }, L(n === 3 ? 'Perfekcyjnie!|Perfect!' : 'Udało się!|You did it!')),
    !lv.quiz && n < 3 && h('p', { class: 'small' }, L('Zużyte piksele|Pixels used') + `: ${fmt(A.spent)}. ` + L('Trzy gwiazdki do|Three stars up to') + ` ${fmt(lv.budget[2])}.`),
    lv.lesson && h('p', null, h('b', null, L('Co się stało? |What happened? ')), L(lv.lesson)),
    h('div', { class: 'row' }, cls && h('p', null, L('Wynik jest na wspólnym ekranie. Możesz spróbować innego pomysłu.|Your result is on the shared screen. You can try another idea.')), next && !cls && h('button', { class: 'btn main', onclick: () => KS.playLevel(next) }, L('Dalej: |Next: ') + L(next.title)), h('button', { class: 'btn', onclick: restart }, L('Jeszcze raz|Play again')), !cls && h('button', { class: 'btn ghost', onclick: () => KS.show('levels') }, L('Lista zadań|All challenges')))].filter(Boolean));
  box.querySelector('h2').focus({ preventScroll: true }); ledgeState(); sideTick();
};
const lose = () => {
  A.over = 'lost'; A.run = false; cur.down = false; snd.fail(); const box = $('result'); box.hidden = false; box.className = 'result'; const g = A.level.fail[0];
  box.replaceChildren(h('h2', { tabindex: -1 }, L('Tym razem się nie udało|Not this time')), h('p', null, L(A.sim.subs[A.sim.idx[g.s]].name) + L(': zostało za mało. Spróbuj innego pomysłu, nic nie tracisz.|: too little is left. Try another idea, there is nothing to lose.')),
    h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: restart }, L('Spróbuj ponownie|Try again')), A.undo.length ? h('button', { class: 'btn', onclick: () => { undo(); A.run = true; ledgeState(); } }, L('Cofnij ostatni ruch|Undo last move')) : null));
  box.querySelector('h2').focus({ preventScroll: true }); ledgeState();
};

/* ---- odkrycia ---- */
let toastT = 0;
const toast = KS.toast = (txt, act) => { const b = $('toast'); b.replaceChildren(act ? h('button', { onclick: act }, txt) : h('span', null, txt)); b.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => b.classList.remove('on'), 3200); };
KS.ruleTitle = o => o.rule ? L(o.rule.title) || `${L(KS.nameOf(o.rule.a))} + ${L(KS.nameOf(o.rule.b))}` : L((KS.PHASES[o.id] || [KS.nameOf(o.from) + ' → ' + KS.nameOf(o.to)])[0]);
KS.nameOf = id => { const s = A.sim.subs[A.sim.idx[id]]; return s ? L(s.name) : id; };
const known = () => KS.REACTIONS.map(r => r.id).concat(Object.keys(KS.PHASES));
KS.knownIds = known;
const discover = (o, i) => {
  if (o.rule && o.rule.secret) return; if (!A.touched || store.seen[o.id] || !known().includes(o.id)) return; store.seen[o.id] = 1; persist(); snd.discover(); R.spark(i % KS.W, (i / KS.W) | 0, '#ffd75e', 14);
  toast(L('Nowe w zeszycie: |New in your notebook: ') + KS.ruleTitle(o), () => KS.show('book')); navState(); mates();
};

/* ---- panele ---- */
const nav = () => {
  const tabs = [['lab', 'Piaskownica|Sandbox'], ['levels', 'Zadania|Challenges'], ['book', 'Zeszyt|Notebook'], ['rules', 'Reguły|Rules'], ['klasa', 'Klasa|Class']];
  $('nav').replaceChildren(...tabs.map(([v, n]) => h('button', { 'data-v': v, onclick: () => { snd.click(); if (v === 'lab') KS.toSandbox(); else KS.show(v); } }, L(n), v === 'book' || v === 'levels' || v === 'klasa' ? h('small', { class: 'cnt' }) : null))); navState();
  $('topTools').replaceChildren(
    h('button', { class: 'tb', id: 'snd', title: L('Dźwięk (M)|Sound (M)'), 'aria-label': L('Dźwięk|Sound'), 'aria-pressed': store.sound, onclick: toggleSound }, icon(store.sound ? 'sound' : 'mute')),
    h('button', { class: 'tb', title: L('Zgaś lub zapal światło|Turn the light on or off'), 'aria-label': L('Motyw jasny lub ciemny|Light or dark theme'), onclick: () => { store.theme = document.documentElement.dataset.theme === 'night' ? 'day' : 'night'; persist(); theme(); snd.click(); } }, icon('light')),
    h('button', { class: 'tb txt', title: L('Switch to English|Przełącz na polski'), onclick: () => { store.lang = KS.lang === 'pl' ? 'en' : 'pl'; persist(); lang(); } }, KS.lang === 'pl' ? 'EN' : 'PL'),
    h('button', { class: 'tb', title: L('Pomoc (H)|Help (H)'), 'aria-label': L('Pomoc|Help'), onclick: () => KS.help() }, icon('help')));
};
const navState = () => {
  document.querySelectorAll('#nav button').forEach(b => { const v = b.dataset.v, on = v === (A.view === 'lab' && A.level ? 'levels' : A.view); b.setAttribute('aria-current', on ? 'page' : 'false'); const c = b.querySelector('.cnt'); if (c) c.textContent = v === 'klasa' ? (KS.room.host ? KS.room.host.displayCode : '') : v === 'book' ? `${known().filter(k => store.seen[k]).length}/${known().length}` : `${Object.entries(store.stars).filter(([k]) => KS.LEVELS.some(l => l.id === k)).reduce((a, [, n]) => a + n, 0)}★`; });
};
const toggleSound = () => { store.sound = snd.on = !store.sound; persist(); nav(); snd.click(); };
const theme = () => { document.documentElement.dataset.theme = store.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'); KS.logo($('logo')); };
const lang = KS.setLang = () => { KS.lang = store.lang; document.documentElement.lang = KS.lang; document.title = L('CappySandLab – piaskownica pikseli z chemią i fizyką|CappySandLab – a pixel sandbox with chemistry and physics'); $('view').setAttribute('aria-label', L('Tablica do malowania substancjami|Board for painting with substances')); $('footNote').textContent = L('Model uproszczony, nie instrukcja doświadczeń.|A simplified model, not instructions for experiments.'); nav(); drawAll(); if (A.view !== 'lab') KS.show(A.view); KS.room.lang(); };

/* półka ze słoikami */
const jar = s => h('button', { class: 'jar ' + s.state, 'data-s': s.id, 'aria-pressed': A.sub === s.id && A.tool === 'brush', title: L(s.name) + (s.info ? '. ' + L(s.info) : ''), onclick: () => { A.sub = s.id; A.tool = 'brush'; snd.jar(); shelfState(); ledgeState(); mates(); } },
  h('span', { class: 'glass' }, h('span', { class: 'fill', style: `background-image:url(${KS.texture(s)})` })), h('span', { class: 'lab-t' }, L(s.name)));
const pickJar = id => { A.sub = id; A.tool = 'brush'; const s = A.sim.subs[A.sim.idx[id]]; if (s) A.cat = KS.GROUPS[s.group] ? s.group : 'own'; snd.jar(); shelf(); ledgeState(); };
const ICONS = { liquid: 'water', powder: 'sand', solid: 'rock', gas: 'steam', heat: 'fire', power: 'lamp', boom: 'gunpowder', life: 'snail' };
const shelf = () => {
  const el = $('shelf'), subs = A.sim.subs; el.classList.toggle('few', !!A.level);
  if (A.level) { el.replaceChildren(h('div', { class: 'grp' }, h('h3', null, L('Twoje słoiki|Your jars')), h('div', { class: 'jars' }, A.level.jars.map(id => subs[A.sim.idx[id]]).filter(Boolean).map(jar)))); return; }
  const own = subs.filter(s => s.id !== 'air' && !KS.GROUPS[s.group]), cats = Object.entries(KS.GROUPS).concat(own.length ? [['own', 'Własne|Your own']] : []), cat = cats.some(c => c[0] === A.cat) ? A.cat : 'liquid', list = cat === 'own' ? own : subs.filter(s => s.group === cat);
  el.replaceChildren(h('div', { class: 'cats' }, cats.map(([g, n]) => { const s = g === 'own' ? own[0] : subs[A.sim.idx[ICONS[g]]] || subs[1]; return h('button', { 'aria-pressed': g === cat, onclick: () => { A.cat = g; snd.click(); shelf(); const b = document.querySelector('.cats [aria-pressed=true]'); if (b) b.focus({ preventScroll: true }); } }, h('span', { class: 'sw', style: `background-image:url(${KS.texture(s)})` }), L(n)); })),
    h('div', { class: 'grp' }, h('div', { class: 'jars' }, list.map(jar))), h('div', { id: 'mates', class: 'grp mates' })); mates();
};
/* z czym reaguje wybrana substancja: odkryte widać, nieodkryte zachęcają do prób */
const mates = () => {
  const el = $('mates'), s = A.sim.subs[A.sim.idx[A.sub]]; if (!el || !s) return;
  const m = new Map(); for (const r of A.sim.rules) if (!r.off && !r.secret && (r.a === s.id || r.b === s.id)) { const o = r.a === s.id ? r.b : r.a; m.set(o, m.get(o) || !!store.seen[r.id] || !known().includes(r.id)); }
  const got = [...m.values()].filter(Boolean).length;
  el.replaceChildren(h('h3', null, L(s.name)), h('p', { class: 'small' }, L(s.info || '')), m.size ? h('p', { class: 'small' }, L('Odkryte reakcje|Reactions discovered') + `: ${got} / ${m.size}`) : '', h('div', { class: 'pairs' }, [...m].sort((a, b) => b[1] - a[1]).map(([id, ok]) => { const o = A.sim.subs[A.sim.idx[id]]; return !o ? '' : ok ? h('button', { title: L(o.name), 'aria-label': L(o.name), onclick: () => pickJar(id) }, h('span', { class: 'sw', style: `background-image:url(${KS.texture(o)})` })) : h('span', { class: 'sw q', title: L('Jeszcze nieodkryte|Not discovered yet') }, '?'); })));
};
const shelfState = () => document.querySelectorAll('.jar').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === A.sub && A.tool === 'brush'));

/* rynna pod tablicą: sterowanie */
const tbtn = (id, ic, label, key, fn, o) => h('button', Object.assign({ id, class: 'lb', title: L(label) + (key ? ` (${key})` : ''), 'aria-label': L(label), onclick: fn }, o), icon(ic));
const setTool = t => { A.tool = t; snd.click(); shelfState(); ledgeState(); };
/* co jest na planszy: udział substancji i to, gdzie leży ich większość */
const opisPlanszy = () => { const s = A.sim, c = s.counts(), all = KS.W * KS.H, l = s.subs.map((x, i) => [i, c[i] || 0]).filter(([i, n]) => n > 0 && s.subs[i].id !== 'air' && s.subs[i].id !== 'empty' && i !== 0).sort((a, b) => b[1] - a[1]); if (!l.length) return L('Plansza jest pusta.|The board is empty.'); const gdzie = i => { const q = [s.counts([0, 0, KS.W, Math.floor(KS.H / 3)])[i] || 0, s.counts([0, Math.floor(KS.H / 3), KS.W, Math.floor(KS.H / 3)])[i] || 0], d = (c[i] || 0) - q[0] - q[1], m = Math.max(q[0], q[1], d); return m < (c[i] || 1) * .6 ? '' : L(m === d ? ', głównie na dole|, mostly at the bottom' : m === q[0] ? ', głównie na górze|, mostly at the top' : ', głównie pośrodku|, mostly in the middle'); }; return l.slice(0, 6).map(([i, n]) => { const p = n / all * 100; return `${L(s.subs[i].name)} ${p < 1 ? L('poniżej 1%|below 1%') : Math.round(p) + '%'}${gdzie(i)}`; }).join('; ') + (l.length > 6 ? L(`; i jeszcze ${l.length - 6}|; and ${l.length - 6} more`) : '') + '.'; };
let planszaByla = ''; const planszaOdsw = mow => { const e = $('planszaT'); if (!e || !A.sim) return; const t = opisPlanszy(); if (e.textContent !== t) e.textContent = t; if (mow && t !== planszaByla) { planszaByla = t; const m = $('planszaM'); if (m) m.textContent = L('Na planszy: |On the board: ') + t; } };
setInterval(() => { if (A.view === 'lab' && !document.hidden) planszaOdsw(false); }, 2000);
const togglePlay = () => { if (A.over) return; if (!A.started) { A.started = A.run = true; } else A.run = !A.run; A.message = ''; snd.click(); ledgeState(); if (!A.run) setTimeout(() => planszaOdsw(true), 80); };
const oneStep = () => { if (A.over === 'lost') return; A.started = true; A.run = false; tick(); ledgeState(); };
const ledge = () => {
  const box = !A.level;
  $('ledge').replaceChildren(
    h('div', { class: 'lg' }, tbtn('play', 'play', 'Start lub pauza|Play or pause', L('spacja|Space'), togglePlay, { class: 'lb big' }), tbtn('step', 'step', 'Jeden krok|One step', '.', oneStep),
      h('label', { class: 'speed' }, h('span', { class: 'vh' }, L('Szybkość|Speed')), h('select', { id: 'speed', title: L('Szybkość|Speed'), onchange: e => { A.speed = +e.target.value; } }, [[0.25, '¼×'], [0.5, '½×'], [1, '1×'], [2, '2×'], [4, '4×']].map(([v, t]) => h('option', { value: v, selected: v === A.speed }, t)))),
      tbtn('undo', 'undo', 'Cofnij|Undo', 'Z', undo), tbtn('reset', 'reset', box ? 'Wyczyść tablicę|Clear the board' : 'Zacznij od nowa|Start again', 'R', restart)),
    h('div', { class: 'lg' }, h('label', { class: 'size' }, icon('brush'), h('span', { class: 'vh' }, L('Wielkość pędzla|Brush size')), h('input', { id: 'size', type: 'range', min: 0, max: 12, value: A.radius, oninput: e => setRadius(+e.target.value) }), h('output', { id: 'sizeV' }, String(A.radius * 2 + 1)))),
    h('div', { class: 'lg' }, box && tbtn('t-sponge', 'sponge', 'Gąbka: ściera piksele|Sponge: wipes pixels', 'E', () => setTool(A.tool === 'sponge' ? 'brush' : 'sponge')), tbtn('t-lens', 'lens', 'Lupa: ogląda piksel bez malowania|Lens: inspect without painting', 'L', () => setTool(A.tool === 'lens' ? 'brush' : 'lens')),
      tbtn('t-heat', 'thermo', 'Termowizja|Thermal view', 'T', () => { A.thermal = !A.thermal; snd.click(); ledgeState(); }),
      box && (() => { const b = h('button', { id: 't-capy', class: 'lb', title: L('Postaw kapibarę (K)|Place the capybara (K)'), 'aria-label': L('Postaw kapibarę|Place the capybara'), onclick: () => setTool(A.tool === 'capy' ? 'brush' : 'capy') }), c = h('canvas', { width: 30, height: 24 }); KS.drawCapy(c.getContext('2d'), 0, 1, 2, 1, 0, 'ok'); b.append(c); return b; })()));
  ledgeState();
};
const ledgeState = () => {
  const p = $('play'); if (!p) return; const on = A.run && A.started && A.over !== 'lost'; p.replaceChildren(icon(on ? 'pause' : 'play')); $('undo').disabled = !A.undo.length || A.over === 'won';
  ['sponge', 'lens', 'capy'].forEach(t => { const b = $('t-' + t); if (b) b.setAttribute('aria-pressed', A.tool === t); }); $('t-heat').setAttribute('aria-pressed', A.thermal); shelfState();
};

/* panel boczny */
const side = () => {
  const lv = A.level, el = $('side'), P = [];
  if (lv) {
    const i = KS.LEVELS.indexOf(lv);
    P.push(h('section', { class: 'card goal' }, h('button', { class: 'linkb', onclick: () => KS.show('levels') }, icon('back'), L('Wszystkie zadania|All challenges')),
      h('h2', null, i >= 0 ? `${i + 1}. ` : '', L(lv.title) || L('Zadanie od nauczyciela|Teacher’s challenge')), h('p', { class: 'lead' }, L(lv.goal)), h('ul', { id: 'goals', class: 'goals' }),
      lv.quiz ? quiz(lv) : lv.budget[0] < 99999 && h('div', { class: 'budget' }, h('div', { class: 'bar' }, h('i', { id: 'spent' }), [2, 1].map(k => h('b', { class: 'mk', style: `left:${Math.min(97, lv.budget[k] / (lv.budget[1] * 1.25) * 100)}%` }, k === 2 ? '★★★' : '★★'))), h('p', { id: 'spentT', class: 'small' })),
      lv.hints.length > 0 && h('div', { id: 'hints', class: 'hints' })));
    if (lv.world && lv.world.rules.some(r => r.secret)) P.push(KS.guessCard(lv.world));
  }
  P.push(h('section', { class: 'card lensc' }, h('h3', null, L('Pod lupą|Under the lens')), h('div', { id: 'lens' })));
  P.push(h('section', { class: 'card opisc' }, h('h3', null, L('Plansza słowami|The board in words')), h('p', { id: 'planszaT', class: 'small' }), h('p', { id: 'planszaM', class: 'vh', role: 'status' })));
  P.push(h('section', { class: 'card chartc' }, h('h3', null, L('Ile czego jest w czasie|How much of what over time')), h('canvas', { id: 'chart', width: 520, height: 240, role: 'img', 'aria-label': L('Wykres liczby pikseli substancji|Chart of pixels per substance') }), h('button', { class: 'linkb', onclick: csv }, icon('save'), L('Pobierz dane CSV|Download CSV data'))));
  if (!lv) P.push(h('section', { class: 'card files' }, [['scene', 'Scenki|Scenes', () => KS.scenes()], ['image', 'Rysunek z CappyPixela|CappyPixel drawing', () => KS.importImage()], ['open', 'Otwórz|Open', () => KS.openFile()], ['save', 'Zapisz|Save', () => KS.saveFile()], ['link', 'Link do świata|Link to this world', () => KS.shareLink()]].map(([ic, t, f]) => h('button', { class: 'fb', onclick: f }, icon(ic), L(t)))));
  el.replaceChildren(...P); hints(); A.goals = lv && lv.goals ? lv.goals.map(g => KS.goalState(g, A.sim, A.capy)) : []; sideTick();
};
const hints = () => { const b = $('hints'); if (!b) return; const H = A.level.hints; b.replaceChildren(...H.slice(0, A.hint).map(t => h('p', null, L(t))), ...(A.hint < H.length ? [h('button', { class: 'linkb', onclick: () => { A.hint++; hints(); snd.click(); } }, icon('bulb'), L(A.hint ? 'Jeszcze jedna podpowiedź|One more hint' : 'Pokaż podpowiedź|Show a hint'))] : [])); };
const quiz = lv => { let tries = 0; return h('div', { class: 'quiz' }, h('p', null, h('b', null, L(lv.quiz.q))), lv.quiz.a.map((a, i) => h('button', { class: 'btn', onclick: e => { if (A.over) return; if (!A.spent) { toast(L('Najpierw zrób doświadczenie: wrzuć coś na tablicę.|Run an experiment first: drop something on the board.')); return; } if (i === lv.quiz.ok) win(Math.max(1, 3 - tries)); else { tries++; e.currentTarget.disabled = true; snd.fail(); toast(L('To nie to. Zrób jeszcze jedno doświadczenie.|Not that one. Run another experiment.')); } } }, L(a)))); };
const goalLine = (g, q) => {
  if (!q) return ['', 0]; const nm = g.s ? KS.nameOf(g.s) : '';
  if (q.kind === 'taps') return [q.ok ? L('Kran zakręcony|The tap is dry') : L('Z kranu poleci jeszcze|Still to come from the tap') + ` ${fmt(q.val)}`, q.ok ? 1 : 0];
  if (q.kind === 'capy') return [L('Kapibara na trawie|Capybara on the grass'), q.val]; if (q.kind === 'bath') return [L('Kąpiel|Bath') + `: ${(Math.min(g.bath, q.val) / 60).toFixed(1)} / ${g.bath / 60} s` + (q.temp != null ? `, ${Math.round(q.temp)}°C` : ''), q.part];
  if (q.kind === 'lit') return [L('Świecące piksele żarówki|Glowing bulb pixels') + `: ${q.val} / ${g.lit}`, q.part];
  if (q.kind === 'order') return [g.order.map((id, i) => `${KS.nameOf(id)} ${Math.min(q.n[i], g.each)}/${g.each}`).join(', '), q.part];
  if (g.min != null && g.max != null) return [`${nm}: ${fmt(q.val)} (${fmt(g.min)}–${fmt(g.max)})`, q.part];
  if (g.max != null) return [`${nm}: ${fmt(q.val)}, ` + (g.max ? L('najwyżej|at most') + ' ' + fmt(g.max) : L('ma być 0|must reach 0')), q.ok ? 1 : 0]; return [`${nm}: ${fmt(q.val)} / ${fmt(g.min)}`, q.part];
};
const sideTick = () => {
  const lv = A.level; if (!A.sim) return;
  if (lv && $('goals')) {
    if (!A.over && lv.goals && !A.run) A.goals = lv.goals.map(g => KS.goalState(g, A.sim, A.capy));
    const ul = $('goals'), gs = lv.goals || []; if (ul.children.length !== gs.length) ul.replaceChildren(...gs.map(() => h('li', null, h('span'), h('i', null, h('u')))));
    gs.forEach((g, i) => { const [t, p] = goalLine(g, A.goals[i]), li = ul.children[i], ok = A.goals[i] && A.goals[i].ok; li.className = ok ? 'ok' : ''; li.firstChild.textContent = t; li.querySelector('u').style.width = Math.round(Math.min(1, p || 0) * 100) + '%'; });
    const b = $('spent'); if (b) { b.style.width = Math.min(100, A.spent / (lv.budget[1] * 1.25) * 100) + '%'; $('spentT').textContent = L('Zużyte piksele|Pixels used') + `: ${fmt(A.spent)} / ${fmt(lv.budget[0])}`; }
  }
  lens(); chart();
};
const lens = () => {
  const el = $('lens'); if (!el) return; const x = Math.round(cur.x), y = Math.round(cur.y);
  if (!cur.on || x < 0 || y < 0 || x >= KS.W || y >= KS.H) { if (!el.dataset.e) { el.dataset.e = 1; el.replaceChildren(h('p', { class: 'small' }, L('Najedź na piksel, a zobaczysz jego właściwości i ostatnią reakcję.|Hover over a pixel to see its properties and latest reaction.'))); } return; }
  delete el.dataset.e; const s = A.sim, i = y * KS.W + x, u = s.subs[s.type[i]], w = s.whyList[s.why[i]];
  let why = null; if (w) { const sec = w.rule && w.rule.secret; why = h('div', { class: 'why' }, h('b', null, sec ? L('Ukryta reguła|Hidden rule') : KS.ruleTitle(w)), h('p', null, sec ? L('Tu zaszła reakcja, której jeszcze nie znasz.|A reaction you do not know yet happened here.') : L(w.rule ? w.rule.note : (KS.PHASES[w.id] || ['', ''])[1]))); }
  el.replaceChildren(h('div', { class: 'lhead' }, h('span', { class: 'sw', style: `background-image:url(${KS.texture(u)})` }), h('div', null, h('b', null, L(u.name)), h('span', null, L(KS.STATES[u.state]) + (s.burn[i] ? L(', płonie|, burning') : '') + (s.spark[i] ? L(', płynie prąd|, carrying current') : '')))),
    h('dl', null, h('dt', null, L('Temperatura|Temperature')), h('dd', null, `${Math.round(s.temp[i])}°C`), h('dt', null, L('Gęstość|Density')), h('dd', null, u.density < 0.01 ? L('bardzo mała (gaz)|very low (gas)') : `${String(u.density).replace('.', KS.lang === 'en' ? '.' : ',')} g/cm³`)), why || (u.info ? h('p', { class: 'small' }, L(u.info)) : ''));
};
const chart = () => {
  const c = $('chart'); if (!c || !c.offsetParent) return; const x = c.getContext('2d'), W = c.width, H = c.height, hs = A.hist, n = A.sim.subs.length; x.clearRect(0, 0, W, H); x.fillStyle = '#17332e'; x.fillRect(0, 0, W, H);
  const fnt = `600 20px "Segoe UI",system-ui,sans-serif`; x.font = fnt; x.textBaseline = 'middle';
  if (hs.length < 2) { x.fillStyle = '#b9d0c8'; x.textAlign = 'center'; x.fillText(L('Wykres ruszy razem z czasem|The chart starts when time does'), W / 2, H / 2); return; }
  const score = []; for (let i = 1; i < n; i++) { let lo = 1e9, hi = 0; for (const p of hs) { const v = p.c[i] || 0; if (v < lo) lo = v; if (v > hi) hi = v; } if (hi) score.push([i, (hi - lo) * 3 + hi * 0.2, hi]); }
  const top = score.sort((a, b) => b[1] - a[1]).slice(0, 5), max = Math.max(10, ...top.map(t => t[2])) * 1.08, R0 = W - 124, T0 = hs[0].t, T1 = hs[hs.length - 1].t, X = t => 14 + (t - T0) / (T1 - T0 || 1) * (R0 - 20), Y = v => H - 30 - v / max * (H - 52);
  x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 1; x.beginPath(); for (const f of [0, 0.5, 1]) { const y = Y(max / 1.08 * f); x.moveTo(14, y); x.lineTo(R0, y); } x.stroke(); x.fillStyle = '#b9d0c8'; x.textAlign = 'left'; x.font = '500 17px "Segoe UI",system-ui,sans-serif'; x.fillText(fmt(max / 1.08), 16, Y(max / 1.08) - 11); x.fillText(`${Math.round(T0 / 60)} s`, 14, H - 12); x.textAlign = 'right'; x.fillText(`${Math.round(T1 / 60)} s`, R0, H - 12);
  const labs = top.map(([i]) => { const s = A.sim.subs[i]; x.strokeStyle = s.color; x.lineWidth = 3.5; x.lineJoin = 'round'; x.beginPath(); hs.forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](X(p.t), Y(p.c[i] || 0))); x.stroke(); return { s, y: Y(hs[hs.length - 1].c[i] || 0) }; }).sort((a, b) => a.y - b.y);
  labs.forEach((l, i) => { if (i && l.y < labs[i - 1].y + 23) l.y = labs[i - 1].y + 23; }); const over = labs.length ? labs[labs.length - 1].y - (H - 14) : 0; if (over > 0) labs.forEach(l => { l.y -= over; });
  x.textAlign = 'left'; x.font = fnt; labs.forEach(l => { x.fillStyle = l.s.color; x.fillRect(R0 + 8, l.y - 6, 12, 12); x.fillStyle = '#eef7f3'; x.fillText(L(l.s.name).slice(0, 10), R0 + 25, l.y); });
};
const csv = () => { const s = A.sim.subs, q = v => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`; IO.download(new Blob(['\ufeff' + ['t [s]', ...s.map(u => L(u.name))].map(q).join(';') + '\n' + A.hist.map(p => [(p.t / 60).toFixed(2).replace('.', KS.lang === 'en' ? '.' : ','), ...s.map((_, i) => p.c[i] || 0)].join(';')).join('\n')], { type: 'text/csv' }), 'kapisandlab-dane.csv'); };

const drawAll = KS.drawAll = () => { if (!A.sim) return; shelf(); ledge(); side(); navState(); };
KS.show = v => {
  KS.room.leavePage(); A.view = v; const lab = v === 'lab'; $('lab').hidden = !lab; $('page').hidden = lab; document.body.classList.toggle('in-level', lab && !!A.level); cur.down = false;
  if (lab) drawAll(); else { KS.pages[v]($('page')); navState(); } window.scrollTo(0, 0);
};

/* ---- start ---- */
const keys = e => {
  if (e.ctrlKey && e.key.toLowerCase() === 'z' && A.view === 'lab') { if (/INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; e.preventDefault(); return undo(); }
  if (e.ctrlKey || e.metaKey || e.altKey || $('dlg').open || /SELECT|TEXTAREA/.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return; const k = e.key.toLowerCase();
  if (k === 'm') return toggleSound(); if (k === 'h' || k === '?') return KS.help(); if (A.view !== 'lab') return;
  if (k === ' ') { if (e.target.tagName === 'BUTTON' && !e.target.closest('.jar,.ledge')) return; e.preventDefault(); if (e.target.blur) e.target.blur(); togglePlay(); }
  else if (k === '.') oneStep(); else if (k === 'z') undo(); else if (k === 'r') restart(); else if (k === 'l') setTool(A.tool === 'lens' ? 'brush' : 'lens'); else if (k === 't') { A.thermal = !A.thermal; ledgeState(); }
  else if (k === 'e' && !A.level) setTool(A.tool === 'sponge' ? 'brush' : 'sponge'); else if (k === 'k' && !A.level) setTool(A.tool === 'capy' ? 'brush' : 'capy'); else if (k === '[') setRadius(A.radius - 1); else if (k === ']') setRadius(A.radius + 1);
  else if (/^[1-9]$/.test(k)) { const j = document.querySelectorAll('.jar')[k - 1]; if (j) j.click(); }
  else if (k.startsWith('arrow') && e.target === $('view')) { e.preventDefault(); cur.on = true; const q = e.shiftKey ? 8 : 2; cur.x = Math.max(0, Math.min(KS.W - 1, cur.x + (k === 'arrowleft' ? -q : k === 'arrowright' ? q : 0))); cur.y = Math.max(0, Math.min(KS.H - 1, cur.y + (k === 'arrowup' ? -q : k === 'arrowdown' ? q : 0))); cur.px = cur.x; cur.py = cur.y; }
  else if (k === 'enter' && e.target === $('view') && !A.over) { if (A.tool !== 'lens') { if (!e.repeat) snapshot(); begin(); dab(cur.x, cur.y); } }
};
KS.start = async () => {
  snd.on = store.sound; const m = matchMedia('(prefers-reduced-motion: reduce)'); calm = m.matches; m.addEventListener('change', e => { calm = e.matches; });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme); theme(); R = new KS.Renderer($('view')); bindBoard(); window.addEventListener('keydown', keys);
  const fromHash = async () => { if (!location.hash.startsWith('#w=')) return false; try { KS.loadWorld(await IO.fromLink(location.hash)); return true; } catch (e) { toast(L('Ten link jest uszkodzony, więc otwieram zwykłą piaskownicę.|This link is damaged, so here is the regular sandbox.')); return false; } };
  KS.lang = store.lang; KS.loadScene(KS.SCENES[0]); lang();
  if (!await fromHash()) { try { const s = localStorage.getItem('kapisandlab-world'); if (s && store.hello) KS.loadWorld(IO.clean(JSON.parse(s))); } catch (e) { /* stary albo uszkodzony zapis: zostaje Dolina */ } }
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('pagehide', () => { const b = A.level ? A.box : A; if (b && b.sim) try { localStorage.setItem('kapisandlab-world', JSON.stringify(IO.pack(b.sim, b.capy))); } catch (e) { /* brak miejsca */ } });
  requestAnimationFrame(t => { lastT = t; frame(t); }); KS.room.boot();
};
})();
