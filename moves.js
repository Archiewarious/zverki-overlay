/* ===== Приёмы: наборы по стадиям, у каждого приёма своя анимация =====
   n имя, t тип, bp сила, fx анимация, st с какой стадии, to до какой стадии;
   cat: 'p' физический, 's' особый, 'st' без урона, 'met' Метроном; acc точность (null — не промахивается); pri приоритет; c контакт;
   ef шансы эффектов { par, brn, psn, frz, flinch, conf }; low / rise — стадии цели / себя { стат: n, p: шанс };
   drain, recoil — доля нанесённого урона; hits — 2–5 ударов; two — ход зарядки; recharge — ход отдыха; lock — буйство 2–3 хода;
   first — только первым действием; fixed — урон по уровню; vp — переменная сила (eball, heavy, foul, hex, brine, wake, dream);
   статусные: self (buff/heal/rest/wish/screen/weather/talk) или tg (inf: par/brn/psn/tox/slp/conf/seed/dis, drop: стадии цели). */
const M = (n, t, bp, fx, st = 1, o) => Object.assign({ n, t, bp, fx, st, cat: 's', acc: 100 }, o || {});
const PH = (n, t, bp, fx, st = 1, o) => M(n, t, bp, fx, st, Object.assign({ cat: 'p', c: 1 }, o || {}));
const SS = (n, t, self, st = 1, o) => M(n, t, 0, 'self', st, Object.assign({ cat: 'st', self, acc: null }, o || {}));
const TS = (n, t, st = 1, o) => M(n, t, 0, 'tstatus', st, Object.assign({ cat: 'st', tg: 1 }, o || {}));
const MET = (st = 1, o) => M('Метроном', 'normal', 0, 'metronome', st, Object.assign({ cat: 'met', acc: null }, o || {}));
const ALL1 = { atk: 1, def: 1, spa: 1, spd: 1, spe: 1, p: .1 };     // Древняя сила: 10% все статы +1
const MOVES = {};                                       // MOVES[линия] = [M(...), PH(...), ...]; без записи зверёк бьёт атакой своего типа
// полная таблица типов как в играх (6-е поколение и новее): атакующий тип → защищающийся
Object.assign(CHART, {
  normal: { rock: .5, ghost: 0, steel: .5 },
  fire: { fire: .5, water: .5, grass: 2, ice: 2, bug: 2, rock: .5, dragon: .5, steel: 2 },
  water: { fire: 2, water: .5, grass: .5, ground: 2, rock: 2, dragon: .5 },
  electric: { water: 2, electric: .5, grass: .5, ground: 0, flying: 2, dragon: .5 },
  grass: { fire: .5, water: 2, grass: .5, poison: .5, ground: 2, flying: .5, bug: .5, rock: 2, dragon: .5, steel: .5 },
  ice: { fire: .5, water: .5, grass: 2, ice: .5, ground: 2, flying: 2, dragon: 2, steel: .5 },
  fighting: { normal: 2, ice: 2, poison: .5, flying: .5, psychic: .5, bug: .5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: .5 },
  poison: { grass: 2, poison: .5, ground: .5, rock: .5, ghost: .5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: .5, poison: 2, flying: 0, bug: .5, rock: 2, steel: 2 },
  flying: { electric: .5, grass: 2, fighting: 2, bug: 2, rock: .5, steel: .5 },
  psychic: { fighting: 2, poison: 2, psychic: .5, dark: 0, steel: .5 },
  bug: { fire: .5, grass: 2, fighting: .5, poison: .5, flying: .5, psychic: 2, ghost: .5, dark: 2, steel: .5, fairy: .5 },
  rock: { fire: 2, ice: 2, fighting: .5, ground: .5, flying: 2, bug: 2, steel: .5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: .5 },
  dragon: { dragon: 2, steel: .5, fairy: 0 },
  dark: { fighting: .5, psychic: 2, ghost: 2, dark: .5, fairy: .5 },
  steel: { fire: .5, water: .5, electric: .5, ice: 2, rock: 2, steel: .5, fairy: 2 },
  fairy: { fire: .5, fighting: 2, poison: .5, dragon: 2, dark: 2, steel: .5 } });
const TCOL = { electric: '#ffd83a', fire: '#ff7a2a', grass: '#5ad84a', water: '#4aa8ff', ghost: '#9a6aff', poison: '#c05ae8', dark: '#9a7a8a', normal: '#e8e0d0',
  psychic: '#ff5ab0', fairy: '#ff9ad8', flying: '#9ac8ff', steel: '#b8c8d8', rock: '#d0b070', fighting: '#ff6a3a', dragon: '#8a6aff', ice: '#8ae6ff', ground: '#d8a85a', bug: '#a8c83a' };
Object.assign(COL, { rush: '#ffffff', bite: '#ffffff', playrough: '#ff8ad8', thunder: '#ffe14a', flame: '#ff7a20', fireblast: '#ff5a10', solar: '#e0ff6a', vine: '#5fcf3a',
  hydro: '#3a9aff', bubble: '#8ad8ff', nightshade: '#a03aff', sludge: '#b04ae0', darkpulse: '#8a4ac0', swift: '#fff3a0', coin: '#ffd23a', gem: '#ff5a8a', hyper: '#ffb020',
  sing: '#ff9ad8', voice: '#ff9ad8', gleam: '#ffd0f8', aura: '#4aa8ff', airslash: '#c8ecff', flash: '#e8f0ff', icebeam: '#8ae6ff', rock: '#c8a860', sneak: '#6a3aa0', eball: '#ffe14a', petal: '#ff92c4',
  drain: '#7aff8a', tstatus: '#d8b0ff' });
Object.assign(STATUS, { thunder: ['shock', 1100], flame: ['burn', 1500], fireblast: ['burn', 1800], solar: ['leafy', 900], vine: ['leafy', 600], hydro: ['wet', 1600], bubble: ['wet', 1100],
  nightshade: ['shade', 1200], sludge: ['poison', 1800], darkpulse: ['shade', 1300], hyper: ['squash', 650], icebeam: ['chill', 1100], sneak: ['shade', 900], eball: ['shock', 800],
  petal: ['leafy', 900], aura: ['dizzy', 900], gleam: ['dizzy', 800], drain: ['leafy', 700] });
for (const k of ['rush', 'bite', 'playrough']) MELEE.add(k);
SH.gem = new Path2D('M0 -10 L7 -3 L4 9 L-4 9 L-7 -3Z');
SH.zz = new Path2D('M-7 -8 H7 V-5 L-2 5 H7 V8 H-7 V5 L2 -5 H-7Z');
SH.note = (() => { const p = new Path2D(); p.ellipse(-3, 6, 4.2, 3, -.45, 0, 6.283); p.rect(.2, -9, 2, 15); p.moveTo(2.2, -9); p.quadraticCurveTo(9, -6, 7, 1); p.quadraticCurveTo(7, -4, 2.2, -4.5); p.closePath(); return p; })();

const movesOf = z => (MOVES[z.line] || []).filter(m => m.st <= z.stage && (!m.to || z.stage <= m.to));
function popMove(z, mv) {                               // название приёма над зверьком
  if (!mv || !mv.n) return;
  const c = center(z), d = document.createElement('div'); d.className = mv.sup ? 'mvn sup' : 'mvn'; d.textContent = mv.sup ? '★ ' + mv.n + ' ★' : mv.n; d.style.setProperty('--mc', TCOL[mv.t] || '#ffffff');
  d.style.left = c.x + 'px'; d.style.top = (z.y - (z.btier != null ? 0 : (z.tier || 0) * 26) - 66 - lblOff(z, 'mv')) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), mv.sup ? 2300 : 1500);
}

/* ===== дальние приёмы ===== */
const BEAM = {
  water: { cols: ['#45a8ff', '#45a8ff', '#45a8ff', '#ffffff'], sp: .07, sz: [5, 9], k: 1.6, n: [4, 2], dur: 560 },
  dragon: { cols: ['#a060ff', '#6a80ff', '#ff60d0', '#c8a0ff'], sp: .16, sz: [7, 13], k: 3, n: [5, 3], grow: 1.1, up: -40, dur: 560 },
  hydro: { cols: ['#2a8aff', '#5ab8ff', '#9ad8ff', '#ffffff'], sp: .1, sz: [11, 17], k: 3, n: [9, 3], dur: 820, ray: '#5ab8ff', w: 13 },
  flame: { cols: ['#ff5a10', '#ff8a20', '#ffc040', '#fff0a0'], sp: .15, sz: [9, 15], k: 3, n: [6, 3], grow: 1.2, up: -60, dur: 720 },
  nightshade: { cols: ['#5a1a8a', '#a03aff', '#ff3a6a'], sp: .03, sz: [6, 10], k: 2, n: [4, 2], ray: '#b03aff', w: 8, dur: 620 },
  solar: { cols: ['#fff6a0', '#e0ff6a', '#ffffff'], sp: .03, sz: [14, 22], k: 3, n: [8, 3], ray: '#e8ff70', w: 22, dur: 760 },
  hyper: { cols: ['#ffb020', '#ff8010', '#fff0b0'], sp: .03, sz: [18, 28], k: 3, n: [10, 3], ray: '#ffb030', w: 28, dur: 920 },
  flash: { cols: ['#e8f0ff', '#b8c8e0', '#ffffff'], sp: .02, sz: [9, 14], k: 2, n: [6, 2], ray: '#dfe8ff', w: 13, dur: 620 },
  icebeam: { cols: ['#8ae6ff', '#d8f8ff', '#ffffff'], sp: .03, sz: [6, 10], k: 2, n: [5, 2], ray: '#8af0ff', w: 10, dur: 660 },
  drain: { cols: ['#7aff8a', '#c8ffb0', '#ffffff'], sp: .05, sz: [6, 10], k: 2, n: [4, 2], ray: '#6aff7a', w: 9, dur: 620 } };
function beamSpray(type, c, ux, t) {                   // брызги у цели, пока бьёт луч
  if (type === 'water' || type === 'hydro') for (let i = 0; i < (type === 'hydro' ? 5 : 3); i++) Pt({ x: c.x - ux * t.S * .2, y: c.y, vx: -ux * rnd(50, 200) + rnd(-160, 160), vy: -rnd(150, 380), g: 1300, sh: 'dot', col: pick(['#bfe8ff', '#ffffff', '#6ac0ff']), size: rnd(2.5, 5), life: 600, add: 0 });
  else if (type === 'dragon' || type === 'flame') for (let i = 0; i < 2; i++) Pt({ x: c.x + rnd(-15, 15), y: c.y + rnd(-15, 15), vy: -rnd(60, 160), vx: rnd(-60, 60), size: rnd(10, 18), col: pick(type === 'flame' ? ['#ff7a20', '#ffc040'] : ['#b070ff', '#ff70e0']), life: 400, grow: -.4 });
  else if (Math.random() < .7) Pt({ x: c.x + rnd(-12, 12), y: c.y + rnd(-12, 12), vx: rnd(-260, 260), vy: rnd(-260, 120), sh: type === 'icebeam' ? 'star' : 'spark', col: pick(BEAM[type].cols), size: rnd(2, 4), life: 320 });
}
function launch2(a, t, type, pw) {
  const m = mouth(a), tc = center(t), dir = tc.x >= m.x ? 1 : -1, base = Math.atan2(tc.y - m.y, tc.x - m.x), mv = CUR_MV || {};
  switch (type) {
    case 'thunder': thunderFx(a, t, pw); return 650;
    case 'flame': case 'hydro': case 'nightshade': case 'solar': case 'hyper': case 'flash': case 'icebeam': case 'drain': beamFx(a, t, type, pw); return BEAM[type].dur + 150;
    case 'tstatus': streamFx(a, t); return 520;
    case 'fireblast': shot({ type, pw, t, x: m.x, y: m.y, speed: 720, turn: 3, vx: dir * 500, vy: -140, size: 30 + pw * 4 }); return 300;
    case 'eball': shot({ type, pw, t, x: m.x, y: m.y, speed: 780, turn: 4, vx: dir * 500, vy: -260, size: 18 + pw * 3 }); return 250;
    case 'sludge': shot({ type, pw, t, x: m.x, y: m.y, speed: 660, turn: 2.2, vx: dir * 360, vy: -620, size: 20 + pw * 3 }); return 300;
    case 'aura': shot({ type, pw, t, x: m.x, y: m.y, speed: 840, turn: 5, vx: dir * 600, vy: -200, size: 24 + pw * 4 }); return 250;
    case 'bubble': { const n = mv.many ? 9 : 3 + pw; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const a2 = base + rnd(-.6, .6);
      shot({ type, pw, t, x: m.x, y: m.y, delay: i * 70, hold: a, speed: rnd(420, 560), turn: 2.2, vx: Math.cos(a2) * 400, vy: Math.sin(a2) * 400 - 80, size: rnd(9, 15) + pw * 2, wob: rnd(0, 6) }); } return 70 * n + 150; }
    case 'swift': { const n = 5; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const a2 = base + (i - 2) * .45;
      shot({ type, pw, t, x: m.x, y: m.y, delay: i * 70, hold: a, speed: 980, turn: 4.5, vx: Math.cos(a2) * 800, vy: Math.sin(a2) * 800, size: 14 + pw * 2 }); } return 450; }
    case 'coin': { const n = 4 + pw; SH_FR = 1 / n; for (let i = 0; i < n; i++) shot({ type, pw, t, x: m.x, y: m.y, delay: i * 80, hold: a, speed: 840, turn: 3, vx: dir * rnd(200, 500), vy: -rnd(400, 700), size: 11 + pw }); return 80 * n + 150; }
    case 'gem': { const n = 5; SH_FR = 1 / n; for (let i = 0; i < n; i++) shot({ type, pw, t, x: m.x, y: m.y, delay: 260 + i * 70, orbit: { a: i / n * 6.283, src: a }, speed: 1150, turn: 6, vx: dir * 600, vy: -100, size: 13 + pw * 2 }); return 650; }
    case 'airslash': { const n = 3; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const a2 = base + (i - 1) * .35;
      shot({ type, pw, t, x: m.x, y: m.y, delay: i * 110, hold: a, speed: 1250, turn: 3, vx: Math.cos(a2) * 1100, vy: Math.sin(a2) * 1100, size: 22 + pw * 4 }); } return 400; }
    case 'rock': { const n = 4; SH_FR = 1 / n; for (let i = 0; i < n; i++) shot({ type, pw, t, x: m.x, y: m.y, delay: 520 + i * 90, orbit: { a: i / n * 6.283, src: a, rise: 1 }, speed: 1000, turn: 5, vx: dir * 500, vy: -300, size: 16 + pw * 3, spin: rnd(-6, 6) }); return 900; }
    case 'petal': { const n = 14; SH_FR = 1 / n; for (let i = 0; i < n; i++) shot({ type, pw, t, x: m.x, y: m.y, delay: 220 + i * 45, orbit: { a: i / n * 6.283, src: a }, speed: rnd(800, 1000), turn: 3, vx: rnd(-400, 400), vy: -rnd(200, 500), size: rnd(10, 14), spin: rnd(-12, 12) }); return 1000; }
    case 'sing': { const n = 3; SH_FR = 1 / n; for (let i = 0; i < n; i++) shot({ type, pw, t, x: m.x, y: m.y - 10, delay: i * 220, hold: a, speed: 320, turn: 2.5, vx: dir * 260, vy: -160, size: 16 + pw * 2, wob: i * 2 }); return 220 * n + 200; }
    case 'voice': case 'darkpulse': waveFx(a, t, type, pw); return 700;
    case 'gleam': gleamFx(a, t, pw); return 650;
    case 'vine': vineFx(a, t, pw); return 650;
    case 'sneak': sneakFx(a, t, pw); return 300;
  }
  return 200;
}
function orbitPos(s, dt) {                               // снаряд до выстрела кружит вокруг хозяина (камни Древней силы поднимаются с земли)
  const o = s.orbit, c = center(o.src), k = clamp(s.age / s.delay, 0, 1), ang = o.a + s.age / 260, R = o.src.S * .75;
  s.x = c.x + Math.cos(ang) * R; s.y = o.rise ? o.src.y + o.src.S - k * o.src.S * 1.1 + Math.sin(ang) * R * .25 : c.y + Math.sin(ang) * R * .45;
  s.rot += (s.spin || 3) * dt;
  if (Math.random() < .3) Pt({ x: s.x, y: s.y, size: s.size * .5, col: COL[s.type], life: 200, a: .6 });
}
function shotTrail2(s, x, y, sz, dt) {
  if (s.wob !== undefined) s.y += Math.sin(s.age / 90 + s.wob) * 1.6;
  switch (s.type) {
    case 'fireblast': for (let i = 0; i < 3; i++) Pt({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: rnd(-50, 50), vy: -rnd(40, 120), size: sz * rnd(.6, .9), col: pick(['#ff5a10', '#ff9a20', '#ffd040']), life: 380, grow: -.5 }); break;
    case 'eball': if (Math.random() < .8) Pt({ x: x + rnd(-sz, sz) * .6, y: y + rnd(-sz, sz) * .6, vx: rnd(-200, 200), vy: rnd(-200, 200), sh: 'spark', col: pick(['#fff8b0', '#ffe14a']), size: 2.5, life: 160 }); break;
    case 'sludge': Pt({ x, y, size: sz * .8, col: '#9a3ad0', life: 260, a: .6 }); if (Math.random() < .5) Pt({ x, y, vx: rnd(-30, 30), vy: 40, g: 900, sh: 'dot', col: pick(['#b04ae0', '#7ae05a']), add: 0, size: rnd(2.5, 4), life: 600 }); break;
    case 'swift': Pt({ x, y, size: sz * .7, col: '#fff3a0', life: 260, a: .7 }); break;
    case 'coin': if (Math.random() < .4) Pt({ x, y, size: rnd(2, 4), col: '#fff6c0', sh: 'star', life: 300, vr: 6 }); break;
    case 'gem': Pt({ x, y, size: sz * .7, col: '#ff6a9a', life: 200, a: .6 }); break;
    case 'aura': for (let i = 0; i < 2; i++) { const a = rnd(0, 6.283); Pt({ x: x + Math.cos(a) * sz, y: y + Math.sin(a) * sz, vx: -Math.sin(a) * 180, vy: Math.cos(a) * 180, size: rnd(4, 8), col: pick(['#4aa8ff', '#9ad8ff', '#ffffff']), life: 260 }); } break;
    case 'airslash': if (Math.random() < .6) Pt({ x, y, vx: rnd(-40, 40), vy: rnd(-40, 40), sh: 'spark', col: '#e8fbff', size: 2, life: 200 }); break;
    case 'rock': if (Math.random() < .4) Pt({ x, y, size: rnd(5, 9), col: '#c8b090', add: 0, a: .35, grow: 1.2, life: 400 }); break;
    case 'sing': if (Math.random() < .4) Pt({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), size: rnd(2, 4), col: '#ffd0f0', sh: 'star', life: 400, vr: 4 }); break;
    case 'bubble': break;
  }
}
function shotDraw2(s, sz, ang) {
  switch (s.type) {
    case 'fireblast': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ff4a00'), -sz * 1.8, -sz * 1.8, sz * 3.6, sz * 3.6); g2.drawImage(spr('#ffa020'), -sz, -sz, sz * 2, sz * 2); g2.drawImage(spr('#fff0a0'), -sz * .45, -sz * .45, sz * .9, sz * .9); break;
    case 'eball': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ffd020'), -sz * 1.5, -sz * 1.5, sz * 3, sz * 3); g2.drawImage(spr('#ffffff'), -sz * .5, -sz * .5, sz, sz);
      g2.globalCompositeOperation = 'source-over'; if (Math.random() < .7) { g2.translate(-s.x, -s.y); strokeBolt(boltPath({ x: s.x, y: s.y }, { x: s.x + rnd(-sz * 2, sz * 2), y: s.y + rnd(-sz * 2, sz * 2) }, 8, 3), '#ffe14a', 1.4); } break;
    case 'sludge': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#a040e0'), -sz * 1.4, -sz * 1.4, sz * 2.8, sz * 2.8); g2.globalCompositeOperation = 'source-over';
      g2.fillStyle = '#5a1a7a'; g2.beginPath(); g2.ellipse(0, 0, sz * .6, sz * .5, s.age / 200, 0, 6.283); g2.fill(); g2.fillStyle = '#9ae05a'; g2.beginPath(); g2.arc(sz * .2, -sz * .15, sz * .14, 0, 6.283); g2.arc(-sz * .25, sz * .1, sz * .1, 0, 6.283); g2.fill(); break;
    case 'bubble': g2.fillStyle = 'rgba(150,220,255,.25)'; g2.strokeStyle = 'rgba(200,240,255,.95)'; g2.lineWidth = 2; g2.beginPath(); g2.arc(0, 0, sz * .6, 0, 6.283); g2.fill(); g2.stroke();
      g2.fillStyle = '#ffffff'; g2.beginPath(); g2.arc(-sz * .22, -sz * .22, sz * .12, 0, 6.283); g2.fill(); break;
    case 'swift': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ffd040'), -sz * 1.3, -sz * 1.3, sz * 2.6, sz * 2.6); g2.globalCompositeOperation = 'source-over';
      g2.rotate(s.age / 90); g2.scale(sz / 10, sz / 10); g2.fillStyle = '#fff3a0'; g2.fill(SH.star5); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1.2; g2.stroke(SH.star5); break;
    case 'coin': { const k = Math.abs(Math.cos(s.age / 70)) * .9 + .1; g2.scale(k, 1); g2.fillStyle = '#ffd23a'; g2.strokeStyle = '#a07000'; g2.lineWidth = 2;
      g2.beginPath(); g2.arc(0, 0, sz * .6, 0, 6.283); g2.fill(); g2.stroke(); g2.beginPath(); g2.arc(0, 0, sz * .36, 0, 6.283); g2.stroke(); break; }
    case 'gem': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ff4a7a'), -sz * 1.3, -sz * 1.3, sz * 2.6, sz * 2.6); g2.globalCompositeOperation = 'source-over';
      g2.rotate(s.rot); g2.scale(sz / 10, sz / 10); g2.fillStyle = '#ff6a9a'; g2.fill(SH.gem); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1.4; g2.stroke(SH.gem); break;
    case 'aura': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#2a80ff'), -sz * 1.7, -sz * 1.7, sz * 3.4, sz * 3.4); g2.drawImage(spr('#9ad8ff'), -sz * .8, -sz * .8, sz * 1.6, sz * 1.6); g2.drawImage(spr('#ffffff'), -sz * .35, -sz * .35, sz * .7, sz * .7); break;
    case 'airslash': g2.rotate(ang); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round';
      for (const [lw, c, al] of [[sz * .5, '#9ad8ff', .3], [sz * .25, '#d8f4ff', .7], [sz * .1, '#ffffff', 1]]) { g2.globalAlpha = al; g2.strokeStyle = c; g2.lineWidth = lw; g2.beginPath(); g2.arc(-sz * .4, 0, sz, -1.1, 1.1); g2.stroke(); } break;
    case 'rock': g2.rotate(s.rot); g2.scale(sz / 9, sz / 9); g2.fillStyle = '#a89070'; g2.fill(SH.rock); g2.strokeStyle = '#4a3a2a'; g2.lineWidth = 1.4; g2.stroke(SH.rock);
      g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .35; g2.drawImage(spr('#ffd890'), -14, -14, 28, 28); break;
    case 'petal': g2.rotate(s.rot); g2.scale(sz / 10, sz / 10); g2.fillStyle = pick(['#ff92c4', '#ffb0d8']); g2.fill(SH.petal); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1; g2.stroke(SH.petal); break;
    case 'sing': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ff7ad0'), -sz, -sz, sz * 2, sz * 2); g2.globalCompositeOperation = 'source-over';
      g2.rotate(Math.sin(s.age / 150) * .3); g2.scale(sz / 12, sz / 12); g2.fillStyle = '#ff5ac0'; g2.fill(SH.note); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1.2; g2.stroke(SH.note); break;
  }
}
/* Гром: туча над целью, удары молнии с неба, вспышка на весь экран */
function thunderFx(a, t, pw) {
  const mv = CUR_MV;
  fxs.push({ age: 0, next: 260, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login)) return false;
    const c = center(t);
    if (this.age < 400 && Math.random() < .9) Pt({ x: c.x + rnd(-140, 140), y: rnd(10, 70), vx: rnd(-20, 20), col: pick(['#2a2a3a', '#3a3a4e', '#1e1e2a']), add: 0, a: .7, size: rnd(30, 50), grow: .6, life: 900 });
    if (this.age >= this.next && this.age < 560) { this.next += 110; this.main = boltPath({ x: c.x + rnd(-40, 40), y: 30 }, { x: c.x, y: c.y }, 70, 6); this.br = [];
      for (let i = 0; i < 3; i++) { const p = this.main[Math.floor(rnd(.1, .7) * this.main.length)]; this.br.push(boltPath(p, { x: p.x + rnd(-160, 160), y: p.y + rnd(20, 140) }, 30, 4)); }
      Pt({ x: c.x, y: c.y - 160, size: 480, col: '#fff8d0', life: 120, a: .2 });
      burst(c.x, c.y + t.S * .3, 14, { sh: 'spark', col: ['#fff8b0', '#ffffff', '#ffe14a'], s0: 300, s1: 900, life: 300, z0: 2, z1: 4.5 }); }
    if (!this.hit && this.age > 280) { this.hit = 1; hit(t, 'thunder', 1, pw, false, a, 1, mv); }
    return this.age < 700;
  }, draw() {
    if (!this.main || this.age > 640 || (Math.floor(this.age / 40) % 3 === 2)) return;
    const w = 5 + pw * 1.5; strokeBolt(this.main, '#ffe14a', w); for (const b of this.br) strokeBolt(b, '#ffe14a', w * .45);
  } });
}
/* волна: Тёмный импульс (тёмные кольца) и голосовые приёмы (звуковые дуги, ноты) */
function waveFx(a, t, type, pw) {
  const mv = CUR_MV || {}, dark = type === 'darkpulse', big = mv.big, cols = dark ? ['#2a0a3a', '#8a3ad0', '#c080ff'] : big ? ['#ffffff', '#e0e8ff', '#ffd0f0'] : ['#ff8ad8', '#ffc0ec', '#ffffff'];
  fxs.push({ age: 0, arcs: [], nx: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login) || !zoo.has(a.login)) return false;
    this.o = mouth(a); this.c = center(t);
    if (this.age >= this.nx && this.age < 480) { this.nx += 90; this.arcs.push(0); if (!dark) Pt({ x: this.o.x, y: this.o.y, vx: (this.c.x - this.o.x) * rnd(.8, 1.2), vy: -rnd(60, 160), sh: 'note', col: pick(['#ff5ac0', '#ffffff', '#ffd0f0']), add: 0, size: rnd(9, 13), life: 900, vr: rnd(-3, 3) }); }
    for (let i = 0; i < this.arcs.length; i++) this.arcs[i] += dt * 1000;
    if (!this.hit && this.age > 380) { this.hit = 1; hit(t, type, this.c.x >= this.o.x ? 1 : -1, pw, false, a, 1, mv); }
    return this.age < 860;
  }, draw() {
    if (!this.o) return; const dx = this.c.x - this.o.x, dy = this.c.y - this.o.y, ang = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
    g2.save(); g2.globalCompositeOperation = dark ? 'source-over' : 'lighter'; g2.lineCap = 'round';
    for (const ag of this.arcs) { const k = ag / 380; if (k > 1.15) continue; const x = this.o.x + dx * k, y = this.o.y + dy * k, r = 14 + k * (big ? 70 : 50) + pw * 6;
      for (const [lw, ci, al] of [[dark ? 18 : 14, 0, .4], [8, 1, .75], [3, 2, 1]]) { g2.globalAlpha = al * clamp(1.15 - k, 0, 1); g2.strokeStyle = cols[ci]; g2.lineWidth = lw; g2.beginPath(); g2.arc(x - Math.cos(ang) * r, y - Math.sin(ang) * r, r, ang - .75, ang + .75); g2.stroke(); } }
    g2.restore();
  } });
}
/* Ослепительный блеск: лучи света во все стороны от зверька */
function gleamFx(a, t, pw) {
  const mv = CUR_MV, rays = Array.from({ length: 14 }, (_, i) => i / 14 * 6.283 + rnd(-.1, .1));
  fxs.push({ age: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(a.login)) return false; this.c = center(a);
    if (this.age < 300 && Math.random() < .8) burst(this.c.x, this.c.y, 2, { sh: 'star', col: ['#ffffff', '#ffd0f8', '#fff6a0'], s0: 300, s1: 800, life: 600, drag: 1.5, z0: 4, z1: 8 });
    if (!this.hit && this.age > 260 && zoo.has(t.login)) { this.hit = 1; hit(t, 'gleam', center(t).x >= this.c.x ? 1 : -1, pw, false, a, 1, mv); }
    return this.age < 650;
  }, draw() {
    if (!this.c) return; const k = Math.min(1, this.age / 180), f = clamp(1 - (this.age - 300) / 350, 0, 1), L = 120 + k * 520;
    g2.save(); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round'; g2.translate(this.c.x, this.c.y);
    for (const r of rays) { const ex = Math.cos(r + this.age / 900) * L, ey = Math.sin(r + this.age / 900) * L;
      for (const [lw, c, al] of [[16, '#ff9ad8', .18], [7, '#ffd0f8', .45], [2.5, '#ffffff', .9]]) { g2.globalAlpha = al * f; g2.strokeStyle = c; g2.lineWidth = lw; g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(ex, ey); g2.stroke(); } }
    g2.globalAlpha = .7 * f; g2.drawImage(spr('#ffe0f8'), -90, -90, 180, 180); g2.restore();
  } });
}
/* Лоза-хлыст: две лозы вытягиваются к цели, хлещут и втягиваются обратно */
function vineFx(a, t, pw) {
  const mv = CUR_MV, bend = [rnd(.35, .6), -rnd(.35, .6)];
  fxs.push({ age: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login) || !zoo.has(a.login)) return false;
    this.o = center(a); this.c = center(t);
    if (!this.hit && this.age > 240) { this.hit = 1; hit(t, 'vine', this.c.x >= this.o.x ? 1 : -1, pw, false, a, 1, mv); burst(this.c.x, this.c.y, 12, { sh: 'spark', col: ['#e0ffb0', '#ffffff'], s0: 300, s1: 700, life: 220, z0: 2, z1: 3.5 }); }
    return this.age < 650;
  }, draw() {
    if (!this.o) return; const p = this.age < 230 ? this.age / 230 : this.age < 380 ? 1 : 1 - (this.age - 380) / 270;
    if (p <= 0) return; const dx = this.c.x - this.o.x, dy = this.c.y - this.o.y, nx = -dy, ny = dx;
    g2.save(); g2.lineCap = 'round';
    for (const b of bend) { const cx = this.o.x + dx * .5 + nx * b * (1 - p * .5), cy = this.o.y + dy * .5 + ny * b * (1 - p * .5) - 40, pts = [];
      for (let k = 0; k <= 20 * p; k++) { const u = k / 20; pts.push({ x: (1 - u) ** 2 * this.o.x + 2 * (1 - u) * u * cx + u * u * this.c.x, y: (1 - u) ** 2 * this.o.y + 2 * (1 - u) * u * cy + u * u * this.c.y }); }
      for (const [lw, c] of [[9 + pw, '#1f6a1a'], [5 + pw, '#5fcf3a']]) { g2.strokeStyle = c; g2.lineWidth = lw; g2.beginPath(); pts.forEach((q, i) => i ? g2.lineTo(q.x, q.y) : g2.moveTo(q.x, q.y)); g2.stroke(); }
      for (let i = 3; i < pts.length; i += 4) { g2.save(); g2.translate(pts[i].x, pts[i].y); g2.rotate(i); g2.scale(.6, .6); g2.fillStyle = '#7ae05a'; g2.fill(SH.leaf); g2.restore(); } }
    g2.restore();
  } });
}
/* Подлая тень: тень ползёт по земле и бьёт цель снизу */
function sneakFx(a, t, pw) {
  const mv = CUR_MV;
  fxs.push({ age: 0, x: a.x + a.S / 2, y: a.y + a.S, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login)) return false;
    const gx = t.x + t.S / 2, gy = t.y + t.S, dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy);
    if (d < 16 || this.age > 3000) { hit(t, 'sneak', dx >= 0 ? 1 : -1, pw, false, a, 1, mv);
      for (let i = 0; i < 9; i++) Pt({ x: gx + rnd(-t.S * .4, t.S * .4), y: gy, vx: rnd(-40, 40), vy: -rnd(400, 800), g: 900, sh: 'shard', col: '#3a1060', edge: '#c080ff', add: 0, size: rnd(7, 11), rot: -1.57, life: 500 });
      return false; }
    const step = Math.min(d, 900 * dt); this.x += dx / d * step; this.y += dy / d * step;
    if (Math.random() < .6) Pt({ x: this.x + rnd(-10, 10), y: this.y - rnd(0, 8), vy: -rnd(20, 60), col: '#2a0a40', add: 0, a: .5, size: rnd(8, 14), grow: 1, life: 400 });
    return true;
  }, draw() { g2.save(); g2.globalAlpha = .8; g2.fillStyle = '#1a0628'; g2.beginPath(); g2.ellipse(this.x, this.y - 3, 34, 9, 0, 0, 6.283); g2.fill();
    g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .5; g2.drawImage(spr('#8a3ad0'), this.x - 40, this.y - 24, 80, 40); g2.restore(); } });
}

/* статусные приёмы: поток частиц к цели (искры Электроволны, сердечки Обаяния, споры, ноты Колыбельной, блуждающие огни…) */
const TSV = { spark: { cols: ['#ffe14a', '#fff8b0', '#ffffff'], sh: 'spark', n: 3, sz: [2, 4] }, hearts: { cols: ['#ff5a8a', '#ff8ab0', '#ffc0d8'], sh: 'heart', n: 1, sz: [7, 11], edge: '#ffffff', add: 0 },
  rings: { cols: ['#ff6ad8', '#c080ff', '#ffffff'], sh: 'glow', n: 2, sz: [8, 14] }, spores: { cols: ['#9ad0ff', '#d8f0ff'], sh: 'dot', n: 4, sz: [2.5, 4.5], add: 0 },
  wisp: { cols: ['#3a7aff', '#8ac8ff', '#ffffff'], sh: 'glow', n: 2, sz: [10, 17] }, seed: { cols: ['#8ae05a', '#c8a060'], sh: 'leaf', n: 1, sz: [5, 8], edge: '#1f6a1a', add: 0 },
  toxic: { cols: ['#b04ae0', '#7ae05a', '#d080ff'], sh: 'dot', n: 3, sz: [3, 5], add: 0 }, orb: { cols: ['#ffe680', '#ffffff'], sh: 'glow', n: 2, sz: [10, 16] },
  wave: { cols: ['#ffffff', '#d8e0ff'], sh: 'spark', n: 3, sz: [2, 3.5] }, notes: { cols: ['#ff5ac0', '#ffffff', '#ffd0f0'], sh: 'note', n: 1, sz: [9, 13], edge: '#ffffff', add: 0 } };
function streamFx(a, t) {
  const mv = CUR_MV || {}, V = TSV[mv.v] || TSV.orb, cols = mv.vc || V.cols;
  fxs.push({ age: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login) || !zoo.has(a.login)) return false;
    const o = mouth(a), c = center(t);
    if (this.age < 380 && Math.random() < dt * 60) for (let i = 0; i < V.n; i++) Pt({ x: o.x, y: o.y, vx: (c.x - o.x) / .42 + rnd(-50, 50), vy: (c.y - o.y) / .42 + rnd(-90, 60), sh: V.sh, col: pick(cols), edge: V.edge, add: V.add === 0 ? 0 : 1, size: rnd(V.sz[0], V.sz[1]), life: 430, vr: rnd(-4, 4) });
    if (!this.hit && this.age > 420) { this.hit = 1; const now = performance.now(); if (!preHit(t, 'tstatus', c.x >= o.x ? 1 : -1, a, mv)) { burst(c.x, c.y, 10, { sh: V.sh, col: cols, edge: V.edge, add: V.add === 0 ? 0 : 1, s0: 80, s1: 260, life: 600, drag: 2, z0: V.sz[0], z1: V.sz[1] }); statusHit(t, a, mv, now); } }
    return this.age < 700;
  }, draw() {} });
}
/* высасывание: зелёные огоньки текут от цели к атакующему */
function drainFx(t, a) { const c = center(t), ac = center(a); for (let i = 0; i < 12; i++) Pt({ x: c.x + rnd(-20, 20), y: c.y + rnd(-20, 20), vx: (ac.x - c.x) / .55 + rnd(-40, 40), vy: (ac.y - c.y) / .55 - rnd(20, 80), col: pick(['#7aff8a', '#c8ffb0', '#ffffff']), size: rnd(4, 8), life: 560, fadeIn: 1 }); }

/* ===== ближний бой ===== */
function strikeFx(z, t, dir, A) {
  const mv = A.mv || {}, c = center(t);
  if (A.type === 'slash') return clawFx(t, dir, A.pw, mv);
  if (A.type === 'bite') return jawsFx(t, mv);
  // рывок (Таран, Быстрая атака, Вольт-таран, Клевок…): удар, звёзды, линии скорости
  flash(c.x, c.y, t.S * (mv.big ? .9 : .6), mv.fc || (mv.spark ? '#ffe14a' : mv.dark ? '#6a2aa0' : mv.fire ? '#ff7a20' : mv.ice ? '#bff4ff' : '#ffffff'));
  burst(c.x, c.y, mv.big ? 16 : 9, { sh: 'star', col: ['#ffffff', '#fff6a0'], s0: 200, s1: 520, life: 500, drag: 3, z0: 4, z1: 8 });
  for (let i = 0; i < 10; i++) Pt({ x: c.x - dir * rnd(0, 40), y: c.y + rnd(-t.S * .4, t.S * .4), vx: dir * rnd(500, 1000), vy: rnd(-40, 40), sh: 'spark', col: '#ffffff', size: rnd(2, 3.5), life: 240 });
  if (mv.spark) { burst(c.x, c.y, 18, { sh: 'spark', col: ['#fff8b0', '#ffe14a', '#ffffff'], s0: 400, s1: 1000, life: 300, z0: 2, z1: 4 }); const ac = center(z);
    fxs.push({ age: 0, p: boltPath(ac, c, 30, 4), update(dt) { this.age += dt * 1000; return this.age < 220; }, draw() { strokeBolt(this.p, '#ffe14a', 3); } }); }
  if (mv.lick) burst(c.x, c.y, 10, { sh: 'dot', add: 0, col: ['#ff8ab0', '#ffc0d8'], s0: 100, s1: 300, life: 600, g: 900, z0: 2, z1: 4 });
  if (mv.aqua) burst(c.x, c.y, 22, { sh: 'dot', add: 0, col: ['#6ac0ff', '#bfe8ff', '#ffffff'], s0: 150, s1: 450, life: 700, g: 1200, z0: 2.5, z1: 5 });
  if (mv.dark) burst(c.x, c.y, 14, { col: '#1c0838', add: 0, a: .6, s0: 60, s1: 240, life: 800, drag: 2, grow: 1.5, z0: 12, z1: 20 });
  if (mv.fire) burst(c.x, c.y, 26, { col: ['#ff5a10', '#ffb030', '#ffe080'], s0: 150, s1: 520, life: 650, drag: 2, g: -300, z0: 9, z1: 18 });
  if (mv.ice) burst(c.x, c.y, 16, { sh: 'shard', add: 0, col: ['#d8f8ff', '#8ae6ff'], edge: '#ffffff', s0: 150, s1: 420, life: 700, g: 900, z0: 4, z1: 7 });
  if (mv.giga) { flash(c.x, c.y, t.S * 1.8, '#ffb020'); burst(c.x, c.y, 36, { col: ['#ffb020', '#ff7a10', '#fff0b0', '#ffffff'], s0: 200, s1: 800, life: 800, drag: 2, z0: 10, z1: 22 }); shake(performance.now()); }
  if (mv.nHits > 1) for (let i = 1; i < mv.nHits; i++) setTimeout(() => { if (!zoo.has(t.login)) return; const q = center(t); flash(q.x + rnd(-15, 15), q.y + rnd(-15, 15), t.S * .5, '#ffffff'); burst(q.x, q.y, 6, { sh: 'star', col: ['#ffffff', '#fff6a0'], s0: 150, s1: 400, life: 400, drag: 3, z0: 3, z1: 6 }); }, i * 110);
  if (mv.peck) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; Pt({ x: c.x, y: c.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, sh: 'spark', col: '#cfe8ff', size: 2.5, life: 260, drag: 2 }); }
}
/* челюсти: Укус / Хруст / Огненный клык */
function jawsFx(t, mv) {
  const c = center(t), R = t.S * (mv.big ? .62 : .5), col = mv.col || '#ffffff';
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; if (!this.b && this.age > 150) { this.b = 1; flash(c.x, c.y, R, col);
      burst(c.x, c.y, 12, { sh: 'spark', col: [col, '#ffffff'], s0: 300, s1: 700, life: 260, z0: 2, z1: 4 }); if (mv.col === '#ff7a20') burst(c.x, c.y, 16, { col: ['#ff6a10', '#ffb030'], s0: 120, s1: 380, life: 600, g: -300, z0: 8, z1: 14 }); }
    return this.age < 460; }, draw() {
    const k = clamp(this.age / 150, 0, 1), f = clamp(1 - (this.age - 220) / 240, 0, 1), gap = R * (1 - k * k) + 4;
    g2.save(); g2.globalAlpha = f; g2.translate(c.x, c.y);
    for (const s of [-1, 1]) { g2.fillStyle = '#ffffff'; g2.strokeStyle = col === '#ffffff' ? '#8a8a9a' : col; g2.lineWidth = 3;
      g2.beginPath(); g2.moveTo(-R, s * gap); for (let i = 0; i <= 6; i++) { const x = -R + i * R / 3; g2.lineTo(x, s * gap); if (i < 6) g2.lineTo(x + R / 6, s * (gap - R * .32)); } g2.lineTo(R, s * gap);
      g2.quadraticCurveTo(0, s * (gap + R * .55), -R, s * gap); g2.closePath(); g2.fill(); g2.stroke(); }
    g2.restore();
  } });
}
/* Грубая игра: клубок пыли, звёзды, сердечки, кулачки */
function brawlStep(z, t, A, now, dt, dir) {
  const e = now - A.t1, ac = center(z), tc = center(t), mx = (ac.x + tc.x) / 2, my = (ac.y + tc.y) / 2;
  if (Math.random() < dt * 60) Pt({ x: mx + rnd(-60, 60), y: my + rnd(-40, 40), vx: rnd(-60, 60), vy: rnd(-60, 30), col: pick(['#f0dce8', '#e8d0dc', '#ffffff']), add: 0, a: .75, size: rnd(22, 36), grow: .5, life: 500 });
  if (Math.random() < dt * 20) Pt({ x: mx + rnd(-50, 50), y: my + rnd(-40, 30), vx: rnd(-200, 200), vy: -rnd(80, 260), g: 600, sh: pick(['star', 'heart', 'star5']), col: pick(['#ffe14a', '#ff8ad8', '#ffffff']), edge: '#ffffff', add: 0, size: rnd(6, 10), life: 600, vr: rnd(-8, 8) });
  for (const q of [z, t]) { q.b.style.transformOrigin = '50% 80%'; q.b.style.transform = `translate(${rnd(-5, 5).toFixed(1)}px,${rnd(-4, 2).toFixed(1)}px) rotate(${rnd(-10, 10).toFixed(1)}deg)`; }
  if (!A.hit && e > 760) { A.hit = 1; hit(t, 'playrough', dir, A.pw, false, z, 1, A.mv); }
  if (e > 950) { z.b.style.transform = ''; t.b.style.transform = ''; endAtk(z, now); }
  return 0;
}

/* ===== попадания новых приёмов ===== */
function hitFx2(t, type, c, pw) {
  switch (type) {
    case 'thunder': burst(c.x, c.y, 30, { sh: 'spark', col: ['#fff8b0', '#ffffff', '#ffe14a'], s0: 500, s1: 1200, life: 340, z0: 2, z1: 5 }); flash(c.x, c.y, t.S * 1.2, '#ffe14a'); break;
    case 'flame': burst(c.x, c.y, 24 + pw * 6, { col: ['#ff6a10', '#ffb030', '#ffe080'], s0: 120, s1: 460, life: 650, drag: 2, g: -300, z0: 9, z1: 17 }); break;
    case 'fireblast': {                                  // знаменитый «大»-образный взрыв
      flash(c.x, c.y, t.S * 1.4, '#ff6a10');
      for (const deg of [-90, 180, 0, 125, 55]) { const a = deg * Math.PI / 180; for (let k = 0; k < 14; k++) { const r = k * 16, sp = 160 + k * 38;
        Pt({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.6, col: pick(['#ff4a00', '#ff7a10', '#ffb030', '#ffe080']), size: rnd(20, 30) - k * .9, grow: .3, life: rnd(750, 1000) });
        if (k % 3 === 0) Pt({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.6, col: '#fff6c0', size: 9, life: 600 }); } }
      burst(c.x, c.y, 20, { col: '#3a2a2a', add: 0, a: .45, s0: 60, s1: 200, life: 1100, drag: 2, grow: 1.6, z0: 14, z1: 24, g: -120 }); break; }
    case 'solar': flash(c.x, c.y, t.S * 1.3, '#f0ff80'); burst(c.x, c.y, 26, { col: ['#fff6a0', '#e0ff6a', '#ffffff'], s0: 200, s1: 700, life: 600, drag: 2, z0: 6, z1: 12 });
      burst(c.x, c.y, 10, { sh: 'leaf', add: 0, col: ['#5fcf3a', '#8ae05a'], edge: '#1f6a1a', s0: 150, s1: 380, life: 1000, g: 260, drag: 2.5, z0: 6, z1: 9 }); break;
    case 'vine': burst(c.x, c.y, 8, { sh: 'leaf', add: 0, col: ['#5fcf3a', '#8ae05a'], edge: '#1f6a1a', s0: 120, s1: 320, life: 900, g: 260, drag: 2.5, z0: 5, z1: 8 }); break;
    case 'hydro': burst(c.x, c.y, 40 + pw * 6, { sh: 'dot', add: 0, col: ['#3a9aff', '#6ac0ff', '#bfe8ff', '#ffffff'], s0: 200, s1: 650, life: 900, g: 1300, z0: 3, z1: 7 }); flash(c.x, c.y, t.S * .9, '#5ab8ff'); break;
    case 'bubble': burst(c.x, c.y, 10, { sh: 'dot', add: 0, col: ['#bfe8ff', '#ffffff'], s0: 120, s1: 320, life: 400, z0: 2, z1: 4 }); break;
    case 'nightshade': burst(c.x, c.y, 18, { col: '#1c0838', add: 0, a: .6, s0: 60, s1: 260, life: 900, drag: 2, grow: 1.5, z0: 12, z1: 22 }); burst(c.x, c.y, 14, { col: ['#ff3a6a', '#b03aff'], s0: 200, s1: 520, life: 500, drag: 2 }); break;
    case 'sludge': burst(c.x, c.y, 26, { sh: 'dot', add: 0, col: ['#9a3ad0', '#c070f0', '#7ae05a'], s0: 150, s1: 480, life: 800, g: 1100, z0: 3, z1: 7 }); flash(c.x, c.y, t.S * .7, '#b04ae0'); break;
    case 'darkpulse': burst(c.x, c.y, 18, { col: '#1c0838', add: 0, a: .6, s0: 80, s1: 300, life: 800, drag: 2, grow: 1.5, z0: 12, z1: 20 }); burst(c.x, c.y, 16, { sh: 'spark', col: ['#c080ff', '#ffffff'], s0: 300, s1: 700, life: 300, z0: 2, z1: 4 }); break;
    case 'swift': case 'gleam': burst(c.x, c.y, 18 + pw * 4, { sh: 'star', col: ['#fff6a0', '#ffffff', '#ffd0f0'], s0: 150, s1: 520, life: 700, drag: 2.5, z0: 5, z1: 10 }); break;
    case 'coin': burst(c.x, c.y, 10, { sh: 'dot', add: 0, col: ['#ffd23a', '#ffe680'], s0: 150, s1: 400, life: 800, g: 1200, z0: 3, z1: 5 }); burst(c.x, c.y, 6, { sh: 'star', col: '#fff6c0', s0: 150, s1: 350, life: 400 }); break;
    case 'gem': burst(c.x, c.y, 10, { sh: 'gem', add: 0, col: ['#ff6a9a', '#ffb0c8'], edge: '#ffffff', s0: 150, s1: 400, life: 700, g: 900, z0: 4, z1: 7 }); break;
    case 'hyper': flash(c.x, c.y, t.S * 1.8, '#ffb020'); burst(c.x, c.y, 40, { col: ['#ffb020', '#ff7a10', '#fff0b0', '#ffffff'], s0: 200, s1: 800, life: 800, drag: 2, z0: 10, z1: 22 });
      burst(c.x, c.y, 16, { col: '#3a3030', add: 0, a: .4, s0: 60, s1: 220, life: 1200, drag: 2, grow: 1.8, z0: 16, z1: 26, g: -100 }); shake(performance.now()); break;
    case 'sing': burst(c.x, c.y, 8, { sh: 'note', add: 0, col: ['#ff5ac0', '#ffffff'], edge: '#ffffff', s0: 80, s1: 220, life: 900, g: -120, z0: 7, z1: 11 }); break;
    case 'voice': burst(c.x, c.y, 14, { sh: 'note', add: 0, col: ['#ff5ac0', '#ffd0f0', '#ffffff'], edge: '#ffffff', s0: 150, s1: 400, life: 800, z0: 6, z1: 10 }); break;
    case 'aura': flash(c.x, c.y, t.S * 1.1, '#4aa8ff'); burst(c.x, c.y, 26, { col: ['#4aa8ff', '#9ad8ff', '#ffffff'], s0: 250, s1: 700, life: 550, drag: 2, z0: 6, z1: 12 }); break;
    case 'airslash': burst(c.x, c.y, 14, { sh: 'spark', col: ['#e8fbff', '#ffffff', '#9ad8ff'], s0: 300, s1: 800, life: 260, z0: 2, z1: 3.5 }); break;
    case 'flash': flash(c.x, c.y, t.S * 1.1, '#ffffff'); burst(c.x, c.y, 20, { sh: 'spark', col: ['#ffffff', '#b8c8e0'], s0: 300, s1: 900, life: 320, z0: 2, z1: 4 }); break;
    case 'icebeam': burst(c.x, c.y, 16, { sh: 'shard', add: 0, col: ['#d8f8ff', '#8ae6ff'], edge: '#ffffff', s0: 150, s1: 420, life: 700, g: 900, z0: 4, z1: 7 }); break;
    case 'rock': burst(c.x, c.y, 10, { sh: 'rock', add: 0, col: ['#a89070', '#8a7860'], edge: '#3a2a1a', s0: 150, s1: 420, life: 800, g: 1300, z0: 4, z1: 7 }); break;
    case 'eball': burst(c.x, c.y, 22, { sh: 'spark', col: ['#fff8b0', '#ffffff', '#ffe14a'], s0: 400, s1: 1000, life: 300, z0: 2, z1: 4.5 }); break;
    case 'petal': burst(c.x, c.y, 10, { sh: 'petal', add: 0, col: ['#ff92c4', '#ffc0e0'], s0: 120, s1: 320, life: 1100, g: 200, drag: 2.5, z0: 5, z1: 8 }); break;
    case 'playrough': burst(c.x, c.y, 14, { sh: 'star', col: ['#ffe14a', '#ff8ad8', '#ffffff'], s0: 200, s1: 500, life: 600, drag: 2.5, z0: 5, z1: 9 }); break;
    case 'sneak': burst(c.x, c.y, 14, { col: '#1c0838', add: 0, a: .6, s0: 60, s1: 240, life: 800, drag: 2, grow: 1.5, z0: 12, z1: 20 }); break;
    default: burst(c.x, c.y, 12, { col: COL[type] || '#ffffff', s0: 150, s1: 400, life: 500 });
  }
}
