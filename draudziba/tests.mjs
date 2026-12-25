// node tests.mjs: palaiž serveri ar tukšiem datiem pagaidu mapē un pārbauda visu API.
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'draudziba-')), PORT = 3197, B = `http://127.0.0.1:${PORT}`
let child
async function up() {
  child = spawn(process.execPath, [new URL('server.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1').replaceAll('%20', ' ')], {env: {...process.env, DATA, PORT, HOST: '127.0.0.1', WORK_HOST: '127.0.0.91'}, stdio: ['ignore', 'ignore', 'inherit']})
  for (let i = 0; i < 100; i++) { try { if ((await fetch(B + '/health')).ok) return } catch {} await new Promise(r => setTimeout(r, 50)) }
  throw Error('serveris nesākās')
}
const down = () => new Promise(r => { child.once('exit', r); child.kill() })
async function go(who, method, p, data, headers = {}) {
  const raw = data instanceof Uint8Array
  const r = await fetch(B + '/api/' + p, {method, headers: {...(data && {'Content-Type': raw ? 'image/jpeg' : 'application/json'}), ...(who?.c && {Cookie: who.c}), ...headers}, body: data ? raw ? data : JSON.stringify(data) : undefined})
  const set = r.headers.get('set-cookie')
  if (set && who) who.c = set.split(';')[0]
  return {s: r.status, v: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.arrayBuffer()}
}
const is = (r, s) => { assert.equal(r.s, s, JSON.stringify(r.v)); return r.v }
const W = `http://127.0.0.91:${PORT}/darbs/`
const worker = async (key, method, p, data) => { const r = await fetch(W + p, {method, headers: {Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'}, body: data instanceof Uint8Array ? data : data && JSON.stringify(data)}); return {s: r.status, v: r.headers.get('content-type')?.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer())} }
for (const k of ['kods', 'izlaide']) fs.writeFileSync(path.join(DATA, k + '.key'), k + '-atslega')
try {
  await up()
  const {friendCode, adminCode} = JSON.parse(fs.readFileSync(path.join(DATA, 'dati.json')))
  const boss = {}, a = {}, b = {}, phone = {}
  is(await go(null, 'GET', 'stavoklis'), 401)
  is(await go({}, 'POST', 'ieiet', {kods: 'nepareizs', vards: 'Zaglis'}), 403)
  assert.equal(is(await go(boss, 'POST', 'ieiet', {kods: adminCode, vards: 'Saimnieks'}), 200).me.admin, true)
  const av = is(await go(a, 'POST', 'ieiet', {kods: friendCode, vards: 'Jānis'}), 200)
  assert.equal(av.me.admin, false); assert.equal(av.invite, undefined)
  assert(!JSON.stringify(av).includes(adminCode))
  is(await go(b, 'POST', 'ieiet', {kods: friendCode, vards: 'jānis'}), 409)
  is(await go(b, 'POST', 'ieiet', {kods: friendCode, vards: 'Saimnieks'}), 409)
  is(await go(b, 'POST', 'ieiet', {kods: friendCode, vards: 'Anna'}), 200)
  is(await go(b, 'POST', 'ieiet', {kods: friendCode}), 200)
  // Bildes
  const jpg = new Uint8Array(500).fill(7); jpg.set([255, 216, 255])
  const img = is(await go(a, 'POST', 'bildes', jpg), 201).id
  is(await go(a, 'POST', 'bildes', new TextEncoder().encode('<svg onload=alert(1)></svg>')), 415)
  // Serveris aizver savienojumu, negaidot pārējo failu, tāpēc klients reizēm redz tikai pārtrūkumu.
  is(await go(a, 'POST', 'bildes', new Uint8Array(5 * 1024 * 1024)).catch(e => { if (!/ECONNRESET|EPIPE/.test(e.cause?.code)) throw e; return {s: 413} }), 413)
  is(await go(b, 'POST', 'ieteikumi', {kind: 'cits', title: 'Sveša bilde', images: [img]}), 400)
  is(await go(null, 'GET', 'bildes/' + img), 401)
  is(await go(a, 'GET', 'bildes/..%2Fdati.json'), 404)
  is(await go(a, 'GET', 'bildes/__proto__'), 404)
  // Ieteikumi
  const id = is(await go(a, 'POST', 'ieteikumi', {kind: 'masinas', title: '<b>Audi</b> 80', text: 'Sarkans', images: [img]}), 201).id
  is(await go(a, 'POST', 'ieteikumi', {kind: 'nav', title: 'Kaut kas'}), 400)
  is(await go(a, 'POST', 'ieteikumi', {kind: 'cits', title: ' '}), 400)
  is(await go(a, 'POST', 'ieteikumi', {kind: 'cits', title: 'No citurienes'}, {Origin: 'https://cits.lv'}), 403)
  assert.equal((await go(b, 'GET', 'bildes/' + img)).v.byteLength, 500)
  is(await go(a, 'POST', `ieteikumi/${id}/balss`, {balss: true}), 400)
  is(await go(b, 'POST', `ieteikumi/${id}/balss`, {balss: true}), 200)
  is(await go(b, 'POST', `ieteikumi/${id}/balss`, {balss: true}), 200)
  is(await go(b, 'POST', `ieteikumi/${id}/komentari`, {text: 'Man arī'}), 201)
  // Tiesības
  is(await go(a, 'PATCH', 'ieteikumi/' + id, {stage: 'gatavs'}), 403)
  is(await go(b, 'DELETE', 'ieteikumi/' + id), 403)
  is(await go(a, 'POST', 'uzaicinajums', {}), 403)
  is(await go(boss, 'PATCH', 'ieteikumi/' + id, {stage: 'darba', percent: 40}), 200)
  is(await go(boss, 'PATCH', 'ieteikumi/' + id, {percent: 101}), 400)
  is(await go(a, 'DELETE', 'ieteikumi/' + id), 403)
  let i = is(await go(a, 'GET', 'stavoklis'), 200).items[0]
  assert.deepEqual([i.stage, i.percent, i.votes.length, i.comments.length, i.title], ['darba', 40, 1, 1, '<b>Audi</b> 80'])
  is(await go(a, 'DELETE', `ieteikumi/${id}/komentari/${i.comments[0].id}`), 403)
  is(await go(b, 'DELETE', `ieteikumi/${id}/komentari/${i.comments[0].id}`), 200)
  // Otra ierīce, saite der vienreiz
  const {kods} = is(await go(a, 'POST', 'ierice', {}), 201)
  assert.equal(is(await go(phone, 'POST', 'ieiet', {ierice: kods}), 200).me.name, 'Jānis')
  is(await go({}, 'POST', 'ieiet', {ierice: kods}), 403)
  // Tūlītēja ziņa citiem
  const ac = new AbortController(), ev = await fetch(B + '/api/notikumi', {headers: {Cookie: b.c}, signal: ac.signal}), rd = ev.body.getReader()
  const live = (async () => { let t = ''; while (!t.includes('data: 1')) t += new TextDecoder().decode((await rd.read()).value) })()
  is(await go(boss, 'PATCH', 'ieteikumi/' + id, {stage: 'gatavs', version: '1.17'}), 200)
  await Promise.race([live, new Promise((_, n) => setTimeout(() => n(Error('nav notikuma')), 3000).unref())])
  ac.abort()
  // Pēc restarta viss paliek
  await down(); await up()
  i = is(await go(phone, 'GET', 'stavoklis'), 200).items[0]
  assert.equal(i.version, '1.17')
  // Jauna uzaicinājuma saite, vecā neder; draugi paliek iekšā
  is(await go(boss, 'POST', 'uzaicinajums', {}), 200)
  is(await go({}, 'POST', 'ieiet', {kods: friendCode, vards: 'Vēlais'}), 403)
  is(await go(b, 'GET', 'stavoklis'), 200)
  // Saimnieka saite esošam draugam
  assert.equal(is(await go(b, 'POST', 'ieiet', {kods: adminCode}), 200).me.admin, true)
  // Claude darbi. a ir draugs bez tiesībām, boss ir saimnieks
  const K = 'kods-atslega', Z = 'izlaide-atslega', D = `ieteikumi/${id}/darbs`, commit = 'a'.repeat(40)
  is(await go(a, 'POST', D, {prompt: 'Izdari to'}), 403)
  is(await go(a, 'POST', D + '/izlaist', {commit}), 403)
  is(await worker('nepareiza', 'POST', 'nem', {}), 401)
  assert.equal((await fetch(B + '/darbs/nem', {method: 'POST', headers: {Authorization: 'Bearer ' + K}})).status, 404)
  is(await go(boss, 'POST', D, {prompt: 'Izdari to'}), 201)
  is(await go(boss, 'POST', D, {prompt: 'Vēlreiz'}), 409)
  is(await go(boss, 'DELETE', 'ieteikumi/' + id), 409)
  const see = async who => is(await go(who, 'GET', 'stavoklis'), 200)
  assert.equal((await see(a)).darbi, undefined)
  assert.deepEqual(is(await worker(Z, 'POST', 'nem', {}), 200), {})
  const job = is(await worker(K, 'POST', 'nem', {}), 200)
  assert.deepEqual([job.id, job.prompt, job.fresh, job.images], [id, 'Izdari to', true, [img]])
  assert.equal(is(await worker(K, 'GET', 'bildes/' + img), 200).length, 500)
  assert.equal(is(await worker(K, 'POST', id + '/zina', {session: 's1', text: 'Daru', percent: 40}), 200).stop, false)
  i = (await see(a)).items[0]
  assert.deepEqual([i.stage, i.percent], ['darba', 40])
  is(await go(boss, 'POST', D + '/izlaist', {commit}), 409)
  is(await go(boss, 'POST', D + '/stop', {}), 200)
  assert.equal(is(await worker(K, 'POST', id + '/zina', {}), 200).stop, true)
  is(await worker(K, 'POST', id + '/beidz', {ok: false, text: 'Apturēts'}), 200)
  is(await go(boss, 'POST', D, {prompt: 'Turpini'}), 201)
  assert.deepEqual((({fresh, session}) => [fresh, session])(is(await worker(K, 'POST', 'nem', {}), 200)), [false, 's1'])
  is(await worker(K, 'PUT', id + '/diff', new TextEncoder().encode('+rinda')), 200)
  is(await worker(K, 'PUT', id + '/bundle', new TextEncoder().encode('bundle')), 200)
  is(await worker(K, 'PUT', id + '/html.gz', (await import('node:zlib')).gzipSync('<h1>Spēle</h1>')), 200)
  is(await worker(K, 'PUT', id + '/..%2Fdati.json', new Uint8Array(3)), 404)
  is(await worker(K, 'POST', id + '/beidz', {ok: true, commit, answer: 'Gatavs', version: '1.20'}), 200)
  is(await worker(K, 'PUT', id + '/bundle', new Uint8Array(3)), 409)
  assert.equal((await see(a)).items[0].stage, 'parbaude')
  assert.equal(is(await go(boss, 'GET', D + '/izmainas'), 200).diff, '+rinda')
  is(await go(a, 'GET', D + '/izmainas'), 403)
  is(await go(a, 'GET', D + '/spele'), 403)
  const game = await fetch(B + '/api/' + D + '/spele', {headers: {Cookie: boss.c}})
  assert.match(game.headers.get('content-security-policy'), /^sandbox allow-scripts allow-pointer-lock;/)
  assert.equal(await game.text(), '<h1>Spēle</h1>')
  is(await go(boss, 'POST', D + '/izlaist', {commit: 'b'.repeat(40)}), 409)
  is(await go(boss, 'POST', D + '/izlaist', {commit}), 200)
  assert.deepEqual(is(await worker(K, 'POST', 'nem', {}), 200), {})
  assert.equal(is(await worker(Z, 'POST', 'nem', {}), 200).commit, commit)
  assert.equal(is(await worker(Z, 'GET', id + '/bundle'), 200).toString(), 'bundle')
  // main pa to laiku mainījies: atpakaļ pie Claude, un jāapstiprina no jauna
  is(await worker(Z, 'POST', id + '/beidz', {ok: false, stale: true}), 200)
  assert.match(is(await worker(K, 'POST', 'nem', {}), 200).prompt, /git merge origin\/main/)
  // Īslaicīgā Claude piekļuve: prasa kods, dod izlaide
  const P = (k, d) => worker(k, 'POST', 'pieeja', d).then(r => is(r, 200))
  assert.equal((await P(Z, {})).vajag, false)
  assert.equal((await P(K, {})).token, undefined)
  assert.equal((await P(Z, {})).vajag, true)
  await P(Z, {token: 'islaicigs', until: Date.now() + 36e5})
  assert.equal((await P(K, {})).token, 'islaicigs')
  assert.equal((await P(K, {noraidits: 'islaicigs'})).token, undefined)
  assert.equal((await P(Z, {})).noraidits.length, 64)
  await P(Z, {token: 'drizbeigsies', until: Date.now() + 6e4})
  assert.equal((await P(K, {})).token, undefined)
  assert(!JSON.stringify(await see(boss)).includes('islaicigs') && !fs.readFileSync(path.join(DATA, 'dati.json'), 'utf8').includes('islaicigs'))
  // Izpildītājs restartējas darba vidū
  assert.deepEqual(is(await worker(K, 'POST', 'nem', {}), 200), {})
  assert.equal((await see(boss)).darbi[id].state, 'kluda')
  is(await go(boss, 'POST', D, {prompt: 'turpini'}), 201)
  is(await worker(K, 'POST', 'nem', {}), 200)
  is(await worker(K, 'POST', id + '/beidz', {ok: true, commit, version: '1.20'}), 200)
  is(await go(boss, 'POST', D + '/izlaist', {commit}), 200)
  is(await worker(Z, 'POST', 'nem', {}), 200)
  is(await worker(Z, 'POST', id + '/beidz', {ok: true}), 200)
  i = (await see(a)).items[0]
  assert.deepEqual([i.stage, i.version, i.percent], ['gatavs', '1.20', 100])
  is(await go(boss, 'DELETE', 'ieteikumi/' + id), 200)
  assert.equal(fs.readdirSync(path.join(DATA, 'darbi')).length, 0)
  assert.equal(fs.readdirSync(path.join(DATA, 'bildes')).length, 0)
  is(await go(a, 'POST', 'iziet', {}), 200)
  is(await go(a, 'GET', 'stavoklis'), 401)
  // Ziņojums par vietu no spēles, arī bez uzaicinājuma
  const G = 'https://priekule.autobums.lv', from = {Origin: G}, link = G + '/?ziema#skats=1.5,-2,0.3'
  const told = {vieta: 'Raiņa iela 5', piezime: 'Žogs par augstu', dati: 'Piezīme: žogs\nAtvērt spēlē: ' + link, bilde: Buffer.from(jpg).toString('base64')}
  is(await go(null, 'POST', 'zinojums', told), 403)
  is(await go(null, 'POST', 'zinojums', told, {Origin: 'https://cits.lv'}), 403)
  is(await go(null, 'POST', 'zinojums', {...told, bilde: 'PHN2Zz4='}, from), 415)
  is(await go(null, 'POST', 'zinojums', {...told, dati: ''}, from), 400)
  const pre = await fetch(B + '/api/zinojums', {method: 'OPTIONS', headers: from})
  assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-credentials')], [204, G, 'true'])
  assert.equal((await fetch(B + '/api/stavoklis', {headers: {...from, Cookie: boss.c}})).headers.get('access-control-allow-origin'), null)
  const spot = is(await go(null, 'POST', 'zinojums', told, from), 201).id
  let r = (await see(boss)).items.find(i => i.id === spot)
  assert.deepEqual([r.title, r.kind, r.user, r.stage, r.saite, r.vieta, r.dati, r.images.length], ['Raiņa iela 5: Žogs par augstu', 'vietas', 'spele', 'jauns', link, true, undefined, 1])
  assert.equal(is(await go(boss, 'GET', `ieteikumi/${spot}/dati`), 200).dati, told.dati)
  is(await go(null, 'GET', `ieteikumi/${spot}/dati`), 401)
  assert.equal((await go(boss, 'GET', 'bildes/' + r.images[0])).v.byteLength, 500)
  const bad = is(await go(boss, 'POST', 'zinojums', {...told, dati: 'Atvērt spēlē: https://cits.lv/#skats=1,2,3'}, from), 201).id
  r = (await see(boss)).items.find(i => i.id === bad)
  assert.deepEqual([r.user === 'spele', r.saite], [false, undefined])
  is(await go(boss, 'POST', `ieteikumi/${spot}/darbs`, {prompt: 'Salabo'}), 201)
  assert.match(is(await worker(K, 'POST', 'nem', {}), 200).prompt, /^Salabo\n\n[^]*Piezīme: žogs/)
  is(await worker(K, 'POST', spot + '/beidz', {ok: false}), 200)
  for (const x of [spot, bad]) is(await go(boss, 'DELETE', 'ieteikumi/' + x), 200)
  assert.equal(fs.readdirSync(path.join(DATA, 'bildes')).length, 0)
  let many
  for (let n = 0; n < 12; n++) many = await go(null, 'POST', 'zinojums', {...told, bilde: ''}, from)
  assert.equal(many.s, 429)
  let last
  for (let n = 0; n < 25; n++) last = await go({}, 'POST', 'ieiet', {kods: 'min' + n, vards: 'Bots'})
  assert.equal(last.s, 429)
  for (const f of ['', 'lapa.js', 'stils.css', 'overpass-latin.woff2']) assert.equal((await fetch(B + '/' + f)).status, 200)
  for (const f of ['server.mjs', '.dati/dati.json', '%2e%2e/server.mjs']) assert.equal((await fetch(B + '/' + f)).status, 404)
  console.log('Visas pārbaudes izietas')
} finally { child.kill(); await new Promise(r => setTimeout(r, 200)); fs.rmSync(DATA, {recursive: true, force: true}) }
