/* ===== Движок: зверьки чата, эволюция, команды, атаки ===== */
const P = new URLSearchParams(location.search);
const CH = (P.get('channel') || '').toLowerCase();               // канал Twitch: ?channel=имя_канала
const W = 1920, H = 1080, IDLE_MS = 300000, MAX = 70, EVO_EVERY = 5;
const HPMAX = [0, 100, 150, 220], KO_MS = 120000, REGEN_AFTER = 6000;   // здоровье по стадиям, нокаут, регенерация
const BOTS = new Set(['nightbot', 'streamelements', 'moobot', 'streamlabs', 'wizebot', 'soundalerts', 'sery_bot', 'commanderroot', 'fossabot', 'botrixoficial', 'donationalerts_', 'streamavatars', 'pointauc']);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const HOP = {                                          // спокойный шаг (~45-75 px/с), без подпрыгивания (h = 0): ник стоит ровно
  quick: { d: [70, 95], h: [0, 0], t: [620, 780], gap: [0, 0] }, big: { d: [70, 95], h: [0, 0], t: [640, 800], gap: [0, 0] },
  waddle: { d: [55, 75], h: [0, 0], t: [680, 860], gap: [0, 0] }, heavy: { d: [44, 60], h: [0, 0], t: [720, 900], gap: [0, 0] },
  bouncy: { d: [70, 95], h: [0, 0], t: [620, 780], gap: [0, 0] } };
HOP.glide = { d: [65, 90], h: [0, 0], t: [640, 800], gap: [0, 0] };
// все ходят по земле: бывшие летающие стадии (FL) теперь тоже ходят по низу экрана
const G = (size, hop, wob) => ({ size, mode: 'hop', hop, wob: !!wob }), FL = (size, speed, float) => G(size, float ? HOP.glide : HOP.big);
const BAND = 6, EDGE = 90, FLOOR = z => H - z.S * .93;   // лапы стоят на нижнем крае экрана (в рисунке ~7% пустого поля под лапами), разброс по глубине BAND px, отступ от краёв для прогулок
const ZLINES = {
  fox:      { type: 'foxfire', art: artFox,      names: ['Искрёнок', 'Огнелис', 'Пламехвост'], st: [G(72, HOP.quick), G(100, HOP.quick), G(128, HOP.big)] },
  turtle:   { type: 'water',   art: artTurtle,   names: ['Капелька', 'Волнопанц', 'Прибойник'], st: [G(70, HOP.waddle, 1), G(96, HOP.waddle, 1), G(126, HOP.heavy, 1)] },
  squirrel: { type: 'bolt',    art: artSquirrel, names: ['Щелчок', 'Разрядыш', 'Громобелк'], st: [G(66, HOP.bouncy), G(92, HOP.quick), FL(124, [170, 240])] },
  hedgehog: { type: 'leaf',    art: artHedgehog, names: ['Росток', 'Листоёж', 'Цветоёж'], st: [G(64, HOP.waddle, 1), G(90, HOP.waddle, 1), G(116, HOP.heavy, 1)] },
  ghost:    { type: 'shadow',  art: artGhost,    names: ['Дымок', 'Тенекот', 'Полночь'], st: [FL(70, [60, 100], 1), FL(96, [70, 120], 1), FL(124, [80, 140], 1)] },
  bunny:    { type: 'star',    art: artBunny,    names: ['Звездуля', 'Лунокрол', 'Звездокрыл'], st: [G(66, HOP.bouncy), G(92, HOP.bouncy), FL(124, [130, 200])] },
  bear:     { type: 'slam',    art: artBear,     names: ['Камушек', 'Валунок', 'Скалобур'], st: [G(72, HOP.waddle, 1), G(104, HOP.heavy, 1), G(136, HOP.heavy, 1)] },
  lynx:     { type: 'slash',   art: artLynx,     names: ['Коготок', 'Рысик', 'Саблезуб'], st: [G(66, HOP.quick), G(98, HOP.quick), G(126, HOP.big)] },
  bird:     { type: 'wind',    art: artBird,     names: ['Пушок', 'Ветрокрыл', 'Буревестник'], st: [G(58, HOP.bouncy), FL(98, [160, 240]), FL(132, [180, 260])] },
  jelly:    { type: 'psy',     art: artJelly,    names: ['Медузка', 'Мираж'], st: [FL(72, [50, 90], 1), FL(112, [60, 100], 1)] },
  dragon:   { type: 'dragon',  art: artDragon,   names: ['Дракоша', 'Чешуйник', 'Небодрак'], st: [G(72, HOP.waddle, 1), G(104, HOP.quick), FL(140, [150, 220])] },
  penguin:  { type: 'ice',     art: artPenguin,  names: ['Снежок', 'Ледыш', 'Айсберг'], st: [G(64, HOP.waddle, 1), G(94, HOP.waddle, 1), G(126, HOP.heavy, 1)] },
};
const LINES = ZLINES;
/* BS — статы форм [HP, атака, защита, скорость] по стадиям, TY — типы защиты по стадиям, AT — тип атаки линии;
   у кого записи нет — стандартные значения (см. stats, dtypes, atype ниже) */
const BS = {}, TY = {}, AT = {};
const CHART = {
  electric: { water: 2, flying: 2, grass: .5, electric: .5 }, fire: { grass: 2, steel: 2, fire: .5, water: .5 },
  grass: { water: 2, fire: .5, grass: .5, poison: .5, flying: .5, steel: .5 }, water: { fire: 2, water: .5, grass: .5 },
  ghost: { ghost: 2, psychic: 2, normal: 0, dark: .5 }, dark: { ghost: 2, psychic: 2, dark: .5, fairy: .5 }, normal: { ghost: 0, steel: .5 },
  fairy: { dark: 2, fire: .5, poison: .5, steel: .5 }, psychic: { poison: 2, psychic: .5, steel: .5, dark: 0 } };
const stats = z => (BS[z.line] && BS[z.line][z.stage - 1]) || [40 + 20 * z.stage, 50 + 20 * z.stage, 50 + 20 * z.stage, 60];
const dtypes = z => { const a = TY[z.line]; return a ? a[Math.min(z.stage, a.length) - 1] : ['normal']; };
const atype = z => { const a = AT[z.line]; return Array.isArray(a) ? a[Math.min(z.stage, a.length) - 1] : (a || 'normal'); };
let SH_SRC = null, SH_FR = 1, CUR_MV = null;             // CUR_MV — приём, который сейчас выпускается (см. moves.js)
const ONLY = (P.get('only') || '').split(',').filter(k => LINES[k]);
const POOL = ONLY.length ? ONLY : Object.keys(LINES);
const OWN_ONLY = {};                                    // личные персонажи владельца канала, например { dragon: CH }: другим зрителям не выпадают
const ownOk = (l, login) => !OWN_ONLY[l] || OWN_ONLY[l] === login;
const poolFor = login => POOL.filter(l => ownOk(l, login));
/* «сменить <имя>»: имя любой формы линии (опечатки прощаются) → эта линия; форма — самая прокачанная у зрителя в ней, нет прокачки — 1-я стадия */
const normN = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const NAMES = POOL.flatMap(l => (LINES[l].names || []).map(n => [normN(n), l]));
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => i); for (let j = 1; j <= b.length; j++) { let p = d[0]; d[0] = j; for (let i = 1; i <= a.length; i++) { const t = d[i]; d[i] = Math.min(d[i] + 1, d[i - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[a.length]; }
function findLine(q) {                                  // undefined — имени нет (просто «сменить»), null — не узнали
  const ws = q.split(/s+/).map(normN).filter(Boolean); if (!ws.length) return undefined; if (ws.length > 1) ws.push(ws.join(''));
  let best = null, bd = 99;
  for (const w of ws) for (const [n, l] of NAMES) { const d = lev(w, n); if (d <= (w.length >= 6 ? 2 : w.length >= 4 ? 1 : 0) && d < bd) { bd = d; best = l; } }
  return best;
}
const MELEE = new Set(['slash', 'slam']);
const COL = { foxfire: '#ff8a2a', water: '#4ab4ff', bolt: '#ffe14a', leaf: '#6ad84a', shadow: '#a066ff', star: '#ffd84a', slam: '#e0b880', slash: '#ffffff', wind: '#b8ecff', psy: '#ff6ad8', dragon: '#a070ff', ice: '#8ae6ff' };

/* ===== холст эффектов ===== */
const cv = document.getElementById('fx'), g2 = cv.getContext('2d');
const parts = [], fxs = [];
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const SPR = {};
function spr(col) {                                    // мягкое светящееся пятно нужного цвета (кэш)
  if (SPR[col]) return SPR[col];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, hexA(col, 1)); gr.addColorStop(.3, hexA(col, .75)); gr.addColorStop(1, hexA(col, 0));
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return SPR[col] = c;
}
const SH = {
  star: new Path2D('M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z'),
  star5: (() => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? 4.2 : 10; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; })(),
  leaf: new Path2D('M-10 0 C-4 -7 4 -7 10 0 C4 7 -4 7 -10 0Z'),
  shard: new Path2D('M-12 0 L-2 -4.5 L12 0 L-2 4.5Z'),
  rock: new Path2D('M-8 -5 L-2 -9 L7 -6 L9 2 L3 8 L-6 7 L-10 1Z'),
  petal: new Path2D('M0 -8 C5 -6 5 4 0 8 C-5 4 -5 -6 0 -8Z'),
  heart: new Path2D('M0 8 C-14 -2 -8 -13 0 -6 C8 -13 14 -2 0 8Z') };
let TSCL = 1, TSCL_UNTIL = 0; const KD_MS = 950;             // TSCL — скорость времени (замедление на решающем ударе), KD_MS — сбит с ног: упал и поднялся
let FXQ = 1, workMs = 0;                                   // качество эффектов: 1 = полное; падает, если кадр считается дольше нормы
function Pt(o) { if (parts.length > 1500 * FXQ || (FXQ < 1 && Math.random() > FXQ)) return; parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, age: 0, life: 600, size: 10, col: '#ffffff', sh: 'glow', add: 1, rot: 0, vr: 0, grow: 0, a: 1 }, o)); }
function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.age += dt * 1000;
    if (p.age >= p.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.vy += p.g * dt; const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    const t = p.age / p.life, s = Math.max(.1, p.size * (1 + p.grow * t));
    g2.globalAlpha = clamp(p.a * (1 - t) * (p.fadeIn ? Math.min(1, t * 6) : 1), 0, 1);
    g2.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
    if (p.sh === 'glow') g2.drawImage(spr(p.col), p.x - s, p.y - s, s * 2, s * 2);
    else if (p.sh === 'dot') { g2.fillStyle = p.col; g2.beginPath(); g2.arc(p.x, p.y, s, 0, 6.283); g2.fill(); }
    else if (p.sh === 'spark') { const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(46, v * .045) + s;
      g2.strokeStyle = p.col; g2.lineWidth = s * .55; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(p.x, p.y); g2.lineTo(p.x - p.vx / v * l, p.y - p.vy / v * l); g2.stroke(); }
    else if (p.sh === 'img') { if (p.img.complete && p.img.naturalWidth) { g2.save(); g2.translate(p.x, p.y); if (p.flip) g2.scale(-1, 1); g2.drawImage(p.img, -s / 2, -s / 2, s, s); g2.restore(); } }
    else { g2.save(); g2.translate(p.x, p.y); g2.rotate(p.rot); g2.scale(s / 10, s / 10); g2.fillStyle = p.col; g2.fill(SH[p.sh]);
      if (p.edge) { g2.lineWidth = 1.4; g2.strokeStyle = p.edge; g2.stroke(SH[p.sh]); } g2.restore(); }
  }
  g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
}
function burst(x, y, n, o) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), sp = rnd(o.s0 || 80, o.s1 || 300);
  Pt(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: rnd(0, 6.28), vr: rnd(-8, 8) }, o, { size: rnd(o.z0 || 6, o.z1 || 12), col: Array.isArray(o.col) ? pick(o.col) : o.col })); } }
function flash(x, y, r, col) { Pt({ x, y, size: r, col: '#ffffff', life: 160, a: .9 }); Pt({ x, y, size: r * 1.7, col, life: 300, a: .8 }); }
// молния: ломаная со смещением середины + ответвления, 3 прохода свечения
function boltPath(a, b, spread, depth = 5) {
  let pts = [a, b];
  for (let d = 0; d < depth; d++) { const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], len = Math.hypot(q.x - p.x, q.y - p.y);
    n.push({ x: (p.x + q.x) / 2 + (-(q.y - p.y) / len) * rnd(-spread, spread), y: (p.y + q.y) / 2 + ((q.x - p.x) / len) * rnd(-spread, spread) }, q); } pts = n; spread *= .55; }
  return pts;
}
function strokeBolt(pts, col, w) {
  g2.globalCompositeOperation = 'lighter'; g2.lineJoin = g2.lineCap = 'round';
  for (const [lw, c, al] of [[w * 4, col, .18], [w * 2, col, .45], [w * .8, '#ffffff', 1]]) {
    g2.globalAlpha = al; g2.strokeStyle = c; g2.lineWidth = lw; g2.beginPath(); g2.moveTo(pts[0].x, pts[0].y); for (const p of pts) g2.lineTo(p.x, p.y); g2.stroke(); }
  g2.globalAlpha = 1; g2.globalCompositeOperation = 'source-over';
}

/* ===== зверьки ===== */
const zoo = new Map();
const IMGS = {};
function formImg(line, s) { const k = line + s; if (!IMGS[k]) { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LINES[line].art(s).replace('<svg ', '<svg width="256" height="256" ')); IMGS[k] = im; } return IMGS[k]; }

const shortN = s => s.length > 16 ? s.slice(0, 15) + '…' : s;
/* ===== сохранение: персонаж/стадия/сообщения каждого зрителя живут в localStorage источника (30 дней), перезагрузка оверлея их не сбрасывает ===== */
let SAVED = {}; try { SAVED = JSON.parse(localStorage.getItem('zverki_state') || '{}'); const lim = Date.now() - 30 * 864e5; for (const k of Object.keys(SAVED)) if (!(SAVED[k][3] > lim)) delete SAVED[k]; } catch (e) { SAVED = {}; }
function saveState() { for (const z of zoo.values()) SAVED[z.login] = [z.line, z.stage, z.msgs, Date.now(), z.prog || {}]; try { localStorage.setItem('zverki_state', JSON.stringify(SAVED)); } catch (e) {} }
setInterval(saveState, 3000);
function spawn(login, name, color) {
  if (zoo.size >= MAX) { let old = null; for (const z of zoo.values()) if ((!BATTLE || (!BATTLE.ids.has(z.login) && !(BATTLE.duel && BATTLE.duel.set.has(z.login)))) && (!old || z.last < old.last)) old = z; if (old) remove(old); }   // бойцов не вытесняем
  const el = document.createElement('div'); el.className = 'u';
  el.innerHTML = `<div class="sh"></div><div class="j"><div class="n"><span class="nm"></span><span class="lv"></span><div class="hp"><b></b><i></i></div><div class="en"><i></i></div></div><div class="f"><div class="p"><div class="b"><div class="v"></div></div></div></div></div>`;
  const nm = el.querySelector('.nm'); nm.textContent = shortN(name);
  document.body.appendChild(el);
  const z = { login, nameLc: name.toLowerCase(), name, el, sh: el.querySelector('.sh'), j: el.querySelector('.j'), f: el.querySelector('.f'), p: el.querySelector('.p'), b: el.querySelector('.b'), v: el.querySelector('.v'), lv: el.querySelector('.lv'), hpEl: el.querySelector('.hp'), hpBar: el.querySelector('.hp i'), hpG: el.querySelector('.hp b'), nEl: el.querySelector('.n'), enEl: el.querySelector('.en'), enBar: el.querySelector('.en i'), lastHit: 0,
              x: 0, y: 0, ang: 0, speed: 0, phase: rnd(0, 6.28), hop: null, pauseUntil: 0, last: performance.now(), leaving: false, msgs: 0, queue: [], facing: 1 };
  // персонаж, стадия и счётчик сообщений сохраняются между перезагрузками; чужой личный персонаж отбирается и забывается
  const sv = SAVED[login], prog = (sv && sv[4]) || {}; for (const l of Object.keys(prog)) if (!ownOk(l, login)) delete prog[l];
  if (sv && LINES[sv[0]] && ownOk(sv[0], login) && sv[1] >= 1 && sv[1] <= LINES[sv[0]].st.length) { setLine(z, sv[0], sv[1]); z.msgs = sv[2] || 0; }
  else { const l = pick(poolFor(login)), pr = prog[l] || [1, 0]; setLine(z, l, pr[0]); z.msgs = pr[1]; }
  z.prog = prog;
  const mine = Object.keys(OWN_ONLY).find(l => OWN_ONLY[l] === login && POOL.includes(l));   // владельцу личный персонаж выдаётся при первом появлении, потом «сменить» как у всех
  if (mine && z.line !== mine && !prog[mine]) { prog[z.line] = [z.stage, z.msgs]; setLine(z, mine, 1); z.msgs = 0; }
  z.x = rnd(EDGE, W - z.S - EDGE); z.y = groundY(z);    // появляется сразу на земле, внутри экрана
  resetBattleState(z); zoo.set(login, z); pickTier(z); newTarget(z); updCrown(z); return z;
}
function setLine(z, line, stage) { z.line = line; z.stage = stage; setForm(z, stage); z.lv.textContent = '★'.repeat(stage); setGender(z); freshDisguise(z); z.hp = hpMax(z); updHp(z); }
const hpMax = z => Math.round(hpBase(z) * KZ(z));     // (база HP + 75) · K: K атак = один ход игры (battle.js)
function updHp(z) {                                    // полоска здоровья под ником; видна, только пока здоровье не полное (в бою всегда)
  const k = clamp(z.hp / hpMax(z), 0, 1);
  const w = (k * 100).toFixed(1) + '%'; z.hpBar.style.width = w;
  if (z.hpG) { if (k * 100 >= (z.hpGk || 100)) { z.hpG.style.transition = 'none'; z.hpG.style.width = w; void z.hpG.offsetWidth; z.hpG.style.transition = ''; } else z.hpG.style.width = w; z.hpGk = k * 100; }   // лечение — сразу, урон — белый кусок стекает с задержкой
  z.hpBar.style.background = k > .5 ? '#3ee05a' : k > .25 ? '#ffd23a' : '#ff4a3a';
  z.hpEl.classList.toggle('on', k < 1 || z.bm > 0);
}
const isKO = z => !!(z.stt && z.stt.type === 'ko');
function knockout(z, now) {                            // нокаут: падает на бок, кружатся звёздочки, через KO_MS встаёт с полным здоровьем
  z.hp = 0; updHp(z); z.atk = null; z.queue = []; z.hop = null;
  const fight = inB(z);
  if (fight) { z.out = true; z.launch = now + 650; z.el.classList.remove('fighter'); }      // в Зверобое нокаут = выбыл: падает, улетает и исчезает
  setStatus(z, 'ko', z.out ? 600000 : KO_MS, { dir: z.facing || 1 });
  const c = center(z);
  burst(c.x, c.y, 20, { sh: 'star', col: ['#ffe14a', '#ffffff'], s0: 200, s1: 520, life: 800, drag: 2.6, z0: 5, z1: 10 });
  if (fight) { killFeed(z); shake(now); return; }
  const b = document.createElement('div'); b.className = 'evo ko';
  b.innerHTML = `<small>${z.name.replace(/[<>&]/g, '')}</small>НОКАУТ!`; b.style.left = c.x + 'px'; b.style.top = (z.y - 80) + 'px'; b.style.setProperty('--gc', '#ff3a3a');
  document.body.appendChild(b); setTimeout(() => b.remove(), 2600);
}
function tryEvo(z, now) { if (!z.evo && !z.dh &&!isKO(z) && !inB(z) && z.stage < LINES[z.line].st.length && z.msgs >= z.stage * EVO_EVERY) startEvo(z, now); }
setInterval(() => {                                    // медленная регенерация, если давно не били (в бою её нет)
  const now = performance.now();
  for (const z of zoo.values()) if (!isKO(z) && !inB(z) && z.hp < hpMax(z) && now - z.lastHit > REGEN_AFTER) { z.hp = Math.min(hpMax(z), z.hp + hpMax(z) * .03); updHp(z); }
}, 500);

/* ===== Зверобой: королевская битва (запускают стример и модеры командой «зверобой») ===== */
const COUNT_MS = 5000, SHRINK_AT = 50000, SHRINK_MS = 30000, ZONE_MIN = 460, END_MS = 11000, WIN_MS = 5000;   // WIN_MS: победитель один на поле, с короной и танцем
let BATTLE = null;                                     // { phase: 'count'|'fight'|'end', t0, tf, ids, l, r, mul }
let CHAMP = ''; try { CHAMP = localStorage.getItem('zverki_champ') || ''; } catch (e) {}
const inB = z => !!(BATTLE && BATTLE.phase === 'fight' && BATTLE.ids.has(z.login) && !z.out);
const isMod = (login, tags) => login === CH || tags.mod === '1' || /(^|,)(broadcaster|moderator)\//.test(tags.badges || '');
const BB = document.createElement('div'); BB.className = 'bb'; BB.style.display = 'none'; document.body.appendChild(BB);
function banner(big, small) { BB.innerHTML = `${big}${small ? `<small>${small}</small>` : ''}`; BB.style.display = ''; anim(BB, 'pop'); }
const CROWN = '<svg class="crw" viewBox="0 0 34 24"><path d="M3 21 L1 6 L10 13 L17 2 L24 13 L33 6 L31 21 Z" fill="#ffd23a" stroke="#7a4a00" stroke-width="2" stroke-linejoin="round"/><path d="M4 17 H30" stroke="#e0a010" stroke-width="2"/><circle cx="17" cy="12" r="2.6" fill="#ff4a6a"/><circle cx="9.5" cy="15" r="2" fill="#4ad0ff"/><circle cx="24.5" cy="15" r="2" fill="#4ad0ff"/></svg>';
function setChamp(login) { CHAMP = login; try { localStorage.setItem('zverki_champ', login); } catch (e) {} for (const z of zoo.values()) updCrown(z); }
function updCrown(z) {
  const want = z.login === CHAMP, cr = z.el.querySelector('.crw');
  if (want && !cr) z.el.querySelector('.n').insertAdjacentHTML('afterbegin', CROWN); else if (!want && cr) cr.remove();
}
const ZL = document.createElement('div'), ZR = document.createElement('div'); ZL.className = 'zone zl'; ZR.className = 'zone zr'; ZL.style.display = ZR.style.display = 'none'; document.body.append(ZL, ZR);
function startBattle(now, duel) {                       // duel = { a, b, set }: дуэль двоих, остальные на время исчезают
  if (BATTLE) return false;
  BATTLE = { phase: 'count', t0: now, ids: new Set(), shown: -1, duel: duel || null };
  if (!duel) setChamp('');                                        // корона держится только до следующей битвы
}
function battleStep(now) {
  const B = BATTLE; if (!B) return;
  if (B.phase === 'count') {
    const CM = B.duel ? 3000 : COUNT_MS, left = Math.ceil((B.t0 + CM - now) / 1000), nm = id => { const q = zoo.get(id); return q ? q.name.replace(/[<>&]/g, '') : id; };
    if (left !== B.shown && left > 0) { B.shown = left; if (B.duel) banner('ДУЭЛЬ!', `${nm(B.duel.a)} против ${nm(B.duel.b)} через ${left}…`); else banner('ЗВЕРОБОЙ!', `все зверьки в бой через ${left}…`); }
    if (now < B.t0 + CM) return;
    for (const z of zoo.values()) if (!B.duel || B.duel.set.has(z.login)) B.ids.add(z.login);
    if (B.duel) dlog('duel fight', [...B.ids].join(','), 'zoo', zoo.size);
    if (B.ids.size < 2) { banner(B.duel ? 'ДУЭЛЬ' : 'ЗВЕРОБОЙ', B.duel ? 'соперник ушёл, дуэль отменена' : 'нужно хотя бы 2 зверька'); B.phase = 'end'; B.tend = now; B.ids.clear(); return; }
    let di = 0;
    for (const z of [...B.ids].map(id => zoo.get(id))) {
      if (B.duel) { z.x = W / 2 + (di++ ? 170 : -170) - z.S / 2; z.y = groundY(z); z.hop = null; z.leaving = false; z.dh = 0; z.vanished = false; z.el.style.display = ''; z.el.style.opacity = ''; }   // дуэлянты встают в центр друг напротив друга и точно видны
      if (z.stt) endStatus(z, true); z.atk = null; z.queue = []; z.out = false; z.bm = B.duel ? K_DUEL : K_ROY; battleInit(z); z.hp = hpMax(z); updHp(z);
      z.el.classList.add('fighter'); z.el.style.setProperty('--ac', COL[LINES[z.line].type]); z.b.style.transform = '';
      const c = center(z); flash(c.x, c.y, z.S * .8, COL[LINES[z.line].type]);
      burst(c.x, c.y, 14, { sh: 'star', col: [COL[LINES[z.line].type], '#ffffff'], s0: 150, s1: 420, life: 700, drag: 2.5, z0: 5, z1: 10 });
    }
    const order = [...B.ids].map(id => zoo.get(id)).sort((p, q) => spe(q) - spe(p) || Math.random() - .5);   // кто быстрее, тот бьёт первым
    order.forEach((z, i) => { z.nextAuto = now + 300 + i * Math.min(350, 2400 / order.length) + rnd(0, 120); });
    WEATHER = null; B.phase = 'fight'; B.tf = now; B.l = 30; B.r = W - 30; B.mul = 1; B.alive = B.ids.size;
    if (B.duel) { B.l = W / 2 - 360; B.r = W / 2 + 360; }
    const A = arenaStart(B);                                        // Зверобой: случайная погода или поле (battle.js)
    if (B.duel) banner('ДУЭЛЬ!', 'бой!'); else banner('В БОЙ!', `бойцов: ${B.ids.size}` + (A.n ? ` · ${A.n}` : '')); shake(now);
    return;
  }
  if (B.phase === 'fight') {
    const alive = [...B.ids].map(id => zoo.get(id)).filter(z => z && !z.out);
    if (alive.length !== B.alive) { B.alive = alive.length; if (alive.length === 2) banner('ФИНАЛ!', 'остались двое'); else if (alive.length > 1) banner('ЗВЕРОБОЙ!', `осталось: ${alive.length}`); }
    if (alive.length <= 1) { finishBattle(alive[0], now); return; }
    if (B.duel) { const t = now - B.tf, mul = t > 70000 ? 3 : t > 55000 ? 2 : t > 40000 ? 1.5 : 1; if (mul !== B.mul) { B.mul = mul; banner('ДУЭЛЬ!', 'урон ×' + mul); } } else {
    const t = now - B.tf, k = clamp((t - SHRINK_AT) / SHRINK_MS, 0, 1), cut = k * (W - 60 - ZONE_MIN) / 2;   // зона сужается к центру
    B.l = 30 + cut; B.r = W - 30 - cut; const E = SHRINK_AT + SHRINK_MS, mul = t > E + 45000 ? 6 : t > E + 30000 ? 4 : t > E + 15000 ? 3 : t > E ? 2 : t > SHRINK_AT ? 1.5 : 1;   // финальная пара не залечивает друг друга бесконечно
    if (mul !== B.mul && mul > 1.5) banner('ЗВЕРОБОЙ!', 'урон ×' + mul); B.mul = mul;
    ZL.style.display = ZR.style.display = k > 0 ? '' : 'none'; ZL.style.width = (B.l) + 'px'; ZR.style.width = (W - B.r) + 'px';
    if (k > 0 && !B.warned) { B.warned = 1; banner('ЗОНА СУЖАЕТСЯ!', 'урон ×1.5'); } }
    if (now - (B.lt || 0) > 400) { B.lt = now; battleLayout(alive, B); }   // дорожки и ярусы ников бойцов (battle.js)
    for (const z of alive) {
      if (z.atk || z.evo || isKO(z) || now < z.nextAuto || frozen(z) || asleep(z) || (z.kd && now < z.kd.t0 + KD_MS)) continue;   // сбитый с ног сначала встаёт   // задремал — пропускает одно действие (battle.js)
      const foes = alive.filter(o => o !== z && !isKO(o)); if (!foes.length) continue;
      battleAct(z, foes, now);                                       // паралич, очарование, выбор цели, частота от скорости (battle.js)
    }
    return;
  }
  if (B.phase === 'end' && now - B.tend > END_MS) { BB.style.display = 'none'; ZL.style.display = ZR.style.display = 'none'; BATTLE = null; }
}
function finishBattle(w, now) {
  const B = BATTLE; B.phase = 'end'; B.tend = now; WEATHER = null; if (B.duel) dlog('duel end', w ? w.login : 'draw', 'queued', PEND.size); ZL.style.display = ZR.style.display = AR.style.display = 'none';
  for (const id of B.ids) { const z = zoo.get(id); if (z && z === w) revive(z); else if (z) setTimeout(() => { const q = zoo.get(id); if (q) { revive(q); if (q.gone) setTimeout(() => { const r = zoo.get(id); if (r && r.gone) leave(r); }, 1500); } }, w ? WIN_MS : 0); }   // остальные возвращаются через WIN_MS
    B.ids.clear();
  if (!w) { banner('НИЧЬЯ!', 'все выбыли одновременно'); return; }
  if (B.duel) banner('ПОБЕДА В ДУЭЛИ!', w.name.replace(/[<>&]/g, '')); else { setChamp(w.login); banner('ПОБЕДИТЕЛЬ!', w.name.replace(/[<>&]/g, '')); }
  const c = center(w);
  for (let i = 0; i < 3; i++) setTimeout(() => { if (!zoo.has(w.login)) return; const cc = center(w);
    burst(cc.x, cc.y - 20, 50, { sh: i % 2 ? 'star' : 'petal', add: 0, col: ['#ffd23a', '#ff5a8a', '#4ad0ff', '#7aff6a', '#ffffff', '#c070ff'], s0: 250, s1: 750, life: 1600, g: 500, drag: 1.4, z0: 5, z1: 10 }); }, i * 350);
  flash(c.x, c.y, w.S * 1.2, '#ffd23a'); anim(w.p, 'pop'); setStatus(w, 'dance', WIN_MS);
}
/* ники в ярусах (как в StreamAvatars): ярус даётся один раз при появлении (самый свободный из 4) и больше не меняется — ники не прыгают */
function pickTier(z) { const n = new Array(Math.min(4, 1 + Math.floor(zoo.size / 6))).fill(0); for (const o of zoo.values()) if (o !== z && o.tier != null && o.tier < n.length) n[o.tier]++; const m = Math.min(...n), c = n.map((v, k) => v === m ? k : -1).filter(k => k >= 0); z.tier = pick(c); z.el.querySelector('.n').style.setProperty('--tier', z.tier);
  const hs = [...zoo.values()].filter(o => o !== z && o.tier === z.tier && o.home != null).map(o => o.home); let bh = rnd(EDGE, W - z.S - EDGE), bd = -1;   // «дом» зверька: самая свободная точка на его ярусе ника
  for (let i = 0; i < 40; i++) { const c = rnd(EDGE, W - z.S - EDGE); let m = 1e9; for (const h of hs) m = Math.min(m, Math.abs(h - c)); if (m > bd) { bd = m; bh = c; } }
  z.home = bh; z.x = bh; }
function walkRange(z) { let dl = 1e9, dr = 1e9; for (const o of zoo.values()) if (o !== z && o.tier === z.tier && o.home != null) { const d = o.home - z.home, w = (nickW(z) + nickW(o)) / 2; if (d >= 0) dr = Math.min(dr, d - w); else dl = Math.min(dl, -d - w); }
  return clamp(Math.min(dl, dr) / 2, 30, 260); }
/* выбывший боец: падает, вертится и улетает вверх в звёздах, потом исчезает с облачком; после боя возвращается */
function blastStep(z, now, dt) {
  const t = (now - z.launch) / 800, c = center(z), S = z.S;
  if (t >= 1) {
    burst(c.x, c.y, 26, { col: ['#e8e8f2', '#cfd2e0', '#ffffff'], add: 0, s0: 40, s1: 200, life: 900, drag: 2.5, grow: 1.4, z0: 12, z1: 26, a: .85 });
    burst(c.x, c.y, 24, { sh: 'star', col: ['#ffe14a', '#ffffff', '#ff8ac8', '#7ad8ff'], s0: 200, s1: 560, life: 800, drag: 2.4, z0: 6, z1: 12 });
    flash(c.x, c.y, S * .9, '#ffe9a0'); z.vanished = true; z.el.style.display = 'none'; return;
  }
  statusStep(z, now, dt);
  z.b.style.transformOrigin = '50% 50%'; z.b.style.transform = `rotate(${(90 * ((z.stt && z.stt.dir) || 1) + t * 900).toFixed(0)}deg) scale(${(1 - t * .5).toFixed(2)})`;
  z.el.style.opacity = (1 - t * t * .8).toFixed(2);
  if (Math.random() < dt * 70) Pt({ x: c.x + rnd(-S * .35, S * .35), y: c.y + rnd(-S * .2, S * .3), vx: rnd(-60, 60), vy: rnd(20, 90), sh: 'star', col: pick(['#ffe14a', '#ffffff', '#ff8ac8', '#7ad8ff']), size: rnd(4, 8), life: 550 });
  place(z, t * t * 150, true, now, true);
}
function revive(z) {                                   // конец боя: все (и улетевшие) снова на земле, здоровье как обычно
  const was = z.vanished;
  z.launch = 0; z.out = false; z.vanished = false; z.queue = []; z.el.classList.remove('fighter');
  z.el.style.display = ''; z.el.style.opacity = ''; if (isKO(z) || asleep(z) || frozen(z)) endStatus(z, !isKO(z));
  z.b.style.transform = ''; z.bm = 0; resetBattleState(z); z.hp = hpMax(z); updHp(z);
  if (z.btier != null) { z.btier = null; z.nEl.style.setProperty('--tier', z.tier); } z.lane = null; z.kd = null; z.nwB = 0;   // ник обратно на свой ярус
  if (was) { z.x = clamp(z.x, 30, W - 30 - z.S); z.y = groundY(z); sparkleIn(z, COL[LINES[z.line].type]); anim(z.p, 'spawn'); }
}
const KF = document.createElement('div'); KF.className = 'kf'; document.body.appendChild(KF);
function killFeed(z) {                                 // лента выбывших справа сверху
  const by = z.lastBy && zoo.get(z.lastBy), esc = s => String(s).replace(/[<>&]/g, '');
  const d = document.createElement('div'); d.className = 'kfi';
  d.innerHTML = (by && by !== z ? `<b>${esc(by.name)}</b> выбивает ` : '') + `<i>${esc(z.name)}</i>`;
  KF.appendChild(d); while (KF.children.length > 6) KF.firstChild.remove(); setTimeout(() => d.remove(), 7000);
}
let lastShake = 0;
function shake(now) { if (now - lastShake < 700) return; lastShake = now; document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); }
function setForm(z, stage) {                           // перерисовать облик; лапы остаются на том же месте
  const K = LINES[z.line].st[stage - 1], S = K.size; z.el.style.setProperty('--gap', '0px');
  if (z.S) { z.x += (z.S - S) / 2; z.y += z.S - S; }
  z.K = K; z.S = S; z.el.style.width = z.el.style.height = S + 'px';
  z.v.innerHTML = LINES[z.line].art(stage); formImg(z.line, stage);
  z.sh.style.display = K.mode === 'hop' ? '' : 'none';
  if (K.speed) z.cruise = rnd(...K.speed);
}
function groundY(z) { return FLOOR(z) - rnd(0, BAND); }
function newTarget(z) { if (inB(z)) { const bp = battlePos(z); if (bp != null) { z.tx = clamp(bp + rnd(-30, 30), BATTLE.l, Math.max(BATTLE.l, BATTLE.r - z.S)); z.ty = groundY(z); return; } }   // в бою: стрелки на дистанции, ближники вплотную (battle.js)
  const L = inB(z) ? BATTLE.l : EDGE, R = inB(z) ? BATTLE.r : W - EDGE; const r = inB(z) || z.home == null ? 0 : walkRange(z), cand = () => inB(z) || z.home == null ? rnd(L, Math.max(L, R - z.S)) : clamp(z.home + rnd(-r, r), L, Math.max(L, R - z.S));
  let best = cand(), bs = -1; for (let i = 0; i < 8; i++) { const c = cand(); let m = 1e9; for (const o of zoo.values()) if (o !== z && o.tier === z.tier && !o.vanished) m = Math.min(m, Math.abs((o.hop ? o.hop.x1 : o.x) - c)); if (inB(z) || z.home != null) { if (Math.abs(c - z.x) > 40 || i == 7) { best = c; break; } continue; } if (m > bs) { bs = m; best = c; } }
  z.tx = best; z.ty = groundY(z); }
function remove(z) { SAVED[z.login] = [z.line, z.stage, z.msgs, Date.now(), z.prog || {}]; z.el.remove(); zoo.delete(z.login); }
const ONESHOT = ['pop', 'spawn', 'charge', 'lunge', 'crouch', 'hurt', 'windup', 'recoil', 'land', 'hurtS', 'dodge', 'taunt', 'flex', 'stretch'];
const BODY_PH = new Set(['leap', 'hug', 'approach', 'retreat']);   // фазы атаки, где наклон корпуса (.b) задаёт сама фаза
function anim(el, c) { if (ONESHOT.includes(c)) el.classList.remove(...ONESHOT); else el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }   // одноразовые классы не копятся: иначе поздний в CSS перебивал новый
function center(z) { return { x: z.x + z.S / 2, y: z.y + z.S / 2 - (z.lift || 0) }; }
function mouth(z) { return { x: z.x + z.S * (.5 + .36 * z.facing), y: z.y + z.S * .4 - (z.lift || 0) }; }
function faceDir(z, dir) { z.facing = dir; z.f.style.transform = dir < 0 ? 'scaleX(-1)' : ''; z.ang = dir < 0 ? Math.PI : 0; }
function findByName(n) { n = n.toLowerCase().replace(/^@/, ''); return zoo.get(n) || [...zoo.values()].find(z => z.nameLc === n); }

function say(z, text) {                               // пузырь с сообщением над ником
  text = text.replace(/^\u0001ACTION\s*/, '').replace(/\u0001$/, '').trim(); if (!text) return;
  if (text.length > 90) text = text.slice(0, 89) + '…';
  if (!z.say) { z.say = document.createElement('div'); z.say.className = 'say'; z.el.querySelector('.n').prepend(z.say); }
  z.say.textContent = text; anim(z.say, 'on');
  clearTimeout(z.sayT); z.sayT = setTimeout(() => z.say.classList.remove('on'), Math.min(8000, 3000 + text.length * 60));
}
function sparkleIn(z, col = '#ffffff') { const c = center(z); burst(c.x, c.y, 22, { col: [col, '#ffffff', '#fff6a0'], sh: 'star', s0: 120, s1: 360, life: 650, drag: 3, z0: 5, z1: 11 }); flash(c.x, c.y, z.S * .5, col); }

/* ===== чат и команды ===== */
const RE_ATK = /^!?\s*(?:атаковать|атакую|атака|attack)\s+@?([^\s,.!?;:]+)/i, RE_SWAP = /^!?\s*(?:сменить|смена|change)(?:\s|$)/i,
  RE_HUG = /^!?\s*(?:обнять|обнимаю|обними|обнимашки|hug)\s+@?([^\s,.!?;:]+)/i, RE_BATTLE = /^!?\s*зверобой(?:\s|$|!)/i,
  RE_DUEL = /^!?\s*(?:дуэль|duel)\s+@?([^\s,.!?;:]+)/i, RE_ACCEPT = /^!?\s*(?:принимаю|принять|принял|приняла|да|accept|yes)(?:\s|$|[!.,)])/i, RE_DECLINE = /^!?\s*(?:отказываюсь|отказаться|отказать|отказываю|отказ|нет|decline|no)(?:\s|$|[!.,)])/i;   // да/нет срабатывают только у вызванного, пока висит вызов
let DUELREQ = null, BBT = 0;                              // вызов на дуэль: { from, to, until }
const dlog = (...a) => console.error('ZVLOG', ...a);      // короткий журнал дуэлей: попадает в лог OBS (туда пишутся только ошибки)
const duelHide = now => !!(BATTLE && BATTLE.duel && (BATTLE.phase !== 'end' || now - BATTLE.tend < WIN_MS));   // пока идёт дуэль (и 5 с танца победителя) остальные спрятаны
const PEND = new Map();                                   // новые зрители, пришедшие во время дуэли: появятся после неё
function arrive(login, name, color, now, pres) {          // новый зверёк: сразу или (во время дуэли) в очередь
  if (duelHide(now)) { const p = PEND.get(login) || { name: login, color: '', msgs: 0 }; if (name) p.name = name; if (color) p.color = color; if (pres) p.pres = true; if (!PEND.has(login)) dlog('queue', login); PEND.set(login, p); return null; }
  const z = spawn(login, name || login, color || ''); sparkleIn(z, COL[LINES[z.line].type]); anim(z.p, 'spawn'); return z;
}
function flushPend(now) {                                 // дуэль кончилась: все, кто пришёл во время неё, появляются
  for (const [l, p] of PEND) { PEND.delete(l); if (zoo.has(l)) continue; const z = arrive(l, p.name, p.color, now, p.pres); if (!z) continue; z.pres = !!p.pres; if (p.pres) z.presGen = presGen; z.msgs += p.msgs; z.last = now; tryEvo(z, now); }
}
function tempBanner(big, small) { banner(big, small); clearTimeout(BBT); BBT = setTimeout(() => { if (!BATTLE) BB.style.display = 'none'; }, 8000); }
const isBot = login => BOTS.has(login) || /^justinfan\d+$/.test(login) || /bot$/.test(login);
/* ===== фоллоу-фильтр: зверёк только у тех, кто на канале в фоллоу (Helix, токен Даши moderator:read:followers); сбой API = пускаем всех ===== */
const FOL = /*FOLLOW*/null;
let FOL_INIT = {}; try { FOL_INIT = JSON.parse(localStorage.getItem('zverki_fol') || '{}') || {}; } catch (e) {}   // испорченный кэш не должен ронять оверлей
const folCache = new Map(Object.entries(FOL_INIT)), folQ = new Map(); let folFail = 0, folBusy = 0;
function folTok() { try { const s = JSON.parse(localStorage.getItem('zverki_ftok') || 'null'); if (s && s.exp > FOL.exp) return s; } catch (e) {} return { a: FOL.a, r: FOL.r, exp: FOL.exp }; }
async function folToken() {
  let t = folTok(); if (t.exp > Date.now() + 120000) return t.a;
  const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.r, client_id: FOL.cid }) });
  const j = await r.json(); if (!j.access_token) throw new Error('refresh ' + r.status);
  localStorage.setItem('zverki_ftok', JSON.stringify({ a: j.access_token, r: j.refresh_token, exp: Date.now() + (j.expires_in - 300) * 1000 })); return j.access_token;
}
function folOk(login, tags, info) {
  if (!FOL || login === CH || isMod(login, tags || {})) return true;
  const c = folCache.get(login); if (c && Date.now() - c[1] < 3600000) return c[0];
  const q = folQ.get(login) || {}; folQ.set(login, Object.assign(q, info || {})); return false;
}
async function folRun() {
  if (!FOL || !folQ.size) return;
  const batch = [...folQ.keys()].slice(0, 100), res = {};
  try {
    const tok = await folToken(), H = { Authorization: 'Bearer ' + tok, 'Client-Id': FOL.cid };
    const u = await (await fetch('https://api.twitch.tv/helix/users?' + batch.map(l => 'login=' + encodeURIComponent(l)).join('&'), { headers: H })).json();
    if (!u.data) throw new Error('users');
    const ids = new Map(u.data.map(d => [d.login, d.id])); for (const l of batch) if (!ids.has(l)) res[l] = false;
    const list = [...ids]; let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const [l, id] = list[i++]; const r = await fetch('https://api.twitch.tv/helix/channels/followers?broadcaster_id=' + FOL.uid + '&user_id=' + id, { headers: H }); const j = await r.json(); if (!j.data) throw new Error('fol ' + r.status); res[l] = j.data.length > 0; } }));
    folFail = 0;
  } catch (e) { console.warn('follow check', e.message); if (++folFail >= 3) for (const l of batch) if (!(l in res)) res[l] = true; }
  const now = Date.now();
  for (const [l, v] of Object.entries(res)) { folCache.set(l, [v, folFail >= 3 ? now - 3540000 : now]); const info = folQ.get(l); folQ.delete(l);
    if (v && info) { if (info.pres) presJoin(l); else if (!zoo.get(l)) arrive(l, info.name || l, info.color || '', performance.now()); } }
  try { localStorage.setItem('zverki_fol', JSON.stringify(Object.fromEntries(folCache))); } catch (e) {}
}
if (FOL) setInterval(() => { if (folBusy) return; folBusy = 1; folRun().finally(() => { folBusy = 0; }); }, 1500);   // не запускать новую проверку, пока идёт прошлая (иначе двойные запросы и два обновления одноразового токена)
function presJoin(login) {                             // зритель в списке чата: зверёк появляется сразу, писать не обязательно
  if (isBot(login)) return;
  let z = zoo.get(login);
  if (!z && !folOk(login, null, { pres: true })) return;
  if (!z) { z = arrive(login, login, '', performance.now(), true); if (!z) return; }
  z.pres = true; z.presGen = presGen; z.leaving = false;
}
function presPart(login) {                             // зритель вышел: зверёк исчезает в облачке дыма (во время битвы остаётся до её конца)
  PEND.delete(login);
  const z = zoo.get(login); if (!z) return; z.pres = false;
  if (BATTLE && (BATTLE.ids.has(login) || (BATTLE.duel && BATTLE.duel.set.has(login)))) { z.gone = true; dlog('part during battle', login); return; }   // дуэлянт не исчезает даже на отсчёте
  leave(z);
}
function onChat(login, name, color, text, tags = {}) {
  if (isBot(login)) return;
  text = (text || '').trim();
  if (tags['reply-parent-msg-id']) text = text.replace(/^@\S+\s*/, '');   // ответ через «ответить»: Twitch дописывает «@ник» в начало
  const atk = text.match(RE_ATK), hug = text.match(RE_HUG), swap = RE_SWAP.test(text), now = performance.now();
  let z = zoo.get(login);
  if (!z && !folOk(login, tags, { name, color })) return;
  if (!z) { z = arrive(login, name, color, now); if (!z) { PEND.get(login).msgs++; return; } }   // во время дуэли новичок ждёт в очереди, сообщения считаются
  else if (z.leaving) { z.leaving = false; newTarget(z); }
  z.last = now; z.gone = false;
  if (name && name !== z.name) { z.name = name; z.nameLc = name.toLowerCase(); z.el.querySelector('.nm').textContent = shortN(name); }   // ник с регистром приходит с первым сообщением
  say(z, text);
  if (RE_BATTLE.test(text)) { if (isMod(login, tags)) startBattle(now); return; }
  if (swap) { if (!inB(z) && !z.dh && !isKO(z)) swapTo(z, text.replace(/^!?s*(?:сменить|смена|change)/i, '')); return; }   // из нокаута «сменить» не поднимает
  const du = text.match(RE_DUEL), esc = q => q.name.replace(/[<>&]/g, '');
  const accept = a => { DUELREQ = null; if (!a || a.dh) { tempBanner('ДУЭЛЬ', 'соперника уже нет на поле'); return; }
    clearTimeout(BBT); dlog('duel start', a.login, login); startBattle(now, { a: a.login, b: login, set: new Set([a.login, login]) }); };
  if (du) { const t = findByName(du[1]);
    if (BATTLE) tempBanner('ДУЭЛЬ', 'сейчас уже идёт бой');
    else if (!t || t.dh) tempBanner('ДУЭЛЬ', `зверька «${du[1].replace(/[<>&]/g, '')}» нет на поле`);
    else if (t === z) {}
    else if (DUELREQ && DUELREQ.from === t.login && DUELREQ.to === login && now < DUELREQ.until) accept(t);   // встречный вызов = согласие
    else { DUELREQ = { from: z.login, to: t.login, until: now + 60000 }; dlog('duel req', z.login, t.login); tempBanner('ВЫЗОВ НА ДУЭЛЬ!', `${esc(z)} вызывает ${esc(t)}: «да» или «нет» (60 с)`); }
    return; }
  if (DUELREQ && DUELREQ.to === login && now < DUELREQ.until && (RE_ACCEPT.test(text) || RE_DECLINE.test(text))) {
    const a = zoo.get(DUELREQ.from);
    if (RE_DECLINE.test(text)) { DUELREQ = null; dlog('duel declined', login); tempBanner('ДУЭЛЬ', `${esc(z)} отказывается`); }
    else if (BATTLE) tempBanner('ДУЭЛЬ', 'сейчас уже идёт бой');
    else accept(a);
    return; }          // в бою зверька не сменить
  z.msgs++;
  const tA = atk && findByName(atk[1]), tH = hug && findByName(hug[1]);
  if (atk) { if (!inB(z) && !(tA && inB(tA))) attack(z, tA, now); }            // бойцы дерутся сами, ручные команды их не трогают
  else if (hug) { if (!inB(z) && !(tH && inB(tH))) attack(z, tH, now, 'hug'); }
  else if (!z.atk && !z.evo && !isKO(z)) anim(z.p, 'pop');
  tryEvo(z, now);
}
function swapTo(z, q) {                                 // «сменить» — следующий по кругу; «сменить <имя>» — названная линия
  const l = findLine(q);
  if (l === undefined) return swapForm(z);
  if (!l) { popNum(z, 'не знаю «' + q.trim().slice(0, 16) + '»', 'mis'); return; }
  if (!ownOk(l, z.login)) { popNum(z, LINES[l].names[0] + ' — только у ' + CH, 'mis'); return; }
  if (l === z.line) { popNum(z, 'уже ' + LINES[l].names[z.stage - 1], 'mis'); return; }
  swapForm(z, l);
}
function swapForm(z, want) {                                 // «сменить»: облачко дыма, следующий по кругу зверёк (POOL); у каждого зверька своя прокачка (z.prog), новый начинает с 1-й стадии, если ещё не качался
  const pool = poolFor(z.login), c = center(z), others = pool.filter(l => l !== z.line), nxt = pool[(pool.indexOf(z.line) + 1) % pool.length];
  burst(c.x, c.y, 26, { col: ['#e8e8f2', '#cfd2e0', '#ffffff'], add: 0, s0: 40, s1: 200, life: 900, drag: 2.5, grow: 1.4, z0: 14, z1: 26, a: .85 });
  burst(c.x, c.y, 14, { col: ['#fff6a0', '#ffffff'], sh: 'star', s0: 150, s1: 380, life: 600, drag: 3 });
  if (z.stt) endStatus(z, true);
  z.atk = null; z.evo = null; z.queue = []; z.v.classList.remove('sil');
  z.prog = z.prog || {}; z.prog[z.line] = [z.stage, z.msgs];                       // прокачка у каждого зверька своя: уходя, запоминаем стадию и сообщения
  const nl = want || (others.length ? nxt : z.line), pr = z.prog[nl] || [1, 0];
  z.msgs = pr[1]; setLine(z, nl, pr[0]); anim(z.p, 'spawn');
}

/* ===== эволюция ===== */
const EVO_SW = [520, 820, 1060, 1250, 1400, 1520, 1610, 1680, 1735, 1780, 1815];
function startEvo(z, now) { z.evo = { t0: now, from: z.stage, to: z.stage + 1, i: 0 }; z.hop = null; z.v.classList.add('sil'); z.v.style.setProperty('--gc', COL[LINES[z.line].type]); }
function evoStep(z, now) {
  const e = z.evo, t = now - e.t0, c = center(z), col = COL[LINES[z.line].type];
  while (e.i < EVO_SW.length && t >= EVO_SW[e.i]) { e.i++; setForm(z, e.i % 2 ? e.to : e.from); }
  for (let i = 0; i < 3; i++) { const a = rnd(0, 6.283), r = z.S * rnd(.9, 1.4);           // искры стягиваются к зверьку
    Pt({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, life: 400, size: rnd(4, 9), col: pick([col, '#ffffff', '#fff6b0']), sh: i ? 'glow' : 'star', fadeIn: 1 }); }
  if (t > 400 && Math.random() < .5) Pt({ x: c.x + rnd(-z.S * .4, z.S * .4), y: c.y + z.S * .4, vy: -rnd(120, 260), life: 700, size: rnd(3, 6), col: '#ffffff', sh: 'star', vr: 4 });
  if (t >= 1900) {
    setForm(z, e.to); z.stage = e.to; z.lv.textContent = '★'.repeat(z.stage); z.v.classList.remove('sil'); z.evo = null; z.hp = hpMax(z); updHp(z);
    const c2 = center(z);
    flash(c2.x, c2.y, z.S * 1.1, col);
    burst(c2.x, c2.y, 40, { col: [col, '#ffffff', '#fff6a0'], sh: 'star', s0: 200, s1: 620, life: 900, drag: 2.6, z0: 6, z1: 14 });
    burst(c2.x, c2.y, 30, { col: [col, '#ffffff'], s0: 100, s1: 500, life: 700, drag: 2, z0: 8, z1: 18 });
    anim(z.p, 'spawn');
    const b = document.createElement('div'); b.className = 'evo';
    b.innerHTML = `<small>Эволюция!</small>${LINES[z.line].names[z.stage - 1]}`; b.style.left = c2.x + 'px'; b.style.top = (z.y - 80) + 'px'; b.style.setProperty('--gc', col);
    document.body.appendChild(b); setTimeout(() => b.remove(), 2600);
    if (z.queue.length) { const n = z.queue.shift(); attack(z, n.t, now, n.kind); }
  }
}

/* ===== атаки ===== */
// kind = 'hug' для обнимашек, иначе атака своего типа
function attack(a, t, now, kind, force) {               // force — приём задан заранее (буйство Танца лепестков)
  if (a.dh || (t && t.dh)) return;                      // спрятанные на время дуэли не дерутся
  if (!t || t === a || !zoo.has(t.login) || isKO(a)) return;
  if (frozen(a) || asleep(a)) return;                    // во льду (свои существа) или задремал — не атакует
  if (kind !== 'hug' && isKO(t)) return;                // лежачего не бьют (а обнять можно)
  if (a.atk || a.evo) { if (a.queue.length < 6) a.queue.push({ t, kind }); return; }
  a.hop = null; a.leaving = false; a.b.style.transform = '';
  const mv = kind === 'hug' ? null : prepAttack(a, t, force || pickSmart(a, t), now);   // приём из игр, выбранный с умом; точность, Защита цели (battle.js)
  const type = kind || mv.fx, close = MELEE.has(type) || type === 'hug';
  let phase = close ? 'approach' : type === 'self' ? 'self' : 'charge', rx = null;
  if (phase === 'charge') { rx = retreatTarget(a, t); if (rx != null) phase = 'retreat'; }   // стрелок сначала отходит на дистанцию
  a.atk = { t, type, mv, phase, t0: now, t1: now, rx, pw: (mv && mv.pw) || a.stage,
    leap: type === 'slam' && (!MOVES[a.line] || (mv && (mv.big || (mv.bp || 0) >= 100))) };   // прыжок сверху только у мощных таранов; остальные бьют плечом по земле
  if (inB(a) && mv && !(mv.nHits > 1) && (type === 'slash' || type === 'rush' || type === 'bite') && Math.random() < (BATTLE.duel ? .55 : .35))
    a.atk.combo = Math.random() < .4 ? 3 : 2;            // серия из 2–3 ударов; урон приёма делится между ними, баланс тот же
  if (type !== 'self') { if (kind !== 'hug') t.lastBy = a.login; t.hop = null; t.stunUntil = Math.max(t.stunUntil || 0, now + 2500); }
  if (phase === 'charge' || phase === 'self') anim(a.p, 'charge');
  popMove(a, mv);
}
function endAtk(z, now) {
  if (z.atk && z.atk.mv && z.atk.mv.recharge) { z.stunUntil = now + period(z); popNum(z, 'перезарядка', 'rec'); }   // после Гига-удара надо отдышаться (в бою это ещё одна атака паузы, battle.js)
  z.atk = null; z.pauseUntil = now + 350; newTarget(z);
  while (z.queue.length) { const n = z.queue.shift(); if (zoo.has(n.t.login) && (n.kind === 'hug' || !isKO(n.t))) { attack(z, n.t, now, n.kind); break; } }
}
function heal(a, t) {                                  // обнимашки: сердечки, +30% здоровья обоим, поднимают из нокаута
  const c = center(t), ca = center(a), mx = (c.x + ca.x) / 2, my = Math.min(a.y, t.y) + 10;
  burst(mx, my, 18, { sh: 'heart', col: ['#ff5a8a', '#ff8ab0', '#ffc0d8'], edge: '#ffffff', add: 0, s0: 120, s1: 340, life: 1200, drag: 2.4, g: -60, z0: 8, z1: 14 });
  flash(mx, my, 60, '#ff8ab0');
  if (isKO(t)) endStatus(t);
  for (const q of [a, t]) { const add = Math.round(hpMax(q) * .3); q.hp = Math.min(hpMax(q), q.hp + add); updHp(q); popNum(q, '+' + add, 'heal'); }
}
function popNum(z, txt, cls) { const c = center(z), d = document.createElement('div'); d.className = 'dmg ' + cls; d.textContent = txt;
  d.style.left = (c.x + rnd(-10, 10)) + 'px'; d.style.top = (z.y - (z.lift || 0) - 6 - lblOff(z, 'pn')) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1300); }
function lblOff(z, k) {                                 // подписи подряд над одним бойцом встают друг над другом, а не в одну кучу
  const now = performance.now(), T = k + 'T', N = k + 'N';
  z[N] = now - (z[T] || 0) < 700 ? ((z[N] || 0) + 1) % 3 : 0; z[T] = now; return z[N] * 30 + (z.btier || 0) * 26; }
function attackStep(z, now, dt) {
  const A = z.atk, t = A.t;
  if (!zoo.has(t.login) || t.vanished || now - A.t0 > 9000) { endAtk(z, now); return 0; }
  const ac = center(z), tc = center(t), dir = tc.x >= ac.x ? 1 : -1, col = COL[A.type];
  if (A.phase !== 'leap' && A.phase !== 'retreat') faceDir(z, dir);
  if (A.type !== 'self') t.stunUntil = Math.max(t.stunUntil, now + 300);
  switch (A.phase) {
    case 'retreat': return retreatStep(z, A, now, dt);
    case 'self': return selfStep(z, A, now, dt);
    case 'approach': {                                   // ближний бой: подбежать вплотную, ноги на одной линии
      if (A.type !== 'hug') { if (!A.wind) { A.wind = now + 150; anim(z.p, 'windup'); } if (now < A.wind) return 0; }   // замах перед рывком
      const gap = A.type === 'slam' && A.leap ? 70 : A.type === 'hug' ? -Math.min(z.S, t.S) * .28 : -16;
      const gx = clamp(tc.x - dir * (t.S / 2 + z.S / 2 + gap) - z.S / 2, 30, W - z.S - 30), gy = clamp(t.y + t.S - z.S, 0, FLOOR(z));
      const dx = gx - z.x, dy = gy - z.y, d = Math.hypot(dx, dy), dash = A.type !== 'hug';
      if (dash && now - (A.ghost || 0) > 40) { A.ghost = now; Pt({ sh: 'img', img: formImg(z.line, z.stage), flip: dir < 0, x: ac.x, y: ac.y, size: z.S, life: 220, a: .42, add: 1 });   // рывок: послеобразы, линии скорости, пыль из-под лап
        for (let i = 0; i < 2; i++) Pt({ x: ac.x - dir * z.S * rnd(.2, .6), y: ac.y + rnd(-z.S * .35, z.S * .3), vx: -dir * rnd(250, 480), vy: 0, sh: 'spark', col: '#ffffff', size: rnd(1.6, 2.6), life: 170, a: .7 });
        Pt({ x: ac.x - dir * z.S * .25, y: z.y + z.S * .96, vx: -dir * rnd(40, 120), vy: -rnd(10, 40), col: '#cdbfa6', add: 0, a: .4, size: rnd(8, 13), grow: 1.4, life: 420, drag: 2 }); }
      if (d < 10) {
        if (A.type === 'slash' || A.type === 'rush' || A.type === 'bite' || (A.type === 'slam' && !A.leap)) { A.phase = 'strike'; A.t1 = now; anim(z.p, 'lunge'); z.b.style.transform = ''; }
        else if (A.type === 'playrough') { A.phase = 'brawl'; A.t1 = now; }
        else if (A.type === 'hug') { A.phase = 'hug'; A.t1 = now; if (!isKO(t)) faceDir(t, -dir); }
        else { A.phase = 'leap'; A.t1 = now; A.x0 = z.x; A.y0 = z.y; anim(z.p, 'crouch'); z.b.style.transform = ''; }
        return 0;
      }
      const sp = A.type === 'rush' ? 1400 : A.type === 'slash' || A.type === 'bite' ? 1100 : A.type === 'hug' ? 450 : A.type === 'playrough' ? 800 : A.leap ? 600 : 900, step = Math.min(d, sp * dt); z.x += dx / d * step; z.y += dy / d * step;
      if (dash) { z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = 'rotate(10deg) scale(1.05,.95)'; }   // корпус низко и вперёд, без подпрыгиваний
      return 0;
    }
    case 'strike': {                                     // когти / рывок / укус (moves.js: strikeFx)
      if (A.hs && now < A.hs) { A.t1 += dt * 1000; return 0; }   // стоп-кадр: оба замирают на миг удара
      const n = A.combo || 1, e = now - A.t1, k = A.hitN || 0, ht = 150 + k * 210;
      if (n > 1 && k > 0 && k < n) { const gx = clamp(tc.x - dir * (t.S / 2 + z.S / 2 - 16) - z.S / 2, 30, W - z.S - 30); z.x += (gx - z.x) * Math.min(1, dt * 14); }   // в серии держится вплотную за отлетающей целью
      if (k < n && e > ht - 90 && A.fxN !== k) { A.fxN = k; strikeFx(z, t, dir, A); if (k) anim(z.p, 'lunge'); }
      if (k < n && e > ht) { A.hitN = k + 1;
        if (!k && t.atk && t.atk.t === z && MELEE.has(t.atk.type) && (t.atk.phase === 'strike' || t.atk.phase === 'approach')) clashFx(z, t, dir, now);   // лоб в лоб
        hit(t, A.type, dir, A.pw, k < n - 1, z, 1 / n, A.mv); A.hs = t.hs = now + (A.mv && A.mv.big ? 110 : 70) + (n > 1 && k === n - 1 ? 60 : 0);
        if (A.type === 'slam') { slamFx(z, t, Math.max(1, A.pw - 1)); t.kb = { vx: dir * 380, until: now + 260 }; }   // удар плечом: пыль, камешки, цель отъезжает
        if (n > 1 && k === n - 1) popNum(z, '×' + n + ' КОМБО!', 'buf'); }
      if (e > 520 + (n - 1) * 210) endAtk(z, now);
      return 0;
    }
    case 'brawl': return brawlStep(z, t, A, now, dt, dir);
    case 'leap': {                                       // таран сверху: присел → прыжок дугой → удар о землю
      const T0 = 160, dur = 520, k = (now - A.t1 - T0) / dur;
      if (k < 0) return 0;
      const gx = clamp(t.x + t.S / 2 - z.S / 2 - dir * t.S * .18, 30, W - z.S - 30), gy = clamp(t.y + t.S - z.S, 0, FLOOR(z)), e = Math.min(1, k);
      z.x = A.x0 + (gx - A.x0) * e; z.y = A.y0 + (gy - A.y0) * e;
      if (k >= 1) { if (!A.hit) { A.hit = 1; hit(t, 'slam', dir, A.pw, false, z, 1, A.mv); slamFx(z, t, A.pw); t.hs = now + 90; anim(z.p, 'land'); } if (k > 1.5) endAtk(z, now); return 0; }
      z.b.style.transform = `rotate(${(Math.sin(e * Math.PI) * 12).toFixed(1)}deg)`;   // в .f: «вперёд» по направлению взгляда
      return Math.sin(e * Math.PI) * (70 + A.pw * 15);
    }
    case 'charge': {                                     // замах: энергия стягивается к пасти
      const m = mouth(z);
      for (let i = 0; i < 2 + A.pw; i++) { const a = rnd(0, 6.283), r = z.S * rnd(.5, .9);
        Pt({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.2, vy: -Math.sin(a) * r * 3.2, life: 300, size: rnd(3, 7), col: pick([col, '#ffffff']), fadeIn: 1 }); }
      const chg = (A.mv && A.mv.charge) || 380;            // Солнечный луч, Гиперлуч, Гром… заряжаются дольше
      Pt({ x: m.x, y: m.y, size: 10 + A.pw * 4 + (now - A.t1) / 25, col, life: 60, a: .8 });
      if (chg > 380 && Math.random() < .5) { const a = rnd(0, 6.283), r = z.S * rnd(1, 1.6); Pt({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.2, vy: -Math.sin(a) * r * 2.2, life: 420, size: rnd(5, 10), col: pick([col, '#ffffff']), sh: 'star', fadeIn: 1, vr: 6 }); }
      if (now - A.t1 > chg) { A.phase = 'cast'; A.t1 = now; CUR_MV = A.mv; A.dur = launch(z, t, A.type, A.pw); CUR_MV = null; anim(z.p, 'recoil'); }   // отдача корпуса при выстреле
      return 0;
    }
    case 'cast': if (now - A.t1 > A.dur) endAtk(z, now); return 0;
    case 'hug': {                                        // обнимашки: прижимаются друг к другу, покачиваются, летят сердечки
      const e = now - A.t1, sq = Math.sin(Math.min(1, e / 1800) * Math.PI), w = 1 + .07 * sq * (1 + .4 * Math.sin(e / 95));
      for (const [q, d] of [[z, dir], [t, -dir]]) { if (q === t && isKO(t)) continue;
        q.b.style.transformOrigin = '50% 100%'; q.b.style.transform = `rotate(${(d * q.facing * 9 * sq).toFixed(1)}deg) scale(${(2 - w).toFixed(3)},${w.toFixed(3)})`; }
      const mx = (ac.x + tc.x) / 2, my = Math.min(z.y, t.y);
      if (Math.random() < dt * 10) Pt({ x: mx + rnd(-22, 22), y: my + rnd(0, 24), vx: rnd(-40, 40), vy: -rnd(60, 130), sh: 'heart', col: pick(['#ff5a8a', '#ff8ab0', '#ff3a6a']), edge: '#ffffff', add: 0, size: rnd(8, 13), life: 1500, vr: rnd(-1.5, 1.5) });
      if (!A.hit && e > 700) { A.hit = 1; heal(z, t); }
      if (e > 1800) { t.b.style.transform = ''; t.stunUntil = now + 250; endAtk(z, now); }
      return 0;
    }
  }
  return 0;
}

// выпуск атаки дальнего боя; возвращает, сколько мс атакующий ещё «держит» атаку
function launch(a, t, type, pw) {
  const m = mouth(a), tc = center(t), dir = tc.x >= m.x ? 1 : -1, base = Math.atan2(tc.y - m.y, tc.x - m.x);
  flash(m.x, m.y, 18 + pw * 6, COL[type]); SH_SRC = a; SH_FR = 1;
  switch (type) {
    case 'foxfire': SH_FR = 1 / (pw + 1); for (let i = 0; i < pw + 1; i++) shot({ type, pw, t, x: m.x, y: m.y, delay: i * 130, hold: a, speed: 620, turn: 3, vx: Math.cos(base - .9 + i * .9) * 500, vy: Math.sin(base - .9 + i * .9) * 500 - 200, size: 16 + pw * 3 }); return 130 * pw + 150;
    case 'leaf': { const n = [0, 4, 6, 9][pw]; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const a2 = base + (i - (n - 1) / 2) * .32 - .5;
      shot({ type, pw, t, x: m.x, y: m.y, delay: i * 45, hold: a, speed: rnd(780, 920), turn: 2.6, vx: Math.cos(a2) * 700, vy: Math.sin(a2) * 700, size: 14 + pw * 2, spin: rnd(10, 16) * (Math.random() < .5 ? -1 : 1) }); } return 45 * n + 120; }
    case 'shadow': shot({ type, pw, t, x: m.x, y: m.y, speed: 520, turn: 4, vx: dir * 300, vy: -150, size: 20 + pw * 8 }); return 250;
    case 'star': { const n = [0, 2, 3, 5][pw]; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const sx = tc.x - dir * rnd(250, 520) + rnd(-80, 80), sy = -60 - i * 90;
      shot({ type, pw, t, x: sx, y: sy, delay: i * 110, speed: 1150, turn: 5, vx: (tc.x - sx) * .5, vy: 900, size: 16 + pw * 3 }); } return 300; }
    case 'ice': { const n = [0, 1, 3, 5][pw]; SH_FR = 1 / n; for (let i = 0; i < n; i++) { const a2 = base + rnd(-.12, .12);
      shot({ type, pw, t, x: m.x, y: m.y, delay: i * 90, hold: a, speed: 1350, turn: 8, vx: Math.cos(a2) * 1300, vy: Math.sin(a2) * 1300, size: 14 + pw * 2 }); } return 90 * n + 100; }
    case 'bolt': boltFx(a, t, pw); return 520;
    case 'water': case 'dragon': beamFx(a, t, type, pw); return 700;
    case 'wind': tornadoFx(a, t, pw); return 300;
    case 'psy': psyFx(a, t, pw); return 450;
  }
  return launch2(a, t, type, pw);                       // новые приёмы (moves.js)
}

/* снаряды с самонаведением */
function shot(o) { fxs.push(Object.assign({ src: SH_SRC, frac: SH_FR, mv: CUR_MV, age: 0, delay: 0, turn: 4, size: 14, rot: 0, spin: 0, update: shotUpdate, draw: shotDraw }, o)); }
function shotUpdate(dt) {
  this.age += dt * 1000;
  if (this.age < this.delay) { if (this.orbit && zoo.has(this.orbit.src.login)) { orbitPos(this, dt); this.wait = 0; return true; } if (this.hold && zoo.has(this.hold.login)) { const m = mouth(this.hold); this.x = m.x; this.y = m.y; } this.wait = 1; return true; }
  this.wait = 0;
  if (!zoo.has(this.t.login) || this.age > 5000) { burst(this.x, this.y, 8, { col: COL[this.type], life: 300 }); return false; }
  const c = center(this.t), dx = c.x - this.x, dy = c.y - this.y, d = Math.hypot(dx, dy);
  if (d < 20 + this.t.S * .22) { hit(this.t, this.type, dx >= 0 ? 1 : -1, this.pw, false, this.src, this.frac, this.mv); return false; }
  const sp = this.speed, k = Math.min(1, this.turn * dt * (1 + 260 / Math.max(40, d)));
  this.vx += (dx / d * sp - this.vx) * k; this.vy += (dy / d * sp - this.vy) * k;
  const v = Math.hypot(this.vx, this.vy) || 1; this.vx = this.vx / v * sp; this.vy = this.vy / v * sp;
  this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.spin * dt;
  const x = this.x, y = this.y, s = this.size;
  switch (this.type) {                                    // шлейфы
    case 'foxfire': Pt({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-30, 30), vy: -rnd(30, 90), size: s * rnd(.7, 1), col: pick(['#ff7a20', '#ffb030']), life: 320, grow: -.6 });
      if (Math.random() < .5) Pt({ x, y, vx: rnd(-60, 60), vy: -rnd(60, 160), size: 2.5, col: '#ffe080', sh: 'dot', life: 500 }); break;
    case 'leaf': if (Math.random() < .6) Pt({ x, y, size: rnd(2, 4), col: '#c8ff9a', sh: 'dot', life: 280 }); break;
    case 'shadow': Pt({ x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-20, 20), vy: rnd(-20, 20), size: s * rnd(.8, 1.2), col: '#1c0838', add: 0, a: .55, grow: .8, life: 520 });
      Pt({ x, y, size: s * .7, col: '#a066ff', life: 260, a: .6 }); break;
    case 'star': Pt({ x, y, size: s * .8, col: '#ffd84a', life: 380, a: .7 }); if (Math.random() < .7) Pt({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), size: rnd(3, 6), col: pick(['#ffffff', '#fff6a0', '#ffd0f0']), sh: 'star', life: 600, vr: 5, vy: rnd(-20, 40) }); break;
    case 'ice': Pt({ x, y, size: s * .6, col: '#9ae8ff', life: 220, a: .7 }); if (Math.random() < .6) Pt({ x: x + rnd(-5, 5), y: y + rnd(-5, 5), size: rnd(2, 3.5), col: '#ffffff', sh: 'star', life: 450, vy: 30 }); break;
    default: shotTrail2(this, x, y, s, dt);
  }
  return true;
}
function shotDraw() {
  if (this.wait) return;
  const x = this.x, y = this.y, s = this.size, ang = Math.atan2(this.vy, this.vx);
  g2.save(); g2.translate(x, y);
  switch (this.type) {
    case 'foxfire': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ff6a10'), -s * 1.6, -s * 1.6, s * 3.2, s * 3.2); g2.drawImage(spr('#ffd040'), -s * .8, -s * .9, s * 1.6, s * 1.6);
      g2.drawImage(spr('#4ab0ff'), -s * .35, -s * .2, s * .7, s * .7); break;
    case 'leaf': g2.rotate(this.rot); g2.scale(s / 10, s / 10); g2.fillStyle = '#5fcf3a'; g2.fill(SH.leaf); g2.strokeStyle = '#1f6a1a'; g2.lineWidth = 1.2; g2.stroke(SH.leaf);
      g2.beginPath(); g2.moveTo(-8, 0); g2.lineTo(8, 0); g2.stroke(); break;
    case 'shadow': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#9a50ff'), -s * 1.5, -s * 1.5, s * 3, s * 3); g2.globalCompositeOperation = 'source-over';
      g2.fillStyle = '#12041e'; g2.beginPath(); g2.arc(0, 0, s * .55, 0, 6.283); g2.fill(); g2.strokeStyle = '#d0a0ff'; g2.lineWidth = 2; g2.stroke(); break;
    case 'star': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#ffc830'), -s * 1.4, -s * 1.4, s * 2.8, s * 2.8); g2.globalCompositeOperation = 'source-over';
      g2.rotate(this.age / 120); g2.scale(s / 10, s / 10); g2.fillStyle = '#fff3a0'; g2.fill(SH.star5); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1.2; g2.stroke(SH.star5); break;
    case 'ice': g2.globalCompositeOperation = 'lighter'; g2.drawImage(spr('#5ad0ff'), -s, -s, s * 2, s * 2); g2.globalCompositeOperation = 'source-over';
      g2.rotate(ang); g2.scale(s / 8, s / 8); g2.fillStyle = '#d8f8ff'; g2.fill(SH.shard); g2.strokeStyle = '#ffffff'; g2.lineWidth = 1; g2.stroke(SH.shard); break;
    default: shotDraw2(this, s, ang);
  }
  g2.restore();
}

/* молния: три вспышки, ответвления, искры на обоих концах */
function boltFx(a, t, pw) {
  const mv = CUR_MV;
  fxs.push({ age: 0, next: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login) || !zoo.has(a.login)) return false;
    if (this.age >= this.next) { this.next += 85; const m = mouth(a), c = center(t);
      this.main = boltPath(m, c, 60 + pw * 10); this.br = [];
      for (let i = 0; i < pw + 1; i++) { const p = this.main[Math.floor(rnd(.2, .8) * this.main.length)];
        this.br.push(boltPath(p, { x: p.x + rnd(-120, 120), y: p.y + rnd(-90, 90) }, 30, 4)); }
      burst(c.x, c.y, 6 + pw * 3, { sh: 'spark', col: ['#fff8b0', '#ffffff', '#ffe14a'], s0: 300, s1: 800, life: 260, z0: 2, z1: 4 }); }
    if (!this.hit) { this.hit = 1; hit(t, 'bolt', center(t).x >= center(a).x ? 1 : -1, pw, false, a, 1, mv); }
    return this.age < 500;
  }, draw() {
    const fade = 1 - this.age / 500, w = 3 + pw * 1.5;
    if (Math.floor(this.age / 42) % 2 && this.age > 120) return;   // мерцание
    g2.save(); g2.globalAlpha = fade; strokeBolt(this.main, '#ffe14a', w); for (const b of this.br) strokeBolt(b, '#ffe14a', w * .5); g2.restore();
  } });
}
/* струя / луч: вода, драконье пламя, Огнемёт, Гидронасос, Солнечный луч, Гиперлуч… (палитры BEAM в moves.js) */
function beamFx(a, t, type, pw) {
  const B = BEAM[type], mv = CUR_MV;
  fxs.push({ age: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login) || !zoo.has(a.login)) return false;
    const o = mouth(a), c = center(t), dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx); this.o = o; this.c = c;
    if (this.age < B.dur) {
      const n = B.n[0] + pw * B.n[1];
      for (let i = 0; i < n; i++) { const spd = rnd(1150, 1500), a2 = ang + rnd(-B.sp, B.sp), life = d / spd * 1000 * rnd(.95, 1.15) * (B.grow ? 1.1 : 1);
        Pt({ x: o.x, y: o.y, vx: Math.cos(a2) * spd, vy: Math.sin(a2) * spd + (B.up || 0), life, size: rnd(B.sz[0], B.sz[1]) + pw * B.k, col: pick(B.cols), grow: B.grow || 0, a: .85 }); }
      beamSpray(type, c, dx / d, t);
    }
    if (!this.hit && this.age > 200) { this.hit = 1; hit(t, type, dx >= 0 ? 1 : -1, pw, false, a, 1, mv); }
    return this.age < B.dur + 140;
  }, draw() {
    if (!B.ray || !this.o || this.age > B.dur) return;
    const k = Math.min(1, this.age / 120) * (1 - Math.max(0, (this.age - B.dur + 160) / 160)), w = B.w + pw * 3;
    g2.save(); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round';
    for (const [lw, col, al] of [[w * 2.6, B.ray, .22], [w * 1.4, B.ray, .5], [w * .55, '#ffffff', .95]]) { g2.globalAlpha = al * k; g2.strokeStyle = col; g2.lineWidth = lw * (1 + .08 * Math.sin(this.age / 30)); g2.beginPath(); g2.moveTo(this.o.x, this.o.y); g2.lineTo(this.c.x, this.c.y); g2.stroke(); }
    g2.globalAlpha = k; g2.drawImage(spr(B.ray), this.o.x - w * 2, this.o.y - w * 2, w * 4, w * 4); g2.restore();
  } });
}
/* вихрь, идёт по земле к цели и подхватывает её */
function tornadoFx(a, t, pw) {
  const m = mouth(a), mv = CUR_MV, tcol = (mv && mv.col) || '#d8f6ff';
  fxs.push({ age: 0, x: m.x, y: a.y + a.S, ph: 0, update(dt) {
    this.age += dt * 1000; this.ph += dt * 14;
    if (!zoo.has(t.login)) return false;
    const gx = t.x + t.S / 2, gy = t.y + t.S, dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy);
    this.h = 70 + pw * 30;
    if (d < 18 || this.age > 3500) { hit(t, 'wind', dx >= 0 ? 1 : -1, pw, false, a, 1, mv); return false; }
    const step = Math.min(d, 720 * dt); this.x += dx / d * step; this.y += dy / d * step;
    for (let i = 0; i < 3 + pw; i++) { const hh = rnd(0, this.h), r = 8 + hh * .45, an = rnd(0, 6.283);
      Pt({ x: this.x + Math.cos(an) * r, y: this.y - hh, vx: -Math.sin(an) * 260 + dx / d * 200, vy: -rnd(30, 90), sh: 'spark', col: pick(['#e8fbff', '#b8ecff', '#ffffff']), size: rnd(2, 3.5), life: 260, a: .9 }); }
    if (Math.random() < .4) Pt({ x: this.x + rnd(-14, 14), y: this.y, vx: rnd(-60, 60), vy: -rnd(20, 60), col: '#d8d0c0', add: 0, a: .35, size: rnd(8, 14), grow: 1.4, life: 500 });
    return true;
  }, draw() {
    g2.save(); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const hh = this.h * k / 8, rx = 8 + hh * .45, y = this.y - hh;
      g2.strokeStyle = hexA(tcol, .22 + .05 * (k % 3)); g2.lineWidth = 3 + (k % 2) * 2; g2.beginPath();
      g2.ellipse(this.x + Math.sin(this.ph + k * .7) * 6, y, rx, rx * .28, 0, this.ph + k, this.ph + k + 4.2); g2.stroke(); }
    g2.restore();
  } });
}
/* телекинез: розовый поток, цель поднимается, трясётся и шлёпается вниз */
function psyFx(a, t, pw) {
  const mv = CUR_MV;
  fxs.push({ age: 0, update(dt) {
    this.age += dt * 1000;
    if (!zoo.has(t.login)) return false;
    if (zoo.has(a.login) && this.age < 420) { const o = mouth(a), c = center(t);
      for (let i = 0; i < 3 + pw; i++) { const k = Math.random(), x = o.x + (c.x - o.x) * k, y = o.y + (c.y - o.y) * k + Math.sin(k * 12 + this.age / 40) * 14;
        Pt({ x, y, size: rnd(4, 9), col: pick(['#ff6ad8', '#ffb0f0', '#ffffff']), life: 260, sh: Math.random() < .3 ? 'star' : 'glow', vr: 5 }); } }
    if (!this.st && this.age > 200) { this.st = 1; if ((mv && mv.miss) || t.shield) { this.hit = 1; hit(t, 'psy', 1, pw, true, a, 1, mv); } else setStatus(t, 'tk', 1300, { pw, src: a }); }   // промах/Защита — не поднимает
    if (!this.hit && this.age > 1000) { this.hit = 1; hit(t, 'psy', 1, pw, true, a, 1, mv); }   // урон в момент броска (раньше считался в статусе цели и терялся, если цель сама атаковала)
    return this.age < 1050;
  }, draw() {} });
}
/* разрезы когтями */
function clawFx(t, dir, pw, mv = {}) {
  const n = mv.nHits || pw + 1, c0 = center(t), R = t.S * .62, blue = pw === 3, mc = mv.col;   // Яростные царапки: 2–5 ударов
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; return this.age < 520; }, draw() {
    g2.save(); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const dl = i * 45, p = clamp((this.age - dl) / 110, 0, 1), fade = clamp(1 - (this.age - dl - 150) / 260, 0, 1);
      if (p <= 0 || fade <= 0) continue;
      const off = (i - (n - 1) / 2) * 15, x0 = c0.x - dir * R * .8 + off, y0 = c0.y - R * .85, x1 = c0.x + dir * R * .75 + off, y1 = c0.y + R * .7, cx = c0.x + dir * R * .45 + off, cy = c0.y - R * .45;
      const pts = []; for (let k = 0; k <= 16 * p; k++) { const u = k / 16; pts.push({ x: (1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, y: (1 - u) ** 2 * y0 + 2 * (1 - u) * u * cy + u * u * y1, w: Math.sin(u * Math.PI) }); }
      for (const [lw, cc, al] of [[16, mc || (blue ? '#3ab8ff' : '#ff4a4a'), .3], [8, mc || (blue ? '#9ae8ff' : '#ff9a9a'), .6], [3.2, '#ffffff', 1]]) {
        g2.globalAlpha = al * fade; g2.strokeStyle = cc;
        for (let k = 1; k < pts.length; k++) { g2.lineWidth = lw * (.25 + pts[k].w); g2.beginPath(); g2.moveTo(pts[k - 1].x, pts[k - 1].y); g2.lineTo(pts[k].x, pts[k].y); g2.stroke(); } }
    }
    g2.restore();
  } });
}
/* удар о землю: пыль, камни, (кристаллы у 3-й стадии) */
function slamFx(a, t, pw) {
  const x = t.x + t.S / 2, y = t.y + t.S;
  for (let i = 0; i < 16 + pw * 6; i++) { const s = Math.random() < .5 ? -1 : 1;
    Pt({ x: x + rnd(-20, 20), y: y - rnd(0, 10), vx: s * rnd(120, 420), vy: -rnd(10, 90), drag: 2.5, col: pick(['#cdb894', '#a89070', '#e2d4b8']), add: 0, a: .75, size: rnd(12, 22), grow: 1.6, life: rnd(600, 1000) }); }
  for (let i = 0; i < 6 + pw * 4; i++) Pt({ x: x + rnd(-20, 20), y: y - 10, vx: rnd(-280, 280), vy: -rnd(300, 650), g: 1500, sh: 'rock', col: pick(['#8a929e', '#6e7682', '#a8b0bc']), edge: '#2a3038', add: 0, size: rnd(4, 8), vr: rnd(-10, 10), life: 900 });
  if (pw === 3) for (let i = 0; i < 8; i++) Pt({ x, y: y - 20, vx: rnd(-300, 300), vy: -rnd(300, 600), g: 1300, sh: 'shard', col: '#8ae6ff', edge: '#ffffff', add: 0, size: rnd(5, 8), vr: rnd(-12, 12), life: 900 });
  flash(x, y - t.S * .4, t.S * .9, '#ffe0a0');
}

/* ===== попадание и состояния ===== */
const STATUS = { foxfire: ['burn', 1400], dragon: ['burn', 1500], water: ['wet', 1300], bolt: ['shock', 900], leaf: ['leafy', 700], shadow: ['shade', 1300], star: ['dizzy', 1900], slam: ['squash', 650], slash: ['cut', 400], wind: ['spin', 1000], ice: ['frozen', 1500] };
function hit(t, type, dir, pw, noStatus, src, frac = 1, mv = null) {
  if (!zoo.has(t.login) || isKO(t) || t.dh) return;           // спрятанного на время дуэли летящие снаряды не бьют
  if (preHit(t, type, dir, src, mv)) return;               // промах или Защита (battle.js)
  const c = center(t), col = COL[type], now = performance.now();
  flash(c.x, c.y, t.S * .55, col);
  switch (type) {
    case 'foxfire': burst(c.x, c.y, 18 + pw * 8, { col: ['#ff6a10', '#ffb030', '#ffe080'], s0: 120, s1: 420, life: 600, drag: 2, g: -300, z0: 8, z1: 16 }); burst(c.x, c.y, 12, { sh: 'dot', col: '#ffe080', s0: 150, s1: 450, life: 700, g: -200, z0: 1.5, z1: 3 }); break;
    case 'dragon': burst(c.x, c.y, 24 + pw * 8, { col: ['#a060ff', '#ff60d0', '#6a80ff', '#ffffff'], s0: 140, s1: 480, life: 650, drag: 2, g: -250, z0: 9, z1: 18 }); break;
    case 'water': burst(c.x, c.y, 26 + pw * 6, { sh: 'dot', add: 0, col: ['#6ac0ff', '#bfe8ff', '#ffffff'], s0: 150, s1: 500, life: 800, g: 1300, z0: 2.5, z1: 6 }); break;
    case 'bolt': burst(c.x, c.y, 18 + pw * 6, { sh: 'spark', col: ['#fff8b0', '#ffffff', '#ffe14a'], s0: 400, s1: 1000, life: 300, z0: 2, z1: 4.5 }); break;
    case 'leaf': burst(c.x, c.y, 10 + pw * 5, { sh: 'leaf', add: 0, col: ['#5fcf3a', '#8ae05a', '#3a9a2a'], edge: '#1f6a1a', s0: 150, s1: 380, life: 1100, g: 260, drag: 2.5, z0: 6, z1: 10 });
      if (pw === 3) burst(c.x, c.y, 10, { sh: 'petal', add: 0, col: ['#ff92c4', '#ffc0e0'], s0: 120, s1: 320, life: 1200, g: 200, drag: 2.5, z0: 5, z1: 8 }); break;
    case 'shadow': for (let i = 0; i < 24; i++) { const a = rnd(0, 6.283), r = t.S * rnd(.8, 1.2);
        Pt({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, life: 240, col: '#b080ff', size: rnd(5, 9), fadeIn: 1 }); }
      burst(c.x, c.y, 16 + pw * 6, { col: '#1c0838', add: 0, a: .6, s0: 60, s1: 260, life: 900, drag: 2, grow: 1.5, z0: 12, z1: 22 });
      burst(c.x, c.y, 14, { col: ['#a066ff', '#e0c0ff'], s0: 200, s1: 520, life: 500, drag: 2 }); break;
    case 'star': burst(c.x, c.y, 16 + pw * 6, { sh: 'star', col: ['#fff6a0', '#ffffff', '#ffd0f0', '#a0e0ff'], s0: 150, s1: 520, life: 800, drag: 2.5, z0: 5, z1: 11 }); break;
    case 'slam': break;
    case 'slash': burst(c.x, c.y, 14 + pw * 4, { sh: 'spark', col: pw === 3 ? ['#9ae8ff', '#ffffff'] : ['#ffffff', '#ffb0b0'], s0: 300, s1: 800, life: 260, z0: 2, z1: 4 }); break;
    case 'wind': burst(c.x, c.y, 18, { sh: 'spark', col: ['#e8fbff', '#ffffff'], s0: 200, s1: 600, life: 380, z0: 2, z1: 3.5 }); break;
    case 'psy': burst(c.x, c.y + t.S * .4, 14, { col: '#d8c8e8', add: 0, a: .55, s0: 80, s1: 260, life: 700, drag: 2.5, grow: 1.4, z0: 10, z1: 18 }); burst(c.x, c.y, 20, { sh: 'star', col: ['#ff6ad8', '#ffffff', '#ffb0f0'], s0: 150, s1: 480, life: 700, drag: 2.5 }); break;
    case 'ice': burst(c.x, c.y, 10 + pw * 4, { sh: 'shard', add: 0, col: ['#d8f8ff', '#8ae6ff'], edge: '#ffffff', s0: 150, s1: 420, life: 700, g: 900, z0: 4, z1: 7 }); burst(c.x, c.y, 10, { col: '#bff4ff', s0: 80, s1: 260, life: 500 }); break;
    default: hitFx2(t, type, c, pw);
  }
  // урон
  const by = src && zoo.has(src.login) ? src : (t.lastBy && zoo.get(t.lastBy));
  const R = calcDmg(by, t, mv, type, frac), eff = R.eff, crit = R.crit;   // урон по формуле игр (battle.js)
  if (R.immune) { if (!mv || !mv.immShown) { if (mv) mv.immShown = 1; popNum(t, 'не действует', 'mis'); } return; }
  if (disguiseBlock(t, mv, now)) return;                                  // Маскировка: костюм принимает удар
  if (type === 'star' && !(by && MOVES[by.line]) && Math.random() < .3 * frac) { t.nextAuto = Math.max(t.nextAuto || 0, now + 2000); popNum(t, 'Zzz…', 'heal'); }   // песенка (только у своих существ ?set=zverki; у зверьков сон — от приёмов)
  const dmg = endureCheck(t, R.dmg);
  dmgNum(t, c, dmg, crit, eff, type, col, frac < 1 ? mv : null); impactFx(t, c, crit, eff, mv, dir, type);   // сильный удар: вспышка, искры, тряска (battle.js)
  if (crit) burst(c.x, t.y, 12, { sh: 'star', col: ['#ffe14a', '#ffffff'], s0: 200, s1: 450, life: 600, drag: 3 });
  const hf = dmg / hpMax(t); groundMark(t, type, mv);   // следы на земле: подпалина, лужа, иней, трещина… (battle.js)
  t.hp -= dmg; t.lastHit = now; updHp(t); gainEn(by, t, dmg, mv);   // шкала суперприёма (battle.js)
  if (t.hp <= 0) { if (inB(t)) { const fin = BATTLE.duel || BATTLE.alive <= 2; flareFx(c.x, c.y, t.S * 1.9, '#fff4d0', 320); if (src && src.atk) src.atk.hs = now + 160;   // решающий удар: крупный блик и стоп-кадр подольше
      knockout(t, now); if (fin) slowMo(now, 700, t); afterHit(t, by, mv, dmg, now, true); return; }   // последний нокаут боя — замедление времени
    knockout(t, now); afterHit(t, by, mv, dmg, now, true); return; }
  t.hop = null;
  const heavy = type !== 'psy' && type !== 'slam' && (hf >= .22 || (crit && eff > 1.2) || (mv && mv.sup)), light = !heavy && !crit && hf < .06;   // реакция по силе удара
  anim(t.p, light ? 'hurtS' : 'hurt');
  if (heavy && !(t.stt && HARD_ST.has(t.stt.type)) && !(t.atk && t.atk.phase === 'strike')) { if (t.atk && t.atk.t !== t) { t.atk = null; t.b.style.transform = ''; } t.kd = { t0: now, dir }; t.stunUntil = Math.max(t.stunUntil || 0, now + KD_MS); }   // сильный удар сбивает с ног: падает на спину и поднимается
  if (type !== 'slam' && type !== 'psy') t.kb = { vx: dir * (160 + pw * 70) * (mv && (mv.big || mv.fx === 'hyper') ? 1.7 : 1) * (light ? .45 : heavy ? 1.3 : 1), until: now + 220 };
  { const sk = (mv && mv.stt) || type; if (!noStatus && STATUS[sk]) setStatus(t, STATUS[sk][0], STATUS[sk][1], { col: sk === 'dragon' ? '#a060ff' : '#ff8a20' }); }
  t.stunUntil = Math.max(t.stunUntil || 0, now + (t.stt ? t.stt.until - now : 500));
  afterHit(t, by, mv, dmg, now, false);                     // отдача, высасывание, паралич/ожог/…, стадии, способности (battle.js)
}
function dmgNum(t, c, dmg, crit, eff, type, col, mv) {   // цифра урона; у многоснарядных приёмов (mv) одна на приём, урон суммируется
  let g = mv && mv.dn && mv.dn.t === t && mv.dn.d.isConnected ? mv.dn : null;
  if (!g) { g = { t, d: document.createElement('div'), sum: 0, crit: false }; if (mv) mv.dn = g; g.d.style.left = (c.x + rnd(-12, 12)) + 'px'; document.body.appendChild(g.d); }
  else { g.d.style.animation = 'none'; void g.d.offsetWidth; g.d.style.animation = ''; }
  g.sum += dmg; g.crit = g.crit || crit;
  const tag = g.crit ? 'КРИТ!' : eff > 1.2 ? 'СУПЕР!' : eff < .8 ? 'слабо' : '';
  g.d.className = 'dmg' + (g.crit ? ' crit' : ''); g.d.innerHTML = (tag ? '<small>' + tag + '</small>' : '') + '-' + g.sum;
  g.d.style.top = (t.y - (t.lift || 0) - 6) + 'px'; g.d.style.color = g.crit ? '' : MELEE.has(type) ? '#ff5a4a' : col;
  clearTimeout(g.tm); g.tm = setTimeout(() => g.d.remove(), 1300);
}
const STATUS_CLS = { burn: 'burn', wet: 'wet', shock: 'shock', shade: 'shade', frozen: 'frozen', tk: 'tk', ko: 'ko', chill: 'chill' };
const HARD_ST = new Set(['sleep', 'frozen', 'ko', 'dance']);   // эти состояния влияют на бой: косметика от следующего удара их не перебивает
function setStatus(z, type, dur, o = {}) {
  const now = performance.now();
  if (z.stt && HARD_ST.has(z.stt.type) && !HARD_ST.has(type) && now < z.stt.until) return;
  if (z.stt) endStatus(z, true);
  z.stt = Object.assign({ type, t0: now, dur, until: now + dur }, o);
  if (STATUS_CLS[type]) z.v.classList.add(STATUS_CLS[type]);
  z.stunUntil = Math.max(z.stunUntil || 0, now + dur);
}
function endStatus(z, silent) {
  const s = z.stt; if (!s) return; z.stt = null;
  if (STATUS_CLS[s.type]) z.v.classList.remove(STATUS_CLS[s.type]);
  z.b.style.transform = ''; z.lift = 0;
  if (s.type === 'ko') { const now = performance.now(), c = center(z); freshDisguise(z);     // встаёт с полным здоровьем
    z.hp = hpMax(z); updHp(z); z.stunUntil = now + 150; anim(z.p, 'spawn');
    burst(c.x, c.y, 16, { sh: 'star', col: ['#fff6a0', '#ffffff', '#a0ffb0'], s0: 120, s1: 360, life: 700, drag: 3 }); tryEvo(z, now); }
  if (s.type === 'frozen' && !silent) { const c = center(z);                 // лёд раскалывается
    burst(c.x, c.y, 22, { sh: 'shard', add: 0, col: ['#e8fbff', '#9ae8ff', '#c8f4ff'], edge: '#ffffff', s0: 150, s1: 450, life: 900, g: 1100, z0: 5, z1: 10 }); flash(c.x, c.y, z.S * .6, '#bff4ff'); }
}
// эффекты состояния каждый кадр; возвращает доп. подъём над землёй
function statusStep(z, now, dt) {
  const s = z.stt; if (!s) return 0;
  const t = now - s.t0, k = t / s.dur, c = center(z), S = z.S;
  if (now >= s.until) { endStatus(z); return 0; }
  switch (s.type) {
    case 'burn': if (Math.random() < dt * 40) Pt({ x: c.x + rnd(-S * .3, S * .3), y: c.y + rnd(-S * .1, S * .35), vx: rnd(-20, 20), vy: -rnd(70, 150), life: 520, size: rnd(7, 13), col: pick(s.col === '#a060ff' ? ['#a060ff', '#ff60d0'] : ['#ff7a20', '#ffb030']), grow: -.5 });
      if (Math.random() < dt * 10) Pt({ x: c.x + rnd(-S * .2, S * .2), y: z.y + S * .1, vy: -rnd(40, 80), col: '#4a4048', add: 0, a: .35, size: rnd(8, 12), grow: 1.6, life: 1000 }); break;
    case 'wet': if (Math.random() < dt * 14) Pt({ x: c.x + rnd(-S * .3, S * .3), y: z.y + S * rnd(.5, .9), vy: rnd(0, 40), g: 900, sh: 'dot', col: '#7fd0ff', add: 0, size: rnd(2.2, 3.5), life: 600 }); break;
    case 'shade': if (Math.random() < dt * 18) Pt({ x: c.x + rnd(-S * .3, S * .3), y: c.y + rnd(0, S * .3), vy: -rnd(30, 80), col: '#2a1048', add: 0, a: .45, size: rnd(9, 15), grow: 1.4, life: 900 }); break;
    case 'sleep': if (Math.random() < dt * 3) Pt({ x: c.x + S * .25, y: z.y + S * .1, vx: rnd(20, 50), vy: -rnd(40, 70), sh: 'zz', col: '#d8e8ff', edge: '#3a4a6a', add: 0, size: rnd(7, 11), life: 1300 });
      z.b.style.transformOrigin = '50% 100%', z.b.style.transform = `scale(${(1 + Math.sin(t / 380) * .03).toFixed(3)},${(1 - Math.sin(t / 380) * .03).toFixed(3)}) rotate(${(8 * (z.facing || 1)).toFixed(1)}deg)`; break;
    case 'poison': if (Math.random() < dt * 14) Pt({ x: c.x + rnd(-S * .3, S * .3), y: c.y + rnd(-S * .1, S * .3), vy: -rnd(30, 70), sh: 'dot', col: pick(['#b04ae0', '#d080ff', '#7ae05a']), add: 0, a: .8, size: rnd(2.5, 5), life: 800 }); break;
    case 'chill': if (Math.random() < dt * 12) Pt({ x: c.x + rnd(-S * .35, S * .35), y: c.y + rnd(-S * .35, S * .2), vy: rnd(10, 40), sh: 'star', col: pick(['#ffffff', '#bff4ff']), size: rnd(3, 5), life: 600, vr: 4 }); break;   // Ледяной луч: иней без заморозки
    case 'leafy': if (Math.random() < dt * 8) Pt({ x: c.x + rnd(-S * .4, S * .4), y: z.y + rnd(0, S * .3), vy: rnd(20, 60), vx: rnd(-40, 40), sh: 'leaf', add: 0, col: '#6ad84a', edge: '#1f6a1a', size: 5, vr: rnd(-6, 6), life: 900 }); break;
    case 'squash': { const e = (1 - k) ** 2; z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = `scale(${(1 + .4 * e).toFixed(3)},${(1 - .5 * e).toFixed(3)})`; break; }
    case 'spin': { z.b.style.transformOrigin = '50% 50%'; z.b.style.transform = `rotate(${(k * 720 * (s.dir || 1)).toFixed(1)}deg)`; return Math.sin(Math.PI * k) * 90; }
    case 'dance': { const ph = t / 300; z.b.style.transformOrigin = '50% 100%';           // победный танец: подпрыгивает, качается, разворачивается, сыплет звёздами
      z.b.style.transform = `rotate(${(Math.sin(ph * Math.PI) * 12).toFixed(1)}deg) scale(${(1 + Math.abs(Math.sin(ph * Math.PI)) * .08).toFixed(3)})`;
      if (Math.floor(t / 600) % 2) { if (z.facing > 0) faceDir(z, -1); } else if (z.facing < 0) faceDir(z, 1);
      if (Math.random() < dt * 14) Pt({ x: c.x + rnd(-S * .5, S * .5), y: z.y - 10, vx: rnd(-60, 60), vy: -rnd(120, 260), g: 500, sh: Math.random() < .5 ? 'star' : 'heart', col: pick(['#ffd23a', '#ff5a8a', '#4ad0ff', '#7aff6a', '#ffffff']), size: rnd(5, 9), life: 900 });
      return Math.abs(Math.sin(ph * Math.PI)) * 30; }
    case 'ko': {                                          // упал на бок, лежит, в конце поднимается
      const fall = Math.min(1, t / 260), rise = s.dur - t < 700 ? 1 - (s.dur - t) / 700 : 0, ang = 90 * (s.dir || 1) * fall * (1 - rise);
      z.b.style.transformOrigin = '50% 50%'; z.b.style.transform = `translateY(${(S * .16 * fall * (1 - rise)).toFixed(1)}px) rotate(${ang.toFixed(1)}deg)`;
      return 0;
    }
    case 'tk': {                                          // поднять, трясти, бросить
      const up = k < .55 ? Math.sin(k / .55 * Math.PI / 2) * 95 : k < .62 ? 95 * (1 - (k - .55) / .07) : 0;
      z.b.style.transform = k < .55 ? `translateX(${(Math.sin(now / 22) * 4).toFixed(1)}px) rotate(${(Math.sin(now / 60) * 8).toFixed(1)}deg)` : '';
      if (k < .58 && Math.random() < .5) { const a = rnd(0, 6.283); Pt({ x: c.x + Math.cos(a) * S * .55, y: c.y + Math.sin(a) * S * .55, size: rnd(4, 8), col: pick(['#ff6ad8', '#ffb0f0']), life: 300 }); }
            return up;
    }
  }
  return 0;
}
function drawStatus(z, now) {
  const s = z.stt; if (!s || z.vanished) return;
  const c = center(z), S = z.S, t = now - s.t0;
  if (s.type === 'dizzy' || s.type === 'ko') for (let i = 0; i < 3; i++) { const a = now / 220 + i * 2.094, x = c.x + Math.cos(a) * S * .34, y = z.y - (z.lift || 0) + S * (s.type === 'ko' ? .3 : .08) + Math.sin(a) * S * .08;
    g2.save(); g2.translate(x, y); g2.rotate(now / 200); g2.scale(.8, .8); g2.fillStyle = '#ffe14a'; g2.fill(SH.star5); g2.strokeStyle = '#fff'; g2.lineWidth = 1.5; g2.stroke(SH.star5); g2.restore(); }
  if (s.type === 'shock' && Math.random() < .7) { g2.save(); g2.globalAlpha = .9;
    const a = { x: c.x + rnd(-S * .5, S * .5), y: c.y + rnd(-S * .5, S * .5) }; strokeBolt(boltPath(a, { x: a.x + rnd(-40, 40), y: a.y + rnd(-40, 40) }, 14, 3), '#ffe14a', 1.6); g2.restore(); }
  if (s.type === 'frozen') {                              // ледяная глыба вокруг
    const grow = Math.min(1, t / 160), pad = S * .1, x = z.x - pad, w = S + pad * 2, h = (S * 1.05 + pad) * grow, y = z.y + S - h + 4 - (z.lift || 0);
    g2.save(); g2.globalAlpha = .9;
    const gr = g2.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(220,250,255,.55)'); gr.addColorStop(.5, 'rgba(140,215,255,.35)'); gr.addColorStop(1, 'rgba(90,180,240,.5)');
    g2.fillStyle = gr; g2.strokeStyle = 'rgba(255,255,255,.9)'; g2.lineWidth = 2.5;
    g2.beginPath(); g2.moveTo(x + 8, y + 4); g2.lineTo(x + w * .45, y - 6); g2.lineTo(x + w - 4, y + 8); g2.lineTo(x + w + 2, y + h); g2.lineTo(x - 2, y + h); g2.closePath(); g2.fill(); g2.stroke();
    g2.strokeStyle = 'rgba(255,255,255,.75)'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(x + w * .18, y + h * .2); g2.lineTo(x + w * .32, y + h * .05); g2.moveTo(x + w * .14, y + h * .38); g2.lineTo(x + w * .4, y + h * .12); g2.stroke();
    g2.restore(); }
}

/* ===== движение ===== */
function leave(z) {                                   // ушёл по тишине: исчезает в облачке дыма на месте, за экран не убегает
  const c = center(z);
  burst(c.x, c.y, 22, { col: ['#e8e8f2', '#cfd2e0', '#ffffff'], add: 0, s0: 40, s1: 180, life: 900, drag: 2.5, grow: 1.4, z0: 12, z1: 24, a: .85 });
  burst(c.x, c.y, 10, { col: ['#fff6a0', '#ffffff'], sh: 'star', s0: 120, s1: 320, life: 600, drag: 3 });
  remove(z);
}
function steer(z, dt, sp, jitter, turn) {
  const dx = z.tx - z.x, dy = z.ty - z.y;
  if (Math.hypot(dx, dy) < 25) { if (z.leaving) { remove(z); return false; } newTarget(z); return null; }
  let da = Math.atan2(dy, dx) + jitter - z.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
  z.ang += da * Math.min(1, dt * turn); z.speed += (sp - z.speed) * Math.min(1, dt * 6);
  z.x += Math.cos(z.ang) * z.speed * dt; z.y += Math.sin(z.ang) * z.speed * dt; return true;
}
let prev = performance.now(), dirty = true;
const nickW = z => Math.min(z.name.length, 16) * 14 + 26;
function separate(dt) {                                // идущие зверьки мягко расходятся: не наползают друг на друга и не слипаются в «бутерброд»
  const L = [...zoo.values()].filter(z => !z.vanished && !z.out && !z.atk && !z.evo && !z.stt && !inB(z) && !z.leaving).sort((a, b) => a.x - b.x);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], d = (b.x + b.S / 2) - (a.x + a.S / 2), gap = a.tier === b.tier ? (nickW(a) + nickW(b)) * .5 : 0;
    if (d > 400) break; if (d >= gap) continue;
    const push = (gap - d) * 1.2 * dt, sa = d >= 0 ? -1 : 1;
    for (const [z, s] of [[a, sa], [b, -sa]]) { const m = s * push / 2; if (z.hop) { z.hop.x0 += m; z.hop.x1 += m; } else z.x += m; }
  }
}
function tick(now) {
  if (TSCL < 1 && now > TSCL_UNTIL) TSCL = 1;                    // замедление решающего удара закончилось
  const t0 = performance.now(), dt = clamp((now - prev) / 1000, 0, .1) * TSCL; prev = now;
  battleStep(now); envStep(now);
  if (PEND.size && !duelHide(now)) flushPend(now);
  for (const z of [...zoo.values()]) {
    const K = z.K; let lift = 0, moving = true, bt = null;
    if (z.vanished) continue;
    const dh = BATTLE && BATTLE.duel && !BATTLE.duel.set.has(z.login) && (BATTLE.phase !== 'end' || now - BATTLE.tend < WIN_MS);   // во время дуэли остальные исчезают
    if (dh) { if (!z.dh) { z.dh = 1; z.atk = null; z.queue = []; const c = center(z); burst(c.x, c.y, 14, { col: ['#e8e8f2', '#ffffff'], add: 0, s0: 40, s1: 160, life: 700, drag: 2.5, grow: 1.4, z0: 10, z1: 20, a: .8 }); z.el.style.display = 'none'; } continue; }
    if (z.dh) { z.dh = 0; z.el.style.display = ''; sparkleIn(z, COL[LINES[z.line].type]); }
    if (z.out && z.launch && now >= z.launch) { blastStep(z, now, dt); continue; }
    if (z.evo) { evoStep(z, now); place(z, 0, false, now); continue; }
    if (z.atk) { lift = attackStep(z, now, dt); if (!z.atk || !BODY_PH.has(z.atk.phase)) z.b.style.transform = ''; place(z, lift, z.atk && z.atk.phase === 'approach', now, true); continue; }
    const sl = statusStep(z, now, dt);
    if (now < (z.stunUntil || 0)) {
      if (z.hs && now < z.hs) { place(z, sl, false, now, true); continue; }   // стоп-кадр удара: отлетает после
      if (z.kb && now < z.kb.until) { z.x = clamp(z.x + z.kb.vx * dt, 0, W - z.S); z.kb.vx *= .9;
        if (Math.random() < dt * 30) Pt({ x: z.x + z.S * rnd(.3, .7), y: z.y + z.S * .95, vx: -z.kb.vx * rnd(.1, .3), vy: -rnd(10, 40), col: '#cdbfa6', add: 0, a: .4, size: rnd(7, 12), grow: 1.3, life: 450, drag: 2 }); }   // проскальзывает назад по земле, пыль из-под лап
      if (z.kd) knockdownStep(z, now);
      place(z, sl, false, now, true); continue;
    }
    if (z.kd) { z.kd = null; z.b.style.transform = ''; }   // оглушение кончилось раньше подъёма — встаёт сразу
    if (inB(z) && BATTLE.phase === 'fight' && !z.out) { stanceStep(z, now, dt, sl); continue; }   // в бою — боевая стойка лицом к сопернику, без беготни (battle.js)
    if (!BATTLE && !z.pres && now - z.last > IDLE_MS) { leave(z); continue; }
    if (K.mode === 'hop') {
      if (!z.hop && z.lookAt && now >= z.lookAt) { z.lookAt = 0; faceDir(z, -z.facing); }   // стоя, иногда оглядывается
      if (z.hop) {
        const h = z.hop, t = Math.min(1, (now - h.t0) / h.dur), e = K.fly ? t : t - .08 * Math.sin(2 * Math.PI * t), st = K.fly ? 0 : Math.sin(Math.PI * t);   // K.fly: ровно, без шага   // ритм шага: в середине быстрее, на опоре медленнее
        z.x = h.x0 + (h.x1 - h.x0) * e; z.y = h.y0 + (h.y1 - h.y0) * e;
        lift = st * h.height + st * Math.min(2.5, z.S * .02);   // корпус чуть поднимается на шаге (не прыжок)
        const sq = 1 - st * .02, heavy = K.hop === HOP.heavy;   // шаг: лёгкое сплющивание, покачивание с боку на бок и наклон вперёд
        bt = `scale(${(2 - sq).toFixed(3)},${sq.toFixed(3)}) rotate(${(st * (z.stepS * (K.wob ? 3 : 2) + (heavy ? 1.5 : 3))).toFixed(1)}deg)`;
        if (t >= 1) { z.hop = null; z.pauseUntil = now + rnd(...K.hop.gap);
          if (!K.fly && (heavy || z.S >= 120)) for (let i = 0; i < 2; i++) Pt({ x: z.x + z.S * rnd(.3, .7), y: z.y + z.S * .93, vx: rnd(-40, 40), vy: -rnd(8, 30), col: '#cdbfa6', add: 0, a: .35, size: rnd(6, 11), grow: 1.3, life: 520, drag: 2 }); }   // пыль из-под тяжёлых лап
      } else if (now >= z.pauseUntil) {
        const dx = z.tx - z.x, dy = z.ty - z.y, dist = Math.hypot(dx, dy);
        if (dist < 4) { if (z.leaving) { remove(z); continue; } const pz = rnd(400, 2000); z.pauseUntil = now + pz; if (Math.random() < .35) z.lookAt = now + pz * rnd(.3, .7); else if (!K.fly && pz > 1300 && Math.random() < .15) anim(z.p, 'stretch'); newTarget(z); }   // иногда потягивается
        else { const k = Math.min(1, (z.leaving ? K.hop.d[1] * 1.4 : rnd(...K.hop.d)) / dist); z.stepS = -(z.stepS || 1);
          z.hop = { t0: now, dur: K.fly ? Math.hypot(dx, dy) * k / .09 : rnd(...K.hop.t), x0: z.x, y0: z.y, x1: z.x + dx * k, y1: z.y + dy * k, height: rnd(...K.hop.h) }; faceDir(z, dx < 0 ? -1 : 1); }
      }
      moving = !!z.hop;
    } else {
      z.phase += dt * 1.5;
      if (steer(z, dt, z.leaving ? 300 : z.cruise, Math.sin(z.phase) * .35, 1.5) === false) continue;
      const left = Math.cos(z.ang) < 0, tilt = clamp(Math.sin(z.ang) * 30, -25, 25); z.facing = left ? -1 : 1;
      z.f.style.transform = (left ? 'scaleX(-1) ' : '') + `rotate(${(left ? -tilt : tilt).toFixed(1)}deg)`;
      bt = `translateY(${(Math.sin(now / (K.float ? 420 : 260) + z.phase) * (K.float ? 7 : 4)).toFixed(1)}px)`;
    }
    z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = bt || '';
    place(z, lift + sl, moving, now);
  }
  /* separate(dt) отключён: расталкивание в толпе гасило ходьбу (скорость падала с ~85 до ~15 px/с) */
  // эффекты
  if (parts.length || fxs.length || dirty) {
    g2.clearRect(0, 0, W, H); dirty = parts.length > 0 || fxs.length > 0;
    for (let i = fxs.length - 1; i >= 0; i--) if (!fxs[i].update(dt, now)) fxs.splice(i, 1);
    for (const f of fxs) f.draw();
    for (const z of zoo.values()) drawStatus(z, now);
    drawParts(dt);
    for (const z of zoo.values()) if (z.stt && !z.vanished) dirty = true;
  }
  workMs = workMs * .95 + clamp(performance.now() - t0, 0, 50) * .05;   // сглаженное время расчёта кадра
  const q = workMs > 12 ? .35 : workMs > 7 ? .6 : workMs < 4 ? 1 : FXQ;
  if (q !== FXQ) FXQ = q;
  const lite = FXQ < 1 || zoo.size > 28;
  if (lite !== document.body.classList.contains('lite')) document.body.classList.toggle('lite', lite);
  requestAnimationFrame(tick);
}
function place(z, lift, moving, now, keepB) {
  const zl = inB(z) ? BATTLE.l : 30, zr = inB(z) ? BATTLE.r : W - 30;
  z.x = clamp(z.x, zl, Math.max(zl, zr - z.S)); z.y = clamp(z.y, 0, FLOOR(z));   // никогда не за краем экрана (в бою — за границей зоны) и не под землёй
  z.lift = lift;
  z.el.classList.toggle('idle', !moving);
  z.el.style.transform = `translate(${z.x.toFixed(1)}px,${(z.y - lift).toFixed(1)}px)`;
  if (z.K.mode === 'hop') z.sh.style.transform = `translateY(${lift.toFixed(1)}px) scale(${Math.max(.4, 1 - lift / 260).toFixed(2)})`;
  const zi = z.atk ? 6000 : z.evo ? 6500 : z.K.mode === 'fly' ? 5000 : Math.round(z.y + z.S);
  if (zi !== z.zi) { z.zi = zi; z.el.style.zIndex = zi; }   // писать только при смене: меньше пересчёта стилей
}
requestAnimationFrame(tick);

/* ===== Twitch-чат (анонимно, только чтение) ===== */
let WS = null, lastRx = 0, presGen = 0, presRc = 0;      // presGen — номер подключения к чату, presRc — когда переподключились (для сверки присутствия)
function connect() {
  const ws = WS = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); lastRx = Date.now();
  ws.onopen = () => { presGen++; presRc = presGen > 1 ? performance.now() : 0; ws.send('CAP REQ :twitch.tv/tags twitch.tv/membership'); ws.send('PASS SCHMOOPIIE'); ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); ws.send('JOIN #' + CH); };
  ws.onmessage = e => {
    if (ws !== WS) return; lastRx = Date.now();
    for (const line of e.data.split('\r\n')) {
      if (!line) continue;
      if (line.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
      let j;                                              // присутствие: JOIN / PART / список имён при подключении
      if ((j = line.match(/^:([^!\s]+)!\S+ JOIN #/))) { presJoin(j[1].toLowerCase()); continue; }
      if ((j = line.match(/^:([^!\s]+)!\S+ PART #/))) { presPart(j[1].toLowerCase()); continue; }
      if ((j = line.match(/^:\S+ 353 \S+ [=*@] #\S+ :(.*)$/))) { for (const n of j[1].trim().split(' ')) if (n) presJoin(n.toLowerCase()); continue; }
      const m = line.match(/^(?:@(\S+) )?:([^!\s]+)!\S+ PRIVMSG #\S+ :(.*)$/);
      if (!m) continue;
      const tags = {}; for (const kv of (m[1] || '').split(';')) { const i = kv.indexOf('='); if (i > 0) tags[kv.slice(0, i)] = kv.slice(i + 1); }
      onChat(m[2].toLowerCase(), tags['display-name'] || m[2], tags.color || '', m[3], tags);
    }
  };
  ws.onclose = () => { if (ws === WS) { WS = null; setTimeout(connect, 5000); } };
}
if (CH) connect(); else console.error('ZVLOG', 'не задан канал: добавьте в адрес ?channel=имя_канала');
setInterval(() => {                                     // сторож: сокет «завис» без закрытия (данных нет 2,5 мин, а Twitch отвечает на наш PING) → переподключаемся сами
  const ws = WS; if (!ws) return;
  if (Date.now() - lastRx > 150000) { WS = null; try { ws.close(); } catch (e) {} connect(); } else if (ws.readyState === 1) ws.send('PING :zverki');
}, 60000);
setInterval(() => {                                     // через 3 мин после переподключения: кто не пришёл заново (JOIN) и не писал, тот ушёл, пока чат был оборван
  if (!presRc || performance.now() - presRc < 180000) return; const t0 = presRc; presRc = 0;
  for (const z of [...zoo.values()]) if (z.pres && z.presGen !== presGen && z.last < t0) presPart(z.login);
}, 10000);

if (P.get('test')) {
  const names = ['Pandochka', 'Лисёнок_фан', 'Zefirka', 'MoonPie', 'Shadow_42', 'Радуга', 'Ghostie', 'DragonFan', 'кот_в_сапогах', 'Snowball'];
  setInterval(() => { const n = pick(names); onChat(n.toLowerCase(), n, '', 'привет'); }, 900);
  setInterval(() => { const a = pick(names), b = pick(names); if (zoo.has(a.toLowerCase())) onChat(a.toLowerCase(), a, '', pick(['!атаковать @', 'атаковать ', 'атаковать @', '!атаковать ']) + b); }, 1400);
  setInterval(() => { const a = pick(names); if (zoo.has(a.toLowerCase())) onChat(a.toLowerCase(), a, '', pick(['сменить', '!сменить'])); }, 9000);
}
