/* ===== Бои как в основных играх (уровень 50): статы, типы, физические и особые приёмы, точность, криты, стадии, погода, экраны,
   способности, состояния, Защита и Терпение у всех (в играх их учат почти все через ТМ).
   Реальное время: один ход игры = K атак («подходов»): вне боя K_CAS, в дуэли K_DUEL, в Зверобое K_ROY.
   Здоровье = (база HP + ⌊IV/2⌋ + 60) · K (вне боя IV 31, т.е. +75); атака снимает 1/K того, что снял бы в игре этот приём за ход.
   Приём без урона срабатывает целиком, но занимает целый ход (K периодов). Шанс долгих эффектов (паралич, ожог, стадии…) — p/K на атаку,
   вздрагивание — p. Длительности — в ходах игры, ход = K · T0 мс.
   Потеря хода (полный паралич, вздрагивание, влюблённость, смятение, дремота) отнимает одно действие, а не K: в среднем столько же, но никто не стоит подолгу.
   Заморозка и сон заменены: обморожение (особые атаки ×0,5, урон 1/16 за ход) и дремота (урон по ней ×4/3, 25 % действий проспит).
   Урон по формуле игр, затем доля здоровья сжимается: FREF·(f/FREF)^GS, эффективность типа — eff^GT; так сильные обычно побеждают,
   но слабый не проигрывает за один ход. Скорость почти не меняет частоту атак (в играх все ходят раз в ход), но решает, кто бьёт первым. */
const T0 = 1800, GS = .65, GT = .8, FREF = .35, K_CAS = 2, K_DUEL = 7, K_ROY = 9;

// базовые статы [HP, Атака, Защита, Сп.атака, Сп.защита, Скорость]
const BS6 = {};                                         // BS6[линия] = [[...] по стадиям]
const st6 = z => (BS6[z.line] && BS6[z.line][z.stage - 1]) || (s => [s[0], s[1], s[2], s[1], s[2], s[3]])(stats(z));   // нет записи в BS6: из 4 статов (stats)
const KZ = z => z.bm || K_CAS;                          // атак в одном ходе игры
/* «форма» как в играх: на каждый бой случайные IV 0–31 и характер (+10 % к одному стату, −10 % к другому; 5 из 25 нейтральные). Скрыто.
   Вне боя IV 31 и нейтральный характер. Статы на 50 уровне без EV: HP = база + ⌊IV/2⌋ + 60, остальные = (база + ⌊IV/2⌋ + 5) × характер. */
const NATK = ['atk', 'def', 'spa', 'spd', 'spe'];
function rollForm(z) { z.iv = Array.from({ length: 6 }, () => Math.floor(Math.random() * 32)); z.nat = [pick(NATK), pick(NATK)]; }
const ivH = (z, i) => Math.floor((z.iv ? z.iv[i] : 31) / 2);
const natM = (z, k) => !z.nat || z.nat[0] === z.nat[1] ? 1 : z.nat[0] === k ? 1.1 : z.nat[1] === k ? .9 : 1;
const stat = (z, i) => (st6(z)[i] + ivH(z, i) + 5) * natM(z, NATK[i - 1]);   // i: 1 Атк, 2 Защ, 3 СпА, 4 СпЗ, 5 Скор
const hpBase = z => st6(z)[0] + ivH(z, 0) + 60;         // HP на 50 уровне
// вес, кг (Тяжёлый таран) и доля самок (Очарование; -1 — бесполый)
const WT = {};
const GR = {};
const wt = z => { const a = WT[z.line]; return a ? a[Math.min(z.stage, a.length) - 1] : 30; };
function setGender(z) { const r = GR[z.line]; z.gender = r == null || r < 0 ? null : Math.random() < r ? 'f' : 'm'; }
// способности: ABIL[линия] = 'static' или массив по стадиям
const ABIL = {};
const abil = z => { const a = ABIL[z.line]; return Array.isArray(a) ? a[Math.min(z.stage, a.length) - 1] : a; };
const ABN = { static: 'Статика', blaze: 'Пламя', overgrow: 'Заросль', torrent: 'Поток', cursed: 'Проклятое тело', tech: 'Техник', fat: 'Толстый жир', cloud: 'Безоблачность',
  cute: 'Очарование', serene: 'Безмятежность', sync: 'Синхронизация', adapt: 'Приспособляемость', levitate: 'Левитация', disguise: 'Маскировка' };
const PINCH = { blaze: 'fire', overgrow: 'grass', torrent: 'water' };
const bst = z => st6(z).reduce((s, v) => s + v, 0);      // сумма базовых статов — «сила» формы
const freshDisguise = z => { z.disguise = abil(z) === 'disguise' ? KZ(z) : 0; };   // Маскировка держит один удар игры = K атак

/* ===== состояние боя ===== */
let WEATHER = null;                                     // { type: 'sun'|'rain', until }
const stN = (z, k) => (z.boost && z.boost[k]) || 0;
const stgM = n => n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
const hpF = z => clamp(z.hp / hpMax(z), 0, 1);
const asleep = z => !!(z.stt && z.stt.type === 'sleep');
const frozen = z => !!(z.stt && z.stt.type === 'frozen');
const drowsy = z => z.cond === 'drw';                 // дремота (вместо сна): по ней бьют больнее, иногда задрёмывает на одно действие
const cloudOn = () => { if (!BATTLE) return false; for (const q of zoo.values()) if (inB(q) && abil(q) === 'cloud') return true; return false; };
const wx = () => WEATHER && !cloudOn() ? WEATHER.type : null;
/* арена Зверобоя: случайная погода или поле на весь бой, как в играх (поле действует на тех, кто стоит на земле: не летающий тип и не Левитация) */
const ARENAS = {
  none: { n: '', w: 2 },
  sun: { n: 'Палящее солнце', d: 'огонь ×1.5, вода ×0.5', wx: 'sun', w: 1 },
  rain: { n: 'Ливень', d: 'вода ×1.5, огонь ×0.5', wx: 'rain', w: 1 },
  sand: { n: 'Песчаная буря', d: 'песок сечёт всех, кроме стальных', wx: 'sand', w: 1 },
  elec: { n: 'Электрополе', d: 'электричество ×1.3, дремоты нет', t: 'electric', col: '#ffe14a', w: 1 },
  grass: { n: 'Травяное поле', d: 'трава ×1.3, поле лечит', t: 'grass', col: '#5fcf3a', w: 1 },
  psy: { n: 'Психополе', d: 'психика ×1.3, быстрые атаки не проходят', t: 'psychic', col: '#ff5ab0', w: 1 },
  misty: { n: 'Туманное поле', d: 'состояний нет, драконы ×0.5', col: '#ffb0e8', w: 1 } };
const terr = () => BATTLE && BATTLE.phase === 'fight' && BATTLE.arena && ARENAS[BATTLE.arena].col ? BATTLE.arena : null;
const grounded = z => !dtypes(z).includes('flying') && abil(z) !== 'levitate';
const terrOn = (k, z) => terr() === k && grounded(z);
const sandHit = z => !dtypes(z).some(t => t === 'rock' || t === 'ground' || t === 'steel');
const turnMs = z => KZ(z) * T0;
const dmgMv = m => m.cat === 'p' || m.cat === 's';
const isRanged = m => dmgMv(m) && !MELEE.has(m.fx);
const kitOf = z => z.mset || movesOf(z);              // в бою — 4 приёма на этот бой, вне боя — все
const knowsTalk = z => kitOf(z).some(m => m.self === 'talk');
function pickMoveset(z) {                                // как в играх: 4 приёма на бой — случайный набор из выученных (сильные приёмы чаще)
  const all = movesOf(z).filter(m => m.self !== 'talk');
  if (all.length <= 4) { z.mset = movesOf(z).slice(); return; }
  const ty = dtypes(z), w = m => dmgMv(m) ? Math.pow(m.bp || 40, 1.2) * (m.two || m.recharge ? .5 : 1) : 110, set = [];
  const take = arr => { arr = arr.filter(m => !set.includes(m)); if (!arr.length) return null; let r = Math.random() * arr.reduce((s, m) => s + w(m), 0);
    for (const m of arr) { r -= w(m); if (r <= 0) { set.push(m); return m; } } set.push(arr[0]); return arr[0]; };
  const dm = all.filter(dmgMv), stab = dm.filter(m => ty.includes(m.t));
  const m1 = take(stab.length ? stab : dm);                                                     // 1) удар своего типа (STAB)
  take(dm.filter(m => !m1 || m.t !== m1.t).length ? dm.filter(m => !m1 || m.t !== m1.t) : dm);   // 2) второй удар, лучше другого типа
  while (set.length < 4) { const st = set.filter(m => !dmgMv(m)).length; if (!take(st >= 2 ? dm : all)) break; }   // 3–4) любые, без урона не больше двух
  const talk = movesOf(z).find(m => m.self === 'talk');
  if (talk && set.some(m => m.self === 'rest') && Math.random() < .6) { const i = set.findIndex((m, k) => k >= 2 && m.self !== 'rest'); if (i >= 0) set[i] = talk; }   // Отдых + Сонный разговор
  z.mset = set;
}
const spe = z => stat(z, 5) * stgM(stN(z, 'spe')) * (z.cond === 'par' ? .5 : 1);
const period = z => T0 * Math.pow(spe(z) / 100, -.15);   // пауза между атаками: от скорости совсем немного
function battleInit(z) {                                 // начало боя: всё обнуляется, считаем любимую дистанцию
  resetBattleState(z); rollForm(z); pickMoveset(z);
  const at = kitOf(z).filter(dmgMv);
  z.pref = at.length ? (at.filter(isRanged).length / at.length >= .5 ? 'far' : 'near') : (MELEE.has(LINES[z.line].type) ? 'near' : 'far');
}
function resetBattleState(z) {
  z.boost = {}; z.screen = {}; z.shield = null; z.endure = 0; z.protN = 0; z.protT = 0; z.attract = null; z.abShown = {};
  z.conf = 0; z.lock = null; z.seed = null; z.wish = null; z.disabled = null; z.pp = {}; z.acted = 0; z.toxN = 0; z.toxTick = 0;
  freshDisguise(z); z.tl = null; z.mset = null; z.iv = null; z.nat = null; z.en = 0; updEn(z); z.stD = 0; z.stV = 0; z.stMv = 0;   // стойка выбирается заново в каждом бою
  if (z.cond) setCond(z, null);
}
const STN = { atk: 'Атака', def: 'Защита', spa: 'Сп. атака', spd: 'Сп. защита', spe: 'Скорость' };
function stageLabel(up) { return Object.entries(up).filter(([k]) => STN[k]).map(([k, v]) => STN[k] + ' ' + (v > 0 ? '↑'.repeat(v) : '↓'.repeat(-v))).join(', '); }
function abilPop(z, k) { if (!z.abShown) z.abShown = {}; if (z.abShown[k] && performance.now() - z.abShown[k] < 8000) return; z.abShown[k] = performance.now(); popNum(z, ABN[k] + '!', 'abl'); }

/* ===== урон по формуле игр ===== */
function effRaw(mt, z) { let e = 1; for (const d of dtypes(z)) { const m = (CHART[mt] || {})[d]; if (m !== undefined) e *= m; } return e; }
function powerOf(a, t, m) {                             // сила с учётом переменных приёмов
  let p = m.bp;
  switch (m.vp) {
    case 'eball': { const r = spe(a) / Math.max(1, spe(t)); p = r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40; break; }
    case 'heavy': { const r = wt(a) / Math.max(.1, wt(t)); p = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; break; }
    case 'hex': if (t.cond || frozen(t)) p *= 2; break;
    case 'brine': if (hpF(t) <= .5) p *= 2; break;
    case 'wake': if (drowsy(t)) p *= 2; break;
  }
  if (m.fx === 'solar' && (wx() === 'rain' || wx() === 'sand')) p /= 2;
  return p;
}
function gameFrac(a, t, m, crit) {                       // доля HP цели, которую приём снял бы в игре (без разброса и крита), и эффективность типа
  if (m.fixed) return { f: m.fixed / hpBase(t), eff: effRaw(m.t, t) ? 1 : 0 };
  const phys = m.cat === 'p', ab = abil(a), src = m.vp === 'foul' ? t : a;
  let as = stN(src, phys ? 'atk' : 'spa'), ds = stN(t, phys ? 'def' : 'spd');
  if (crit) { as = Math.max(0, as); ds = Math.min(0, ds); }
  let A = stat(src, phys ? 1 : 3) * stgM(as), D = stat(t, phys ? 2 : 4) * stgM(ds);
  if (PINCH[ab] === m.t && hpF(a) <= 1 / 3) A *= 1.5;                       // Пламя / Заросль / Поток
  if (abil(t) === 'fat' && (m.t === 'fire' || m.t === 'ice')) A *= .5;      // Толстый жир
  let p = powerOf(a, t, m); if (ab === 'tech' && p <= 60) p *= 1.5;         // Техник
  let d = 22 * p * A / D / 50 + 2;
  const w = wx();
  if (w === 'sun') d *= m.t === 'fire' ? 1.5 : m.t === 'water' ? .5 : 1;
  if (w === 'rain') d *= m.t === 'water' ? 1.5 : m.t === 'fire' ? .5 : 1;
  const tr = terr();
  if (tr && ARENAS[tr].t === m.t && grounded(a)) d *= 1.3;                  // поле усиливает свой тип
  if (tr === 'misty' && m.t === 'dragon' && grounded(t)) d *= .5;
  if (dtypes(a).includes(m.t)) d *= ab === 'adapt' ? 2 : 1.5;               // STAB (Приспособляемость ×2)
  if (phys && a.cond === 'brn') d *= .5;                                    // ожог
  if (!phys && a.cond === 'frb') d *= .5;                                   // обморожение: особые атаки вдвое слабее
  if (drowsy(t)) d *= 4 / 3;                                                // дремота: по ней бьют больнее
  if (!crit && t.screen && t.screen[phys ? 'ref' : 'ls'] > performance.now()) d *= .5;   // Отражение / Световой экран
  const eff = m.vp === 'dream' && !drowsy(t) ? 0 : effRaw(m.t, t);
  return { f: d / hpBase(t), eff };
}
const squeeze = (f, eff) => eff ? FREF * Math.pow(Math.max(0, f) / FREF, GS) * Math.pow(eff, GT) : 0;
const critRate = (m, a) => m.hc ? 1 / 8 : 1 / 24;
function accOf(m, a, t) {                               // точность в %, null — не промахнётся
  if (m.acc == null) return null;
  if (m.fx === 'thunder') { if (wx() === 'rain') return null; if (wx() === 'sun') return 50; }
  if (m.inf === 'tox' && dtypes(a).includes('poison')) return null;
  return m.acc;
}
function expFrac(a, t, m) {                             // ожидаемая доля полоски цели за ход игры этим приёмом
  if (!dmgMv(m) || (m.pri && terrOn('psy', t))) return 0;   // Психополе: приоритетные не проходят
  const r = gameFrac(a, t, m, false); if (!r.eff) return 0;
  const acc = accOf(m, a, t);
  let e = squeeze(r.f * (m.hits ? 3.1 : 1), r.eff) * (m.fixed ? 1 : .925 * (1 + critRate(m, a) * .5)) * (acc == null ? 1 : acc / 100);
  if ((m.two && wx() !== 'sun') || m.recharge) e /= 2;  // ход зарядки или отдыха
  return e;
}
/* везение по ходам: крит, разброс 85–100 % и точность бросаются раз на ход игры (K атак), а не на каждую атаку.
   Средний урон тот же, а разброс исходов как в играх: крит — весь ход ×1,5 («В УДАРЕ!»), неудачный бросок — весь ход мимо */
function turnLuck(a) {
  const L = a.tl; if (L && L.n > 0) { L.n--; return L; }
  return a.tl = { n: KZ(a) - 1, u: Math.random(), r: rnd(.85, 1), acc: Math.random() * 100 };
}
function rollHit(a, t, m) {                             // один бросок на приём: крит, разброс, число ударов (крит и разброс — из везения хода)
  const L = m.lk, crit = !m.fixed && (L ? L.u : Math.random()) < critRate(m, a), r = gameFrac(a, t, m, crit);
  if (crit && L && !L.shown && zoo.has(a.login)) { L.shown = 1; popNum(a, 'В УДАРЕ!', 'itm'); const c = center(a); burst(c.x, c.y, 16, { sh: 'star', col: ['#ffe14a', '#ffffff', '#ff9a3a'], s0: 120, s1: 380, life: 700, drag: 2.5 }); }
  return { t, crit, eff: r.eff, fc: squeeze(r.f * (m.nHits || 1), r.eff) * (m.fixed ? 1 : (L ? L.r : rnd(.85, 1)) * (crit ? 1.5 : 1)) };
}
function calcDmg(by, t, mv, type, frac) {
  if (!by) return { dmg: Math.max(1, Math.round(.2 * hpBase(t) * frac)), crit: false, eff: 1 };
  const m = mv || { n: '', t: atype(by), bp: 60, cat: 's', acc: 100 };
  let R = mv && mv.roll && mv.roll.t === t ? mv.roll : null;
  if (!R) { R = rollHit(by, t, m); if (mv) mv.roll = R; }
  const dmg = R.eff ? Math.max(1, Math.round(R.fc * hpBase(t) * frac * (inB(t) ? BATTLE.mul : 1) * ((mv && mv.sx) || 1))) : 0;   // sx — суперприём (сила нескольких атак)
  return { dmg, crit: R.crit, eff: R.eff, immune: !R.eff };
}

/* ===== выбор приёма: ценность хода в «ходах игры» (кто кого переживёт) ===== */
const MET_P = { n: '', t: '', bp: 75, cat: 'p', acc: 90 }, MET_S = { n: '', t: '', bp: 75, cat: 's', acc: 90 };
const metE = (a, t) => .5 * (expFrac(a, t, MET_P) + expFrac(a, t, MET_S));   // Метроном в среднем: случайный приём силы ~75
function usable(z, fight) {
  const now = performance.now();
  return (fight ? kitOf(z) : movesOf(z)).filter(m => (fight || m.cat !== 'st') && (m.self !== 'talk' || asleep(z)) && !(m.first && (!fight || z.acted))
    && !(z.disabled && z.disabled.n === m.n && now < z.disabled.until) && !(m.pp && z.pp && (z.pp[m.n] || 0) >= m.pp));
}
function bestRate(a, t) { let b = 0; for (const m of usable(a, true)) { const e = m.cat === 'met' ? metE(a, t) : expFrac(a, t, m); if (e > b) b = e; } return b; }
const rmul = z => (z.cond === 'par' || drowsy(z) ? .75 : 1) * (z.attract && performance.now() < z.attract.until ? .5 : 1) * (z.conf > performance.now() ? .67 : 1);
const chip = z => (wx() === 'sand' && sandHit(z) ? 1 / 16 : 0) - (terrOn('grass', z) ? 1 / 16 : 0) + (z.cond === 'brn' || z.cond === 'frb' ? 1 / 16 : z.cond === 'psn' ? 1 / 8 : z.cond === 'tox' ? Math.min(15, z.toxN || 1) / 16 : 0) + (z.seed ? 1 / 8 : 0);
function idle(z, now) {                                 // сколько ещё дремлет / во льду (со Сонным разговором — вполсилы)
  let d = 0; if (asleep(z) || frozen(z)) d = z.stt.until - now;
  return Math.max(0, d) * (knowsTalk(z) && !frozen(z) ? .5 : 1);
}
function plan(a, t) {                                   // TW — через сколько мс a победит t, TL — через сколько проиграет (лучшими приёмами)
  const now = performance.now(), B = bestRate(a, t), R = bestRate(t, a), Pa = period(a), Pt = period(t);
  const my = Math.max(1e-9, B * rmul(a) / (KZ(t) * Pa) + chip(t) / (KZ(t) * T0)), th = Math.max(1e-9, R * rmul(t) / (KZ(a) * Pt) + chip(a) / (KZ(a) * T0));   // Объедки могут дать отрицательный «чип»
  return { B, R, Pa, Pt, my, th, TW: idle(a, now) + hpF(t) / my, TL: idle(t, now) + hpF(a) / th };
}
function tryPlan(a, t, mut) {                           // план, если бы состояние изменилось (временно, потом всё возвращается)
  const keys = ['boost', 'screen', 'cond', 'toxN', 'seed', 'conf', 'disabled'], sa = {}, sb = {}, w = WEATHER;
  for (const k of keys) { sa[k] = a[k]; sb[k] = t[k]; }
  a.boost = Object.assign({}, a.boost); t.boost = Object.assign({}, t.boost); a.screen = Object.assign({}, a.screen);
  try { mut(); return plan(a, t); } finally { for (const k of keys) { a[k] = sa[k]; t[k] = sb[k]; } WEATHER = w; }
}
function canInflict(t, m) {
  const ty = dtypes(t), now = performance.now(), free = !t.cond && !asleep(t) && !frozen(t) && !isKO(t) && !terrOn('misty', t);
  if (m.powder && ty.includes('grass')) return false;
  switch (m.inf) {
    case 'par': return free && !ty.includes('electric');
    case 'brn': return free && !ty.includes('fire');
    case 'psn': case 'tox': return free && !ty.includes('poison') && !ty.includes('steel');
    case 'slp': return free && !terrOn('elec', t);
    case 'conf': return !(t.conf > now) && !terrOn('misty', t);
    case 'seed': return !t.seed && !ty.includes('grass');
    case 'dis': return !(t.disabled && now < t.disabled.until) && !!(t.lastMv && t.lastMv.n);
  }
  return false;
}
function inflictH(t, m, a, now) {                       // гипотетически: что будет, если состояние сработает
  switch (m.inf) {
    case 'par': case 'brn': case 'psn': t.cond = m.inf; break;
    case 'tox': t.cond = 'tox'; t.toxN = 3; break;
    case 'slp': t.cond = 'drw'; break;
    case 'conf': t.conf = now + 3.5 * turnMs(t); break;
    case 'seed': t.seed = a.login; break;
    case 'dis': t.disabled = { n: t.lastMv.n, until: now + 4 * turnMs(t) }; break;
  }
}
const healAmt = m => m.wxh ? (wx() === 'sun' ? 2 / 3 : wx() ? .25 : .5) : m.heal;   // Синтез / Лунный свет зависят от погоды
function moveScore(a, t, m, pl, fight) {                // 0 — лучший удар; −1 — потерянный ход; null — бессмысленно
  const now = performance.now(), K = KZ(a), Kt = KZ(t), U = K * pl.Pa, hp = hpF(t);
  const urg = clamp((pl.TW - pl.TL) / U + 1.5, .15, 1);   // насколько важно выжить (если и так побеждаю — защита почти не нужна)
  if (dmgMv(m) || m.cat === 'met') {
    const e = m.cat === 'met' ? metE(a, t) : expFrac(a, t, m); if (!(e > 0)) return null;
    const cap = hp * Kt, B = Math.max(pl.B, 1e-4), ec = Math.min(e, cap);
    let s = -(1 - ec / Math.min(B, cap));
    if (m.cat === 'met') return s - .1;
    const sg = abil(a) === 'serene' ? 2 : 1, ef = m.ef || {}, s6 = st6(t);
    if (!t.cond && !asleep(t) && !frozen(t)) s += sg * ((ef.par || 0) * .3 + (ef.brn || 0) * (s6[1] > s6[3] ? .4 : .2) + (ef.psn || 0) * .25 + (ef.frz || 0) * (s6[3] > s6[1] ? .4 : .2));
    s += sg * ((ef.flinch || 0) * .05 + (ef.conf || 0) * .15);
    for (const o of [m.low, m.rise]) if (o) for (const k in o) if (k !== 'p') s += sg * o.p * Math.abs(o[k]) * .08;
    const hr = hpBase(t) / hpBase(a), R = Math.max(pl.R, .05);
    if (m.recoil) s -= urg * m.recoil * ec * hr / R;
    if (m.drain) s += urg * Math.min(m.drain * ec * hr, 1 - hpF(a)) / R;
    if (m.lock) s -= .15;                                // потом смятение
    if (m.first) s += .3;                                // Ложный выпад: бесплатный первый удар
    if (m.pri && e / Kt >= hp) s += .25;                 // добить, пока не ответил
    if (m.vp === 'wake' && drowsy(t)) s -= .1;           // разбудит цель
    return s;
  }
  if (!fight) return null;
  const dif = p2 => urg * (p2.TL - pl.TL) / U - (U + p2.TW - pl.TW) / U;
  if (m.self) switch (m.self) {
    case 'buff': { const mul = m.growth && wx() === 'sun' ? 2 : 1;
      if (Object.entries(m.up).every(([k, v]) => v < 0 || stN(a, k) >= 6)) return null;
      return dif(tryPlan(a, t, () => { for (const k in m.up) a.boost[k] = clamp(stN(a, k) + m.up[k] * mul, -6, 6); })); }
    case 'heal': { const h = Math.min(healAmt(m), 1 - hpF(a)); if (h < .1) return null; return urg * h / pl.th / U - 1; }
    case 'rest': { if ((hpF(a) > .8 && !a.cond) || terrOn('elec', a) || terrOn('misty', a)) return null; const th2 = Math.max(1e-9, pl.th - chip(a) / (K * T0));
      return urg * (1 / th2 - hpF(a) / pl.th) / U - 1 - (knowsTalk(a) ? 1 : 1.75) * T0 * K / U; }   // дремота 3 хода ≈ 1,75 хода потерь
    case 'wish': { if (a.wish) return null; const h = Math.min(.5, 1 - hpF(a) + pl.R * .7); if (h < .15) return null; return urg * .9 * h / pl.th / U - 1; }
    case 'screen': { if (a.screen && a.screen[m.scr] > now) return null;
      const p2 = tryPlan(a, t, () => { a.screen[m.scr] = 1e15; }), D = 5 * turnMs(a), hf = hpF(a);
      const TL2 = D * p2.th >= hf ? p2.TL : idle(t, now) + D + (hf - D * p2.th) / pl.th;
      return urg * (TL2 - pl.TL) / U - 1; }
    case 'weather': { if (cloudOn() || (WEATHER && WEATHER.type === m.wx && now < WEATHER.until)) return null;
      const p2 = tryPlan(a, t, () => { WEATHER = { type: m.wx, until: 1e15 }; }), Tf = Math.max(1, Math.min(p2.TW, p2.TL));
      const counter = usable(t, true).some(x => x.self === 'weather' && x.wx !== m.wx);   // соперник перебьёт погоду своим же ходом — выгоды почти нет
      const f = Math.min(1, (counter ? turnMs(t) : 5 * turnMs(a)) / Tf);
      return f * (urg * (p2.TL - pl.TL) - (p2.TW - pl.TW)) / U - 1; }
    case 'splash': return -1;                            // Всплеск: пользы ноль
    default: return null;
  }
  if (m.tg) {
    const acc = accOf(m, a, t), pa = acc == null ? 1 : acc / 100;
    if (m.drop) { if (Object.entries(m.drop).every(([k]) => stN(t, k) <= -6)) return null;
      const p2 = tryPlan(a, t, () => { for (const k in m.drop) t.boost[k] = clamp(stN(t, k) + m.drop[k], -6, 6); });
      return pa * (urg * (p2.TL - pl.TL) - (p2.TW - pl.TW)) / U - 1; }
    if (!canInflict(t, m)) return null;
    const p2 = tryPlan(a, t, () => inflictH(t, m, a, now));
    return pa * (urg * (p2.TL - pl.TL) - (p2.TW - pl.TW)) / U - 1;
  }
  return null;
}
function pickSmart(a, t) {                              // мягкий выбор: лучшее чаще всего, но не всегда (τ — «разброс» в ходах)
  const fight = inB(a) && inB(t), av = usable(a, fight);
  if (!av.length) return { n: '', t: atype(a), bp: 60, fx: LINES[a.line].type, cat: 's', acc: 100 };
  const pl = plan(a, t), sc = av.map(m => moveScore(a, t, m, pl, fight));
  let best = -1e9; for (const s of sc) if (s != null && s > best) best = s;
  if (best === -1e9) return av.find(dmgMv) || av[0];
  const tau = fight ? .3 : .6, w = sc.map(s => s == null ? 0 : Math.exp((s - best) / tau));
  let r = Math.random() * w.reduce((x, y) => x + y, 0);
  for (let i = 0; i < av.length; i++) { r -= w[i]; if (r <= 0) return av[i]; }
  return av[0];
}
let MET_POOL = null;
function metroPick(fight) {                             // Метроном: случайный приём из всех (вне боя — только с уроном)
  if (!MET_POOL) { const seen = new Set(); MET_POOL = [];
    for (const list of Object.values(MOVES)) for (const m of list) if (!seen.has(m.n) && m.cat !== 'met' && m.self !== 'talk' && m.self !== 'rest' && !m.first && !m.lock) { seen.add(m.n); MET_POOL.push(m); } }
  return pick(fight ? MET_POOL : MET_POOL.filter(dmgMv));
}
function talkPick(a) { const o = kitOf(a).filter(m => m.self !== 'talk' && m.self !== 'rest' && m.cat !== 'met' && !m.two && !m.lock && !m.first); return o.length ? pick(o) : null; }

/* ===== атака началась: Метроном / Сонный разговор, промах, Защита и Терпение цели ===== */
function prepAttack(a, t, mv, now) {
  const fight = inB(a) && inB(t); let base = mv, pre = '';
  if (mv.cat === 'met') { base = metroPick(fight); pre = 'Метроном → '; }
  else if (mv.self === 'talk') { const o = talkPick(a); if (o) { base = o; pre = 'Сонный разговор → '; } }
  if (fight && mv.pp) { a.pp = a.pp || {}; a.pp[mv.n] = (a.pp[mv.n] || 0) + 1; }
  const m = Object.assign({}, base); if (pre) { m.n = pre + base.n; m.metro = 1; }
  const acc = accOf(m, a, t);
  if (dmgMv(m)) { m.lk = turnLuck(a); m.miss = acc != null && m.lk.acc >= acc; }       // удар: точность — из везения хода
  else { a.tl = null; m.miss = acc != null && Math.random() * 100 >= acc; }            // приём без урона — свой бросок и целый ход
  if (m.hits) { const r = Math.random(); m.nHits = r < .35 ? 2 : r < .7 ? 3 : r < .85 ? 4 : 5; }   // 2–5 ударов, как в играх
  if (m.two && wx() === 'sun') { m.two = 0; m.charge = 150; }                                    // в солнце Солнечный луч без зарядки
  if (m.pri) m.charge = Math.min(m.charge || 380, 150);
  if (m.pri && fight && terrOn('psy', t)) { m.miss = 1; m.missTxt = 'Психополе!'; }
  if (m.lock && fight && !a.lock) a.lock = { mv: base, n: Math.round(rnd(2, 3)) * KZ(a) - 1 };      // Танец лепестков: 2–3 хода подряд
  if (!m.self && fight) defendReact(t, a, m, now);
  a.lastMv = base;
  return m;
}
function defendReact(t, a, m, now) {                    // цель видит атаку: Защита (чаще против сильных и заряжаемых) или Терпение (против смертельной)
  if (!inB(t) || t.atk || t.evo || isKO(t) || asleep(t) || frozen(t) || t.shield || m.miss) return;
  if (t.protN && now - (t.protT || 0) > 3 * period(t)) t.protN = 0;
  const Kt = KZ(t), dec = Math.pow(1 / 3, t.protN || 0);   // подряд срабатывает втрое реже, как в играх
  let kind = null;
  if (m.cat === 'st') { if (Math.random() < .06 * dec) kind = 'protect'; }
  else { const inc = expFrac(a, t, m) / Kt, typ = Math.max(1e-4, bestRate(a, t) / Kt);
    if (inc * 1.5 >= hpF(t) && Math.random() < .5 * dec) kind = 'endure';
    else if (!m.sup && Math.random() < (.04 + .35 * clamp(inc / typ - 1, 0, 1)) * dec) kind = 'protect'; }   // суперприём Защита не держит
  if (!kind) return;
  t.protN = (t.protN || 0) + 1; t.protT = now; t.acted = (t.acted || 0) + 1;
  t.nextAuto = Math.max(t.nextAuto || now, now) + period(t);   // реакция стоит одного действия
  const win = (m.charge || 380) + (MELEE.has(m.fx) ? 1500 : 1100);
  if (kind === 'endure') { t.endure = now + win + 1500; t.endShown = 0; popMove(t, { n: 'Терпение', t: 'normal' }); flash(center(t).x, center(t).y, t.S * .7, '#ffffff'); endureFx(t); return; }
  t.shield = { until: now + win, hit: 0 }; popMove(t, { n: 'Защита', t: 'normal' }); shieldFx(t);
}
function shieldFx(z) {                                   // зелёный купол Защиты
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; const s = z.shield, now = performance.now();
      if (!zoo.has(z.login) || !s || now > s.until || (s.hit && now - s.hit > 450)) { if (z.shield === s) z.shield = null; return false; } return true; },
    draw() { const c = center(z), k = Math.min(1, this.age / 120), rx = z.S * .72 * k, ry = z.S * .78 * k;
      const s = z.shield, fl = s && s.fl ? Math.max(0, 1 - (performance.now() - s.fl) / 260) : 0;   // вспышка купола при ударе
      g2.save(); g2.globalCompositeOperation = 'lighter';
      const gr = g2.createRadialGradient(c.x, c.y, rx * .3, c.x, c.y, rx * 1.05); gr.addColorStop(0, `rgba(120,255,170,${.25 * fl})`); gr.addColorStop(.8, `rgba(120,255,170,${.16 + .3 * fl})`); gr.addColorStop(1, `rgba(180,255,210,${.45 + .5 * fl})`);
      g2.fillStyle = gr; g2.beginPath(); g2.ellipse(c.x, c.y, rx, ry, 0, 0, 6.283); g2.fill();
      g2.strokeStyle = `rgba(200,255,220,${.8 + .2 * fl})`; g2.lineWidth = 2.5 + 3 * fl; g2.stroke();
      g2.globalAlpha = .35; g2.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { g2.beginPath(); g2.ellipse(c.x, c.y, rx * Math.abs(Math.cos(i * .5 + this.age / 900)), ry, 0, 0, 6.283); g2.stroke(); }
      g2.restore(); } });
}
function screenFx(z, kind) {                             // Отражение (розовое) / Световой экран (жёлтый): стеклянная пластина
  const col = kind === 'ref' ? '255,140,200' : '255,230,120';
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; return zoo.has(z.login) && z.screen && z.screen[kind] > performance.now(); },
    draw() { if (z.dh || z.vanished) return; const c = center(z), w = z.S * 1.15, h = z.S * 1.1, x = c.x - w / 2, y = c.y - h / 2 - (kind === 'ref' ? 0 : 6), a = .5 + .15 * Math.sin(this.age / 400);
      g2.save(); g2.globalCompositeOperation = 'lighter'; g2.fillStyle = `rgba(${col},${.08 * a})`; g2.strokeStyle = `rgba(${col},${.55 * a})`; g2.lineWidth = 2;
      g2.beginPath(); g2.roundRect ? g2.roundRect(x, y, w, h, 14) : g2.rect(x, y, w, h); g2.fill(); g2.stroke();
      g2.strokeStyle = `rgba(255,255,255,${.25 * a})`; g2.lineWidth = 6; const sx = x + ((this.age / 6) % (w + 60)) - 30;
      g2.beginPath(); g2.moveTo(sx, y + 4); g2.lineTo(sx - 28, y + h - 4); g2.stroke(); g2.restore(); } });
}

/* ===== попадание ===== */
function preHit(t, type, dir, src, mv) {                 // true = удар не прошёл (промах или Защита)
  const now = performance.now(), c = center(t);
  if (mv && mv.miss) {
    if (!mv.missShown) { mv.missShown = 1; popNum(t, mv.missTxt || 'Мимо!', 'mis'); t.kb = { vx: (dir || 1) * 650, until: now + 130 }; t.stunUntil = Math.max(t.stunUntil || 0, now + 200);
      Pt({ sh: 'img', img: formImg(t.line, t.stage), flip: t.facing < 0, x: c.x, y: c.y, size: t.S, life: 300, a: .5, add: 1 }); dodgeFx(t, dir || 1, c); }
    return true;
  }
  if (t.shield && now < t.shield.until && src !== t) {
    t.shield.hit = t.shield.hit || now;
    if (!mv || !mv.blockShown) { if (mv) mv.blockShown = 1; popNum(t, 'Защита!', 'heal'); }
    burst(c.x - dir * t.S * .5, c.y, 14, { sh: 'spark', col: ['#c8ffd8', '#ffffff'], s0: 200, s1: 600, life: 260, z0: 2, z1: 4 }); flash(c.x - dir * t.S * .5, c.y, t.S * .5, '#9affc0');
    blockFx(t, dir || 1, c, now);
    return true;
  }
  return false;
}
function disguiseBlock(t, mv, now) {                    // Маскировка: костюм принимает удар игры (K атак), сломавшись — минус 1/8 здоровья
  if (!(t.disguise > 0) || abil(t) !== 'disguise') return false;
  if (mv) { if (mv.dgb) return true; mv.dgb = 1; }
  const c = center(t); t.disguise--;
  burst(c.x, c.y, 14, { col: ['#ffe14a', '#c8a020'], s0: 120, s1: 300, life: 600 });
  if (t.disguise > 0) { popNum(t, 'МАСКИРОВКА!', 'heal'); return true; }
  const d = Math.max(1, Math.round(hpMax(t) / 8)); t.hp -= d; updHp(t); popNum(t, 'Маскировка сломана! -' + d, 'abl');
  burst(c.x, c.y - t.S * .2, 10, { sh: 'shard', add: 0, col: ['#ffe680', '#c8a020'], edge: '#5a4000', s0: 150, s1: 380, life: 800, g: 900, z0: 4, z1: 7 });
  if (t.hp <= 0) knockout(t, now);
  return true;
}
function endureCheck(t, dmg) {                           // Терпение: до конца окна остаётся хотя бы 1 HP
  if (t.endure && performance.now() < t.endure && dmg >= t.hp) { if (!t.endShown) { t.endShown = 1; popNum(t, 'Выдержал!', 'heal'); endureSaveFx(t); } return Math.max(0, t.hp - 1); }
  return dmg;
}
/* ===== анимации защиты и попаданий ===== */
function blockFx(t, dir, c, now) {                       // удар о купол Защиты: купол вспыхивает, от точки удара по нему расходится волна
  if (t.shield) t.shield.fl = now;
  const ix = c.x - dir * t.S * .62, iy = c.y + rnd(-t.S * .15, t.S * .1);
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; return this.age < 340 && zoo.has(t.login); },
    draw() { const k = this.age / 340, cc = center(t), rx = t.S * .72, ry = t.S * .78, a0 = Math.atan2((iy - cc.y) / ry, (ix - cc.x) / rx), sp = .2 + k * 1.4;
      g2.save(); g2.globalCompositeOperation = 'lighter'; g2.lineCap = 'round';
      for (const [w, al] of [[9, .25], [3.5, .95]]) { g2.strokeStyle = `rgba(220,255,230,${(1 - k) * al})`; g2.lineWidth = w * (1 - k * .6);
        g2.beginPath(); g2.ellipse(cc.x, cc.y, rx, ry, 0, a0 - sp, a0 + sp); g2.stroke(); }
      g2.restore(); } });
}
function dodgeFx(t, dir, c) {                            // уклонение: два «следа» и пыль из-под лап
  anim(t.p, 'dodge');
  for (let i = 1; i <= 2; i++) Pt({ sh: 'img', img: formImg(t.line, t.stage), flip: t.facing < 0, x: c.x + dir * i * 16, y: c.y, size: t.S, life: 220 + i * 60, a: .3 / i, add: 1 });
  burst(c.x, t.y + t.S * .93, 8, { col: '#d8d0c0', add: 0, a: .45, s0: 40, s1: 150, life: 520, drag: 2.5, grow: 1.4, z0: 5, z1: 11, g: -40 });
}
function endureFx(t) {                                   // Терпение: красно-золотая аура, пока держится окно
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; const on = zoo.has(t.login) && t.endure && performance.now() < t.endure && !isKO(t);
      if (on && !t.dh && Math.random() < dt * 22) { const c = center(t); Pt({ x: c.x + rnd(-t.S * .4, t.S * .4), y: t.y + t.S * rnd(.75, .95), vy: -rnd(90, 190), col: pick(['#ff7a2a', '#ffd040', '#ff4a2a']), size: rnd(3, 6), life: 520 }); }
      return on; },
    draw() { if (t.dh || t.vanished) return; const c = center(t), p = .5 + .5 * Math.sin(this.age / 90), y = c.y + t.S * .08;
      g2.save(); g2.globalCompositeOperation = 'lighter';
      const gr = g2.createRadialGradient(c.x, y, t.S * .2, c.x, y, t.S * .78); gr.addColorStop(0, 'rgba(255,120,40,0)'); gr.addColorStop(.72, `rgba(255,90,30,${.1 + .12 * p})`); gr.addColorStop(1, 'rgba(255,210,90,0)');
      g2.fillStyle = gr; g2.beginPath(); g2.ellipse(c.x, y, t.S * .78, t.S * .82, 0, 0, 6.283); g2.fill(); g2.restore(); } });
}
function endureSaveFx(t) {                               // Терпение спасло: присел, звёзды, вспышка, тряска
  const c = center(t); anim(t.p, 'crouch'); flash(c.x, c.y, t.S, '#ffb040'); shake(performance.now());
  burst(c.x, c.y, 26, { sh: 'star', col: ['#ffd040', '#ff7a2a', '#ffffff'], s0: 180, s1: 520, life: 700, drag: 2.5, z0: 4, z1: 9 });
}
function impactFx(t, c, crit, eff, mv, dir = 1, type) {   // попадание: блик-звезда в точке удара и искры по направлению удара; сильное — крупнее, самые мощные трясут экран
  if (mv && mv.impDone) return;
  const huge = mv && (mv.sup || mv.bp >= 120 || (crit && eff > 1.2)), strong = crit || eff > 1.2 || huge || (mv && mv.big), col = COL[type] || '#ffffff';
  if (mv && (strong || mv.nHits > 1 || mv.multi)) mv.impDone = 1;                    // залп — одна крупная вспышка на приём
  const hx = c.x - dir * t.S * .22, hy = c.y + rnd(-t.S * .12, t.S * .08);          // точка удара — край тела со стороны атакующего
  flareFx(hx, hy, t.S * (huge ? 1.7 : strong ? 1.2 : .8), strong ? '#fff4d0' : col, huge ? 240 : strong ? 180 : 120);
  for (let i = 0; i < (strong ? 10 : 5); i++) { const a = (dir > 0 ? 0 : Math.PI) + rnd(-.75, .75), s = rnd(500, strong ? 1300 : 900);   // искры летят дальше по ходу удара
    Pt({ x: hx, y: hy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, sh: 'spark', col: pick(['#ffffff', '#fff4c0', col]), size: rnd(2, 3.5), life: rnd(160, 260), drag: 3 }); }
  if (huge) { flash(c.x, c.y, t.S * .9, '#ffffff'); if (BATTLE) shake(performance.now()); }
}
/* блик-звезда удара: два скрещенных сужающихся луча + ядро; живёт 130–260 мс, на канвасе — почти бесплатно */
function flareFx(x, y, R, col, life = 160) {
  const rot = rnd(-.5, .5);
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; return this.age < life; }, draw() {
    const k = this.age / life, s = R * (k < .25 ? .55 + k * 1.8 : 1), a = k < .25 ? 1 : 1 - (k - .25) / .75;
    g2.save(); g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = a; g2.translate(x, y); g2.rotate(rot);
    g2.globalAlpha = a * .7; g2.drawImage(spr(col), -s * .3, -s * .3, s * .6, s * .6); g2.globalAlpha = a;
    for (const [L, w, ang] of [[s, s * .045, 0], [s * .55, s * .035, Math.PI / 2]]) { g2.rotate(ang); g2.fillStyle = '#ffffff';
      g2.beginPath(); g2.moveTo(-L, 0); g2.lineTo(0, -w); g2.lineTo(L, 0); g2.lineTo(0, w); g2.closePath(); g2.fill(); }
    g2.restore(); } });
}
/* сбит с ног сильным ударом: заваливается назад (160 мс), лежит, поднимается к KD_MS */
const KD_NOT = new Set(['squash', 'spin', 'tk', 'frozen', 'sleep', 'ko', 'dance']);
function knockdownStep(z, now) {
  const e = now - z.kd.t0;
  if (e >= KD_MS) { z.kd = null; z.b.style.transform = ''; return; }
  if (z.stt && KD_NOT.has(z.stt.type)) return;
  const ang = e < 160 ? -82 * e / 160 : e < 620 ? -82 : -82 * (1 - (e - 620) / (KD_MS - 620));
  z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = `rotate(${(-ang * z.kd.dir * (z.facing || 1)).toFixed(1)}deg)`;   // валится по ходу удара; .f отражён по facing — знак поворота с ним
  const dust = () => burst(z.x + z.S / 2, z.y + z.S * .95, 10, { col: ['#cdbfa6', '#e2d6c0'], add: 0, a: .45, s0: 40, s1: 170, life: 600, drag: 2.5, grow: 1.4, z0: 6, z1: 13, g: -30 });
  if (e >= 160 && !z.kd.d1) { z.kd.d1 = 1; dust(); }
  if (e >= 620 && !z.kd.d2) { z.kd.d2 = 1; dust(); }
}
function slowMo(now, ms, t) {                            // решающий удар боя: на миг всё замедляется
  TSCL = .3; TSCL_UNTIL = now + ms;
  if (BATTLE) for (const id of BATTLE.ids) { const o = zoo.get(id); if (o && o.nextAuto) o.nextAuto += ms; }
  if (t && t.launch) t.launch += 600;
}
function clashFx(a, b, dir, now) {                       // лоб в лоб: оба удара встретились — вспышка посередине, искры в обе стороны, оба отлетают
  const ca = center(a), cb = center(b), x = (ca.x + cb.x) / 2, y = Math.min(ca.y, cb.y) + 6;
  flareFx(x, y, Math.max(a.S, b.S) * 1.6, '#fff4d0', 240); flash(x, y, Math.max(a.S, b.S) * .6, '#ffffff');
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, an = (s > 0 ? 0 : Math.PI) + rnd(-.9, .9), v = rnd(500, 1200);
    Pt({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 100, sh: 'spark', col: pick(['#ffffff', '#ffe9a0', '#ffb040']), size: rnd(2, 3.5), life: rnd(180, 300), drag: 3 }); }
  shake(now); anim(a.p, 'recoil'); anim(b.p, 'recoil'); popNum(a, 'СТОЛКНОВЕНИЕ!', 'buf');
  b.kb = { vx: dir * 260, until: now + 200 }; b.stunUntil = Math.max(b.stunUntil || 0, now + 200);
}
let lastCut = 0;
function cutIn(z, s) {                                   // заставка суперприёма: полоса цвета типа через экран, портрет бойца, его ник и название
  const now = performance.now(); if (!BATTLE || (!BATTLE.duel && now - lastCut < 4000)) return; lastCut = now;
  const d = document.createElement('div'), esc = q => String(q).replace(/[<>&]/g, '');
  d.className = 'cut' + (z.x + z.S / 2 > W / 2 ? ' r' : ''); d.style.setProperty('--cc', TCOL[s.t] || '#ffe14a');
  d.innerHTML = `<div class="cutb"></div><div class="cutp"><img src="${formImg(z.line, z.stage).src}"></div><div class="cutt"><b>${esc(s.n)}</b><i>${esc(z.name)}</i></div>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 1150);
}
/* следы на земле: подпалина, лужа, иней, трещина, тень, листья, искры, слизь; отдельный канвас у пола, 24 штуки, гаснут за 4,5 с */
let GD = null, gctx = null; const decals = [];
const DEC_T = { fire: 'burn', water: 'pud', ice: 'frost', ground: 'crack', rock: 'crack', grass: 'leaf', ghost: 'shade', dark: 'shade', poison: 'slime', electric: 'zap' };
const DEC_FX = { foxfire: 'burn', flame: 'burn', fireblast: 'burn', dragon: 'burn', water: 'pud', hydro: 'pud', bubble: 'pud', ice: 'frost', icebeam: 'frost', slam: 'crack',
  leaf: 'leaf', solar: 'leaf', vine: 'leaf', shadow: 'shade', nightshade: 'shade', darkpulse: 'shade', bolt: 'zap', thunder: 'zap', sludge: 'slime' };
function groundMark(t, type, mv) {
  if (!BATTLE || BATTLE.phase !== 'fight' || (mv && mv.decDone)) return;
  const k = (mv && DEC_T[mv.t]) || DEC_FX[type] || (mv && DEC_FX[mv.fx]); if (!k) return;
  if (mv) mv.decDone = 1;
  if (!GD) { GD = document.createElement('canvas'); GD.id = 'gd'; GD.width = W; GD.height = 160; document.body.appendChild(GD); gctx = GD.getContext('2d'); }
  const x = t.x + t.S / 2 + rnd(-t.S * .2, t.S * .2), w = t.S * rnd(.8, 1.2), pts = [];
  if (k === 'crack') { for (let j = 0; j < 4; j++) { const p = [[0, 0]]; let a = j * Math.PI / 2 + rnd(-.5, .5), px = 0, py = 0; for (let i = 0; i < 4; i++) { a += rnd(-.6, .6); px += Math.cos(a) * w * .14; py += Math.sin(a) * w * .04; p.push([px, py]); } pts.push(p); } }
  else for (let i = 0; i < 7; i++) pts.push([rnd(-w / 2, w / 2), rnd(-6, 6), rnd(3, 8), rnd(0, 6.28)]);
  decals.push({ k, x, y: Math.min(155, Math.max(8, t.y + t.S * .97 - 920)), w, pts, t0: performance.now() }); while (decals.length > 24) decals.shift();
  GD.dirty = 1;
}
const DEC_C = { burn: 'rgba(30,18,10,', pud: 'rgba(90,170,255,', frost: 'rgba(215,240,255,', crack: 'rgba(60,45,30,', leaf: 'rgba(90,200,80,', shade: 'rgba(60,20,90,', slime: 'rgba(170,80,210,', zap: 'rgba(255,230,90,' };
function decalStep(now) {                                // перерисовка, только пока есть следы, плюс одна финальная очистка
  if (!GD || (!decals.length && !GD.dirty)) return;
  gctx.clearRect(0, 0, W, 160); GD.dirty = decals.length ? 1 : 0;
  for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i], age = now - d.t0; if (age > 4500) { decals.splice(i, 1); continue; }
    const a = age > 3000 ? 1 - (age - 3000) / 1500 : 1, c = DEC_C[d.k]; gctx.save(); gctx.translate(d.x, d.y);
    if (d.k === 'crack') { gctx.strokeStyle = c + (.75 * a) + ')'; gctx.lineWidth = 3; gctx.lineCap = 'round'; for (const p of d.pts) { gctx.beginPath(); gctx.moveTo(0, 0); for (const [px, py] of p) gctx.lineTo(px, py); gctx.stroke(); } }
    else if (d.k === 'leaf' || d.k === 'zap') { gctx.fillStyle = c + (.8 * a) + ')'; for (const [px, py, r, an] of d.pts) { gctx.save(); gctx.translate(px, py); gctx.rotate(an); gctx.beginPath(); gctx.ellipse(0, 0, r * (d.k === 'zap' ? .6 : 1.4), r * (d.k === 'zap' ? .6 : .6), 0, 0, 6.283); gctx.fill(); gctx.restore(); } }
    else { const g = gctx.createRadialGradient(0, 0, 1, 0, 0, d.w / 2); g.addColorStop(0, c + ((d.k === 'burn' ? .55 : .4) * a) + ')'); g.addColorStop(1, c + '0)');
      gctx.fillStyle = g; gctx.beginPath(); gctx.ellipse(0, 0, d.w / 2, d.w * .09, 0, 0, 6.283); gctx.fill();
      if (d.k === 'frost' || d.k === 'pud') { gctx.fillStyle = 'rgba(255,255,255,' + (.35 * a) + ')'; for (const [px, py, r] of d.pts) { gctx.beginPath(); gctx.ellipse(px * .8, py * .4, r * .7, r * .25, 0, 0, 6.283); gctx.fill(); } } }
    gctx.restore(); }
}
/* раскладка бойцов в Зверобое: у каждого свой участок арены (дорожка), ники — в ярусах без перекрытий */
function battleLayout(alive, B) {
  const s = alive.slice().sort((p, q) => (p.x + p.S / 2) - (q.x + q.S / 2)), last = [-1e9, -1e9, -1e9, -1e9];
  for (const z of s) { const c = z.x + z.S / 2, w = z.nwB || (z.nwB = (z.nEl.offsetWidth || nickW(z)) + 8); let t = 0, best = -1e9;   // настоящая ширина ника со звёздами, меряется раз за бой
    for (let k = 0; k < 4; k++) { const gap = c - w / 2 - last[k]; if (gap > 4) { t = k; break; } if (gap > best) { best = gap; t = k; } }
    last[t] = c + w / 2; if (z.btier !== t) { z.btier = t; z.nEl.style.setProperty('--tier', t); } }
  if (!B.duel) { const sp = (B.r - B.l) / s.length; s.forEach((z, i) => { z.lane = B.l + sp * (i + .5) - z.S / 2; }); }
}
/* боевая стойка: стоит лицом к ближайшему сопернику на своей дистанции (ближники почти вплотную, стрелки поодаль),
   дышит в полуприседе и переступает; перестраивается плавным скольжением, только если дистанция сильно сбилась — без беготни туда-сюда */
function stanceStep(z, now, dt, sl) {
  let f = null, d = 1e9; const zc = z.x + z.S / 2;
  for (const id of BATTLE.ids) { const o = zoo.get(id); if (o && o !== z && !o.out && !o.vanished && !isKO(o)) { const dd = Math.abs(o.x + o.S / 2 - zc); if (dd < d) { d = dd; f = o; } } }
  const lb = z.lastBy && zoo.get(z.lastBy);                 // кто только что ударил — на того и смотрит
  if (lb && lb !== z && inB(lb) && !lb.out && !isKO(lb) && now - (z.lastHit || 0) < 3000 && Math.abs(lb.x + lb.S / 2 - zc) < 700) f = lb;
  if (!f) { place(z, sl, false, now); return; }
  const fc = f.x + f.S / 2, side = zc >= fc ? 1 : -1, L = BATTLE.l, R = Math.max(BATTLE.l, BATTLE.r - z.S);
  if (!z.stD) z.stD = z.pref === 'far' ? rnd(290, 370) : rnd(40, 70);
  const want = z.pref === 'far' ? z.stD : (z.S + f.S) / 2 + z.stD;
  let tx = fc + side * want - z.S / 2; if (tx < L || tx > R) tx = fc - side * want - z.S / 2; tx = clamp(tx, L, R);
  if (!BATTLE.duel && z.lane != null) tx = clamp(tx, Math.max(L, z.lane - 140), Math.min(R, z.lane + 140));   // в Зверобое держится своего участка арены — толпа не сбивается в кучи
  if (!z.stMv && !z.stt && now > (z.tauntAt || 0)) { if (z.tauntAt) { anim(z.p, Math.random() < .5 ? 'taunt' : 'flex');   // живая стойка: дразнит соперника или разминается
      if (Math.random() < .5) { const m = mouth(z); for (let i = 0; i < 2; i++) Pt({ x: m.x, y: m.y, vx: z.facing * rnd(40, 90), vy: -rnd(10, 40), col: '#e8e8f0', add: 0, a: .45, size: rnd(6, 10), grow: 1.2, life: 500, drag: 2 }); } }
    z.tauntAt = now + rnd(4000, 9000); }
  const err = tx - z.x;
  if (!z.stMv && Math.abs(err) > 75) z.stMv = 1; else if (z.stMv && Math.abs(err) < 10) z.stMv = 0;   // гистерезис: не дёргается из-за мелочей
  const vmax = 320, goal = z.stMv ? clamp(err * 5, -vmax, vmax) : 0;
  z.stV = (z.stV || 0) + (goal - (z.stV || 0)) * Math.min(1, dt * 8); z.x += z.stV * dt;
  z.stPh = (z.stPh || rnd(0, 6.28)) + dt * (z.stMv ? 10 : 3);
  faceDir(z, fc >= z.x + z.S / 2 ? 1 : -1);
  if (!z.stt) {
    const lean = clamp(z.stV / vmax, -1, 1) * z.facing * 8, cr = .972 + .012 * Math.sin(z.stPh);   // наклон по ходу, полуприсед и дыхание
    z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = `rotate(${lean.toFixed(1)}deg) scale(${(2 - cr).toFixed(3)},${cr.toFixed(3)})`;
  }
  if (z.stMv && Math.abs(z.stV) > 160 && Math.random() < dt * 10) Pt({ x: z.x + z.S * rnd(.3, .7), y: z.y + z.S * .95, vx: -z.stV * .15, vy: -rnd(8, 30), col: '#cdbfa6', add: 0, a: .35, size: rnd(7, 11), grow: 1.3, life: 420, drag: 2 });
  place(z, sl + (z.stMv ? Math.abs(Math.sin(z.stPh)) * 1.5 : 0), !!z.stMv, now);
}
function afterHit(t, by, mv, dmg, now, ko) {             // отдача, высасывание, вторичные эффекты (один бросок на приём), способности
  if (!mv || !by || by === t) return;
  if (mv.recoil && dmg > 0 && !isKO(by)) { const r = Math.max(1, Math.round(dmg * mv.recoil)); by.hp -= r; updHp(by); popNum(by, '-' + r, 'rec'); if (by.hp <= 0) knockout(by, now); }
  if (mv.drain && dmg > 0 && !isKO(by)) { const h = Math.min(hpMax(by) - by.hp, Math.max(1, Math.round(dmg * mv.drain))); if (h > 0) { by.hp += h; updHp(by); popNum(by, '+' + h, 'heal'); } drainFx(t, by); }
  if (mv.ahDone) return; mv.ahDone = 1;
  if (mv.nHits > 1) popNum(t, 'ударов: ' + mv.nHits, 'abl');
  if (ko) return;
  if (mv.t === 'fire' && t.cond === 'frb') { setCond(t, null); popNum(t, 'Оттаял!', 'heal'); }
  if (mv.vp === 'wake' && drowsy(t)) { setCond(t, null); popNum(t, 'Проснулся!', 'heal'); }
  const K = KZ(t), sg = abil(by) === 'serene' ? 2 : 1, ef = mv.ef || {}, ch = p => Math.random() < p * sg / K, ch1 = p => Math.random() < p / K, fight = inB(t);
  if (ef.flinch && Math.random() < ef.flinch * sg) flinch(t, now);   // вздрагивание: теряет одно действие (в среднем столько же, сколько «ход с шансом p/K»)
  if (ef.par && ch(ef.par)) setCond(t, 'par', by);
  if (ef.brn && ch(ef.brn)) setCond(t, 'brn', by);
  if (ef.psn && ch(ef.psn)) setCond(t, 'psn', by);
  if (ef.frz && ch(ef.frz)) setCond(t, 'frb', by);     // заморозка → обморожение: без стояния во льду
  if (fight && ef.conf && ch(ef.conf)) setConf(t, now);
  if (fight && mv.low && ch(mv.low.p)) boost(t, mv.low);
  if (fight && mv.rise && !isKO(by) && ch(mv.rise.p)) boost(by, mv.rise);
  if (mv.c && !isKO(by)) { const at = abil(t);
    if (at === 'static' && ch1(.3) && setCond(by, 'par', t)) abilPop(t, 'static');
    if (fight && at === 'cute' && ch1(.3) && t.gender && by.gender && t.gender !== by.gender && !(by.attract && now < by.attract.until)) {
      abilPop(t, 'cute'); by.attract = { src: t.login, until: now + 1e9 }; popNum(by, 'Влюблён!', 'heal'); } }
  if (fight && abil(t) === 'cursed' && !isKO(by) && !mv.metro && ch1(.3) && by.lastMv && by.lastMv.n) {
    abilPop(t, 'cursed'); by.disabled = { n: by.lastMv.n, until: now + 4 * turnMs(by) }; popNum(by, 'Запрет: ' + by.lastMv.n, 'abl'); }
}
function flinch(t, now, k = 1) {                         // вздрогнул: теряет k действий
  if (isKO(t) || asleep(t) || frozen(t)) return;
  popNum(t, 'Вздрогнул!', 'abl');
  if (t.atk && t.atk.t !== t && ['charge', 'approach', 'retreat', 'self'].includes(t.atk.phase)) { t.atk = null; t.pauseUntil = now + 300; if (inB(t)) t.nextAuto = now + period(t) * k; }
  else if (inB(t)) t.nextAuto = Math.max(t.nextAuto || now, now) + period(t) * k;
}
function boost(z, up) {                                  // стадии ±6, как в играх
  z.boost = z.boost || {}; const ch = {};
  for (const k in up) if (STN[k]) { const v = clamp(stN(z, k) + up[k], -6, 6); if (v !== stN(z, k)) { ch[k] = v - stN(z, k); z.boost[k] = v; } }
  if (!Object.keys(ch).length) { popNum(z, 'не изменится', 'mis'); return false; }
  const c = center(z); popNum(z, stageLabel(ch), 'buf'); flash(c.x, c.y, z.S * .7, BUFC[Object.keys(ch)[0]]); return true;
}
const CONDN = { par: 'Паралич!', brn: 'Ожог!', psn: 'Отравление!', tox: 'Сильное отравление!', frb: 'Обморожение!', drw: 'Дремота…' };
function setCond(z, c, by, dur) {                        // паралич / ожог / отравление / обморожение — до конца боя, дремота — dur мс; вне боя 10 с
  if (!c) { z.b.classList.remove('c-par', 'c-brn', 'c-psn', 'c-frb', 'c-drw'); z.cond = null; z.toxN = 0; return true; }
  const ty = dtypes(z);
  if (z.cond || asleep(z) || frozen(z) || isKO(z) || (c === 'par' && ty.includes('electric')) || (c === 'brn' && ty.includes('fire'))
    || ((c === 'psn' || c === 'tox') && (ty.includes('poison') || ty.includes('steel'))) || (c === 'frb' && (ty.includes('ice') || wx() === 'sun')) || (c === 'drw' && terrOn('elec', z)) || terrOn('misty', z)) return false;
  const now = performance.now();
  z.cond = c; z.condUntil = dur ? now + dur : inB(z) ? Infinity : now + 10000; z.toxN = c === 'tox' ? 1 : 0; z.toxTick = 0;
  z.b.classList.add('c-' + (c === 'tox' ? 'psn' : c)); popNum(z, CONDN[c], 'abl');
  if (by && by !== z && c !== 'drw' && abil(z) === 'sync' && !isKO(by) && setCond(by, c)) abilPop(z, 'sync');   // Синхронизация: то же обидчику
  return true;
}
function setConf(z, now) {                               // смятение 2–5 ходов: треть атак — по себе
  if (!inB(z) || z.conf > now || terrOn('misty', z)) return false;
  z.conf = now + (2 + Math.floor(Math.random() * 4)) * turnMs(z); popNum(z, 'Смятение!', 'abl'); setStatus(z, 'dizzy', 1200); return true;
}
const CONF_M = { n: '', t: '', bp: 40, cat: 'p', acc: null };
function confHit(z, now, k = 1) {
  const d = Math.max(1, Math.round(squeeze(gameFrac(z, z, CONF_M, false).f, 1) * rnd(.85, 1) * hpBase(z) * k));
  z.hp -= d; updHp(z); popNum(z, 'По себе! -' + d, 'abl'); anim(z.p, 'hurt'); setStatus(z, 'dizzy', 900);
  if (z.hp <= 0) knockout(z, now);
}
function statusHit(t, a, m, now) {                       // статусный приём долетел
  if (m.powder && dtypes(t).includes('grass')) { popNum(t, 'не действует', 'mis'); return; }
  if (m.drop) { boost(t, m.drop); return; }
  if (!canInflict(t, m)) { popNum(t, 'не сработало', 'mis'); return; }
  switch (m.inf) {
    case 'par': case 'brn': case 'psn': case 'tox': setCond(t, m.inf, a); if (m.inf === 'par') setStatus(t, 'shock', 800); break;
    case 'slp': if (!setCond(t, 'drw', a, (2 + Math.floor(Math.random() * 3)) * turnMs(t))) popNum(t, 'не сработало', 'mis'); break;   // дремота 2–4 хода
    case 'conf': if (!setConf(t, now)) popNum(t, 'не сработало', 'mis'); break;
    case 'seed': t.seed = a.login; popNum(t, 'Семя-пиявка!', 'abl'); break;
    case 'dis': t.disabled = { n: t.lastMv.n, until: now + 4 * turnMs(t) }; popNum(t, 'Запрет: ' + t.lastMv.n, 'abl'); break;
  }
}

/* ===== ход бойца в бою ===== */
function battleAct(z, foes, now) {
  const next = k => { z.nextAuto = now + period(z) * k * rnd(.9, 1.1); };
  // паралич, влюблённость, смятение, дремота отнимают одно действие, а не целый ход: в среднем столько же, но никто не стоит подолгу
  if (z.cond === 'par' && Math.random() < .25) { popNum(z, 'Полный паралич!', 'abl'); setStatus(z, 'shock', 900); const c = center(z); burst(c.x, c.y, 12, { sh: 'spark', col: ['#ffe14a', '#ffffff'], s0: 200, s1: 500, life: 260, z0: 2, z1: 3.5 }); next(1); return; }
  if (z.attract && now < z.attract.until) {
    const s = zoo.get(z.attract.src); if (!s || !inB(s)) z.attract = null;
    else if (Math.random() < .5) { popNum(z, 'Влюблён…', 'heal'); const c = center(z); burst(c.x, z.y, 6, { sh: 'heart', col: '#ff6a9a', edge: '#ffffff', add: 0, s0: 40, s1: 120, life: 900, g: -80, z0: 6, z1: 9 }); next(1); return; } }
  if (z.conf) { if (now >= z.conf) { z.conf = 0; popNum(z, 'Пришёл в себя', 'heal'); } else if (Math.random() < 1 / 3) { confHit(z, now); next(1); return; } }
  let talk = null;
  if (drowsy(z) && Math.random() < .25) {                // дремота: задремал на одно действие (со Сонным разговором — действует во сне)
    talk = knowsTalk(z) && kitOf(z).find(m => m.self === 'talk');
    if (!talk) { popNum(z, 'Задремал…', 'heal'); setStatus(z, 'sleep', period(z) * .9); next(1); return; } }
  foes.sort((a, b) => Math.abs(a.x - z.x) - Math.abs(b.x - z.x));
  const near = foes.slice(0, 3), sc = near.map(f => (bestRate(z, f) + .02) * (1.6 - hpF(f) * .6) * (.6 + bestRate(f, z)) * (f.login === z.lastBy ? 1.5 : 1) * clamp(f.hp / Math.max(1, z.hp), .5, 2) * clamp(bst(f) / bst(z), .7, 1.6));   // цель: кого выгоднее бить, кто слабее, кто опаснее, кто ударил последним; лидера по здоровью и сильнейших бьют всем миром
  let r = Math.random() * sc.reduce((s, v) => s + v, 0), t = near[0]; for (let i = 0; i < near.length; i++) { r -= sc[i]; if (r <= 0) { t = near[i]; break; } }
  let force = null;
  if (z.lock) { if (z.lock.n > 0) { force = z.lock.mv; z.lock.n--; } else { z.lock = null; setConf(z, now); } }   // буйство кончилось — смятение
  else if (talk) force = talk;
  else if (z.en >= 1) { const s = superMove(z, t); if (s) { force = s; z.en = 0; updEn(z); supFx(z, s.t); cutIn(z, s); } }   // шкала полна — суперприём с заставкой
  attack(z, t, now, null, force);
  const m = z.atk && z.atk.mv;
  z.protN = 0; z.acted = (z.acted || 0) + 1;
  next(!m ? 1 : m.cat === 'st' ? KZ(z) : (m.two || m.recharge || m.sup) ? 2 : 1);   // приём без урона — целый ход; заряжаемый / с отдыхом — две атаки
}
function battlePos(z) {                                  // куда встать в бою: стрелки держат дистанцию, ближники лезут вплотную
  let f = null, d = 1e9; for (const id of BATTLE.ids) { const o = zoo.get(id); if (o && o !== z && !o.out && !o.vanished) { const dd = Math.abs(o.x - z.x); if (dd < d) { d = dd; f = o; } } }
  if (!f) return null;
  const D = z.pref === 'far' ? rnd(340, 520) : rnd(110, 190), L = BATTLE.l, R = Math.max(BATTLE.l, BATTLE.r - z.S);
  let side = z.x >= f.x ? 1 : -1, x = f.x + side * D;
  if (x < L || x > R) { side = -side; x = f.x + side * D; }
  return clamp(x, L, R);
}
function retreatTarget(a, t) {                           // стрелок слишком близко — отскальзывает назад по земле перед выстрелом
  if (!inB(a) || Math.abs(center(a).x - center(t).x) > 200) return null;
  if (!BATTLE.duel && BATTLE.alive > 4) return null;      // в толчее Зверобоя у каждого свой участок — стрелок стреляет с места, без беготни
  const side = a.x >= t.x ? 1 : -1, L = BATTLE.l, R = Math.max(BATTLE.l, BATTLE.r - a.S);
  let x = t.x + side * rnd(290, 360); if (x < L || x > R) x = t.x - side * rnd(290, 360);
  x = clamp(x, L, R); return Math.abs(x - a.x) > 60 ? x : null;
}
function retreatStep(z, A, now, dt) {                    // отскок по земле: резкий старт, плавное торможение, корпус откинут назад, пыль; без прыжка
  if (A.r0 == null) { A.r0 = z.x; A.rd = clamp(Math.abs(A.rx - z.x) / 1.1, 240, 380); }
  const k = clamp((now - A.t1) / A.rd, 0, 1), e = 1 - (1 - k) ** 3;
  z.x = A.r0 + (A.rx - A.r0) * e;
  faceDir(z, center(A.t).x >= center(z).x ? 1 : -1);
  z.b.style.transformOrigin = '50% 100%'; z.b.style.transform = `rotate(${(-9 * (1 - k)).toFixed(1)}deg) scale(${(1 + .04 * (1 - k)).toFixed(3)},${(1 - .04 * (1 - k)).toFixed(3)})`;
  if (now - (A.ghost || 0) > 45 && k < .7) { A.ghost = now; const c = center(z); Pt({ sh: 'img', img: formImg(z.line, z.stage), flip: z.facing < 0, x: c.x, y: c.y, size: z.S, life: 200, a: .35, add: 1 });
    Pt({ x: z.x + z.S * .5, y: z.y + z.S * .95, vx: Math.sign(A.r0 - A.rx) * rnd(60, 140), vy: -rnd(10, 40), col: '#cdbfa6', add: 0, a: .4, size: rnd(8, 13), grow: 1.4, life: 450, drag: 2 }); }
  if (k >= 1) { A.phase = 'charge'; A.t1 = now; z.b.style.transform = ''; anim(z.p, 'charge'); }
  return 0;
}

/* ===== суперприём: шкала копится от нанесённого и (сильнее) от полученного урона — отстающий заряжается быстрее.
   Полная шкала — следующее действие суперприём: сила 150 лучшим своим типом против цели, не промахивается, Защита не держит, стоит двух действий.
   Урон — SUP_X хода игры такого приёма (≈ четверть–треть здоровья). У всех один-два за бой, поэтому баланс сил тот же, а шанс отыграться выше. */
const EN_DEAL = .8, EN_TAKE = 1.2, SUP_X = .75;
const SUPN = { electric: 'Небесная молния', fire: 'Огненная буря', grass: 'Цветущий шторм', water: 'Морской вал', ghost: 'Теневая бездна', normal: 'Сверхудар',
  dark: 'Тёмный разлом', fairy: 'Волшебное сияние', psychic: 'Психобуря', flying: 'Небесный вихрь', steel: 'Стальной метеор', poison: 'Ядовитый ливень',
  ice: 'Вечная мерзлота', dragon: 'Драконий гнев', fighting: 'Кулак титана', rock: 'Камнепад', ground: 'Разлом земли' };
const SUPFX = { electric: 'thunder', fire: 'fireblast', grass: 'solar', water: 'hydro', ghost: 'nightshade', normal: 'hyper', dark: 'darkpulse', fairy: 'gleam',
  psychic: 'psy', flying: 'airslash', steel: 'flash', poison: 'sludge', ice: 'icebeam', dragon: 'dragon', fighting: 'aura', rock: 'rock' };
function updEn(z) { if (!z.enBar) return; const k = clamp(z.en || 0, 0, 1); z.enBar.style.width = (k * 100).toFixed(1) + '%'; z.enEl.classList.toggle('on', z.bm > 0); z.enEl.classList.toggle('full', k >= 1); }
function gainEn(by, t, dmg, mv) {                        // из hit(): урон по t от by
  if (!dmg || !BATTLE || BATTLE.phase !== 'fight' || !inB(t)) return;
  const f = dmg / hpMax(t);
  if (by && by !== t && inB(by) && !(mv && mv.sup)) { by.en = Math.min(1, (by.en || 0) + f * EN_DEAL); updEn(by); }
  t.en = Math.min(1, (t.en || 0) + f * EN_TAKE); updEn(t);
}
function superMove(z, t) {                               // тип — лучший из своих против цели; физический или особый — что у формы сильнее
  let ty = null, be = 0; for (const x of dtypes(z)) { const e = effRaw(x, t); if (e > be) { be = e; ty = x; } }
  if (!ty) return null;                                  // ни один свой тип цель не берёт — копит дальше
  const s = st6(z);
  return { n: SUPN[ty] || 'Суперприём', t: ty, bp: 150, fx: SUPFX[ty] || 'hyper', cat: s[1] > s[3] ? 'p' : 's', acc: null, sup: 1, big: 1, pw: 3, charge: 900, sx: SUP_X * KZ(z) };
}
function supFx(z, ty) {                                  // аура и лучи вокруг бойца, на выпуске — вспышка на весь экран и тряска
  const col = TCOL[ty] || '#ffe14a';
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; if (!zoo.has(z.login) || z.out || z.vanished) return false;
      const c = center(z), A = z.atk;
      if (!this.boom && Math.random() < dt * 60) { const a = rnd(0, 6.283), r = z.S * rnd(.9, 1.5); Pt({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.5, vy: -Math.sin(a) * r * 2.5, sh: 'star', col: pick([col, '#ffffff', '#ffe14a']), size: rnd(5, 9), life: 420, fadeIn: 1, vr: 6 }); }
      if (!this.boom && this.age > 200 && (!A || !A.mv || !A.mv.sup || A.phase === 'cast')) { this.boom = this.age; flash(c.x, c.y, z.S * 2.2, col); Pt({ x: W / 2, y: H / 2, size: W, col, life: 300, a: .22 }); shake(performance.now()); }
      return !this.boom || this.age - this.boom < 350; },
    draw() { if (z.dh || z.vanished) return; const c = center(z), k = Math.min(1, this.age / 250) * (this.boom ? Math.max(0, 1 - (this.age - this.boom) / 350) : 1), r = z.S * (.9 + .08 * Math.sin(this.age / 60));
      g2.save(); g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .7 * k; g2.drawImage(spr(col), c.x - r * 1.4, c.y - r * 1.4, r * 2.8, r * 2.8);
      g2.globalAlpha = .45 * k; g2.strokeStyle = col; g2.lineWidth = 3; g2.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + this.age / 400; g2.beginPath(); g2.moveTo(c.x + Math.cos(a) * r * .6, c.y + Math.sin(a) * r * .6); g2.lineTo(c.x + Math.cos(a) * r * 1.6, c.y + Math.sin(a) * r * 1.6); g2.stroke(); }
      g2.restore(); } });
}

/* ===== приёмы без урона ===== */
const BUFC = { atk: '#ff5a3a', def: '#4a9aff', spa: '#c05aff', spd: '#5ad8c0', spe: '#ffe14a' };
SH.arrow = new Path2D('M0 -10 L8 0 L3 0 L3 9 L-3 9 L-3 0 L-8 0Z');
function selfStep(z, A, now, dt) {
  const e = now - A.t1, m = A.mv, c = center(z), S = z.S;
  const col = m.self === 'buff' ? BUFC[Object.keys(m.up)[0]] : m.self === 'heal' || m.self === 'rest' ? (m.n === 'Лунный свет' ? '#c8b0ff' : '#7aff8a') : m.self === 'wish' ? '#ffe680'
    : m.self === 'screen' ? (m.scr === 'ref' ? '#ff8ac8' : '#ffe680') : m.wx === 'sun' ? '#ffb030' : '#6ab0ff';
  if (e < 600 && Math.random() < dt * 40) {
    if (m.self === 'buff') Pt({ x: c.x + rnd(-S * .45, S * .45), y: z.y + S * rnd(.6, 1), vy: -rnd(140, 260), sh: 'arrow', col, edge: '#ffffff', add: 0, size: rnd(7, 11), life: 700 });
    else if (m.self === 'heal') Pt({ x: c.x + rnd(-S * .45, S * .45), y: z.y + S * rnd(.5, 1), vy: -rnd(60, 140), sh: m.n === 'Насест' ? 'leaf' : 'star', col: m.n === 'Насест' ? '#ffffff' : col, edge: m.n === 'Насест' ? '#c8d8e8' : null, add: m.n === 'Насест' ? 0 : 1, size: rnd(5, 9), life: 800, vr: rnd(-3, 3) });
    else if (m.self === 'wish') Pt({ x: c.x + rnd(-S * .3, S * .3), y: z.y, vx: rnd(-40, 40), vy: -rnd(200, 360), sh: 'star5', col: pick(['#ffe680', '#ffffff']), edge: '#ffffff', add: 0, size: rnd(5, 8), life: 900, vr: 5 });
    else Pt({ x: c.x + rnd(-S * .5, S * .5), y: c.y + rnd(-S * .5, S * .5), size: rnd(6, 12), col, life: 400, fadeIn: 1 });
  }
  Pt({ x: c.x, y: c.y, size: S * (.55 + .1 * Math.sin(e / 60)), col, life: 60, a: .35 });
  if (!A.hit && e > 450) { A.hit = 1; selfApply(z, m, now); }
  if (e > 800) endAtk(z, now);
  return 0;
}
function selfApply(z, m, now) {
  const c = center(z);
  switch (m.self) {
    case 'buff': { const mul = m.growth && wx() === 'sun' ? 2 : 1, up = {}; for (const k in m.up) up[k] = m.up[k] * mul; boost(z, up); break; }   // Рост в солнце — вдвое
    case 'heal': { const add = Math.min(hpMax(z) - z.hp, Math.round(hpMax(z) * healAmt(m)));
      if (add <= 0) { popNum(z, 'не сработало', 'mis'); break; }
      z.hp += add; updHp(z); popNum(z, '+' + add, 'heal'); burst(c.x, c.y, 16, { sh: 'star', col: ['#7aff8a', '#ffffff'], s0: 100, s1: 300, life: 700, g: -100 }); break; }
    case 'rest': { if ((z.hp >= hpMax(z) && !z.cond) || terrOn('elec', z) || terrOn('misty', z)) { popNum(z, 'не сработало', 'mis'); break; }
      const add = hpMax(z) - z.hp; z.hp = hpMax(z); updHp(z); setCond(z, null); popNum(z, '+' + add, 'heal'); setCond(z, 'drw', null, 3 * turnMs(z)); break; }   // Отдых: всё здоровье, потом дремота 3 хода
    case 'wish': z.wish = { at: now + turnMs(z), amt: Math.round(hpMax(z) / 2) }; popNum(z, 'Пожелание…', 'buf'); break;   // через ход лечит половину
    case 'splash': burst(c.x, z.y + z.S * .9, 14, { col: ['#6ab0ff', '#bfe6ff'], s0: 120, s1: 260, life: 600, g: 500 }); popNum(z, 'ничего не произошло', 'mis'); break;   // Всплеск
    case 'screen': z.screen = z.screen || {}; z.screen[m.scr] = now + 5 * turnMs(z); screenFx(z, m.scr); flash(c.x, c.y, z.S, m.scr === 'ref' ? '#ff8ac8' : '#ffe680'); break;
    case 'weather': WEATHER = { type: m.wx, until: now + 5 * turnMs(z) }; weatherFx(); flash(W / 2, 0, 900, m.wx === 'sun' ? '#ffcc60' : '#6a90c0');
      if (cloudOn()) { const q = [...zoo.values()].find(o => abil(o) === 'cloud' && inB(o)); if (q) abilPop(q, 'cloud'); } break;
  }
}

/* ===== погода: солнце и дождь на весь экран, пока идёт бой (5 ходов) ===== */
function weatherFx() {
  const W0 = WEATHER;
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; const now = performance.now();
      if (WEATHER !== W0) return false;
      if (!BATTLE || BATTLE.phase !== 'fight') { WEATHER = null; return false; }
      if (now > W0.until) { const A = ARENAS[BATTLE.arena || 'none']; WEATHER = A.wx ? { type: A.wx, until: Infinity } : null; if (WEATHER) weatherFx(); return false; }
      this.f = Math.min(1, this.age / 600) * Math.min(1, (W0.until - now) / 800) * (cloudOn() ? .35 : 1);
      if (W0.type === 'rain') for (let i = 0; i < 4; i++) Pt({ x: rnd(0, W + 300), y: -20, vx: -260, vy: 1350, sh: 'spark', col: '#a8c8ff', size: 1.5, life: 850, a: .45 * this.f, add: 0 });
      else if (W0.type === 'sand') { for (let i = 0; i < 3; i++) Pt({ x: rnd(-200, W * .7), y: rnd(0, H), vx: rnd(900, 1400), vy: rnd(-40, 90), sh: 'dot', col: pick(['#d8b878', '#c8a060', '#e8d0a0']), size: rnd(1.5, 3), life: 1500, a: .6 * this.f, add: 0 });
        if (Math.random() < .15) Pt({ x: rnd(0, W), y: rnd(H * .4, H), vx: rnd(300, 500), vy: rnd(-20, 20), col: '#c8a060', add: 0, size: rnd(60, 120), grow: 1.3, life: 2200, a: .1 * this.f, fadeIn: 1 }); }
      else if (Math.random() < .3) Pt({ x: rnd(0, W), y: rnd(0, H * .6), vx: rnd(-10, 10), vy: rnd(10, 30), col: '#ffe0a0', size: rnd(3, 6), life: 2000, a: .5 * this.f, fadeIn: 1 });
      return true; },
    draw() { if (!this.f) return; g2.save();
      if (W0.type === 'sun') { const gr = g2.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, `rgba(255,190,80,${.2 * this.f})`); gr.addColorStop(1, 'rgba(255,190,80,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, 420);
        g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = .55 * this.f; g2.drawImage(spr('#ffd060'), W - 330, -230, 460, 460); }
      else if (W0.type === 'sand') { g2.fillStyle = `rgba(190,150,80,${.13 * this.f})`; g2.fillRect(0, 0, W, H); }
      else { const gr = g2.createLinearGradient(0, 0, 0, 380); gr.addColorStop(0, `rgba(40,55,80,${.22 * this.f})`); gr.addColorStop(1, 'rgba(40,55,80,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, 380); }
      g2.restore(); } });
}

const AR = document.createElement('div'); AR.className = 'ar'; AR.style.display = 'none'; document.body.appendChild(AR);
function arenaStart(B) {                                 // Зверобой: случайная арена (дуэль — обычная); возвращает её описание
  const ks = Object.keys(ARENAS); let r = Math.random() * ks.reduce((s, k) => s + ARENAS[k].w, 0); B.arena = 'none';
  if (!B.duel) for (const k of ks) { r -= ARENAS[k].w; if (r <= 0) { B.arena = k; break; } }
  const A = ARENAS[B.arena];
  if (A.wx) { WEATHER = { type: A.wx, until: Infinity }; weatherFx(); }
  if (A.col) terrainFx(B, A);
  AR.innerHTML = A.n ? `Арена: ${A.n}<small>${A.d}</small>` : ''; AR.style.display = A.n ? '' : 'none'; AR.style.borderColor = A.col || '#ffe14a';
  return A;
}
function terrainFx(B0, A) {                              // поле: светящаяся полоса по земле своего цвета и частицы
  const k = B0.arena;
  fxs.push({ age: 0, update(dt) { this.age += dt * 1000; if (BATTLE !== B0 || B0.phase !== 'fight') return false;
      if (Math.random() < dt * 22) { const x = rnd(B0.l, B0.r), y = H - rnd(0, 50);
        if (k === 'elec') Pt({ x, y, vx: rnd(-200, 200), vy: -rnd(50, 220), sh: 'spark', col: pick(['#ffe14a', '#ffffff']), size: 2.5, life: 240 });
        else if (k === 'grass') Pt({ x, y, vx: rnd(-20, 20), vy: -rnd(20, 60), sh: 'leaf', add: 0, col: pick(['#5fcf3a', '#8ae05a']), edge: '#1f6a1a', size: rnd(4, 6), vr: rnd(-3, 3), life: 1400 });
        else if (k === 'psy') Pt({ x, y, vy: -rnd(30, 80), sh: 'star', col: pick(['#ff5ab0', '#ffb0f0']), size: rnd(3, 5), life: 1000, vr: 3 });
        else Pt({ x, y: y - 20, vx: rnd(-30, 30), vy: -rnd(5, 20), col: '#ffd8f0', add: 0, a: .3, size: rnd(25, 45), grow: 1.2, life: 2200, fadeIn: 1 }); }
      return true; },
    draw() { const f = Math.min(1, this.age / 800), h = 120, gr = g2.createLinearGradient(0, H - h, 0, H);
      gr.addColorStop(0, hexA(A.col, 0)); gr.addColorStop(1, hexA(A.col, .3 * f)); g2.save(); g2.fillStyle = gr; g2.fillRect(B0.l, H - h, B0.r - B0.l, h); g2.restore(); } });
}

/* ===== каждый кадр: ожог, отравление, Семя-пиявка — раз в T0 (1/K хода), Пожелание, конец состояний ===== */
function envStep(now) {
  decalStep(now);
  for (const z of zoo.values()) {
    if (z.cond && (now > z.condUntil || isKO(z))) setCond(z, null);
    if (z.attract && now > z.attract.until) z.attract = null;
    if (isKO(z) || z.out || z.vanished) continue;
    if (z.cond) { const c = center(z);
      if (z.cond === 'par' && Math.random() < .05) Pt({ x: c.x + rnd(-z.S * .4, z.S * .4), y: c.y + rnd(-z.S * .4, z.S * .3), vx: rnd(-150, 150), vy: rnd(-150, 150), sh: 'spark', col: '#ffe14a', size: 2.5, life: 160 });
      if (z.cond === 'frb' && Math.random() < .12) Pt({ x: c.x + rnd(-z.S * .35, z.S * .35), y: c.y + rnd(-z.S * .35, z.S * .2), vy: rnd(10, 40), sh: 'star', col: pick(['#ffffff', '#bff4ff']), size: rnd(3, 5), life: 600, vr: 4 });
      if (z.cond === 'drw' && Math.random() < .03) Pt({ x: c.x + z.S * .25, y: z.y + z.S * .1, vx: rnd(20, 50), vy: -rnd(40, 70), sh: 'zz', col: '#d8e8ff', edge: '#3a4a6a', add: 0, size: rnd(6, 9), life: 1300 });
      if (z.cond === 'brn' && Math.random() < .12) Pt({ x: c.x + rnd(-z.S * .3, z.S * .3), y: c.y + rnd(0, z.S * .3), vy: -rnd(60, 120), col: pick(['#ff7a20', '#ffb030']), size: rnd(5, 9), life: 450, grow: -.5 });
      if ((z.cond === 'psn' || z.cond === 'tox') && Math.random() < .1) Pt({ x: c.x + rnd(-z.S * .3, z.S * .3), y: c.y + rnd(-z.S * .1, z.S * .3), vy: -rnd(30, 60), sh: 'dot', col: pick(['#b04ae0', '#d080ff']), add: 0, size: rnd(2.5, 4.5), life: 800 }); }
    if (z.seed && Math.random() < .06) { const c = center(z); Pt({ x: c.x + rnd(-z.S * .3, z.S * .3), y: c.y + rnd(-z.S * .3, z.S * .2), vy: -rnd(20, 50), sh: 'leaf', col: '#6ad84a', edge: '#1f6a1a', add: 0, size: 4, life: 700, vr: 3 }); }
    if (now - (z.chipT || 0) >= T0) {
      z.chipT = now;
      const K = KZ(z); let d = 0, src = null;
      if (z.cond === 'brn' || z.cond === 'frb') d += 1 / 16; else if (z.cond === 'psn') d += 1 / 8;
      else if (z.cond === 'tox') { d += Math.min(15, z.toxN || 1) / 16; if (++z.toxTick >= K) { z.toxTick = 0; z.toxN = Math.min(15, (z.toxN || 1) + 1); } }   // сильный яд растёт каждый ход
      if (z.seed) { src = zoo.get(z.seed); if (!inB(z) || !src || !inB(src)) { z.seed = null; src = null; } else d += 1 / 8; }
      const sd = inB(z) && wx() === 'sand' && sandHit(z) ? 1 / 16 : 0;
      if (inB(z) && terrOn('grass', z) && z.hp < hpMax(z)) { z.hp = Math.min(hpMax(z), z.hp + Math.max(1, Math.round(hpMax(z) / 16 / K))); updHp(z); }
      if (d || sd) { const hp = Math.max(1, Math.round(hpMax(z) * (d + sd) / K)); z.hp -= hp; updHp(z); if (d) popNum(z, '-' + hp, 'rec');
        if (src) { const s = Math.min(hpMax(src) - src.hp, Math.round(hpMax(z) / 8 / K)); if (s > 0) { src.hp += s; updHp(src); } drainFx(z, src); }
        if (z.hp <= 0) { knockout(z, now); continue; } }
    }
    if (z.wish && now >= z.wish.at) { const w = z.wish, add = Math.min(w.amt, hpMax(z) - z.hp); z.wish = null;
      if (add > 0) { z.hp += add; updHp(z); popNum(z, '+' + add, 'heal'); const c = center(z); burst(c.x, c.y - z.S * .4, 14, { sh: 'star5', add: 0, col: ['#ffe680', '#ffffff'], edge: '#ffffff', s0: 60, s1: 200, life: 900, g: 200, z0: 5, z1: 8 }); } }
  }
}
