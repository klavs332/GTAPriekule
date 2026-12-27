// Draudzība: draugu ieteikumi spēlei un to progress. Bez ārējām bibliotēkām, Node 18+.
// Dati ir vienā JSON failā mapē DATA, bildes blakus. Spēles serverim nepieskaras.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {randomBytes, createHash, timingSafeEqual} from 'node:crypto'
import {pipeline} from 'node:stream/promises'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PORT = +(process.env.PORT || 3091)
const HOST = process.env.HOST || '127.0.0.1'
const PROXY = process.env.TRUST_PROXY === '1'
const DATA = process.env.DATA || process.env.STATE_DIRECTORY || path.join(HERE, '.dati')
const IMAGES = path.join(DATA, 'bildes')
const BACKUPS = path.join(DATA, 'kopijas')
const JOBS = path.join(DATA, 'darbi')
const DB = path.join(DATA, 'dati.json')
// Izpildītāji (darbinieks.mjs) runā ar atsevišķu adresi, kuru nginx nerāda ārpusē.
const WORK_HOST = process.env.WORK_HOST || '127.0.0.91'
const workKey = n => { try { return fs.readFileSync(path.join(process.env.CREDENTIALS_DIRECTORY || DATA, n + '.key'), 'utf8').trim() } catch { return '' } }
const WORK_KEYS = {kods: workKey('kods'), izlaide: workKey('izlaide')}

export const STAGES = ['jauns', 'rinda', 'darba', 'parbaude', 'gatavs', 'nebus']
const KINDS = ['masinas', 'brauksana', 'misijas', 'vietas', 'kludas', 'cits']
const IMAGE_MAX = 4 * 1024 * 1024
const IMAGES_TOTAL = 2 * 1024 ** 3
const DAY = 864e5
// Spēles lapa, no kuras pieņem “Ziņot par vietu” arī bez uzaicinājuma. Autors tad ir “No spēles”.
const GAMES = process.env.SPELE_ADRESE ? [process.env.SPELE_ADRESE] : ['https://nfspriekule.lv', 'https://priekule.autobums.lv']
const REPORT_IMAGE_MAX = 2 * 1024 * 1024
const NOBODY = 'spele'
const SITE = process.env.ADRESE || 'https://draudziba.autobums.lv'

for (const d of [DATA, IMAGES, BACKUPS, JOBS]) fs.mkdirSync(d, {recursive: true, mode: 0o700})
const key = n => randomBytes(n).toString('base64url')
const hash = s => createHash('sha256').update(String(s)).digest('hex')
const same = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)))

// Bojātu datu failu nepārraksta: labāk nesākties nekā pazaudēt ieteikumus.
const db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8'))
  : {next: 1, friendCode: key(9), adminCode: key(18), users: [], sessions: {}, items: [], images: {}}
// Claude darbi pēc ieteikuma numura. Tos redz tikai saimnieks.
db.jobs ??= {}

function save() {
  const tmp = DB + '.tmp', f = fs.openSync(tmp, 'w', 0o600)
  try { fs.writeFileSync(f, JSON.stringify(db)); fs.fsyncSync(f) } finally { fs.closeSync(f) }
  fs.renameSync(tmp, DB)
  const today = path.join(BACKUPS, new Date().toISOString().slice(0, 10) + '.json')
  if (!fs.existsSync(today)) {
    fs.copyFileSync(DB, today)
    fs.readdirSync(BACKUPS).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0, -14)
      .forEach(f => fs.unlinkSync(path.join(BACKUPS, f)))
  }
}
save()
let imageBytes = Object.values(db.images).reduce((n, i) => n + i.size, 0)

class Fail extends Error { constructor(status, text) { super(text); this.status = status } }
const fail = (status, text) => { throw new Fail(status, text) }

// Cik reižu laika logā drīkst: atsevišķi katrai darbībai un cilvēkam vai adresei.
const hits = new Map()
function limit(name, who, max, ms, text) {
  const k = name + ' ' + who, now = Date.now(), list = (hits.get(k)?.list || []).filter(t => now - t < ms)
  if (list.length >= max) fail(429, text)
  list.push(now)
  hits.set(k, {list, until: now + ms})
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.until < now) hits.delete(k) }, 6e4).unref()

const deviceCodes = new Map()
const listeners = new Set()
const tell = () => { for (const l of listeners) l.res.write('data: 1\n\n') }
const changed = () => { save(); tell() }
setInterval(() => { for (const l of listeners) l.res.write(': ping\n\n') }, 25e3).unref()

const text = (v, max, what, min = 1) => {
  if (typeof v !== 'string') fail(400, `Trūkst: ${what}.`)
  const s = v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim()
  if (s.length < min) fail(400, min > 1 ? `Vismaz ${min} zīmes: ${what}.` : `Aizpildi: ${what}.`)
  if (s.length > max) fail(400, `Par garu: ${what}. Var līdz ${max} zīmēm.`)
  return s
}

async function body(req, max) {
  if (+req.headers['content-length'] > max) fail(413, 'Par lielu.')
  const parts = []
  let size = 0
  for await (const c of req) { if ((size += c.length) > max) fail(413, 'Par lielu.'); parts.push(c) }
  return Buffer.concat(parts)
}
async function json(req, max = 32e3) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) fail(415, 'Vajag JSON.')
  let v
  try { v = JSON.parse(await body(req, max)) } catch (e) { if (e instanceof Fail) throw e; fail(400, 'Nederīgs pieprasījums.') }
  return v && typeof v === 'object' && !Array.isArray(v) ? v : fail(400, 'Nederīgs pieprasījums.')
}

const ip = req => PROXY ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || 'nav' : req.socket.remoteAddress
const token = req => /(?:^|;\s*)sesija=([\w-]+)/.exec(req.headers.cookie || '')?.[1]
const userOf = req => { const t = token(req), s = t && db.sessions[hash(t)]; return s && db.users.find(u => u.id === s.user) }
const cookie = (v, age) => `sesija=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${PROXY ? '; Secure' : ''}`

function startSession(res, user) {
  const t = key(32), mine = Object.entries(db.sessions).filter(([, s]) => s.user === user.id).sort((a, b) => a[1].at - b[1].at)
  while (mine.length >= 20) delete db.sessions[mine.shift()[0]]
  db.sessions[hash(t)] = {user: user.id, at: Date.now()}
  res.setHeader('Set-Cookie', cookie(t, 400 * 86400))
}

function send(res, status, value) {
  const b = Buffer.from(JSON.stringify(value))
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Content-Length': b.length, 'Cache-Control': 'no-store'})
  res.end(b)
}

const imageType = b => b.length < 12 ? null
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
  : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png'
  : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null

function dropImages(ids) {
  for (const id of ids) {
    if (!db.images[id]) continue
    imageBytes -= db.images[id].size
    delete db.images[id]
    fs.rmSync(path.join(IMAGES, id), {force: true})
  }
}
// Augšupielādētas, bet nekad neiesniegtas bildes.
function sweep() {
  const old = Object.keys(db.images).filter(id => !db.images[id].item && Date.now() - db.images[id].at > DAY)
  if (old.length) { dropImages(old); save() }
}
sweep()
setInterval(sweep, 36e5).unref()

const state = me => ({
  me: {id: me.id, name: me.name, admin: !!me.admin},
  invite: me.admin ? db.friendCode : undefined,
  users: db.users.map(({id, name, admin}) => ({id, name, admin: !!admin})),
  // Vietas dati ir gari un vajadzīgi tikai atvērtam ziņojumam un Claude.
  items: db.items.map(({dati, ...i}) => {
    // Arī vecajiem ieteikumiem rāda spēles jauno numerāciju. Saglabāto ierakstu nemaina.
    if (i.version) i.version = i.version.replace(/^1\.(\d+)$/, '0.$1')
    if (dati) i.vieta = true
    return i
  }),
  darbi: me.admin ? db.jobs : undefined,
  darbinieks: me.admin ? Date.now() - Math.min(lastSeen.kods, lastSeen.izlaide) < 12e4 : undefined
})

// Claude darbs mākoņa sesijā: rinda → strada → gaida → izlaiz → izlaists. Ja neizdodas, kluda.
// `out` ir ziņa, kas vēl jānodod sesijai: darbs, izlaist vai stop.
const lastSeen = {kods: 0, izlaide: 0}
const BUSY = ['rinda', 'strada', 'izlaiz']
const WORK_LIMIT = 120 * 6e4, RELEASE_LIMIT = 40 * 6e4
const jobFile = (id, ext) => path.join(JOBS, id + ext)
function setStage(item, stage, more) {
  if (item.stage !== stage) item.log = [...item.log, {stage, at: Date.now()}].slice(-60)
  Object.assign(item, {stage}, more)
}
function note(job, text) {
  job.log = [...job.log, {at: Date.now(), text: String(text).slice(0, 2000)}].slice(-150)
}
function dropJob(id) {
  delete db.jobs[id]
  for (const e of ['.html.gz', '.bundle', '.diff']) // .bundle palika no vecā izpildītāja
    fs.rmSync(jobFile(id, e), {force: true})
}
function ask(item, job, prompt, auto = false) {
  job.prompts = [...job.prompts, {text: prompt, at: Date.now(), auto}].slice(-40)
  // Vecā izpildītāja saruna bija serverī, mākonī to turpināt nevar.
  if (!/^(session|cse)_/.test(job.session || '')) job.session = ''
  if (!auto) job.fixes = 0
  Object.assign(job, {state: 'rinda', at: Date.now(), stop: false, approved: '', key: job.key || key(24), out: {kind: 'darbs', at: Date.now()}})
  setStage(item, 'rinda')
}
function back(item, job, text) {
  Object.assign(job, {state: 'gaida', approved: '', at: Date.now()})
  note(job, text)
  setStage(item, 'parbaude')
}
function broken(item, job, text) {
  Object.assign(job, {state: 'kluda', at: Date.now()})
  note(job, text)
  setStage(item, 'rinda')
}
// Sesija ziņu nesaņēma.
function undelivered(item, job, text) {
  const {kind} = job.out
  delete job.out
  if (kind === 'darbs') broken(item, job, text)
  else if (kind === 'izlaist') back(item, job, 'Izlaist neizdevās: ' + text)
  else note(job, 'Sesiju neizdevās apturēt. Atver to un apturi ar roku. ' + text)
}
for (const [id, j] of Object.entries(db.jobs)) {
  const item = db.items.find(i => i.id === +id)
  if (j.state === 'rinda' && !j.out) j.out = {kind: 'darbs', at: j.at}
  else if (j.state === 'strada' && !/^(session|cse)_/.test(j.session || '')) broken(item, j, 'Darbs pārtrūka, jo Claude tagad strādā mākonī. Uzraksti “turpini”.')
  else if (j.state === 'izlaiz' && !j.pr) back(item, j, 'Izlaišana pārtrūka. Pārbaudi, kura versija ir spēlē.')
}

// Tikai izpildītājiem. Neko apstiprināt vai izlaist te nevar, to dara saimnieks lapā.
async function work(req, res, url) {
  const p = url.pathname.slice(7).split('/'), m = req.method, k = (req.headers.authorization || '').replace(/^Bearer /, '')
  const who = Object.keys(WORK_KEYS).find(n => WORK_KEYS[n] && same(k, WORK_KEYS[n])) || fail(401, 'Nederīga atslēga.')
  lastSeen[who] = Date.now()
  const all = Object.entries(db.jobs).map(([id, j]) => [db.items.find(i => i.id === +id), j]), ok = () => { changed(); return send(res, 200, {}) }
  if (m === 'POST' && p[0] === 'nem' && who === 'izlaide') {
    await json(req)
    // Jaunu ziņu prasa tikai tad, kad ir brīvs. Ja kāda vēl skaitās iesākta, tā ir pārtrūkusi.
    const lost = all.filter(([, j]) => j.out?.taken)
    for (const [item, j] of lost) undelivered(item, j, 'Saruna ar mākoni pārtrūka. Paskaties claude.ai/code, vai sesija jau strādā, un tad mēģini vēlreiz.')
    const [item, j] = all.filter(([, j]) => j.out).sort((a, b) => a[1].out.at - b[1].out.at)[0] || []
    if (j) j.out.taken = true
    if (j || lost.length) changed()
    return send(res, 200, j ? {id: item.id, kind: j.out.kind, session: j.session, commit: j.approved, prompts: j.prompts.slice(j.done || 0).map(p => p.text), dati: item.dati, images: item.images.map(i => `${SITE}/darba-bilde/${j.key}/${i}`)} : {})
  }
  if (m === 'GET' && p[0] === 'darbi' && who === 'kods') {
    const late = all.filter(([, j]) => Date.now() - j.at > (j.state === 'strada' ? WORK_LIMIT : j.state === 'izlaiz' ? RELEASE_LIMIT : Infinity))
    for (const [item, j] of late) j.state === 'strada' ? broken(item, j, 'Divas stundas no Claude nekas nav nācis. Atver sesiju un paskaties, kur tā apstājās.') : back(item, j, 'Izlaišana nav pabeigta 40 minūtēs. Atver sesiju vai PR un paskaties, kas to aiztur.')
    if (late.length) changed()
    return send(res, 200, all.filter(([, j]) => ['strada', 'gaida', 'izlaiz'].includes(j.state) && /^(session|cse)_/.test(j.session || ''))
      .map(([i, j]) => ({id: i.id, state: j.state, head: j.head, commit: j.commit, testi: j.testi, kustas: j.state !== 'gaida' || !j.testi && Date.now() - j.at < RELEASE_LIMIT})))
  }
  const id = +p[0], j = db.jobs[id], item = db.items.find(i => i.id === id)
  if (!j || !item) fail(409, 'Šis darbs vairs nav aktīvs.')
  if (who === 'izlaide') {
    if (m !== 'POST' || p[1] !== 'nodots') fail(404, 'Nav tādas adreses.')
    const b = await json(req)
    if (!j.out?.taken) fail(409, 'Šis darbs vairs nav aktīvs.')
    if (!b.ok) { undelivered(item, j, String(b.text || 'Nezināma kļūda')); return ok() }
    const {kind} = j.out
    delete j.out
    if (kind === 'darbs') {
      if (b.session) Object.assign(j, {session: String(b.session).slice(0, 100), url: /^https:\/\/claude\.ai\//.test(b.url) ? String(b.url).slice(0, 300) : ''})
      Object.assign(j, {state: 'strada', started: true, at: Date.now()})
      setStage(item, 'darba', {percent: 10})
      note(j, 'Claude strādā mākonī')
      if (j.stop) stopJob(item, j)
    } else note(j, kind === 'stop' ? 'Claude saņēma ziņu, ka jāapstājas' : 'Claude nodod spēli izlaišanai. Pēc testiem tā izies pati')
    return ok()
  }
  if (!['strada', 'gaida', 'izlaiz'].includes(j.state)) fail(409, 'Šis darbs vairs nav aktīvs.')
  if (m === 'PUT' && ['html.gz', 'diff'].includes(p[1])) {
    const to = jobFile(id, '.' + p[1]), tmp = to + '.tmp'
    let size = 0
    await pipeline(req, async function* (src) { for await (const c of src) { if ((size += c.length) > 200 * 1024 ** 2) fail(413, 'Par lielu.'); yield c } }, fs.createWriteStream(tmp, {mode: 0o600}))
    fs.renameSync(tmp, to)
    return send(res, 200, {})
  }
  if (m !== 'POST') fail(404, 'Nav tādas adreses.')
  const b = await json(req)
  if (p[1] === 'zina') {
    if (b.text) note(j, b.text)
    if (Number.isInteger(b.percent) && j.state === 'strada') item.percent = Math.max(0, Math.min(100, b.percent))
    return ok()
  }
  if (p[1] === 'beidz') {
    const sha = v => /^[0-9a-f]{40}$/.test(v) ? v : '', again = j.state === 'izlaiz'
    Object.assign(j, {state: 'gaida', at: Date.now(), approved: '', head: sha(b.head), commit: sha(b.commit), pr: Number.isInteger(b.pr) ? b.pr : 0, buve: !!b.buve, testi: '', version: '',
      answer: String(b.answer || '').slice(0, 12000), stat: String(b.stat || '').slice(0, 6000)})
    if (!j.buve) fs.rmSync(jobFile(id, '.html.gz'), {force: true})
    if (b.text) note(j, b.text)
    if (again) note(j, 'Zars pēc tavas apstiprināšanas ir mainījies. Apskati un nospied “Izlaist” vēlreiz')
    setStage(item, j.commit ? 'parbaude' : 'rinda')
    return ok()
  }
  if (p[1] === 'testi') {
    if (!j.commit || b.commit !== j.commit || j.out) fail(409, 'Šis komits vairs nav aktuāls.')
    j.testi = b.testi === 'zali' ? 'zali' : 'sarkani'
    if (j.testi === 'zali') { note(j, 'GitHub testi ir zaļi'); return ok() }
    const link = String(b.url || '').slice(0, 300)
    if ((j.fixes || 0) < 2) {
      j.fixes = (j.fixes || 0) + 1
      note(j, 'GitHub testi ir sarkani, Claude labo')
      ask(item, j, 'TESTI SARKANI komitam ' + j.commit + ': ' + link, true)
    } else back(item, j, 'GitHub testi ir sarkani arī pēc labojumiem: ' + link)
    return ok()
  }
  if (p[1] === 'dzive') {
    Object.assign(j, {state: 'izlaists', at: Date.now(), started: false, session: '', commit: '', approved: '', done: j.prompts.length})
    setStage(item, 'gatavs', {version: String(b.version || '').slice(0, 12), percent: 100})
    note(j, 'Izlaists, spēlētāji to jau redz')
    fs.rmSync(jobFile(id, '.html.gz'), {force: true})
    return ok()
  }
  fail(404, 'Nav tādas adreses.')
}
function stopJob(item, j) {
  j.out = {kind: 'stop', at: Date.now()}
  broken(item, j, 'Apturēts')
}

async function saveImage(b, type, user) {
  const id = key(12)
  await fs.promises.writeFile(path.join(IMAGES, id), b, {mode: 0o600})
  db.images[id] = {type, size: b.length, user, at: Date.now()}
  imageBytes += b.length
  return id
}

// Poga “Ziņot par vietu” spēlē. Sūtītājs var būt jebkurš spēlētājs, tāpēc te ir stingrākas robežas.
async function report(req, res) {
  const GAME = req.headers.origin
  if (!GAMES.includes(GAME)) fail(403, 'Ziņojumus pieņem tikai no spēles.')
  res.setHeader('Access-Control-Allow-Origin', GAME)
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Vary', 'Origin')
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400'})
    return res.end()
  }
  if (req.method !== 'POST') fail(404, 'Nav tādas adreses.')
  const me = userOf(req)
  limit('zinojums', ip(req), 12, 36e5, 'Par daudz ziņojumu. Pagaidi stundu.')
  if (!me) limit('zinojumi', 'visi', 100, DAY, 'Šodien ziņojumu jau ir ļoti daudz. Mēģini rīt.')
  if (imageBytes > IMAGES_TOTAL) fail(507, 'Ziņojumu krātuve ir pilna.')
  const b = await json(req, REPORT_IMAGE_MAX * 1.4 + 6e4)
  const where = text(b.vieta, 60, 'vieta').replace(/\s+/g, ' '), said = text(b.piezime ?? '', 200, 'piezīme', 0).replace(/\s+/g, ' ')
  const dati = text(b.dati, 12000, 'dati'), picture = Buffer.from(typeof b.bilde === 'string' ? b.bilde : '', 'base64')
  if (picture.length > REPORT_IMAGE_MAX) fail(413, 'Bilde ir par lielu.')
  const type = imageType(picture) || fail(415, 'Trūkst bildes.')
  const link = /^Atvērt spēlē: (\S+)$/m.exec(dati)?.[1] || '', title = where + ': ' + (said || 'kaut kas nav labi')
  const image = await saveImage(picture, type, me?.id || NOBODY), at = Date.now()
  const item = {id: db.next++, kind: 'vietas', title: title.length > 90 ? title.slice(0, 89) + '…' : title, text: said, user: me?.id || NOBODY, at, stage: 'jauns', percent: 0, version: '',
    images: [image], votes: [], comments: [], log: [{stage: 'jauns', at}], dati,
    ...(link.startsWith(GAME + '/') && /^(Priekule\.html)?(\?ziema)?#skats=[-\d.,]+$/.test(link.slice(GAME.length + 1)) && {saite: link})}
  db.images[image].item = item.id
  db.items.push(item)
  changed()
  return send(res, 201, {id: item.id})
}

async function api(req, res, url) {
  const m = req.method, p = url.pathname.slice(5).split('/')
  if (p[0] === 'zinojums' && p.length === 1) return report(req, res)
  if (m !== 'GET') {
    // Cita lapa nevar rakstīt drauga vārdā.
    const o = req.headers.origin
    let host = null
    try { host = o && new URL(o).host } catch {}
    if (o && host !== req.headers.host) fail(403, 'Pieprasījums no citas lapas.')
  }

  if (m === 'POST' && p[0] === 'ieiet') {
    limit('ieiet', ip(req), 20, 6e5, 'Par daudz mēģinājumu. Pagaidi 10 minūtes.')
    const b = await json(req)
    if (b.ierice) {
      const d = deviceCodes.get(String(b.ierice))
      deviceCodes.delete(String(b.ierice))
      const u = d && d.until > Date.now() && db.users.find(u => u.id === d.user)
      if (!u) fail(403, 'Ierīces saite vairs neder. Izveido jaunu ierīcē, kurā jau esi iekšā.')
      startSession(res, u); save()
      return send(res, 200, state(u))
    }
    const code = String(b.kods || ''), admin = same(code, db.adminCode)
    if (!admin && !same(code, db.friendCode)) fail(403, 'Šī uzaicinājuma saite neder. Palūdz jaunu.')
    // Kas jau ir iekšā, tam vārdu vēlreiz neprasa. Saimnieka saite dod tiesības arī esošam lietotājam.
    const already = userOf(req)
    if (already && b.vards === undefined) {
      if (admin && !already.admin) { already.admin = true; changed() }
      return send(res, 200, state(already))
    }
    const name = text(b.vards, 24, 'vārds', 2).replace(/\s+/g, ' ')
    const taken = db.users.find(u => u.name.toLocaleLowerCase('lv') === name.toLocaleLowerCase('lv'))
    let u
    if (taken && admin && taken.admin) u = taken
    else if (taken) fail(409, `${taken.name} te jau ir. Ja tas esi tu, atver izvēlni savā pirmajā ierīcē un izvēlies “Atvērt citā ierīcē”. Ja ne, pievieno uzvārda burtu.`)
    else {
      if (db.users.length >= 200) fail(403, 'Vairāk draugu te neietilpst.')
      u = {id: key(6), name, admin, at: Date.now()}
      db.users.push(u)
    }
    startSession(res, u); changed()
    return send(res, 200, state(u))
  }

  const me = userOf(req) || fail(401, 'Vajag uzaicinājuma saiti.')
  const adminOnly = () => me.admin || fail(403, 'To var tikai saimnieks.')

  if (m === 'GET' && p[0] === 'stavoklis') return send(res, 200, state(me))

  if (m === 'GET' && p[0] === 'notikumi') {
    const mine = [...listeners].filter(l => l.user === me.id)
    if (mine.length >= 12) mine[0].res.end()
    res.writeHead(200, {'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no'})
    res.write('retry: 3000\n\n')
    const l = {user: me.id, res}
    listeners.add(l)
    res.on('close', () => listeners.delete(l))
    return
  }

  if (m === 'GET' && p[0] === 'bildes') {
    const i = Object.hasOwn(db.images, p[1]) ? db.images[p[1]] : fail(404, 'Bildes nav.')
    const b = await fs.promises.readFile(path.join(IMAGES, p[1])).catch(() => fail(404, 'Bildes nav.'))
    res.writeHead(200, {'Content-Type': i.type, 'Content-Length': b.length, 'Cache-Control': 'private, max-age=31536000, immutable'})
    return res.end(b)
  }

  if (m === 'POST' && p[0] === 'bildes') {
    limit('bilde', me.id, 40, DAY, 'Šodien bilžu pietiek. Turpini rīt.')
    if (imageBytes > IMAGES_TOTAL) fail(507, 'Bilžu krātuve ir pilna. Iesniedz bez bildes.')
    const b = await body(req, IMAGE_MAX), type = imageType(b) || fail(415, 'Der JPG, PNG vai WebP bilde.')
    const id = await saveImage(b, type, me.id)
    save()
    return send(res, 201, {id})
  }

  if (m === 'POST' && p[0] === 'ierice') {
    limit('ierice', me.id, 20, 36e5, 'Par daudz saišu. Pagaidi stundu.')
    for (const [k, d] of deviceCodes) if (d.until < Date.now() || d.user === me.id) deviceCodes.delete(k)
    const k = key(18)
    deviceCodes.set(k, {user: me.id, until: Date.now() + 6e5})
    return send(res, 201, {kods: k})
  }

  if (m === 'POST' && p[0] === 'iziet') {
    delete db.sessions[hash(token(req))]
    save()
    res.setHeader('Set-Cookie', cookie('', 0))
    return send(res, 200, {})
  }

  if (m === 'POST' && p[0] === 'uzaicinajums') {
    adminOnly()
    db.friendCode = key(9)
    changed()
    return send(res, 200, {kods: db.friendCode})
  }

  if (p[0] !== 'ieteikumi') fail(404, 'Nav tādas adreses.')
  if (m === 'POST' && p.length === 1) {
    const b = await json(req)
    const item = {
      id: 0, kind: KINDS.includes(b.kind) ? b.kind : fail(400, 'Izvēlies, par ko ir ieteikums.'),
      title: text(b.title, 90, 'virsraksts', 3).replace(/\s+/g, ' '), text: text(b.text ?? '', 3000, 'apraksts', 0),
      user: me.id, at: Date.now(), stage: 'jauns', percent: 0, version: '', images: [], votes: [], comments: [],
      log: [{stage: 'jauns', at: Date.now()}]
    }
    const images = Array.isArray(b.images) ? [...new Set(b.images)] : []
    if (images.length > 4) fail(400, 'Var pievienot līdz 4 bildēm.')
    for (const i of images) if (typeof i !== 'string' || !Object.hasOwn(db.images, i) || db.images[i].user !== me.id || db.images[i].item) fail(400, 'Bilde nav atrasta. Pievieno to vēlreiz.')
    if (!me.admin) limit('jauns', me.id, 30, DAY, 'Šodien jau 30 ieteikumi. Turpini rīt.')
    item.id = db.next++
    item.images = images
    for (const i of images) db.images[i].item = item.id
    db.items.push(item)
    changed()
    return send(res, 201, {id: item.id})
  }

  const item = db.items.find(i => i.id === +p[1]) || fail(404, 'Šī ieteikuma vairs nav.')
  if (m === 'GET' && p[2] === 'dati') return send(res, 200, {dati: item.dati || ''})
  if (m === 'POST' && p[2] === 'balss') {
    // Klients pasaka, ko grib, tāpēc dubults klikšķis neko nesajauc.
    const {balss} = await json(req)
    if (item.user === me.id) fail(400, 'Tas jau ir tavs ieteikums.')
    item.votes = item.votes.filter(v => v !== me.id)
    if (balss) item.votes.push(me.id)
    changed()
    return send(res, 200, {})
  }
  if (m === 'POST' && p[2] === 'komentari') {
    const t = text((await json(req)).text, 1000, 'komentārs')
    limit('komentars', me.id, 60, 36e5, 'Par daudz komentāru. Pagaidi mazliet.')
    if (item.comments.length >= 300) fail(400, 'Komentāru te jau ir ļoti daudz.')
    item.comments.push({id: key(6), user: me.id, at: Date.now(), text: t})
    changed()
    return send(res, 201, {})
  }
  if (m === 'DELETE' && p[2] === 'komentari') {
    const c = item.comments.find(c => c.id === p[3]) || fail(404, 'Komentāra vairs nav.')
    if (c.user !== me.id) adminOnly()
    item.comments = item.comments.filter(x => x !== c)
    changed()
    return send(res, 200, {})
  }
  if (p[2] === 'darbs') {
    adminOnly()
    const j = db.jobs[item.id]
    if (m === 'GET' && p[3] === 'izmainas') {
      const b = j && await fs.promises.readFile(jobFile(item.id, '.diff'), 'utf8').catch(() => '')
      return send(res, 200, {diff: b || ''})
    }
    // Izmēģināmā spēle ir Claude rakstīts kods: “sandbox” tai neļauj izmantot šīs lapas sesiju.
    if (m === 'GET' && p[3] === 'spele') {
      const f = jobFile(item.id, '.html.gz'), s = await fs.promises.stat(f).catch(() => fail(404, 'Izmēģināmās spēles nav.'))
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Length': s.size, 'Cache-Control': 'private, no-cache',
        'Content-Security-Policy': "sandbox allow-scripts allow-pointer-lock; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data:; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src data: blob:; worker-src blob: data:"})
      return pipeline(fs.createReadStream(f), res)
    }
    if (m === 'POST' && p.length === 3) {
      const t = text((await json(req)).prompt, 12000, 'prompts', 3)
      if (!WORK_KEYS.kods || !WORK_KEYS.izlaide) fail(503, 'Claude izpildītājs serverī vēl nav uzstādīts.')
      if (j && BUSY.includes(j.state)) fail(409, 'Claude pie šī jau strādā.')
      if (j?.out?.taken) fail(409, 'Iepriekšējā ziņa vēl ir ceļā. Mēģini pēc brīža.')
      ask(item, db.jobs[item.id] ??= {prompts: [], log: []}, t)
      changed()
      return send(res, 201, {})
    }
    if (m === 'POST' && p[3] === 'stop') {
      if (j?.state === 'rinda' && j.out?.taken) j.stop = true
      else if (j?.state === 'rinda') { delete j.out; broken(item, j, 'Apturēts pirms sākuma') }
      else if (j?.state === 'strada') stopJob(item, j)
      else fail(409, 'Nav ko apturēt.')
      changed()
      return send(res, 200, {})
    }
    if (m === 'POST' && p[3] === 'izlaist') {
      const {commit} = await json(req)
      // Izlaiž tieši to, ko saimnieks redzēja.
      if (j?.state !== 'gaida' || !j.commit || commit !== j.commit) fail(409, 'Darbs pa šo laiku ir mainījies. Apskati to vēlreiz.')
      if (!j.pr) fail(409, 'Šis darbs taisīts vecajā veidā un nav GitHub. Uzraksti Claude “turpini”, un tas to izdarīs mākonī.')
      if (j.testi === 'sarkani') fail(409, 'GitHub testi ir sarkani. Vispirms tie jāsalabo.')
      if (j.out) fail(409, 'Iepriekšējā ziņa vēl ir ceļā. Mēģini pēc brīža.')
      Object.assign(j, {state: 'izlaiz', approved: commit, out: {kind: 'izlaist', at: Date.now()}, at: Date.now()})
      note(j, 'Tu nospiedi “Izlaist”')
      changed()
      return send(res, 200, {})
    }
    fail(404, 'Nav tādas adreses.')
  }
  if (m === 'PATCH' && p.length === 2) {
    adminOnly()
    const b = await json(req), next = {}
    if ('stage' in b) next.stage = STAGES.includes(b.stage) ? b.stage : fail(400, 'Nav tāda posma.')
    if ('percent' in b) next.percent = Number.isInteger(b.percent) && b.percent >= 0 && b.percent <= 100 ? b.percent : fail(400, 'Procenti ir no 0 līdz 100.')
    if ('version' in b) next.version = text(b.version, 12, 'versija', 0)
    if (next.stage && next.stage !== item.stage) item.log = [...item.log, {stage: next.stage, at: Date.now()}].slice(-60)
    Object.assign(item, next)
    changed()
    return send(res, 200, {})
  }
  if (m === 'DELETE' && p.length === 2) {
    if (!me.admin && (item.user !== me.id || item.stage !== 'jauns')) fail(403, 'Dzēst var tikai savu ieteikumu, kamēr tas nav pieņemts.')
    if (BUSY.includes(db.jobs[item.id]?.state)) fail(409, 'Claude pie šī strādā. Vispirms apturi darbu.')
    dropJob(item.id)
    db.items = db.items.filter(i => i !== item)
    dropImages(item.images)
    changed()
    return send(res, 200, {})
  }
  fail(404, 'Nav tādas adreses.')
}

// Divas adreses mākonim. Pirmo jautā GitHub pirms savienošanas: vai saimnieks apstiprinājis tieši šo komitu.
// Otra dod darba bildes ar neuzminamu saiti, kamēr darbs nav pabeigts.
async function cloud(req, res, url) {
  const jobs = Object.entries(db.jobs)
  if (url.pathname === '/apstiprinats') {
    const commit = url.searchParams.get('commit') || ''
    if (!/^[0-9a-f]{40}$/.test(commit) || !jobs.some(([, j]) => j.state === 'izlaiz' && j.approved === commit)) fail(404, 'Nav apstiprināts.')
    return send(res, 200, {ok: true})
  }
  limit('bildes', ip(req), 200, 36e5, 'Par daudz pieprasījumu.')
  const [, , k, image] = url.pathname.split('/')
  const id = jobs.find(([, j]) => j.key && k && same(k, j.key) && (BUSY.includes(j.state) || j.state === 'gaida'))?.[0]
  if (!db.items.find(i => i.id === +id)?.images.includes(image)) fail(404, 'Bildes nav.')
  res.writeHead(200, {'Content-Type': db.images[image].type, 'Cache-Control': 'no-store'})
  return pipeline(fs.createReadStream(path.join(IMAGES, image)), res)
}

const TYPES = {html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2'}
const files = new Map(fs.readdirSync(path.join(HERE, 'public')).filter(f => TYPES[f.split('.').pop()]).map(f => {
  const data = fs.readFileSync(path.join(HERE, 'public', f)), ext = f.split('.').pop()
  return ['/' + (f === 'index.html' ? '' : f), {data, type: TYPES[ext], etag: `"${hash(data).slice(0, 20)}"`, cache: ext === 'woff2' ? 'public, max-age=31536000' : 'no-cache'}]
}))

const serve = route => async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Robots-Tag', 'noindex')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
  try {
    const url = new URL(req.url, 'http://x')
    if (url.pathname === '/health') return send(res, 200, {ok: true})
    if (route) return url.pathname.startsWith('/darbs/') ? await route(req, res, url) : fail(404, 'Nav tādas adreses.')
    if (url.pathname.startsWith('/api/')) return await api(req, res, url)
    if (req.method === 'GET' && (url.pathname === '/apstiprinats' || url.pathname.startsWith('/darba-bilde/'))) return await cloud(req, res, url)
    const f = files.get(url.pathname)
    if (!f || !['GET', 'HEAD'].includes(req.method)) fail(404, 'Nav tādas lapas.')
    res.setHeader('ETag', f.etag)
    res.setHeader('Cache-Control', f.cache)
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304); return res.end() }
    res.writeHead(200, {'Content-Type': f.type, 'Content-Length': f.data.length})
    res.end(req.method === 'HEAD' ? undefined : f.data)
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e)
    if (res.headersSent) return res.destroy()
    if (!req.complete) res.setHeader('Connection', 'close')
    send(res, e.status || 500, {error: e instanceof Fail ? e.message : 'Serverī radās kļūda. Mēģini vēlreiz.'})
  }
}
// Izpildītāji jautā ik pēc 3 s. Ar ierasto 5 s robežu noslogotā serverī savienojums reizēm aizvērtos tieši pieprasījuma laikā.
if (WORK_KEYS.kods && WORK_KEYS.izlaide) http.createServer({keepAliveTimeout: 6e5}, serve(work)).listen(PORT, WORK_HOST)
http.createServer(serve()).listen(PORT, HOST, () => console.log(`Draudzība: http://${HOST}:${PORT}`))
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0))
