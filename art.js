/* ===== Рисунки зверьков: свои персонажи, вид сбоку, смотрят вправо; viewBox 0 0 100 100, лапы внизу (~y 92) ===== */
let UID = 0;
const rg = (id, p) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${p[0]}"/><stop offset=".55" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/></radialGradient>`;
function art(pals, draw) {
  const u = 'q' + (++UID); let defs = ''; const F = {}, L = {};
  for (const k in pals) { const p = pals[k];
    if (Array.isArray(p)) { defs += rg(u + k, p); L[k] = p[3]; } else { defs += p.def(u + k); L[k] = p.line; }
    F[k] = `url(#${u}${k})`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="--bd:${(-Math.random() * 5).toFixed(2)}s"><defs>${defs}</defs>${draw(F, L)}</svg>`;
}
const f1 = v => +v.toFixed(1);
const st = (l, w = 2) => `stroke="${l}"${w == null ? '' : ` stroke-width="${w}"`} stroke-linejoin="round" stroke-linecap="round"`;
const E = (cx, cy, rx, ry, f, l, x = '') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}" ${l ? st(l, /stroke-width/.test(x) ? null : 2) : ''} ${x}/>`;
const C = (cx, cy, r, f, l, x = '') => E(cx, cy, r, r, f, l, x);
const Pa = (d, f, l, x = '', w = 2) => `<path d="${d}" fill="${f}" ${l ? st(l, w) : ''} ${x}/>`;
const lin = (stops, line) => ({ line, def: id => `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>` });

const PAL = {
  fox: ['#ffd9a8', '#ff9a4a', '#d4581c', '#7a2e0c'], cream: ['#ffffff', '#fff3e0', '#efcf9f', '#9a6a3a'], paw: ['#7a5a4c', '#4a3028', '#2a1a14', '#1e120c'],
  flame: ['#fffbd0', '#ffc030', '#ff5a10', '#b82a00'],
  aqua: ['#d6f6ff', '#7fcff2', '#3a8fcc', '#1c4c7c'], shell: ['#ffe6a8', '#e8a650', '#a8642a', '#5a3412'], belly: ['#fffef0', '#fff1bd', '#e6c47e', '#8a6a30'],
  sky: ['#e0f4ff', '#7ab8f0', '#3f78c8', '#1a3a70'], volt: ['#fffde0', '#ffe64a', '#f0a800', '#7a5200'],
  tan: ['#fff1de', '#e9c79c', '#b88a5a', '#5a3a1a'], leaf: ['#e4ffbe', '#74d24e', '#2f8a2c', '#1a4a1a'], rose: ['#fff0f8', '#ff92c4', '#d0428a', '#7a1a4a'],
  ghost: ['#e2d6ff', '#9a7ae0', '#55309a', '#24104e'], gold: ['#fffbe0', '#ffe066', '#f0a820', '#8a5a00'],
  bun: ['#ffffff', '#fff2f8', '#f0c4da', '#9a5a80'], wingw: ['#ffffff', '#e2f2ff', '#a8c8f0', '#5a6aa0'],
  bear: ['#f0d2ae', '#b98b5d', '#7c5634', '#3a2412'], rock: ['#eef1f5', '#a3adb9', '#636e7c', '#2a3038'], cryst: ['#f0fdff', '#8ae6ff', '#2ea6d6', '#145a7a'],
  lynx: ['#fff0d6', '#e0b072', '#a5733e', '#4a2a12'],
  bird: ['#f2fcff', '#a2dcf4', '#4f9ccc', '#1e4a70'], beak: ['#ffe6a8', '#ffb43c', '#e0780e', '#7a3a00'], storm: ['#d8e8ff', '#5a7ac8', '#2a3a88', '#141c48'],
  jelly: ['#fff0fc', '#f4a6e6', '#b852c8', '#6a2080'],
  drag: ['#ece6ff', '#957fea', '#5444b4', '#241a5a'], memb: ['#ffe0f2', '#ff94c8', '#c84c8e', '#6a1a4a'], egg: ['#ffffff', '#fbf6ea', '#e2d6bc', '#8a7a5a'],
  peng: ['#a8c2e0', '#3e6094', '#1f365c', '#0e1a2e'], snow: ['#ffffff', '#f6fbff', '#d2e6f6', '#5a7a9a'], ice: ['#ffffff', '#cdf6ff', '#6ccaf0', '#2a7aa8'],
  scarf: ['#ffd0d0', '#ff5a5a', '#c02a3a', '#6a0a1a'], grey: ['#f4f4f8', '#c8cad6', '#8a8ea0', '#3a3e4e'],
};
const LIN_FLAME = lin([[0, '#d4501a'], [.45, '#ff7a20'], [.8, '#ffc040'], [1, '#fff2a0']], '#b8360a');

// глаз: тёмный овал, цветная радужка снизу, два блика; моргает (класс eye)
function eye(x, y, r, iris) {
  return `<g class="eye"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(r * .78)}" ry="${f1(r)}" fill="#1b1430"/>` +
    `<ellipse cx="${f1(x)}" cy="${f1(y + r * .38)}" rx="${f1(r * .55)}" ry="${f1(r * .42)}" fill="${iris}"/>` +
    `<circle cx="${f1(x + r * .22)}" cy="${f1(y - r * .38)}" r="${f1(r * .34)}" fill="#fff"/><circle cx="${f1(x - r * .28)}" cy="${f1(y + r * .3)}" r="${f1(r * .14)}" fill="#fff" opacity=".85"/></g>`;
}
// мордочка в 3/4 вправо: два глаза, румянец
function face(hx, hy, r, o = {}) {
  const er = r * (o.er || .23), ex = o.ex || 0, ey = o.ey || 0, iris = o.iris || '#5a3aa0';
  let s = eye(hx + r * (.06 + ex), hy + r * ey, er * .86, iris) + eye(hx + r * (.56 + ex), hy + r * ey, er, iris);
  if (o.brow) s += `<path d="M${f1(hx + r * (-.12 + ex))} ${f1(hy + r * (ey - .38))} l${f1(r * .32)} ${f1(r * .1)} M${f1(hx + r * (.4 + ex))} ${f1(hy + r * (ey - .32))} l${f1(r * .32)} ${f1(-r * .08)}" stroke="#2a1a22" stroke-width="2.2" stroke-linecap="round"/>`;
  if (o.cheek !== false) s += E(hx + r * (-.14 + ex), hy + r * (ey + .36), r * .15, r * .09, '#ff6f91', '', 'opacity=".45"') + E(hx + r * (.84 + ex), hy + r * (ey + .34), r * .1, r * .08, '#ff6f91', '', 'opacity=".45"');
  return s;
}
const mouthW = (x, y, w) => `<path d="M${f1(x - w)} ${f1(y)} q${f1(w / 2)} ${f1(w * .8)} ${f1(w)} 0 q${f1(w / 2)} ${f1(w * .8)} ${f1(w)} 0" fill="none" stroke="#3a1e2a" stroke-width="1.6" stroke-linecap="round"/>`;
const gloss = (x, y, r) => E(x - r * .38, y - r * .45, r * .24, r * .13, '#fff', '', `opacity=".55" transform="rotate(-35 ${f1(x - r * .38)} ${f1(y - r * .45)})"`);
function snout(hx, hy, r, k, f, l, nose = '#2a1820') {
  const sx = hx + r * .72, sy = hy + r * .32, rx = r * (.3 + .22 * k), ry = r * .3;
  return E(sx, sy, rx, ry, f, l) + E(sx + rx * .8, sy - ry * .5, r * .11, r * .085, nose, '') +
    `<path d="M${f1(sx + rx * .66)} ${f1(sy + ry * .12)} q${f1(-rx * .25)} ${f1(ry * .6)} ${f1(-rx * .62)} ${f1(ry * .32)}" fill="none" stroke="#3a1e2a" stroke-width="1.4" stroke-linecap="round"/>`;
}
function ears(type, hx, hy, r, f, l, fi) {
  if (!type) return '';
  if (type === 'round') return C(hx - r * .62, hy - r * .72, r * .33, f, l) + C(hx - r * .62, hy - r * .72, r * .17, fi, '') + C(hx + r * .28, hy - r * .9, r * .33, f, l) + C(hx + r * .28, hy - r * .9, r * .17, fi, '');
  if (type === 'bunny') {
    const e = (x, y, rot, len) => `<g transform="rotate(${rot} ${f1(x)} ${f1(y + r * len * .8)})">${E(x, y, r * .27, r * len, f, l)}${E(x, y + r * .1, r * .13, r * len * .7, fi, '')}</g>`;
    return e(hx - r * .42, hy - r * 1.4, -24, .85) + e(hx + r * .12, hy - r * 1.5, 8, .9);
  }
  const h = type === 'cat' ? 1.38 : 1.62;
  const ear = (x1, y1, tx, ty, x2, y2) => {
    const d = `M${f1(x1)} ${f1(y1)} Q${f1((x1 + tx) / 2 - r * .12)} ${f1((y1 + ty) / 2)} ${f1(tx)} ${f1(ty)} Q${f1((x2 + tx) / 2 + r * .12)} ${f1((y2 + ty) / 2)} ${f1(x2)} ${f1(y2)} Z`;
    const cx = (x1 + x2 + tx) / 3, cy = (y1 + y2 + ty) / 3 + r * .12;
    return Pa(d, f, l) + `<path d="${d}" fill="${fi}" transform="translate(${f1(cx)} ${f1(cy)}) scale(.55) translate(${f1(-cx)} ${f1(-cy)})"/>`;
  };
  return ear(hx - r * .88, hy - r * .15, hx - r * .72, hy - r * h, hx - r * .05, hy - r * .86) + ear(hx - r * .18, hy - r * .88, hx + r * .32, hy - r * (h + .12), hx + r * .74, hy - r * .48);
}
// огонёк, основание в (x, y)
function flame(x, y, h, w, F, L, k = 'fl') {
  const d = `M${f1(x)} ${f1(y)} C${f1(x - w)} ${f1(y - h * .05)} ${f1(x - w * 1.05)} ${f1(y - h * .55)} ${f1(x - w * .25)} ${f1(y - h * .72)} C${f1(x - w * .3)} ${f1(y - h * .5)} ${f1(x)} ${f1(y - h * .62)} ${f1(x + w * .15)} ${f1(y - h)} C${f1(x + w * .6)} ${f1(y - h * .7)} ${f1(x + w * 1.05)} ${f1(y - h * .35)} ${f1(x)} ${f1(y)} Z`;
  return `<g class="flick">${Pa(d, F[k], L[k], '', 1.5)}<path d="${d}" fill="#fff6c0" opacity=".9" transform="translate(${f1(x)} ${f1(y)}) scale(.5) translate(${f1(-x)} ${f1(-y)})"/></g>`;
}
function drop(x, y, r, f, l) {
  return Pa(`M${f1(x)} ${f1(y - r * 1.7)} C${f1(x + r * .3)} ${f1(y - r)} ${f1(x + r)} ${f1(y - r * .5)} ${f1(x + r)} ${f1(y + r * .1)} C${f1(x + r)} ${f1(y + r * .7)} ${f1(x + r * .5)} ${f1(y + r)} ${f1(x)} ${f1(y + r)} C${f1(x - r * .5)} ${f1(y + r)} ${f1(x - r)} ${f1(y + r * .7)} ${f1(x - r)} ${f1(y + r * .1)} C${f1(x - r)} ${f1(y - r * .5)} ${f1(x - r * .3)} ${f1(y - r)} ${f1(x)} ${f1(y - r * 1.7)} Z`, f, l, '', 1.5) +
    E(x - r * .4, y - r * .1, r * .22, r * .35, '#fff', '', 'opacity=".8"');
}
function star5(x, y, r, f, l, rot = 0) {
  let d = ''; for (let i = 0; i < 10; i++) { const a = (i * 36 - 90 + rot) * Math.PI / 180, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f1(x + Math.cos(a) * rr) + ' ' + f1(y + Math.sin(a) * rr); }
  return Pa(d + 'Z', f, l, '', 1.4);
}
function crystal(x, y, h, w, rot, F, L) {
  return `<g transform="rotate(${rot} ${f1(x)} ${f1(y)})">${Pa(`M${f1(x)} ${f1(y)} L${f1(x - w)} ${f1(y - h * .62)} L${f1(x)} ${f1(y - h)} L${f1(x + w)} ${f1(y - h * .62)} Z`, F.cr, L.cr, '', 1.5)}` +
    `<path d="M${f1(x)} ${f1(y - h * .95)} L${f1(x - w * .4)} ${f1(y - h * .6)}" stroke="#fff" stroke-width="1.4" opacity=".85"/></g>`;
}
function leafShape(x, y, l, w, rot, F, L, k = 'lf') {
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})">${Pa(`M0 0 C${f1(w)} ${f1(-l * .3)} ${f1(w * .8)} ${f1(-l * .8)} 0 ${f1(-l)} C${f1(-w * .8)} ${f1(-l * .8)} ${f1(-w)} ${f1(-l * .3)} 0 0Z`, F[k], L[k], '', 1.5)}` +
    `<path d="M0 ${f1(-l * .1)} L0 ${f1(-l * .85)}" stroke="${L[k]}" stroke-width="1" opacity=".6"/></g>`;
}
function flower(x, y, r, F, L) {
  let s = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += C(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .5, F.ro, L.ro, ''); }
  return s + C(x, y, r * .38, F.g, L.g);
}

/* ===== общие тела ===== */
const QG = [0,
  { hx: 62, hy: 47, hr: 21, bx: 42, by: 71, brx: 21, bry: 13, ly: 73, lh: 17, lw: 8, lx: [30, 38, 50, 57] },
  { hx: 69, hy: 39, hr: 17, bx: 45, by: 64, brx: 27, bry: 14, ly: 66, lh: 25, lw: 8, lx: [26, 34, 57, 64] },
  { hx: 74, hy: 32, hr: 16, bx: 45, by: 58, brx: 31, bry: 15, ly: 61, lh: 30, lw: 9, lx: [23, 32, 59, 67] }];
const lowQ = (g, k) => { const d = g.lh * k; return { ...g, lh: g.lh - d, by: g.by + d, hy: g.hy + d, ly: g.ly + d }; };
function quad(F, L, g, o) {
  const { hx, hy, hr, bx, by, brx, bry, ly, lh, lw, lx } = g, B = o.b || 'b', fb = F[B], lb = L[B];
  const leg = (x, far) => `<rect x="${f1(x - lw / 2)}" y="${f1(ly)}" width="${lw}" height="${f1(lh)}" rx="${lw / 2}" fill="${fb}" ${st(lb)}/>` +
    (o.paw ? `<rect x="${f1(x - lw / 2)}" y="${f1(ly + lh - lw * .9)}" width="${lw}" height="${f1(lw * .9)}" rx="${lw / 2}" fill="${F[o.paw]}" ${st(L[o.paw])}/>` : '') +
    (far ? `<rect x="${f1(x - lw / 2 - 1)}" y="${f1(ly)}" width="${lw + 2}" height="${f1(lh + 1)}" rx="${lw / 2}" fill="#000" opacity=".22"/>` : '');
  let s = (o.tail || '') + leg(lx[0], 1) + leg(lx[2], 1);
  s += E(bx + brx * .6, (by + hy) / 2 + hr * .3, hr * .58, (by - hy) / 2 + 3, fb, lb);
  s += E(bx, by, brx, bry, fb, lb);
  if (o.belly) s += E(bx + brx * .3, by + bry * .35, brx * .55, bry * .5, F[o.belly], '');
  if (o.chest) s += E(bx + brx * .72, by - bry * .4, hr * .5, hr * .58, F[o.chest], '');
  s += (o.body || '') + (o.back || '') + leg(lx[1]) + leg(lx[3]);
  s += ears(o.ears, hx, hy, hr, fb, lb, F[o.inner || B]) + (o.behindHead || '');
  s += C(hx, hy, hr, fb, lb) + gloss(hx, hy, hr);
  if (o.snout != null) s += snout(hx, hy, hr, o.snout, F[o.mz || B], L[o.mz || B], o.nose);
  s += face(hx, hy, hr, { ex: o.snout != null ? -.1 : 0, ey: o.snout != null ? -.1 : 0, ...(o.face || {}) });
  if (o.snout == null) s += mouthW(hx + hr * .38, hy + hr * .38, hr * .1);
  return s + (o.head || '');
}
const BG = [0,
  { hx: 56, hy: 44, hr: 22, bx: 50, by: 74, brx: 19, bry: 17, fy: 92 },
  { hx: 58, hy: 35, hr: 19, bx: 50, by: 68, brx: 22, bry: 22, fy: 93 },
  { hx: 60, hy: 28, hr: 18, bx: 48, by: 63, brx: 27, bry: 26, fy: 93 }];
function biped(F, L, g, o) {
  const { hx, hy, hr, bx, by, brx, bry, fy } = g, B = o.b || 'b', fb = F[B], lb = L[B], FT = o.foot || B, AR = o.arm || B;
  const foot = (x, far) => E(x, fy - 5, brx * .36, 6, F[FT], L[FT]) + (far ? E(x, fy - 5, brx * .36, 6, '#000', '', 'opacity=".22"') : '');
  const arm = (x, y, far, rot) => `<g transform="rotate(${rot} ${f1(x)} ${f1(y)})">${E(x, y, brx * .2, bry * .38, F[AR], L[AR])}${far ? E(x, y, brx * .2, bry * .38, '#000', '', 'opacity=".22"') : ''}</g>`;
  let s = (o.tail || '') + (o.back || '') + foot(bx - brx * .2, 1) + arm(bx + brx * .62, by - bry * .3, 1, -40);
  s += E(bx, by, brx, bry, fb, lb);
  if (o.belly) s += E(bx + brx * .3, by + bry * .12, brx * .6, bry * .72, F[o.belly], '');
  s += (o.body || '') + foot(bx + brx * .42);
  s += ears(o.ears, hx, hy, hr, fb, lb, F[o.inner || B]) + (o.behindHead || '');
  s += C(hx, hy, hr, fb, lb) + (o.facePatch ? E(hx + hr * .32, hy + hr * .08, hr * .6, hr * .55, F[o.facePatch], '') : '') + gloss(hx, hy, hr);
  if (o.snout != null) s += snout(hx, hy, hr, o.snout, F[o.mz || B], L[o.mz || B], o.nose);
  s += face(hx, hy, hr, { ex: o.snout != null ? -.1 : 0, ey: o.snout != null ? -.1 : 0, ...(o.face || {}) });
  if (o.beak) s += Pa(`M${f1(hx + hr * .68)} ${f1(hy + hr * .08)} L${f1(hx + hr * 1.28)} ${f1(hy + hr * .27)} L${f1(hx + hr * .68)} ${f1(hy + hr * .46)} Z`, F[o.beak], L[o.beak], '', 1.6);
  else if (o.snout == null) s += mouthW(hx + hr * .38, hy + hr * .4, hr * .1);
  s += (o.head || '') + arm(bx + brx * .5, by - bry * .05, 0, -28);
  return s + (o.front || '');
}

/* ===== 1. огненная лиса: Искрёнок → Огнелис → Пламехвост ===== */
function foxTail(g, F, L, s, rot) {
  const x = g.bx - g.brx * .78, y = g.by - g.bry * .25, k = g.brx / 21 * (s === 3 ? .85 : 1);
  let t = `<path d="M4 3 C-10 9 -27 0 -25 -17 C-23 -32 -11 -41 -1 -39 C-8 -33 -12 -23 -8 -13 C-5 -6 1 -4 6 -4 Z" fill="${F.tl}" stroke="${L.tl}" stroke-width="${f1(2 / k)}" stroke-linejoin="round"/>`;
  t += flame(-3, -36, s === 1 ? 12 : 19, s === 1 ? 5 : 7, F, L);
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${f1(k)})"><g class="tail">${t}</g></g>`;
}
function artFox(s) {
  const g = QG[s], tl = s === 1 ? lin([[0, '#d4581c'], [.5, '#ff9a4a'], [.72, '#ffc890'], [.8, '#fff3e0'], [1, '#ffffff']], '#7a2e0c') : LIN_FLAME;
  return art({ b: PAL.fox, c: PAL.cream, d: PAL.paw, fl: PAL.flame, tl }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const tail = (s === 3 ? [-36, -6, 24] : [0]).map(r => foxTail(g, F, L, s, r)).join('');
    let back = '', head = '';
    if (s === 3) back = flame(bx + brx * .35, by - bry * .75, hr * .85, hr * .3, F, L) + flame(bx + brx * .62, by - bry * 1.15, hr * .95, hr * .32, F, L);
    if (s >= 2) head = flame(hx - hr * .72, hy - hr * 1.5, hr * .55, hr * .2, F, L) + flame(hx + hr * .32, hy - hr * 1.68, hr * .6, hr * .22, F, L);
    if (s === 3) head += flame(hx + hr * .2, hy - hr * .5, hr * .38, hr * .15, F, L);
    return quad(F, L, g, { tail, back, head, ears: 'fox', inner: 'c', paw: 'd', chest: 'c', snout: 1, face: { iris: '#c2561a' } });
  });
}

/* ===== 2. водяная черепаха: Капелька → Волнопанц → Прибойник ===== */
function artTurtle(s) {
  const g = BG[s];
  return art({ b: PAL.aqua, sh: PAL.shell, c: PAL.belly, w: PAL.ice, ro: PAL.rose }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const sx = bx - brx * .5, sy = by - bry * .05, rx = brx * .8, ry = bry * 1.05;
    let back = E(sx, sy, rx, ry, F.sh, L.sh) + E(sx, sy, rx * .64, ry * .68, 'none', L.sh, 'opacity=".45" stroke-width="1.5"') +
      `<path d="M${f1(sx - rx * .64)} ${f1(sy)} L${f1(sx + rx * .64)} ${f1(sy)} M${f1(sx - rx * .1)} ${f1(sy - ry * .68)} L${f1(sx - rx * .1)} ${f1(sy + ry * .68)}" stroke="${L.sh}" stroke-width="1.4" opacity=".45"/>`;
    if (s >= 2) { let d = ''; for (let i = 0; i < 5; i++) { const a = Math.PI * (1.08 + i * .2), x = sx + Math.cos(a) * rx * .93, y = sy + Math.sin(a) * ry * .93; d += `M${f1(x - 4)} ${f1(y + 1)} q3 -6 7 -2 q-3 0 -3 3`; }
      back += `<path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>`; }
    if (s === 3) back += `<g transform="translate(${f1(sx - rx * .2)} ${f1(sy - ry * .9)})">` + Pa('M0 0 C-2 -8 -8 -10 -10 -18 M-3 -9 C2 -12 6 -14 8 -20 M-6 -14 C-10 -16 -14 -15 -16 -20', 'none', L.ro, '', 6) + Pa('M0 0 C-2 -8 -8 -10 -10 -18 M-3 -9 C2 -12 6 -14 8 -20 M-6 -14 C-10 -16 -14 -15 -16 -20', 'none', '#ff92c4', '', 3.5) + '</g>';
    const tx = sx - rx * .85, ty = sy + ry * .45;
    const tail = s === 1 ? Pa(`M${f1(tx + 4)} ${f1(ty)} c-8 2 -13 -5 -7 -9 c3 -1 6 2 3 4`, F.b, L.b) :
      `<g class="tail">${Pa(`M${f1(tx + 6)} ${f1(ty)} c-10 4 -20 -2 -18 -12 c1 -7 10 -8 11 -2 c1 4 -4 5 -5 2 c4 6 10 4 14 -2 z`, F.w, L.w)}</g>`;
    let head = '', behind = '';
    if (s === 1) head = drop(hx - hr * .1, hy - hr * 1.05, hr * .3, F.w, L.w);
    if (s >= 2) { const fin = (x, y, k) => Pa(`M${f1(x)} ${f1(y)} c${-6 * k} ${-3 * k} ${-12 * k} ${-12 * k} ${-9 * k} ${-20 * k} c${2 * k} ${5 * k} ${7 * k} ${7 * k} ${11 * k} ${5 * k} c${-3 * k} ${5 * k} ${-2 * k} ${10 * k} ${-2 * k} ${15 * k}Z`, F.w, L.w, '', 1.6);
      behind = fin(hx - hr * .6, hy - hr * .35, hr / 15) + fin(hx + hr * .1, hy - hr * .75, hr / 17); }
    if (s === 3) head += [[-.5, -.92], [0, -1.05], [.45, -.9]].map(([a, b]) => Pa(`M${f1(hx + hr * a)} ${f1(hy + hr * b + 4)} l-2 -9 l4 3 l3 -6 l1 8 Z`, F.ro, L.ro, '', 1.4)).join('');
    return biped(F, L, g, { back, tail, behindHead: behind, head, belly: 'c', face: { iris: '#2a6ab0' } });
  });
}

/* ===== 3. электро-белка: Щелчок → Разрядыш → Громобелк (летяга) ===== */
function artSquirrel(s) {
  const g = BG[s];
  return art({ b: PAL.sky, v: PAL.volt, c: PAL.cream }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g, k = brx / 19 * (s === 1 ? 1 : 1.12);
    let t = `<path d="M6 0 C-12 6 -28 -8 -24 -28 C-21 -44 -6 -52 5 -47 C13 -43 12 -33 4 -32 C-6 -31 -10 -22 -6 -12 C-3 -5 3 -4 8 -6 Z" fill="${F.b}" stroke="${L.b}" stroke-width="${f1(2 / k)}" stroke-linejoin="round"/>`;
    t += `<path d="M-21 -26 L-12 -31 L-14 -22 L-5 -26" fill="none" stroke="${L.v}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M-21 -26 L-12 -31 L-14 -22 L-5 -26" fill="none" stroke="#ffe64a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (s >= 2) t += [[-24, -10], [-26, -22], [-18, -40]].map(([x, y]) => `<path d="M${x} ${y} l-7 -3 l5 -2 l-5 -5" fill="none" stroke="#ffe64a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
    const tail = `<g transform="translate(${f1(bx - brx * .6)} ${f1(by + bry * .5)}) scale(${f1(k)})"><g class="tail">${t}</g></g>`;
    let back = '';
    if (s === 3) back = `<g class="wing" style="--o:100% 0%">${Pa(`M${f1(bx + brx * .4)} ${f1(by - bry * .45)} C${f1(bx - brx * .4)} ${f1(by - bry * 1.5)} ${f1(bx - brx * 1.9)} ${f1(by - bry * .3)} ${f1(bx - brx * .5)} ${f1(by + bry * .95)} Z`, F.b, L.b)}` +
      `<path d="M${f1(bx - brx * .2)} ${f1(by - bry * .7)} l-8 8 l7 1 l-8 9" fill="none" stroke="#ffe64a" stroke-width="3" stroke-linejoin="round"/></g>`;
    const tufts = `<path d="M${f1(hx - hr * .72)} ${f1(hy - hr * 1.38)} l-3 -6 l4 1 l-2 -6 M${f1(hx + hr * .32)} ${f1(hy - hr * 1.5)} l2 -7 l2 3 l2 -6" fill="none" stroke="#f0a800" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    const mark = Pa(`M${f1(hx + hr * .15)} ${f1(hy - hr * .78)} l${f1(-hr * .16)} ${f1(hr * .24)} l${f1(hr * .12)} 0 l${f1(-hr * .1)} ${f1(hr * .22)} l${f1(hr * .24)} ${f1(-hr * .3)} l${f1(-hr * .12)} 0 l${f1(hr * .08)} ${f1(-hr * .16)}Z`, F.v, L.v, '', 1.2);
    return biped(F, L, g, { tail, back, ears: 'cat', inner: 'c', belly: 'c', head: tufts + mark, face: { iris: '#2a5ab0' } });
  });
}

/* ===== 4. лиственный ёжик: Росток → Листоёж → Цветоёж ===== */
function artHedgehog(s) {
  const g0 = lowQ(QG[s], .45), g = { ...g0, bry: g0.bry * 1.35, by: g0.by - 2 };
  return art({ b: PAL.tan, lf: PAL.leaf, ro: PAL.rose, g: PAL.gold, d: PAL.paw }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g, n = [0, 6, 9, 11][s], len = [0, 12, 17, 20][s];
    let back = '';
    for (let i = 0; i < n; i++) { const a = Math.PI * (1.0 + .78 * i / (n - 1)), x = bx + Math.cos(a) * brx * .85, y = by + Math.sin(a) * bry * .85;
      back += leafShape(x, y, len * (.8 + .2 * Math.sin(i * 1.7)), len * .32, a * 180 / Math.PI + 90, F, L); }
    if (s === 3) back += flower(bx - brx * .55, by - bry * 1.0, 6, F, L) + flower(bx + brx * .05, by - bry * 1.28, 7, F, L) + flower(bx + brx * .55, by - bry * .95, 5.5, F, L);
    let head = '';
    if (s === 1) head = leafShape(hx - hr * .2, hy - hr * .9, 13, 5, -30, F, L) + leafShape(hx - hr * .1, hy - hr * .92, 11, 4.5, 25, F, L) + `<path d="M${f1(hx - hr * .15)} ${f1(hy - hr * .85)} l0 4" stroke="${L.lf}" stroke-width="2"/>`;
    if (s === 3) head = flower(hx - hr * .35, hy - hr * .85, 6.5, F, L);
    return quad(F, L, g, { back, head, ears: 'round', inner: 'ro', snout: .9, paw: 'd', face: { iris: '#3a7a2a' } });
  });
}

/* ===== 5. теневой кот-призрак: Дымок → Тенекот → Полночь (парит) ===== */
function artGhost(s) {
  return art({ b: PAL.ghost, c: PAL.cream, m: PAL.gold }, (F, L) => {
    const body = 'M32 50 C32 30 44 22 56 22 C70 22 80 32 80 48 C80 60 76 68 72 74 C68 78 64 74 60 78 C56 82 52 78 48 82 C44 86 40 80 36 84 C30 90 22 88 14 92 C22 84 26 78 30 70 C32 64 32 58 32 50 Z';
    let s0 = '';
    if (s >= 2) s0 += `<g class="tail">${Pa('M36 66 C28 74 16 72 6 78 C14 66 22 60 34 56Z', F.b, L.b, 'opacity=".85"')}</g>`;
    if (s === 3) s0 += `<g class="tail" style="animation-delay:-.7s">${Pa('M34 54 C24 54 14 46 4 50 C12 40 24 38 34 44Z', F.b, L.b, 'opacity=".75"')}</g>`;
    s0 += ears('cat', 57, 46, 22, F.b, L.b, F.m);
    s0 += Pa(body, F.b, L.b) + E(60, 64, 12, 8, '#fff', '', 'opacity=".15"') + gloss(56, 44, 22);
    s0 += face(57, 46, 20, { iris: '#ffcc33', er: .27 }) + mouthW(66, 56, 2.2);
    s0 += E(64, 72, 5, 3.8, F.b, L.b) + E(73, 70, 5, 3.8, F.b, L.b);
    if (s >= 2) s0 += Pa('M58 28 a6 6 0 1 0 6 7 a4.5 4.5 0 1 1 -6 -7Z', F.m, L.m, '', 1.2);
    if (s === 3) { s0 = `<g class="flick" style="--o:50% 50%">${Pa('M40 6 a13 13 0 1 0 16 16 a10 10 0 1 1 -16 -16Z', F.m, L.m, 'opacity=".95"', 1.4)}</g>` + s0;
      s0 += [[44, 66, 2.2], [52, 74, 1.6], [70, 62, 1.8], [40, 56, 1.5]].map(([x, y, r]) => star5(x, y, r * 1.6, '#fff', '', 0)).join(''); }
    return s0;
  });
}

/* ===== 6. звёздный кролик: Звездуля → Лунокрол → Звездокрыл (летает) ===== */
function artBunny(s) {
  const g = lowQ(QG[s], .4);
  return art({ b: PAL.bun, ro: PAL.rose, gd: PAL.gold, w: PAL.wingw }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const tail = C(bx - brx * .95, by - bry * .3, bry * .55, F.b, L.b);
    let back = '', head = star5(hx + hr * .2, hy - hr * .55, hr * .2, F.gd, L.gd), body = '';
    if (s >= 2) { head += star5(hx - hr * .6, hy - hr * 2.25, hr * .2, F.gd, L.gd, 15) + star5(hx + hr * .32, hy - hr * 2.4, hr * .22, F.gd, L.gd, -10);
      body = Pa(`M${f1(bx + brx * .7)} ${f1(by - bry * .6)} a6 6 0 1 0 6 7 a4.5 4.5 0 1 1 -6 -7Z`, F.gd, L.gd, '', 1.2); }
    if (s === 3) { const w = (rot, o) => `<g class="wing" style="--o:90% 100%;animation-delay:${o}s"><g transform="rotate(${rot} ${f1(bx)} ${f1(by - bry)})">${Pa(`M${f1(bx + 4)} ${f1(by - bry * .6)} C${f1(bx - 6)} ${f1(by - 40)} ${f1(bx - 30)} ${f1(by - 52)} ${f1(bx - 44)} ${f1(by - 46)} C${f1(bx - 34)} ${f1(by - 38)} ${f1(bx - 38)} ${f1(by - 30)} ${f1(bx - 30)} ${f1(by - 26)} C${f1(bx - 34)} ${f1(by - 18)} ${f1(bx - 22)} ${f1(by - 14)} ${f1(bx - 10)} ${f1(by - 10)} Z`, F.w, L.w)}</g></g>`;
      back = w(-8, 0); head += star5(hx - hr * .1, hy - hr * 1.05, hr * .16, F.gd, L.gd) + star5(hx + hr * .55, hy - hr * .95, hr * .13, F.gd, L.gd); }
    return quad(F, L, g, { tail, back, body, head, ears: 'bunny', inner: 'ro', snout: .2, nose: '#ff6f91', face: { iris: '#7a3ab0' } });
  });
}

/* ===== 7. каменный медведь: Камушек → Валунок → Скалобур ===== */
function artBear(s) {
  const g = BG[s];
  return art({ b: PAL.bear, c: PAL.cream, r: PAL.rock, cr: PAL.cryst }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const rock = (x, y, w, h) => Pa(`M${f1(x - w)} ${f1(y + h * .3)} L${f1(x - w * .7)} ${f1(y - h * .6)} L${f1(x + w * .1)} ${f1(y - h)} L${f1(x + w)} ${f1(y - h * .4)} L${f1(x + w * .8)} ${f1(y + h * .5)} L${f1(x - w * .2)} ${f1(y + h * .7)} Z`, F.r, L.r, '', 1.8);
    let back = '', body = '', head = '';
    if (s === 1) head = rock(hx - hr * .1, hy - hr * .92, hr * .32, hr * .26);
    if (s >= 2) { back = rock(bx - brx * .8, by - bry * .45, brx * .32, bry * .3) + rock(bx - brx * .55, by - bry * .85, brx * .3, bry * .28);
      body = rock(bx + brx * .25, by - bry * .78, brx * .34, bry * .26); }
    if (s === 3) { back = crystal(bx - brx * .85, by - bry * .55, 22, 6, -30, F, L) + crystal(bx - brx * .55, by - bry * .95, 28, 7, -12, F, L) + crystal(bx - brx * .15, by - bry * 1.05, 20, 5.5, 8, F, L) + back;
      head = rock(hx - hr * .45, hy - hr * .95, hr * .28, hr * .22); }
    return biped(F, L, g, { back, body, head, ears: 'round', inner: 'c', belly: 'c', snout: .45, mz: 'c', face: { iris: '#6a4a2a', brow: s >= 2 } });
  });
}

/* ===== 8. рысь: Коготок → Рысик → Саблезуб ===== */
function artLynx(s) {
  const g = QG[s];
  return art({ b: PAL.lynx, c: PAL.cream, d: PAL.paw, cr: PAL.cryst }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const tx = bx - brx * .9, ty = by - bry * .4, tl = s === 1 ? 14 : 11;
    const tail = `<g class="tail">${Pa(`M${f1(tx + 5)} ${f1(ty + 3)} C${f1(tx - tl * .5)} ${f1(ty)} ${f1(tx - tl)} ${f1(ty - 6)} ${f1(tx - tl)} ${f1(ty - 10)} C${f1(tx - tl + 4)} ${f1(ty - 13)} ${f1(tx - 2)} ${f1(ty - 6)} ${f1(tx + 5)} ${f1(ty - 3)} Z`, F.b, L.b)}${C(tx - tl + 1, ty - 9, 3.2, '#3a2412', '')}</g>`;
    let body = '', head = '', behind = '';
    if (s >= 2) body = [[-.5, -.3], [-.1, -.5], [.25, -.2], [-.35, .25], [.05, .15]].map(([a, b]) => E(bx + brx * a, by + bry * b, 2.6, 1.8, s === 3 ? '#4ab8e0' : '#7a4a22', '', s === 3 ? 'opacity=".85"' : 'opacity=".7"')).join('');
    const tuft = (x, y) => `<path d="M${f1(x)} ${f1(y)} l-1 -8 M${f1(x)} ${f1(y)} l3 -7" stroke="#2a1a10" stroke-width="2" stroke-linecap="round"/>`;
    head += tuft(hx - hr * .72, hy - hr * 1.38) + tuft(hx + hr * .32, hy - hr * 1.5);
    if (s >= 2) behind = Pa(`M${f1(hx - hr * .5)} ${f1(hy + hr * .5)} l-7 3 l5 2 l-6 5 l8 -1 l-2 6 l8 -6 Z`, F.c, L.c, '', 1.4);
    if (s === 3) { const sx = hx + hr * .72, sy = hy + hr * .32, rx = hr * .42;
      head += Pa(`M${f1(sx + rx * .1)} ${f1(sy + hr * .2)} l${f1(hr * .1)} ${f1(hr * .55)} l${f1(hr * .1)} ${f1(-hr * .55)}Z`, '#fff', '#8a8a9a', '', 1.2) + Pa(`M${f1(sx + rx * .5)} ${f1(sy + hr * .18)} l${f1(hr * .08)} ${f1(hr * .45)} l${f1(hr * .09)} ${f1(-hr * .45)}Z`, '#fff', '#8a8a9a', '', 1.2); }
    return quad(F, L, g, { tail, body, head, behindHead: behind, ears: 'cat', inner: 'c', chest: 'c', snout: .5, mz: 'c', face: { iris: s === 3 ? '#2ab0e0' : '#8a9a20', brow: s === 3 } });
  });
}

/* ===== 9. птица ветра: Пушок → Ветрокрыл → Буревестник (летают со 2-й стадии) ===== */
function artBird(s) {
  return art({ b: s === 3 ? PAL.storm : PAL.bird, c: PAL.snow, k: PAL.beak, w: PAL.wingw }, (F, L) => {
    if (s === 1) {
      let o = `<path d="M48 36 c-2 -8 4 -12 6 -6 M52 36 c2 -9 9 -9 7 -2 M45 38 c-6 -5 -2 -10 2 -6" fill="none" stroke="${L.b}" stroke-width="2.2" stroke-linecap="round"/>`;
      o += `<path d="M42 86 l-2 7 M42 90 l-4 3 M58 86 l0 7 M58 90 l4 3" stroke="#e0780e" stroke-width="2.4" stroke-linecap="round"/>`;
      o += C(50, 62, 26, F.b, L.b) + E(57, 72, 15, 14, F.c, '') + gloss(48, 56, 24);
      o += `<g class="wing" style="--o:80% 20%;animation-duration:.18s">${E(36, 66, 9, 13, F.b, L.b, 'transform="rotate(20 36 66)"')}</g>`;
      o += face(52, 54, 20, { iris: '#2a5a90' }) + Pa('M68 60 L80 64 L68 69 Z', F.k, L.k, '', 1.6);
      return o;
    }
    const big = s === 3;
    const wing = (dark, delay) => `<g class="wing" style="--o:95% 95%;animation-delay:${delay}s">${Pa('M56 48 C48 30 30 16 10 14 C16 20 18 24 16 28 C22 28 26 31 26 34 C32 34 38 38 40 44 Z', F.b, L.b)}` +
      `<path d="M50 40 C40 30 30 24 18 22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>${big ? Pa('M10 14 C16 20 18 24 16 28 C14 24 12 20 10 14Z', '#1a2450', '') : ''}${dark ? '<path d="M56 48 C48 30 30 16 10 14 C16 20 18 24 16 28 C22 28 26 31 26 34 C32 34 38 38 40 44 Z" fill="#000" opacity=".25"/>' : ''}</g>`;
    let o = wing(1, -.15);
    o += Pa('M28 60 C18 62 8 58 2 62 C8 54 18 52 28 54 Z', F.b, L.b) + Pa('M28 64 C20 70 10 70 4 74 C10 66 18 62 30 60 Z', F.b, L.b);
    if (big) o += `<path d="M6 62 c-6 -2 -6 -10 0 -10 c4 0 4 5 1 5 M4 74 c-6 2 -5 10 1 9 c4 -1 3 -6 0 -5" fill="none" stroke="#bfe6ff" stroke-width="2.4" stroke-linecap="round"/>`;
    o += `<path d="M46 72 l-3 8 M54 72 l2 8" stroke="#e0780e" stroke-width="2.6" stroke-linecap="round"/>`;
    o += E(46, 58, 24, 15, F.b, L.b, 'transform="rotate(-12 46 58)"') + E(52, 64, 14, 8, F.c, '', 'transform="rotate(-12 52 64)"');
    const cr = big ? 'M64 30 C58 16 50 10 40 10 C48 14 52 20 54 26 M66 28 C64 16 60 8 52 2 C58 10 60 18 60 26 M68 28 C70 18 70 10 66 4' : 'M64 30 C60 20 54 16 48 16 M67 28 C66 20 64 14 58 10';
    o += `<path d="${cr}" fill="none" stroke="${L.b}" stroke-width="5" stroke-linecap="round"/><path d="${cr}" fill="none" stroke="${big ? '#8aa8f0' : '#a2dcf4'}" stroke-width="3" stroke-linecap="round"/>`;
    o += C(70, 40, 15, F.b, L.b) + gloss(70, 40, 15) + face(70, 39, 14, { iris: big ? '#e0b020' : '#2a5a90', brow: big }) + Pa('M82 40 L95 44 L82 48 Z', F.k, L.k, '', 1.6);
    o += wing(0, 0);
    return o;
  });
}

/* ===== 10. пси-медуза: Медузка → Мираж (парит) ===== */
function artJelly(s) {
  return art({ b: PAL.jelly, gd: PAL.gold, w: PAL.ice }, (F, L) => {
    const n = s === 1 ? 4 : 6, len = s === 1 ? 26 : 36;
    let o = '';
    for (let i = 0; i < n; i++) { const x = 30 + i * (44 / (n - 1));
      o += `<g class="tent" style="animation-delay:${-i * .2}s"><path d="M${f1(x)} 54 c-4 ${f1(len * .3)} 4 ${f1(len * .5)} 0 ${f1(len * .75)} c-2 ${f1(len * .15)} 1 ${f1(len * .2)} 0 ${f1(len * .25)}" fill="none" stroke="${L.b}" stroke-width="4.4" stroke-linecap="round"/><path d="M${f1(x)} 54 c-4 ${f1(len * .3)} 4 ${f1(len * .5)} 0 ${f1(len * .75)} c-2 ${f1(len * .15)} 1 ${f1(len * .2)} 0 ${f1(len * .25)}" fill="none" stroke="#f4a6e6" stroke-width="2.4" stroke-linecap="round"/>` +
        (s === 2 ? C(x, 54 + len, 2.6, '#fff', '', 'opacity=".9"') : '') + '</g>';
    }
    if (s === 2) { let d = 'M20 46'; for (let i = 0; i <= 6; i++) { const a = Math.PI * (1 + i / 6), x = 52 + Math.cos(a) * 36, y = 44 + Math.sin(a) * 32; d += ` Q${f1(52 + Math.cos(a - .26) * 42)} ${f1(44 + Math.sin(a - .26) * 38)} ${f1(x)} ${f1(y)}`; }
      o += Pa(d + 'Z', '#ffd0f4', L.b, 'opacity=".85"'); }
    o += Pa('M22 52 C22 28 38 16 52 16 C66 16 82 28 82 52 C76 56 70 52 64 56 C58 60 52 54 46 58 C40 60 34 54 28 58 C24 56 22 54 22 52Z', F.b, L.b, 'opacity=".95"');
    o += `<path d="M30 36 C34 26 42 22 50 21" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    o += face(52, 42, 18, { iris: '#b02aa0', er: .25 }) + mouthW(59, 50, 2);
    o += Pa('M52 9 L57 15 L52 22 L47 15 Z', F.w, L.w, '', 1.4);
    if (s === 2) o += `<g class="flick" style="--o:50% 50%">${C(55, 30, 3.6, '#ff4ad0', '#fff', 'stroke-width="1.4"')}</g>`;
    return o;
  });
}

/* ===== 11. дракон: Дракоша (в скорлупке) → Чешуйник → Небодрак (летает) ===== */
function artDragon(s) {
  const g = BG[s];
  return art({ b: PAL.drag, c: PAL.belly, m: PAL.memb, e: PAL.egg, h: PAL.cream }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    const tx = bx - brx * .8, ty = by + bry * .5;
    let tail = Pa(`M${f1(tx + 6)} ${f1(ty - 4)} C${f1(tx - 8)} ${f1(ty + 2)} ${f1(tx - 18)} ${f1(ty - 2)} ${f1(tx - 24 * (s === 1 ? .5 : 1))} ${f1(ty - 12)} C${f1(tx - 14)} ${f1(ty - 6)} ${f1(tx - 4)} ${f1(ty - 10)} ${f1(tx + 6)} ${f1(ty - 12)} Z`, F.b, L.b);
    if (s >= 2) tail += Pa(`M${f1(tx - 24)} ${f1(ty - 12)} l-6 -2 l2 -6 l6 4 Z`, F.m, L.m, '', 1.5);
    let back = '';
    const wingSz = [0, .45, .75, 1.35][s];
    const wing = (dark) => `<g class="wing" style="--o:100% 100%;animation-duration:${s === 3 ? .42 : .9}s"><g transform="translate(${f1(bx + brx * .1)} ${f1(by - bry * .7)}) scale(${wingSz})">` +
      Pa('M0 0 C-6 -20 -22 -34 -40 -36 C-36 -30 -36 -24 -38 -20 C-32 -20 -28 -16 -28 -12 C-22 -12 -16 -8 -14 -2 Z', F.m, L.m) +
      Pa('M0 0 C-6 -20 -22 -34 -40 -36', 'none', L.b, '', 4) + (dark ? Pa('M0 0 C-6 -20 -22 -34 -40 -36 C-36 -30 -36 -24 -38 -20 C-32 -20 -28 -16 -28 -12 C-22 -12 -16 -8 -14 -2 Z', '#000', '', 'opacity=".25"') : '') + '</g></g>';
    back = wing(1);
    if (s >= 2) for (let i = 0; i < 4; i++) { const a = Math.PI * (1.1 + i * .17), x = bx + Math.cos(a) * brx, y = by + Math.sin(a) * bry;
      back += Pa(`M${f1(x - 4)} ${f1(y + 2)} L${f1(x + Math.cos(a) * 9)} ${f1(y + Math.sin(a) * 9)} L${f1(x + 4)} ${f1(y + 2)} Z`, F.m, L.m, '', 1.5); }
    const hl = s === 1 ? .35 : s === 2 ? .55 : .7;
    const horn = (x, y, rot) => `<g transform="rotate(${rot} ${f1(x)} ${f1(y)})">${Pa(`M${f1(x - 3)} ${f1(y)} C${f1(x - 4)} ${f1(y - hr * hl * .6)} ${f1(x - 8)} ${f1(y - hr * hl)} ${f1(x - 12)} ${f1(y - hr * hl * 1.1)} C${f1(x - 4)} ${f1(y - hr * hl * .8)} ${f1(x + 3)} ${f1(y - hr * hl * .4)} ${f1(x + 3)} ${f1(y)} Z`, F.h, L.h, '', 1.6)}</g>`;
    const behind = horn(hx - hr * .55, hy - hr * .7, -10) + horn(hx + hr * .05, hy - hr * .9, 5);
    let front = '';
    if (s === 1) { let d = `M${f1(bx - brx * 1.15)} ${f1(by + 2)}`; for (let i = 1; i <= 8; i++) d += ` L${f1(bx - brx * 1.15 + i * brx * 2.3 / 8)} ${f1(by + (i % 2 ? -6 : 2))}`;
      d += ` C${f1(bx + brx * 1.2)} ${f1(by + bry * 1.3)} ${f1(bx - brx * 1.2)} ${f1(by + bry * 1.3)} ${f1(bx - brx * 1.15)} ${f1(by + 2)} Z`; front = Pa(d, F.e, L.e) + E(bx - brx * .4, by + bry * .5, 3, 5, '#fff', '', 'opacity=".7"'); }
    const body = s >= 2 ? `<path d="M${f1(bx + brx * .1)} ${f1(by - bry * .2)} l${f1(brx * .5)} 0 M${f1(bx + brx * .05)} ${f1(by + bry * .15)} l${f1(brx * .55)} 0 M${f1(bx + brx * .1)} ${f1(by + bry * .5)} l${f1(brx * .45)} 0" stroke="#c8a050" stroke-width="1.4" opacity=".7"/>` : '';
    return biped(F, L, g, { tail, back, body, behindHead: behind, front, belly: 'c', snout: .6, face: { iris: '#e0a020', brow: s === 3 } }) + (s >= 2 ? '' : '');
  });
}

/* ===== 12. ледяной пингвин: Снежок → Ледыш → Айсберг ===== */
function artPenguin(s) {
  const g = BG[s];
  return art({ b: s === 1 ? PAL.grey : PAL.peng, c: PAL.snow, k: PAL.beak, sc: PAL.scarf, cr: PAL.ice }, (F, L) => {
    const { hx, hy, hr, bx, by, brx, bry } = g;
    let head = '', behind = '', body = '', back = '';
    if (s === 1) head = `<path d="M${f1(hx - hr * .2)} ${f1(hy - hr * .95)} c-3 -6 3 -9 5 -4 c1 -5 7 -4 5 1" fill="none" stroke="${L.b}" stroke-width="2.2" stroke-linecap="round"/>`;
    if (s >= 2) { const n = s === 2 ? 3 : 5; for (let i = 0; i < n; i++) { const a = -150 + i * (120 / (n - 1)), r = a * Math.PI / 180;
      behind += crystal(hx + Math.cos(r) * hr * .8, hy + Math.sin(r) * hr * .8, s === 2 ? 14 : 18 + (i === (n >> 1) ? 6 : 0), 4.5, a + 90, F, L); } }
    if (s === 3) back = crystal(bx - brx * .4, by - bry * .7, 20, 6, -40, F, L) + crystal(bx + brx * .1, by - bry * .95, 16, 5, -15, F, L);
    const sy = hy + hr * .92;
    const scarf = `<g class="tail" style="--o:90% 0%">${Pa(`M${f1(hx - hr * .55)} ${f1(sy)} l-3 ${f1(hr * .7)} l7 0 l1 ${f1(-hr * .6)}Z`, F.sc, L.sc, '', 1.6)}</g>` +
      Pa(`M${f1(hx - hr * .75)} ${f1(sy - 3)} Q${f1(hx)} ${f1(sy + 6)} ${f1(hx + hr * .75)} ${f1(sy - 3)} L${f1(hx + hr * .7)} ${f1(sy + 4)} Q${f1(hx)} ${f1(sy + 13)} ${f1(hx - hr * .7)} ${f1(sy + 4)} Z`, F.sc, L.sc, '', 1.6) +
      `<path d="M${f1(hx - hr * .4)} ${f1(sy + 2)} l0 6 M${f1(hx)} ${f1(sy + 4)} l0 6 M${f1(hx + hr * .4)} ${f1(sy + 2)} l0 6" stroke="#fff" stroke-width="1.6" opacity=".7"/>`;
    return biped(F, L, g, { back, body, behindHead: behind, head: head + scarf, belly: 'c', facePatch: s === 1 ? '' : 'c', foot: 'k', beak: 'k', face: { iris: '#2a6ab0' } });
  });
}
