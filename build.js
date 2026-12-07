// сборка одного файла для OBS: shell.html + art.js + engine.js + moves.js + battle.js -> zverki.html
// node build.js [канал] — канал вшивается по умолчанию (иначе нужен ?channel= в адресе)
// follow.secret.json (не в репозитории) — токен Twitch для фильтра «только фолловеры»; без него фильтр выключен
const fs = require('fs'), d = __dirname + '/', rd = f => fs.readFileSync(d + f, 'utf8');
const ch = (process.argv[2] || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
const eng = rd('engine.js').replace("(P.get('channel') || '')", () => `(P.get('channel') || '${ch}')`);
const out = rd('shell.html').replace('/*ART*/', () => rd('art.js')).replace('/*ENGINE*/', () => (eng + '\n' + rd('moves.js') + '\n' + rd('battle.js')).replace('/*FOLLOW*/null', () => fs.existsSync(d + 'follow.secret.json') ? rd('follow.secret.json') : 'null'));
fs.writeFileSync(d + 'zverki.html', out); console.log('zverki.html', out.length, ch ? 'канал ' + ch : 'канал не задан');
